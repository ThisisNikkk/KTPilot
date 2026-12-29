import { z } from "zod";
import { resolveGrant } from "../grant";
import { snapshot } from "../storage";
import { rank, impact } from "../model";
import { loadKnowledge } from "../../knowledge/server";
const tool = {
  name: "get_task_context",
  description: "Read published KT for one project and pinned revision",
  inputSchema: {
    type: "object",
    properties: {
      project: { type: "string" },
      revision: { type: "string" },
      task: { type: "string" },
    },
    required: ["project", "revision", "task"],
  },
  annotations: { readOnlyHint: true },
};
export async function POST(req: Request) {
  const deny = () => new Response(null, { status: 403 });
  const origin = req.headers.get("origin");
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (
    (origin && origin !== new URL(req.url).origin) ||
    !token ||
    !(await resolveGrant(token))
  )
    return deny();
  const msg = await req.json().catch(() => null);
  const reply = (result: unknown, error?: unknown) =>
    Response.json(
      {
        jsonrpc: "2.0",
        id: msg?.id ?? null,
        ...(error ? { error } : { result }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  if (msg?.jsonrpc !== "2.0")
    return reply(null, { code: -32600, message: "Invalid request" });
  if (msg.method === "initialize")
    return reply({
      protocolVersion: "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "KTPilot", version: "1.0.0" },
    });
  if (msg.method === "notifications/initialized")
    return new Response(null, { status: 202 });
  if (msg.method === "tools/list") return reply({ tools: [tool] });
  if (msg.method !== "tools/call" || msg.params?.name !== tool.name)
    return reply(null, { code: -32601, message: "Unknown method or tool" });
  const args = z
    .object({
      project: z.uuid(),
      revision: z.string().regex(/^[a-f0-9]{40}$/),
      task: z.string().trim().min(1).max(2000),
    })
    .safeParse(msg.params.arguments);
  if (!args.success)
    return reply(null, { code: -32602, message: "Invalid arguments" });
  const { project, revision, task } = args.data;
  const owner = await resolveGrant(token, project, revision);
  if (!owner) return deny();
  const kb = await loadKnowledge({ project }, owner);
  if (!kb || kb.pin.sha !== revision) return deny();
  const graph = (await snapshot(owner, project, kb.pin))?.graph;
  const records = rank(kb.records, task, graph)
    .slice(0, 5)
    .map(({ path, line, source, fields, question }) => ({
      path,
      line,
      source,
      fields,
      question,
      potentialDependents: graph ? impact(graph, path) : [],
    }));
  if (!(await resolveGrant(token, project, revision))) return deny();
  return reply({
    content: [
      {
        type: "text",
        text: JSON.stringify({
          revision,
          branchCheck: kb.revision ?? "unchecked",
          excluded: kb.records
            .filter((r) => r.status !== "current")
            .map((r) => r.status),
          records,
        }),
      },
    ],
  });
}
