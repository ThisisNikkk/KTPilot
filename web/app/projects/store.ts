import "server-only";
import { auth } from "@clerk/nextjs/server";
import { database } from "./database";
export { database } from "./database";
import { assignedProjects } from "../server/workspace";
import { draft, type Draft, type Pin } from "./data";

export async function loadProjects() {
  const { userId } = await auth();
  if (!userId) return { owner: null, projects: [], drafts: [] };
  return {
    owner: userId,
    projects: assignedProjects(userId),
    drafts: await database(async (db) =>
      (
        await db
          .prepare(
            "SELECT body FROM drafts WHERE owner=? ORDER BY updated DESC",
          )
          .all(userId)
      ).map((row) => draft.parse(JSON.parse(String(row.body)))),
    ),
  };
}

export async function saveDraft(owner: string, input: unknown) {
  const { userId } = await auth();
  if (!userId || userId !== owner) throw Error("Session changed");
  const value = draft
    .pick({ id: true, name: true, description: true })
    .partial({ id: true })
    .parse(input);
  let record: Draft = { ...value, id: value.id ?? crypto.randomUUID() };
  await database(async (db) => {
    if (value.id) {
      const row = await db
        .prepare("SELECT body FROM drafts WHERE id=? AND owner=?")
        .get(value.id, userId);
      if (!row) throw Error("Draft unavailable");
      const previous = draft.parse(JSON.parse(String(row.body)));
      record = { ...previous, ...record };
    }
    const body = JSON.stringify(record);
    if (value.id) {
      const result = await db
        .prepare("UPDATE drafts SET body=?, updated=? WHERE id=? AND owner=?")
        .run(body, Date.now(), value.id, userId);
      if (!result.changes) throw Error("Draft unavailable");
    } else
      await db
        .prepare("INSERT INTO drafts (id,owner,body,updated) VALUES (?,?,?,?)")
        .run(record.id, userId, body, Date.now());
  });
  return record;
}

export async function attachVerifiedPin(
  owner: string,
  id: string,
  selection: Pin,
) {
  await database(async (db) => {
    const update = await db
      .prepare(
        db.postgres
          ? "UPDATE drafts SET body=jsonb_set(body::jsonb,'{pin}',?::text::jsonb)::text,updated=? WHERE id=? AND owner=?"
          : "UPDATE drafts SET body=json_set(body,'$.pin',json(?)), updated=? WHERE id=? AND owner=?",
      )
      .run(JSON.stringify(selection), Date.now(), id, owner);
    if (!update.changes) throw Error("Draft unavailable");
  });
}

// Reserve atomically across sessions and workers sharing the draft database.
export async function reserveAnalysis(owner: string) {
  const id = crypto.randomUUID();
  const reserved = await database(async (db) => {
    if (!db.postgres)
      db.exec(
        "PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS groq_starts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, started INTEGER NOT NULL, active INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS groq_owner ON groq_starts(owner,started)",
      );
    const now = Date.now();
    await db
      .prepare("DELETE FROM groq_starts WHERE started<=?")
      .run(now - 3600000);
    return (
      await db
        .prepare(
          `INSERT INTO groq_starts SELECT ?,?,?,1
 WHERE (SELECT count(*) FROM groq_starts WHERE owner=? AND started>?)<5
 AND NOT EXISTS (SELECT 1 FROM groq_starts WHERE owner=? AND active=1 AND started>?)`,
        )
        .run(id, owner, now, owner, now - 3600000, owner, now - 120000)
    ).changes;
  });
  if (!reserved) return null;
  return () =>
    database(
      async (db) =>
        await db.prepare("UPDATE groq_starts SET active=0 WHERE id=?").run(id),
    );
}

export function saveObservation(
  owner: string,
  id: string,
  pin: Pin,
  branches: { name: string; sha: string }[],
  unchangedPaths?: string[],
) {
  const head = branches.find((b) => b.name === pin.branch)?.sha ?? null;
  const observation = {
    unchangedPaths,
    head,
    checkedAt: Date.now(),
    status:
      head === null ? "missing" : head === pin.sha ? "matched" : "changed",
  };
  return database(async (db) => {
    const serialized = JSON.stringify(pin);
    const result = await db
      .prepare(
        `INSERT INTO revision_checks(project,pin,observation)
 SELECT id,?,? FROM drafts WHERE id=? AND owner=? AND ${db.postgres ? "body::jsonb->'pin'=?::text::jsonb" : "json_extract(body,'$.pin')=?"}
 ON CONFLICT(project) DO UPDATE SET pin=excluded.pin,observation=excluded.observation`,
      )
      .run(serialized, JSON.stringify(observation), id, owner, serialized);
    if (!result.changes) throw Error("Connection changed");
    return observation;
  });
}

export async function deleteDraft(owner: string, id: string) {
  const { userId } = await auth();
  if (!userId || userId !== owner) throw Error("Session changed");
  const project = draft.shape.id.parse(id);
  await database(async (db) => {
    const deleted = await db
      .prepare("DELETE FROM drafts WHERE id=? AND owner=?")
      .run(project, userId);
    if (!deleted.changes) throw Error("Draft unavailable");
  });
}
