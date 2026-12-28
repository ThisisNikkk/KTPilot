import { handleInterview } from "../server";
export async function POST(req: Request) {
  const error = (status: number) =>
    Response.json({ error: "Interview unavailable" }, { status });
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
    const result = await handleInterview(await req.json().catch(() => null));
    if (typeof result === "number") return error(result);
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return error(503);
  }
}
