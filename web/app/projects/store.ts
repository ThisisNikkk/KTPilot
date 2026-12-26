import "server-only";
import { auth } from "@clerk/nextjs/server";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { assignedProjects } from "../server/workspace";
import { draft } from "./data";

const databasePath = () =>
  process.env.KTPILOT_DRAFT_DB ||
  resolve(process.cwd(), "private", "projects.sqlite");
function database<T>(run: (db: DatabaseSync) => T) {
  const path = databasePath();
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL)",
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
  const value = draft.partial({ id: true }).parse(input);
  const record = { ...value, id: value.id ?? crypto.randomUUID() };
  database((db) => {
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
