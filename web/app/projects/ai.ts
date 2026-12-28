import { reserveAnalysis } from "./store";
import { z } from "zod";
import { runGroq } from "./groq";
import { sensitive } from "./analysis";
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
) {
  const safe = files.filter(
    (f) =>
      f.text.trim() &&
      !/[\0\uFFFD]/.test(f.text) &&
      !sensitive.test(f.text) &&
      !sensitive.test(f.path),
  );
  if (!safe.length) throw Error("No safe files");
  const quota = Math.floor(11500 / safe.length);
  const sources = safe
    .map(({ path, text }, index) => {
      let budget = Math.min(4000, quota);
      const lines: string[] = [];
      for (const [i, line] of text.split(/\r?\n/).entries()) {
        if (!line.trim()) continue;
        const excerpt = i + 1 + "|" + line.slice(0, 300);
        if (excerpt.length > budget) continue;
        lines.push(excerpt);
        budget -= excerpt.length + 3;
      }
      return { source: index + 1, path, lines };
    })
    .filter((s) => s.lines.length);
  while (sources.length && Buffer.byteLength(JSON.stringify(sources)) > 16000)
    sources.pop();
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
