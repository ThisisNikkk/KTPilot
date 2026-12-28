import "server-only";
import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { sensitive } from "../analysis";
import { runGroq } from "../groq";
import { reserveAnalysis } from "../store";
import type { Interview, ReviewDraft, Fields, Publication } from "./model";

const value = z
  .string()
  .min(1)
  .max(2400)
  .refine((s) => !!s.trim() && !sensitive.test(s) && !s.includes("\0"));
const fields = z
  .object({
    decision: value,
    rationale: value,
    exceptions: value,
    unknowns: value,
  })
  .strict();
const id = z.uuid();
const items = z
  .array(z.object({ key: id, fields }))
  .min(1)
  .max(10)
  .refine((rows) => new Set(rows.map((r) => r.key)).size === rows.length);
export const reviewActions = [
  z.object({
    action: z.literal("generate"),
    id,
    version: z.number().int().nonnegative(),
    confirmed: z.literal(true),
  }),
  z.object({ action: z.literal("edit"), id, key: id, fields }),
  z.object({
    action: z.literal("approve"),
    id,
    items,
    confirmed: z.literal(true),
  }),
  z.object({
    action: z.literal("publish"),
    id,
    items,
    confirmed: z.literal(true),
  }),
] as const;
type Action = z.infer<(typeof reviewActions)[number]>;
const output = z
  .object({
    drafts: z
      .array(fields.extend({ index: z.number().int().nonnegative() }))
      .min(1)
      .max(4),
  })
  .strict();
