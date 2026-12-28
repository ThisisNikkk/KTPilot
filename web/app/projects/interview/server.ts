import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createHash, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import {
  applyReview,
  generate,
  initReviews,
  invalidate,
  reviewActions,
  withReviews,
} from "./review";
import { database } from "../store";
import { pin, draft } from "../data";
import { progress, type Interview, type Summary } from "./model";
const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
const address = (email: string) => digest(email.trim().toLowerCase());
const text = z.string().trim().min(1).max(1200);
const question = z.object({
  feature: text,
  priority: z.enum(["High", "Medium", "Low"]),
  question: text,
  reason: text,
  path: z
    .string()
    .min(1)
    .max(4096)
    .refine((s) => !s.split("/").some((x) => !x || x === "." || x === "..")),
  line: z.number().int().positive(),
  quote: z.string().min(1).max(300),
});
const id = z.uuid();
const input = z.discriminatedUnion("action", [
  ...reviewActions,
  z.object({
    action: z.literal("start"),
    project: id,
    pin,
    approved: z.literal(true),
    overview: z.string().trim().min(1).max(16000),
    questions: z.array(question).min(1).max(10),
  }),
  z.object({
    action: z.literal("save"),
    id,
    version: z.number().int().nonnegative(),
    index: z.number().int().nonnegative(),
    answers: z
      .array(
        z
          .object({ text: z.string().max(12000), skipped: z.boolean() })
          .refine((a) => !a.skipped || !a.text.trim()),
      )
      .min(1)
      .max(10),
  }),
  z.object({ action: z.literal("invite"), id, email: z.email().max(254) }),
  z.object({ action: z.literal("accept"), id }),
  z.object({ action: z.literal("read"), id }),
  z.object({ action: z.literal("revoke"), id }),
]);
export function initInterviews(db: DatabaseSync) {
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS interviews(
 id TEXT PRIMARY KEY,project TEXT NOT NULL,fingerprint TEXT NOT NULL,
 snapshot TEXT NOT NULL,recipient TEXT,guest TEXT,expires INTEGER,
 updated INTEGER NOT NULL, UNIQUE(project,fingerprint))`);
  initReviews(db);
}
const select = `SELECT i.*,d.owner,d.body FROM interviews i JOIN drafts d ON d.id=i.project`;
type Row = {
  id: string;
  owner: string;
  body: string;
  snapshot: string;
  recipient: string | null;
  guest: string | null;
  expires: number | null;
};
function view(row: Row, user: string): Interview | undefined {
  const owner = row.owner === user;
  const active = row.expires && row.expires > Date.now();
  if (!owner && (!active || row.guest !== user)) return;
  const project = draft.parse(JSON.parse(row.body));
  const state = JSON.parse(row.snapshot);
  if (JSON.stringify(project.pin) !== JSON.stringify(state.pin)) return;
  return {
    ...state,
    id: row.id,
    name: project.name,
    owner,
    invitation:
      owner && active
        ? { expires: row.expires, accepted: !!row.guest }
        : undefined,
  };
}
export async function listInterviews(): Promise<Summary[]> {
  const { userId } = await auth();
  if (!userId) return [];
  return database((db) => {
    initInterviews(db);
    const rows = db
      .prepare(
        select +
          " WHERE d.owner=? OR (i.guest=? AND i.expires>?) ORDER BY i.updated DESC",
      )
      .all(userId, userId, Date.now()) as unknown as Row[];
    return rows.flatMap((row) => {
      const value = view(row, userId);
      return value
        ? [
            {
              id: value.id,
              name: value.name,
              owner: value.owner,
              sha: value.pin.sha,
              progress: progress(value.answers),
              waiting: !!value.invitation && !value.invitation.accepted,
            },
          ]
        : [];
    });
  });
}
export async function handleInterview(raw: unknown) {
  const { userId } = await auth();
  if (!userId) return 401;
  const parsed = input.safeParse(raw);
  if (!parsed.success) return 400;
  const data = parsed.data;
  // No database lock is held while Groq responds. Recheck access and the answer version before storing.
  let generated: import("./model").ReviewDraft[] | undefined;
  if (data.action === "generate") {
    const before = database((db) => {
      initInterviews(db);
      const row = db
        .prepare(select + " WHERE i.id=?")
        .get(data.id) as unknown as Row | undefined;
      const state = row && view(row, userId);
      return state && withReviews(db, state);
    });
    if (!before) return 403;
    const output = await generate(before, userId, data.version);
    if (typeof output === "number") return output;
    generated = output;
  }
  const account = data.action === "accept" ? await currentUser() : null;
  return database((db) => {
    initInterviews(db);
    db.exec("BEGIN IMMEDIATE");
    try {
      let key: string;
      if (data.action === "start") {
        const project = db
          .prepare("SELECT body FROM drafts WHERE id=? AND owner=?")
          .get(data.project, userId);
        if (
          !project ||
          JSON.stringify(draft.parse(JSON.parse(String(project.body))).pin) !==
            JSON.stringify(data.pin)
        )
          return 403;
        const fingerprint = digest(JSON.stringify(data));
        const snapshot = {
          pin: data.pin,
          questions: data.questions,
          index: 0,
          version: 0,
          answers: data.questions.map(() => ({ text: "", skipped: false })),
        };
        db.prepare(
          "INSERT INTO interviews(id,project,fingerprint,snapshot,updated) VALUES(?,?,?,?,?) ON CONFLICT(project,fingerprint) DO NOTHING",
        ).run(
          randomUUID(),
          data.project,
          fingerprint,
          JSON.stringify(snapshot),
          Date.now(),
        );
        key = String(
          db
            .prepare(
              "SELECT id FROM interviews WHERE project=? AND fingerprint=?",
            )
            .get(data.project, fingerprint)!.id,
        );
      } else key = data.id;
      const row = db.prepare(select + " WHERE i.id=?").get(key) as unknown as
        Row | undefined;
      if (!row) return 403;
      if (data.action === "accept") {
        if (
          !account ||
          account.id !== userId ||
          row.owner === userId ||
          !row.expires ||
          row.expires <= Date.now() ||
          (row.guest && row.guest !== userId) ||
          !account.emailAddresses.some(
            (e) =>
              e.verification?.status === "verified" &&
              address(e.emailAddress) === row.recipient,
          )
        )
          return 403;
        row.guest = userId;
      }
      const state = view(row, userId);
      if (!state) return 403;
      if (data.action === "invite" || data.action === "revoke") {
        if (!state.owner) return 403;
        row.guest = null;
        row.recipient = data.action === "invite" ? address(data.email) : null;
        row.expires =
          data.action === "invite" ? Date.now() + 7 * 86400000 : null;
      }
      if (
        data.action === "generate" ||
        data.action === "edit" ||
        data.action === "approve" ||
        data.action === "publish"
      ) {
        const failure = applyReview(
          db,
          withReviews(db, state),
          userId,
          data,
          generated,
        );
        if (failure) return failure;
      }
      if (data.action === "save") {
        if (data.version !== state.version) return 409;
        if (
          data.index >= state.questions.length ||
          data.answers.length !== state.questions.length
        )
          return 400;
        const snapshot = {
          developerAnswers: data.answers.map((a, i) => {
            const previous = state.answers[i];
            if (a.text === previous.text && a.skipped === previous.skipped)
              return !!state.developerAnswers?.[i];
            invalidate(db, key, i);
            return !state.owner && !!a.text.trim();
          }),
          pin: state.pin,
          questions: state.questions,
          index: data.index,
          answers: data.answers,
          version: state.version + 1,
        };
        row.snapshot = JSON.stringify(snapshot);
        db.prepare("UPDATE interviews SET snapshot=?,updated=? WHERE id=?").run(
          row.snapshot,
          Date.now(),
          key,
        );
      }
      if (["invite", "revoke", "accept"].includes(data.action))
        db.prepare(
          "UPDATE interviews SET recipient=?,guest=?,expires=? WHERE id=?",
        ).run(row.recipient, row.guest, row.expires, key);
      const result = view(row, userId);
      if (!result) return 403;
      const complete = withReviews(db, result);
      db.exec("COMMIT");
      return complete;
    } finally {
      if (db.isTransaction) db.exec("ROLLBACK");
    }
  });
}
