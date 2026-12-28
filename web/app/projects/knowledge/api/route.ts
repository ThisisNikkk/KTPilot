import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { ask, loadKnowledge } from "../server";
import { markdown } from "../model";
const scope = z.union([
  z.object({ project: z.uuid(), interview: z.never().optional() }),
  z.object({ interview: z.uuid(), project: z.never().optional() }),
]);
const request = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("practice"),
      confirmed: z.literal(true),
      version: z.string().length(64),
    })
    .strict()
    .extend({ project: z.uuid().optional(), interview: z.uuid().optional() }),
  z.object({
    action: z.enum(["read", "export"]),
    version: z.string().length(64).optional(),
  }),
  z.object({
    action: z.literal("ask"),
    question: z.string().trim().min(1).max(800),
    confirmed: z.literal(true),
    version: z.string().length(64),
  }),
]);
export async function POST(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const error = (status: number) =>
    Response.json({ error: "Knowledge unavailable" }, { status, headers });
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    return error(401);
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return error(403);
  try {
    const { userId } = await auth();
    if (!userId) return error(401);
    const raw = await req.json().catch(() => null);
    const target = scope.safeParse(raw),
      input = request.safeParse(raw);
    if (!target.success || !input.success) return error(400);
    const kb = await loadKnowledge(target.data, userId);
    if (!kb) return error(403);
    const data = input.data;
    if (data.version && data.version !== kb.version) return error(409);
    if (data.action === "ask" || data.action === "practice") {
      const result = await ask(
        kb,
        data.action === "ask" ? data.question : "",
        userId,
        data.action === "practice",
      );
      if (typeof result === "number") return error(result);
      const latest = await loadKnowledge(target.data, userId);
      if (!latest) return error(403);
      if (latest.version !== kb.version) return error(409);
      return Response.json(result, { headers });
    }
    if (data.action === "export")
      return new Response(markdown(kb), {
        headers: {
          ...headers,
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": 'attachment; filename="ktpilot-handover.md"',
          "X-Content-Type-Options": "nosniff",
        },
      });
    return Response.json(kb, { headers });
  } catch {
    return error(503);
  }
}