export function initReviews(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS kt_reviews(
 interview TEXT NOT NULL,position INTEGER NOT NULL,key TEXT UNIQUE NOT NULL,body TEXT NOT NULL,
 PRIMARY KEY(interview,position));
 CREATE TABLE IF NOT EXISTS kt_approvals(
 key TEXT PRIMARY KEY,interview TEXT NOT NULL,body TEXT NOT NULL,
 reviewer TEXT NOT NULL,approved_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS kt_publications(
 key TEXT PRIMARY KEY,interview TEXT NOT NULL,project TEXT NOT NULL,body TEXT NOT NULL,
 reviewer TEXT NOT NULL,approved_at INTEGER NOT NULL,publisher TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS kt_history ON kt_publications(interview)`);
}
export function withReviews(db: DatabaseSync, state: Interview): Interview {
  const reviews: ReviewDraft[] = db
    .prepare("SELECT body FROM kt_reviews WHERE interview=? ORDER BY position")
    .all(state.id)
    .map((r) => JSON.parse(String(r.body)));
  const publications: Publication[] = db
    .prepare(
      "SELECT body FROM kt_publications WHERE interview=? ORDER BY rowid DESC",
    )
    .all(state.id)
    .map((r) => JSON.parse(String(r.body)));
  return {
    ...state,
    reviews,
    publications,
    canReview: !state.owner || !state.invitation?.accepted,
  };
}
export function invalidate(db: DatabaseSync, id: string, index: number) {
  db.prepare("DELETE FROM kt_reviews WHERE interview=? AND position=?").run(
    id,
    index,
  );
}
function pending(state: Interview) {
  return state.answers
    .flatMap((answer, index) =>
      answer.text.trim() &&
      !answer.skipped &&
      !state.reviews?.some((r) => r.index === index)
        ? [
            {
              index,
              question: state.questions[index].question,
              answer: answer.text,
            },
          ]
        : [],
    )
    .slice(0, 4);
}
export async function generate(
  state: Interview,
  user: string,
  version: number,
): Promise<number | ReviewDraft[]> {
  if (!state.owner) return 403;
  if (version !== state.version) return 409;
  if (process.env.CI === "true" || !process.env.GROQ_API_KEY?.trim())
    return 503;
  const rows = pending(state);
  if (!rows.length) return 409;
  const payload = JSON.stringify(rows);
  if (
    rows.some(
      (r) =>
        sensitive.test(r.answer) ||
        sensitive.test(r.question) ||
        r.answer.includes("\0"),
    ) ||
    Buffer.byteLength(payload) > 48000
  )
    return 422;
  const release = reserveAnalysis(user);
  if (!release) return 429;
  try {
    const { drafts } = output.parse(await runGroq(payload, "answers"));
    if (drafts.length !== rows.length) return 502;
    return rows.map(({ index, answer }) => {
      const match = drafts.find((d) => d.index === index);
      if (!match) throw Error("Missing answer");
      const { decision, rationale, exceptions, unknowns } = match;
      return {
        index,
        original: answer,
        fields: { decision, rationale, exceptions, unknowns },
        key: randomUUID(),
        status: "draft",
        requiresDeveloper: !!state.developerAnswers?.[index],
      };
    });
  } catch (e) {
    return e instanceof Error && e.message === "Groq limit" ? 429 : 502;
  } finally {
    release();
  }
}
function exact(a: Fields, b: Fields) {
  return (
    a.decision === b.decision &&
    a.rationale === b.rationale &&
    a.exceptions === b.exceptions &&
    a.unknowns === b.unknowns
  );
}
export function applyReview(
  db: DatabaseSync,
  state: Interview,
  user: string,
  data: Action,
  generated?: ReviewDraft[],
) {
  const reviews = state.reviews ?? [];
  if (data.action === "generate") {
    if (!state.owner) return 403;
    if (
      !generated ||
      state.version !== data.version ||
      generated.some(
        (d) =>
          reviews.some((r) => r.index === d.index) ||
          state.answers[d.index].text !== d.original,
      )
    )
      return 409;
    for (const draft of generated)
      db.prepare(
        "INSERT INTO kt_reviews(interview,position,key,body) VALUES(?,?,?,?)",
      ).run(state.id, draft.index, draft.key, JSON.stringify(draft));
    return;
  }
  if (data.action === "edit") {
    const draft = reviews.find((d) => d.key === data.key);
    if (!draft || draft.status !== "draft") return 409;
    const next = { ...draft, key: randomUUID(), fields: data.fields };
    db.prepare("UPDATE kt_reviews SET key=?,body=? WHERE key=?").run(
      next.key,
      JSON.stringify(next),
      draft.key,
    );
    return;
  }
  if (data.action === "publish" ? !state.owner : !state.canReview) return 403;
  for (const item of data.items) {
    const draft = reviews.find((d) => d.key === item.key);
    if (
      !draft ||
      !exact(draft.fields, item.fields) ||
      draft.original !== state.answers[draft.index].text
    )
      return 409;
    const approvedContent = JSON.stringify({
      ...draft,
      status: "approved",
      question: state.questions[draft.index],
      pin: state.pin,
    });
    if (data.action === "approve") {
      if (state.owner && draft.requiresDeveloper) return 403;
      if (draft.status !== "draft") return 409;
      db.prepare(
        "INSERT INTO kt_approvals(key,interview,body,reviewer,approved_at) VALUES(?,?,?,?,?)",
      ).run(draft.key, state.id, approvedContent, user, Date.now());
      db.prepare("UPDATE kt_reviews SET body=? WHERE key=?").run(
        JSON.stringify({ ...draft, status: "approved" }),
        draft.key,
      );
    } else {
      const approval = db
        .prepare("SELECT body FROM kt_approvals WHERE key=? AND interview=?")
        .get(draft.key, state.id);
      if (approval?.body !== approvedContent) return 409;
      if (draft.status === "published") continue;
      if (draft.status !== "approved") return 409;
      const published: Publication = {
        ...draft,
        status: "published",
        publishedAt: Date.now(),
        question: state.questions[draft.index],
        pin: state.pin,
      };
      db.prepare(
        `INSERT INTO kt_publications(key,interview,project,body,reviewer,approved_at,publisher)
 SELECT r.key,i.id,i.project,?,r.reviewer,r.approved_at,? FROM kt_approvals r JOIN interviews i ON i.id=r.interview WHERE r.key=?`,
      ).run(JSON.stringify(published), user, draft.key);
      db.prepare("UPDATE kt_reviews SET body=? WHERE key=?").run(
        JSON.stringify({ ...draft, status: "published" }),
        draft.key,
      );
    }
  }
}
