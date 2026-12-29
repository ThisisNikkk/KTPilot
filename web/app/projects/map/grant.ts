import "server-only";
import { randomBytes, createHash } from "node:crypto";
import { database, type Database } from "../database";
import { draft, type Pin } from "../data";
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function init(db: Database) {
  if (!db.postgres)
    db.exec(
      "CREATE TABLE IF NOT EXISTS project_grants(project TEXT PRIMARY KEY,digest TEXT NOT NULL,sha TEXT NOT NULL,expires INTEGER NOT NULL)",
    );
}
export function grant(owner: string, id: string, pin: Pin, revoke: boolean) {
  return database(async (db) => {
    const row = await db
      .prepare("SELECT body FROM drafts WHERE id=? AND owner=?")
      .get(id, owner);
    const current = row && draft.parse(JSON.parse(String(row.body))).pin;
    if (
      !current ||
      current.sha !== pin.sha ||
      current.repo !== pin.repo ||
      current.branch !== pin.branch
    )
      return null;
    init(db);
    const token = randomBytes(32).toString("hex");
    await db
      .prepare(
        "INSERT INTO project_grants(project,digest,sha,expires) VALUES(?,?,?,?) ON CONFLICT(project) DO UPDATE SET digest=excluded.digest,sha=excluded.sha,expires=excluded.expires",
      )
      .run(id, digest(token), pin.sha, revoke ? 0 : Date.now() + 1800000);
    return revoke ? "" : token;
  });
}
export function resolveGrant(token: string, id?: string, sha?: string) {
  return database(async (db) => {
    if (!/^[0-9a-f]{64}$/.test(token)) return null;
    init(db);
    const row = await db
      .prepare(
        "SELECT d.id,d.owner,d.body,g.sha FROM project_grants g JOIN drafts d ON g.project=d.id WHERE g.digest=? AND g.expires>?",
      )
      .get(digest(token), Date.now());
    if (
      !row ||
      (id !== undefined && row.id !== id) ||
      (sha !== undefined && row.sha !== sha) ||
      draft.parse(JSON.parse(String(row.body))).pin?.sha !== row.sha
    )
      return null;
    return String(row.owner);
  });
}
