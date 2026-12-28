import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { draft } from "../data";
import { database, reserveAnalysis } from "../store";
import { initInterviews } from "../interview/server";
import type { Publication } from "../interview/model";
import { sensitive } from "../analysis";
import { runGroq } from "../groq";
import {
  citation,
  sourceLink,
  type Entry,
  type Scope,
  type Knowledge,
  type Scenario,
  type Revision,
  type Result,
} from "./model";

export function loadKnowledge(
  scope: Scope,
  user: string,
): Knowledge | undefined {
  return database((db) => {
    initInterviews(db);
    db.exec("BEGIN");
    try {
      const limited = "interview" in scope;
      const project = limited
        ? db
            .prepare(
              `SELECT d.id,d.body,d.owner,i.snapshot FROM drafts d JOIN interviews i ON i.project=d.id
 WHERE i.id=? AND (d.owner=? OR (i.guest=? AND i.expires>?))`,
            )
            .get(scope.interview, user, user, Date.now())
        : db
            .prepare("SELECT id,body,owner FROM drafts WHERE id=? AND owner=?")
            .get(scope.project, user);
      if (!project) return;
      const { name, pin } = draft.parse(JSON.parse(String(project.body)));
      if (!pin) return;
      if (
        limited &&
        project.owner !== user &&
        JSON.stringify(JSON.parse(String(project.snapshot)).pin) !==
          JSON.stringify(pin)
      )
        return;
      const stored = db
        .prepare(
          "SELECT observation FROM revision_checks WHERE project=? AND pin=?",
        )
        .get(project.id, JSON.stringify(pin));
      const revision: Revision | undefined = stored
        ? JSON.parse(String(stored.observation))
        : undefined;
      const rows = db
        .prepare(
          `SELECT p.key,p.body,a.body AS approval,r.key AS active
 FROM kt_publications p JOIN interviews i ON p.interview=i.id AND p.project=i.project
 LEFT JOIN kt_approvals a ON a.key=p.key AND a.interview=p.interview
 LEFT JOIN kt_reviews r ON r.key=p.key AND r.interview=p.interview
 WHERE p.project=? AND (? IS NULL OR p.interview=?) ORDER BY p.rowid DESC`,
        )
        .all(
          project.id,
          limited ? scope.interview : null,
          limited ? scope.interview : null,
        );
      const records: Entry[] = rows.map((row) => {
        const pub: Publication = JSON.parse(String(row.body));
        const { publishedAt, ...content } = pub;
        if (
          pub.status !== "published" ||
          row.key !== pub.key ||
          JSON.stringify({ ...content, status: "approved" }) !== row.approval
        )
          throw Error("Publication mismatch");
        const { question, path, line, feature, quote } = pub.question;
        const stale =
          (revision && revision.status !== "matched") ||
          pin.repo !== pub.pin.repo ||
          pin.sha !== pub.pin.sha ||
          pin.branch !== pub.pin.branch;
        return {
          key: pub.key,
          fields: pub.fields,
          original: pub.original,
          pin: pub.pin,
          publishedAt,
          feature,
          question,
          path,
          line,
          quote,
          source: sourceLink(pub.pin, path, line),
          status: stale ? "stale" : row.active ? "current" : "historical",
        };
      });
      const groups = new Map<string, Entry[]>();
      for (const r of records)
        if (r.status === "current") {
          const key = r.question.toLowerCase().replace(/\s+/g, " ").trim();
          const group = groups.get(key) ?? [];
          group.push(r);
          groups.set(key, group);
        }
      for (const group of groups.values())
        if (
          new Set(
            group.map((r) =>
              JSON.stringify([r.fields.decision, r.fields.exceptions]),
            ),
          ).size > 1
        )
          for (const r of group) r.status = "conflict";
      const version = createHash("sha256")
        .update(JSON.stringify({ name, pin, records, revision }))
        .digest("hex");
      return {
        name,
        pin,
        version,
        records,
        revision,
        projectId: project.owner === user ? String(project.id) : undefined,
      };
    } finally {
      db.exec("ROLLBACK");
    }
  });
}

