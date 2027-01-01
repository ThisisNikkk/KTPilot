import { reserveAnalysis } from "./store";
import { z } from "zod";
import { runGroq } from "./groq";
import { sensitive } from "./analysis";
import type { Graph } from "./map/model";
const statement = z
  .string()
  .trim()
  .min(1)
  .max(1200)
  .refine((s) => !sensitive.test(s));
const output = z.object({
  findings: z
    .array(
      z.object({
        kind: z.enum(["Observed", "Inferred"]),
        claim: statement,
        source: z.number().int().positive(),
        line: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(12),
  gaps: z.array(statement).max(8),
});
export async function understand(
  files: { path: string; text: string }[],
  owner: string,
  graph?: Graph,
) {
  const safe = files.filter(
    (f) =>
      f.text.trim() &&
      !/[\0\uFFFD]/.test(f.text) &&
      !sensitive.test(f.text) &&
      !sensitive.test(f.path),
  );
  if (!safe.length) throw Error("No safe files");
  // Take the strongest line from each file before spending budget on context.
  // Preserve original line numbers and exact prefixes for citation validation.
  const candidates = safe.map(({ path, text }, index) => {
    const node = graph?.nodes.find((n) => n.path === path);
    const anchors = new Set(node?.operations.map((op) => op.line));
    for (const edge of graph?.edges ?? [])
      if (
        edge.from === path &&
        ["calls", "renders", "loads"].includes(edge.kind)
      )
        anchors.add(edge.line);
    const buckets: string[][] = [[], [], [], [], []];
    for (const [i, raw] of text.split(/\r?\n/).entries()) {
      const line = raw.trim();
      if (!line || /^[{}();,]+$/.test(line)) continue;
      const rank = anchors.has(i + 1)
        ? 0
        : /^(import\b|\/\/|\*|\/\*|["']use (client|server))/.test(line)
          ? 4
          : node?.line === i + 1 ||
              /^(export |async |def |class |function |# )/.test(line)
            ? 1
            : /\b(await|return|throw|catch|if|fetch|redirect)\b/.test(line)
              ? 2
              : 3;
      if (buckets[rank].length < 120)
        buckets[rank].push(i + 1 + "|" + raw.slice(0, 300));
    }
    return {
      source: index + 1,
      path,
      queue: buckets.flat(),
      lines: [] as string[],
      remaining: 4000,
    };
  });
  let chars = 11500,
    bytes = 15998;
  for (let round = 0; round < 120 && chars > 0 && bytes > 0; round++) {
    for (const file of candidates) {
      const line = file.queue[round];
      if (!line || line.length > Math.min(chars, file.remaining)) continue;
      const cost =
        Buffer.byteLength(JSON.stringify(line)) +
        1 +
        (file.lines.length
          ? 0
          : Buffer.byteLength(
              JSON.stringify({
                source: file.source,
                path: file.path,
                lines: [],
              }),
            ));
      if (cost > bytes) continue;
      bytes -= cost;
      chars -= line.length;
      file.remaining -= line.length;
      file.lines.push(line);
    }
  }
  const sources = candidates
    .filter((f) => f.lines.length)
    .map(({ source, path, lines }) => ({
      source,
      path,
      lines: lines.sort((a, b) => parseInt(a, 10) - parseInt(b, 10)),
    }));
  const payload = JSON.stringify(sources);
  if (!sources.length || Buffer.byteLength(payload) > 16000)
    throw Error("Invalid payload");
  const release = await reserveAnalysis(owner);
  if (!release) return null;
  try {
    const answer = output.parse(await runGroq(payload));
    const findings = answer.findings.map((f) => {
      const file = sources.find((s) => s.source === f.source);
      const line = file?.lines.find((l) => l.startsWith(f.line + "|"));
      if (!file || !line) throw Error("Unknown evidence");
      return {
        ...f,
        path: file.path,
        quote: line.slice(line.indexOf("|") + 1),
      };
    });
    return { findings, gaps: answer.gaps, coverage: sources.length };
  } finally {
    await release();
  }
}

const request = z.object({
  approved: z.literal(true),
  overview: z
    .string()
    .trim()
    .min(1)
    .max(16000)
    .refine((s) => !sensitive.test(s)),
  evidence: z
    .array(
      z.object({
        path: z.string(),
        line: z.number().int().positive(),
        quote: z.string().min(1).max(300),
      }),
    )
    .min(1)
    .max(24),
});
const priorities = ["High", "Medium", "Low"] as const;
const batch = z
  .object({
    questions: z
      .array(
        z
          .object({
            feature: statement,
            priority: z.enum(priorities),
            question: statement,
            reason: statement,
            source: z.number().int().positive(),
          })
          .strict(),
      )
      .max(10),
  })
  .strict();

export async function generateQuestions(
  files: { path: string; text: string }[],
  owner: string,
  input: unknown,
) {
  const parsed = request.safeParse(input);
  if (!parsed.success) return "invalid";
  const { overview, evidence } = parsed.data;
  const lines = new Map(
    files
      .filter(
        (f) =>
          !sensitive.test(f.path) &&
          !sensitive.test(f.text) &&
          !/[\0\uFFFD]/.test(f.text),
      )
      .map((f) => [f.path, f.text.split(/\r?\n/)]),
  );
  const sources = evidence.map((e, i) => ({ ...e, source: i + 1 }));
  for (const { path, line, quote } of sources) {
    const raw = lines.get(path)?.[line - 1];
    if (
      !raw?.trim() ||
      !quote.trim() ||
      (quote !== raw.slice(0, 220) && quote !== raw.slice(0, 300))
    )
      return "invalid";
  }
  const payload = JSON.stringify({ overview, sources });
  if (Buffer.byteLength(payload) > 48000) return "invalid";
  const release = await reserveAnalysis(owner);
  if (!release) return null;
  try {
    const result = batch.parse(await runGroq(payload, "questions"));
    const seen = new Set<string>();
    const questions = result.questions.map((item) => {
      const citation = sources[item.source - 1];
      const key = item.question.toLowerCase().replace(/\s+/g, " ");
      if (!citation || seen.has(key)) throw Error("Invalid question");
      seen.add(key);
      return { ...item, ...citation };
    });
    questions.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
    );
    return { questions };
  } finally {
    await release();
  }
}
