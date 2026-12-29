import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import postgres from "postgres";

type Value = string | number | null;
type Row = Record<string, Value>;
type Result<T> = T | Promise<T>;
export type Database = {
  postgres: boolean;
  exec(sql: string): void;
  prepare(sql: string): {
    get(...args: Value[]): Result<Row | undefined>;
    all(...args: Value[]): Result<Row[]>;
    run(...args: Value[]): Result<{ changes: number | bigint }>;
  };
};
type Operation<T> = (db: Database) => Result<T>;
let client: ReturnType<typeof postgres> | undefined;
let queue = Promise.resolve();
export const hosted = () =>
  !!process.env.KTPILOT_WEB_DATABASE_URL || process.env.VERCEL === "1";

export async function database<T>(run: Operation<T>): Promise<T> {
  if (!hosted()) {
    // Never yield a second SQLite writer while the first transaction awaits.
    const next = queue.then(() => local(run));
    queue = next.then(
      () => {},
      () => {},
    );
    return next;
  }
  const url = process.env.KTPILOT_WEB_DATABASE_URL;
  if (!url) throw Error("Hosted storage is not configured");
  const target = new URL(url);
  if (process.env.VITEST && target.hostname !== "127.0.0.1")
    throw Error("Tests require a disposable loopback database");
  const loopback = target.hostname === "127.0.0.1" && !process.env.VERCEL;
  if (
    !loopback &&
    (target.search || !target.hostname.endsWith(".pooler.supabase.com"))
  )
    throw Error("Expected a Supabase pooler URL without query options");
  client ??= postgres(url, {
    prepare: false,
    ssl: loopback
      ? false
      : {
          rejectUnauthorized: true,
          ca: process.env.KTPILOT_WEB_CA?.replaceAll("\\n", "\n"),
        },
    max: 2,
    idle_timeout: 5,
    connect_timeout: 8,
  });
  const rollback = new Error("Transaction declined");
  let result: T;
  try {
    await client.begin(async (tx) => {
      await tx.unsafe("SET LOCAL search_path = pg_catalog, kt_web");
      // Match SQLite's single writer. Only short data operations run inside this lock.
      await tx.unsafe("SELECT pg_advisory_xact_lock(724261185)");
      result = await run({
        postgres: true,
        exec() {
          throw Error("Run hosted schema migrations separately");
        },
        prepare(sql) {
          let n = 0;
          const query = sql.replaceAll("?", () => "$" + ++n);
          const execute = async (args: Value[]) =>
            await tx.unsafe<Row[]>(query, args);
          return {
            get: async (...args) => (await execute(args))[0],
            all: (...args) => execute(args),
            run: async (...args) => ({ changes: (await execute(args)).count }),
          };
        },
      });
      if (typeof result === "number" && result >= 400) throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
  return result!;
}
async function local<T>(run: Operation<T>): Promise<T> {
  const path =
    process.env.KTPILOT_DRAFT_DB ||
    resolve(process.cwd(), "private", "projects.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS github_grants (key TEXT PRIMARY KEY, body TEXT NOT NULL, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, owner TEXT NOT NULL, body TEXT NOT NULL, updated INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS revision_checks (project TEXT PRIMARY KEY, pin TEXT NOT NULL, observation TEXT NOT NULL);
 BEGIN IMMEDIATE`);
    const result = await run({
      postgres: false,
      exec: (sql) => db.exec(sql),
      prepare: (sql) => db.prepare(sql) as ReturnType<Database["prepare"]>,
    });
    if (typeof result !== "number" || result < 400) db.exec("COMMIT");
    return result;
  } finally {
    db.close();
  }
}