const answer = z
  .object({
    status: z.enum(["answer", "unknown", "conflict"]),
    citations: z
      .array(
        z
          .object({
            source: z.number().int().positive(),
            field: z.enum(["decision", "rationale", "exceptions", "unknowns"]),
          })
          .strict(),
      )
      .max(5),
  })
  .strict();
const scenarioBatch = z
  .object({
    scenarios: z
      .array(
        z
          .object({
            source: z.number().int().positive(),
            prompt: z
              .string()
              .trim()
              .min(12)
              .max(600)
              .refine((s) => !sensitive.test(s)),
            focus: z.enum(["decision", "rationale", "exceptions", "unknowns"]),
          })
          .strict(),
      )
      .min(3)
      .max(5),
  })
  .strict();

export async function ask(
  kb: Knowledge,
  question: string,
  user: string,
  practice = false,
): Promise<Result | { scenarios: Scenario[] } | number> {
  if (sensitive.test(question) || question.includes("\0")) return 422;
  const current = kb.records.filter((r) => r.status === "current");
  if (!current.length) {
    if (practice) return 409;
    const conflicts = kb.records.filter((r) => r.status === "conflict");
    if (conflicts.length)
      return {
        status: "conflict",
        citations: conflicts.map((r) => citation(r, "decision")),
      };
    return { status: kb.records.length ? "stale" : "unknown", citations: [] };
  }
  if (process.env.CI === "true" || !process.env.GROQ_API_KEY?.trim())
    return 503;
  const terms = [
    ...new Set(question.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []),
  ];
  const ranked = current
    .map((record) => {
      const text = [
        record.feature,
        record.question,
        ...Object.values(record.fields),
      ]
        .join(" ")
        .toLowerCase();
      return { record, score: terms.filter((t) => text.includes(t)).length };
    })
    .sort((a, b) => b.score - a.score);
  const sources = [];
  const candidates: Entry[] = [];
  let size = 0;
  for (const { record } of ranked) {
    const { feature, question, fields } = record;
    if (
      [feature, question, ...Object.values(fields)].some((s) =>
        sensitive.test(s),
      )
    )
      continue;
    const item = { source: candidates.length + 1, feature, question, fields };
    const bytes = Buffer.byteLength(JSON.stringify(item));
    if (size + bytes > 32000 || sources.length >= 20) continue;
    size += bytes;
    candidates.push(record);
    sources.push(item);
  }
  if (!candidates.length) return 422;
  const release = reserveAnalysis(user);
  if (!release) return 429;
  try {
    if (practice) {
      const batch = scenarioBatch.parse(
        await runGroq(JSON.stringify({ sources }), "practice"),
      );
      const seen = new Set<string>();
      const scenarios = batch.scenarios.map(({ source, prompt, focus }) => {
        const record = candidates[source - 1];
        const key = prompt.toLowerCase().replace(/\s+/g, " ");
        if (!record || seen.has(key)) throw Error("Invalid scenario");
        seen.add(key);
        return { key: record.key, prompt, focus };
      });
      return { scenarios };
    }
    const result = answer.parse(
      await runGroq(JSON.stringify({ question, sources }), "ask"),
    );
    if ((result.status === "unknown") !== (result.citations.length === 0))
      return 502;
    if (
      result.status === "conflict" &&
      new Set(result.citations.map((c) => c.source)).size < 2
    )
      return 502;
    const citations = result.citations.map((c) => {
      const record = candidates[c.source - 1];
      if (!record) throw Error("Unknown reference");
      return citation(record, c.field);
    });
    return {
      status: result.status,
      citations,
      partial: candidates.length < current.length,
    };
  } catch (e) {
    return e instanceof Error && e.message === "Groq limit" ? 429 : 502;
  } finally {
    release();
  }
}
