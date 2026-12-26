import "server-only";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import samples from "../../sample.json";
import type { Project } from "../model";

const membership = z.record(z.string(), z.array(z.enum(["orders", "reports"])));
const field = z.string().trim().min(1);
const source = z.object({
  id: field,
  location: field,
  review: z.literal("approved"),
  reviewer: field,
  quote: field,
});
const snapshot = z.object({
  project: z.enum(["orders", "reports"]),
  revision: field,
  backend: z.literal("postgres-pgvector"),
  status: z.literal("grounded"),
  constraints: z
    .array(z.object({ text: field, evidence: z.array(field).min(1) }))
    .min(1),
  sources: z.array(z.unknown()),
  warnings: z.array(field),
  suggested_tests: z.array(field),
  feature_flow: z
    .object({
      revision: field,
      knowledge_revision: field,
      nodes: z.array(z.object({ id: field, knowledge: z.array(field) })),
    })
    .optional(),
});

export type Decision = z.infer<typeof source> & { summary: string };
export type Live = {
  status: "ready";
  userId: string;
  project: Project;
  projects: Project[];
  revision: string;
  notes: Decision[];
  linked: Record<string, string[]>;
  gaps: string[];
  tests: string[];
};
type Access =
  | Live
  | { status: "signed-out" | "denied" | "expired" | "review" | "unavailable" };

function parseSnapshot(
  raw: unknown,
  userId: string,
  project: Project,
  projects: Project[],
  revision: string,
): Access {
  const parsed = snapshot.safeParse(raw);
  if (
    !parsed.success ||
    parsed.data.project !== project ||
    parsed.data.revision !== revision
  )
    return { status: "review" };
  const data = parsed.data;
  const notes = data.constraints.map((rule) => {
    const id = rule.evidence[0];
    const record = data.sources.find(
      (s) => s && typeof s === "object" && "id" in s && s.id === id,
    );
    return { ...source.parse(record), summary: rule.text };
  });
  const linked: Record<string, string[]> = {};
  const graph = data.feature_flow;
  if (project === "orders") {
    if (
      !graph ||
      graph.revision !== samples.orders.revision ||
      graph.knowledge_revision !== revision
    )
      return { status: "review" };
    for (const n of samples.orders.nodes) {
      const node = graph.nodes.find((x) => x.id === n.id);
      if (
        !node ||
        node.knowledge.some((id) => !notes.some((note) => note.id === id))
      )
        return { status: "review" };
      linked[n.id] = node.knowledge;
    }
  } else {
    // Reports has a single CSV feature with project-level guidance.
    for (const n of samples.reports.nodes)
      linked[n.id] = notes.map((d) => d.id);
  }
  return {
    status: "ready",
    userId,
    project,
    projects,
    revision,
    notes,
    linked,
    gaps: data.warnings,
    tests: data.suggested_tests,
  };
}

export function assignedProjects(userId: string) {
  const access = membership.parse(
    JSON.parse(process.env.KTPILOT_WEB_ACCESS ?? "{}"),
  );
  return Object.hasOwn(access, userId) ? access[userId] : [];
}

export async function readWorkspace(requested: unknown): Promise<Access> {
  try {
    const { userId } = await auth();
    if (!userId) return { status: "signed-out" };
    const projects = assignedProjects(userId);
    const project = requested === undefined ? projects[0] : requested;
    if (
      (project !== "orders" && project !== "reports") ||
      !projects.includes(project)
    )
      return { status: "denied" };
    const prefix = "KTPILOT_" + project.toUpperCase();
    const revision = process.env[prefix + "_REVISION"];
    const grant = process.env[prefix + "_GRANT"];
    const base = new URL(
      process.env.KTPILOT_API_URL ?? "http://127.0.0.1:8000",
    );
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
    if (
      !grant ||
      !revision ||
      !/^[0-9a-f]{40}$/.test(revision) ||
      !(base.protocol === "https:" || (local && base.protocol === "http:"))
    )
      return { status: "unavailable" };
    const response = await fetch(base.origin + "/v1/context", {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: "Bearer " + grant,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        project,
        revision,
        task: project === "orders" ? "checkout" : "csv",
      }),
    });
    if (response.status === 403 || response.status === 401)
      return { status: "expired" };
    if (!response.ok) return { status: "unavailable" };
    return parseSnapshot(
      await response.json(),
      userId,
      project,
      projects,
      revision,
    );
  } catch {
    return { status: "unavailable" };
  }
}
