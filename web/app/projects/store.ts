import "server-only";
import { auth } from "@clerk/nextjs/server";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { assignedProjects } from "../server/workspace";
import { draft, type Draft, type Pin } from "./data";

const databasePath = () =>
  process.env.KTPILOT_DRAFT_DB ||
  resolve(process.cwd(), "private", "projects.sqlite");
export function database<T>(run: (db: DatabaseSync) => T) {
  const path = databasePath();
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL)",
    );
    db.exec(
      "CREATE TABLE IF NOT EXISTS revision_checks (project TEXT PRIMARY KEY, pin TEXT NOT NULL, observation TEXT NOT NULL)",
    );
    return run(db);
  } finally {
    db.close();
  }
}

export async function loadProjects() {
  const { userId } = await auth();
  if (!userId) return { owner: null, projects: [], drafts: [] };
  return {
    owner: userId,
    projects: assignedProjects(userId),
    drafts: !existsSync(/* turbopackIgnore: true */ databasePath())
      ? []
      : database((db) =>
          db
            .prepare(
              "SELECT body FROM drafts WHERE owner=? ORDER BY updated DESC",
            )
            .all(userId)
            .map((row) => draft.parse(JSON.parse(String(row.body)))),
        ),
  };
}

export async function saveDraft(owner: string, input: unknown) {
  const { userId } = await auth();
  if (!userId || userId !== owner) throw Error("Session changed");
  const value = draft.omit({ pin: true }).partial({ id: true }).parse(input);
  const record: Draft = { ...value, id: value.id ?? crypto.randomUUID() };
  database((db) => {
    if (value.id) {
      const row = db
        .prepare("SELECT body FROM drafts WHERE id=? AND owner=?")
        .get(value.id, userId);
      if (!row) throw Error("Draft unavailable");
      const previous = draft.parse(JSON.parse(String(row.body)));
      if (previous.pin) record.pin = previous.pin;
    }
    const body = JSON.stringify(record);
    if (value.id) {
      const result = db
        .prepare("UPDATE drafts SET body=?, updated=? WHERE id=? AND owner=?")
        .run(body, Date.now(), value.id, userId);
      if (!result.changes) throw Error("Draft unavailable");
    } else
      db.prepare(
        "INSERT INTO drafts (id,owner,body,updated) VALUES (?,?,?,?)",
      ).run(record.id, userId, body, Date.now());
  });
  return record;
}

export function attachVerifiedPin(owner: string, id: string, selection: Pin) {
  database((db) => {
    const update = db
      .prepare(
        "UPDATE drafts SET body=json_set(body,'$.pin',json(?)), updated=? WHERE id=? AND owner=?",
      )
      .run(JSON.stringify(selection), Date.now(), id, owner);
    if (!update.changes) throw Error("Draft unavailable");
  });
}

// Reserve atomically across sessions and workers sharing the draft database.
export function reserveAnalysis(owner: string) {
  const id = crypto.randomUUID();
  const reserved = database((db) => {
    db.exec(
      "PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS groq_starts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, started INTEGER NOT NULL, active INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS groq_owner ON groq_starts(owner,started)",
    );
    const now = Date.now();
    db.prepare("DELETE FROM groq_starts WHERE started<=?").run(now - 3600000);
    return db
      .prepare(
        `INSERT INTO groq_starts SELECT ?,?,?,1
 WHERE (SELECT count(*) FROM groq_starts WHERE owner=? AND started>?)<5
 AND NOT EXISTS (SELECT 1 FROM groq_starts WHERE owner=? AND active=1 AND started>?)`,
      )
      .run(id, owner, now, owner, now - 3600000, owner, now - 120000).changes;
  });
  if (!reserved) return null;
  return () =>
    database((db) =>
      db.prepare("UPDATE groq_starts SET active=0 WHERE id=?").run(id),
    );
}

export function saveObservation(
  owner: string,
  id: string,
  pin: Pin,
  branches: { name: string; sha: string }[],
) {
  const head = branches.find((b) => b.name === pin.branch)?.sha ?? null;
  const observation = {
    head,
    checkedAt: Date.now(),
    status:
      head === null ? "missing" : head === pin.sha ? "matched" : "changed",
  };
  return database((db) => {
    const serialized = JSON.stringify(pin);
    const result = db
      .prepare(
        `INSERT INTO revision_checks(project,pin,observation)
 SELECT id,?,? FROM drafts WHERE id=? AND owner=? AND json_extract(body,'$.pin')=?
 ON CONFLICT(project) DO UPDATE SET pin=excluded.pin,observation=excluded.observation`,
      )
      .run(serialized, JSON.stringify(observation), id, owner, serialized);
    if (!result.changes) throw Error("Connection changed");
    return observation;
  });
}
