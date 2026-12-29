import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { database, hosted } from "../database";
type Grant = {
  expires: number;
  token?: string;
  refresh?: string;
  accessUntil?: number;
  pending?: {
    state: string;
    verifier: string;
    id: string;
    choose?: boolean;
    handover?: boolean;
    map?: { file?: string; legacy: boolean; rebuild: boolean };
  };
};
const local = new Map<string, Grant>();
const digest = (session: string) =>
  createHash("sha256").update(session).digest("hex");
function secret() {
  const key = process.env.KTPILOT_GRANT_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key))
    throw Error("Configure the GitHub grant encryption key");
  return Buffer.from(key, "hex");
}
export async function saveGrant(session: string, grant: Grant) {
  if (!hosted() && !process.env.KTPILOT_GRANT_KEY) {
    local.set(session, grant);
    return;
  }
  const key = digest(session);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  cipher.setAAD(Buffer.from(key));
  const body = Buffer.concat([
    iv,
    cipher.update(JSON.stringify(grant)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
  await database(async (db) => {
    await db
      .prepare("DELETE FROM github_grants WHERE expires<=?")
      .run(Date.now());
    await db
      .prepare(
        "INSERT INTO github_grants(key,body,expires) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET body=excluded.body,expires=excluded.expires",
      )
      .run(key, body, grant.expires);
  });
}
export async function readGrant(session: string): Promise<Grant | undefined> {
  if (!hosted() && !process.env.KTPILOT_GRANT_KEY) {
    for (const [k, g] of local) if (g.expires <= Date.now()) local.delete(k);
    return local.get(session);
  }
  const key = digest(session);
  const row = await database((db) =>
    db
      .prepare("SELECT body FROM github_grants WHERE key=? AND expires>?")
      .get(key, Date.now()),
  );
  if (!row) return;
  const bytes = Buffer.from(String(row.body), "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    secret(),
    bytes.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(key));
  cipher.setAuthTag(bytes.subarray(-16));
  const grant: Grant = JSON.parse(
    Buffer.concat([
      cipher.update(bytes.subarray(12, -16)),
      cipher.final(),
    ]).toString(),
  );
  return grant.expires > Date.now() ? grant : undefined;
}
export async function clearGrant(session: string) {
  if (!hosted() && !process.env.KTPILOT_GRANT_KEY) {
    local.delete(session);
    return;
  }
  await database((db) =>
    db.prepare("DELETE FROM github_grants WHERE key=?").run(digest(session)),
  );
}
