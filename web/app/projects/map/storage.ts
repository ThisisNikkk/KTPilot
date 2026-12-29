import "server-only";
import { database } from "../database";
import { draft, type Pin } from "../data";
import type { Graph } from "./model";
import type { Review } from "../analysis";
type State = {
  graph?: Graph;
  previous?: Graph;
  previousSha?: string;
  review?: Review;
  paths?: string[];
};
export function snapshot(
  owner: string,
  id: string,
  pin: Pin,
  patch?: Partial<State>,
) {
  return database(async (db) => {
    const row = await db
      .prepare("SELECT body FROM drafts WHERE owner=? AND id=?")
      .get(owner, id);
    const saved = row && draft.parse(JSON.parse(String(row.body))).pin;
    if (
      !saved ||
      saved.sha !== pin.sha ||
      saved.repo !== pin.repo ||
      saved.branch !== pin.branch
    )
      return null;
    if (!db.postgres)
      db.exec(
        "CREATE TABLE IF NOT EXISTS project_maps(project TEXT PRIMARY KEY,body TEXT NOT NULL)",
      );
    const record = await db
      .prepare("SELECT body FROM project_maps WHERE project=?")
      .get(id);
    const last = record
      ? (JSON.parse(String(record.body)) as State & { pin: Pin })
      : undefined;
    const state: State =
      last?.pin.repo !== pin.repo || last.pin.branch !== pin.branch
        ? {}
        : last.pin.sha === pin.sha
          ? last
          : { previous: last.graph, previousSha: last.pin.sha };
    if (patch) {
      Object.assign(state, patch);
      const body = JSON.stringify({ ...state, pin: saved });
      if (Buffer.byteLength(body) > 3000000)
        throw Error("Map exceeds storage limit");
      await db
        .prepare(
          "INSERT INTO project_maps(project,body) VALUES(?,?) ON CONFLICT(project) DO UPDATE SET body=excluded.body",
        )
        .run(id, body);
    }
    return state;
  });
}
