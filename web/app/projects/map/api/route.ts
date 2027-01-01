import { z } from "zod";
import { database, loadProjects } from "../../store";
import { loadKnowledge } from "../../knowledge/server";
import { pin } from "../../data";
import { snapshot } from "../storage";
import { sensitive } from "../../analysis";
const text = z.string().max(32000);
const citation = { path: text, line: z.number().int().positive(), quote: text };
const review = z.object({
  overview: text,
  edited: text,
  count: z.number(),
  approved: z.boolean(),
  skipped: z.array(text),
  languages: z.array(text),
  gaps: z.array(text),
  evidence: z.array(z.object({ ...citation, kind: text })),
  ai: z
    .object({
      coverage: z.number(),
      provider: z.literal("Groq").optional(),
      findings: z.array(z.object({ ...citation, claim: text, kind: text })),
    })
    .optional(),
  questions: z
    .array(
      z.object({
        ...citation,
        priority: z.enum(["High", "Medium", "Low"]),
        question: text,
        feature: text,
        reason: text,
      }),
    )
    .max(10)
    .optional(),
});
const save = z.object({
  pin,
  paths: z.array(text).max(120),
  review: review.nullable(),
});
export async function POST(req: Request) {
  const deny = (status: number) =>
    Response.json({ error: "Map unavailable" }, { status });
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return deny(403);
  const body = await req.json().catch(() => null);
  if (!z.uuid().safeParse(body?.id).success) return deny(400);
  const { owner, drafts } = await loadProjects();
  const project = drafts.find((d) => d.id === body.id);
  if (!owner || !project) return deny(403);
  if (!project.pin) return deny(409);
  const { id, pin: current, name } = project;
  if (body.action === "issue" || body.action === "revoke") {
    if (body.confirmed !== true || body.revision !== current.sha)
      return deny(409);
    const token = await (
      await import("../grant")
    ).grant(owner, id, current, body.action === "revoke");
    return token === null
      ? deny(409)
      : Response.json({ token }, { headers: { "Cache-Control": "no-store" } });
  }
  if ("review" in body) {
    const parsed = save.safeParse(body);
    if (
      !parsed.success ||
      JSON.stringify(parsed.data).length > 500000 ||
      sensitive.test(JSON.stringify(parsed.data))
    )
      return deny(422);
    const { paths, pin, review } = parsed.data;
    const state = await snapshot(owner, id, pin, {
      paths,
      review: review ?? undefined,
    });
    return state ? Response.json({ saved: true }) : deny(409);
  }
  const state = await snapshot(owner, id, current);
  if (!state) return deny(409);
  const knowledge = await loadKnowledge({ project: id }, owner);
  if (!knowledge || knowledge.pin.sha !== current.sha) return deny(409);
  const { used, interviews } = await database(async (db) => {
    const quota =
      db.postgres ||
      (await db
        .prepare("SELECT name FROM sqlite_master WHERE name='groq_starts'")
        .get());
    const row =
      quota &&
      (await db
        .prepare(
          "SELECT count(*) AS total FROM groq_starts WHERE owner=? AND started>?",
        )
        .get(owner, Date.now() - 3600000));
    const interviews = [];
    for (const item of await db
      .prepare(
        "SELECT id,snapshot FROM interviews WHERE project=? ORDER BY updated DESC",
      )
      .all(id)) {
      const data = JSON.parse(String(item.snapshot));
      if (JSON.stringify(data.pin) !== JSON.stringify(current)) continue;
      const reviews = await db
        .prepare("SELECT body FROM kt_reviews WHERE interview=?")
        .all(item.id);
      interviews.push({
        id: item.id,
        total: data.questions.length,
        answered: data.answers.filter((a: { text: string }) => a.text.trim())
          .length,
        questions: data.questions,
        pending: reviews.filter(
          (r) => JSON.parse(String(r.body)).status !== "published",
        ).length,
      });
    }
    return { used: Number(row?.total ?? 0), interviews };
  });
  return Response.json(
    { ...state, id, name, pin: current, used, interviews, knowledge },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
