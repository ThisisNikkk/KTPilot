import { reserveAnalysis } from "./store";
import { z } from "zod";
import { runGroq } from "./groq";
import { sensitive, overviewLineLimit } from "./analysis";
import type { Graph } from "./map/model";

// Conservative wording checks, not a semantic proof. A helper name alone
// cannot establish a security property or a sequence of separate operations.
function overstatesExcerpt(claim: string, quote: string) {
  if (
    /\b(?:encryption|decryption|(?:en|de)crypt(?:s|ed|ing)?)\b/i.test(claim) &&
    !/\b(?:encrypt|decrypt)\s*\(/i.test(quote)
  )
    return true;
  return (
    !quote.includes("\n") &&
    /\b(?:after|before|then|followed by)\b/i.test(claim) &&
    (quote.match(/[\w$]+\s*\(/g)?.length ?? 0) === 1
  );
}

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
        endLine: z.number().int().positive().optional(),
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
  graph ??= (await import("./map/extract")).extract(safe);
  // Pack short branches as units before isolated lines from each file.
  // Preserve original line numbers and exact prefixes for citation validation.
  const candidates = safe.map(({ path, text }, index) => {
    const node = graph.nodes.find((n) => n.path === path);
    const anchors = new Set(node?.operations.map((op) => op.line));
    for (const edge of graph.edges)
      if (
        edge.from === path &&
        ["calls", "renders", "loads"].includes(edge.kind)
      )
        anchors.add(edge.line);
    const rawLines = text.split(/\r?\n/);
    const numbered = (i: number) => i + 1 + "|" + rawLines[i].slice(0, 300);
    const blocks = (node?.guardedRanges ?? []).map(({ start, end }) =>
      Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i),
    );
    const context = new Set(blocks.flat());
    const buckets: string[][] = [[], [], [], [], [], []];
    for (const [i, raw] of rawLines.entries()) {
      const line = raw.trim();
      if (context.has(i)) continue;
      if (!line || /^[{}();,]+$/.test(line)) continue;
      const rank =
        /\bawait\b/.test(line) && !line.startsWith("//")
          ? 0
          : anchors.has(i + 1)
            ? 1
            : /^(import\b|\/\/|\*|\/\*|["']use (client|server))/.test(line)
              ? 5
              : node?.line === i + 1 ||
                  /^(export |async |def |class |function |# )/.test(line)
                ? 2
                : /\b(await|return|throw|catch|if|fetch|redirect)\b/.test(line)
                  ? 3
                  : 4;
      if (buckets[rank].length < 120) buckets[rank].push(numbered(i));
    }
    return {
      source: index + 1,
      path,
      queue: [
        ...blocks.map((block) => block.map(numbered)),
        ...buckets.flat().map((line) => [line]),
      ],
      lines: [] as string[],
      remaining: 4000,
    };
  });
  let chars = 11500,
    bytes = 15998;
  for (let round = 0; round < 120 && chars > 0 && bytes > 0; round++) {
    for (const file of candidates) {
      const batch = file.queue[round];
      if (!batch) continue;
      const length = batch.reduce((sum, line) => sum + line.length, 0);
      if (length > Math.min(chars, file.remaining)) continue;
      const cost =
        Buffer.byteLength(JSON.stringify(batch)) -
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
      chars -= length;
      file.remaining -= length;
      file.lines.push(...batch);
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
    // Only use complete ranges included in this run. The same citation shape
    // is rechecked against the pinned files before generating questions.
    const facts = sources.flatMap((file) => {
      const node = graph.nodes.find((n) => n.path === file.path);
      return (node?.guardedRanges ?? []).flatMap(
        ({ start, end, observation }) => {
          if (!observation || !statement.safeParse(observation).success)
            return [];
          const quote = excerpt(file.lines, start, end);
          if (!quote) return [];
          return [
            {
              source: file.source,
              path: file.path,
              line: start,
              endLine: end,
              quote,
              kind: "Code observation",
              claim: observation,
            },
          ];
        },
      );
    });
    let replaced = 0;
    const findings = answer.findings.flatMap((f) => {
      const file = sources.find((s) => s.source === f.source);
      const citedEnd = f.endLine ?? f.line;
      if (!file || citedEnd < f.line || citedEnd - f.line >= overviewLineLimit)
        return [];
      if (!excerpt(file.lines, f.line, citedEnd)) return [];
      if (
        facts.some(
          (fact) =>
            fact.source === f.source &&
            fact.line <= citedEnd &&
            fact.endLine >= f.line,
        )
      ) {
        replaced++;
        return [];
      }
      const guard = graph.nodes
        .find((n) => n.path === file.path)
        ?.guardedRanges?.find(
          (range) => range.start <= f.line && range.end >= citedEnd,
        );
      const words: string[] = f.claim.toLowerCase().match(/[\w$]+/g) ?? [];
      if (
        guard?.outerGuards.some((name) => !words.includes(name.toLowerCase()))
      )
        return [];
      const line = guard?.start ?? f.line;
      const endLine = guard?.end ?? citedEnd;
      const quote = excerpt(file.lines, line, endLine);
      if (!quote || overstatesExcerpt(f.claim, quote)) return [];
      return {
        ...f,
        line,
        endLine,
        path: file.path,
        quote,
      };
    });
    if (!findings.length && !replaced) throw Error("Unknown evidence");
    if (findings.length + replaced < answer.findings.length)
      answer.gaps.push(
        "Some findings were omitted because their citations could not be verified.",
      );
    const limit = Math.max(8, 12 - findings.length);
    return {
      findings: [...facts.slice(0, limit), ...findings].slice(0, 12),
      gaps: answer.gaps,
      coverage: sources.length,
    };
  } finally {
    await release();
  }
}

function excerpt(lines: string[], start: number, end: number) {
  const span = lines.filter(
    (l) => parseInt(l, 10) >= start && parseInt(l, 10) <= end,
  );
  if (span.length !== end - start + 1) return;
  const quote = span.map((l) => l.slice(l.indexOf("|") + 1)).join("\n");
  if (quote.trim() && quote.length <= 300) return quote;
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
    const file = lines.get(path);
    const count = quote.split("\n").length;
    if (!file || count > overviewLineLimit || line + count - 1 > file.length)
      return "invalid";
    const raw = file.slice(line - 1, line - 1 + count).join("\n");
    if (
      !raw?.trim() ||
      !quote.trim() ||
      (count > 1
        ? quote !== raw
        : quote !== raw.slice(0, 220) && quote !== raw.slice(0, 300))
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
