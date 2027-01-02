export type Unit = {
  path: string;
  unresolved?: number;
  hash: string;
  title: string;
  kind: string;
  line: number;
  code: string;
  symbols: string[];
  external: string[];
  operations: { line: number; text: string }[];
  guardedRanges?: {
    start: number;
    end: number;
    outerGuards: string[];
    observation?: string;
  }[];
};
export type Edge = {
  from: string;
  to: string;
  line: number;
  kind: string;
  quote: string;
};
export type Graph = {
  format?: number;
  nodes: Unit[];
  edges: Edge[];
  skipped: number;
  unresolved: number;
};
// Apply the same display rules to maps saved before route groups were normalized.
export function labelUnit<T extends Pick<Unit, "kind" | "title" | "path">>(
  unit: T,
): T {
  const { path, kind } = unit;
  if (kind === "Page" && /^(src\/)?app\//.test(path)) {
    const parts = path
      .replace(/^(src\/)?app\//, "")
      .split("/")
      .slice(0, -1);
    return {
      ...unit,
      title:
        "/" +
        parts
          .filter((p) => !/^\([^)]+\)$/.test(p) && !p.startsWith("@"))
          .join("/"),
    };
  }
  if (kind === "Module" && /(^|\/)components\/.*\.[jt]sx$/.test(path))
    return { ...unit, kind: "Component" };
  return unit;
}
export function impact(g: Graph, path: string, down = false) {
  const seen = new Set([path]);
  for (const p of seen)
    for (const e of g.edges)
      if ((down ? e.from : e.to) === p) seen.add(down ? e.to : e.from);
  return [...seen].slice(1);
}
export function delta(old: Graph, next: Graph) {
  const hashes = new Map(old.nodes.map((n) => [n.path, n.hash]));
  const changed = next.nodes
    .filter((n) => hashes.get(n.path) !== n.hash)
    .map((n) => n.path);
  changed.push(
    ...old.nodes
      .filter((n) => !next.nodes.some((m) => m.path === n.path))
      .map((n) => n.path),
  );
  return {
    changed,
    affected: [
      ...new Set(
        changed.flatMap((p) => [p, ...impact(old, p), ...impact(next, p)]),
      ),
    ],
  };
}
type Candidate = {
  path: string;
  question: string;
  status: string;
  feature: string;
  fields: Record<string, string>;
};
const words = (s: string) => [
  ...new Set(s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []),
];
export function rank<T extends Candidate>(
  records: T[],
  query: string,
  g?: Graph,
) {
  const tokens = words(query);
  const related = new Set<string>();
  for (const node of g?.nodes ?? []) {
    const terms = words([node.path, ...node.symbols].join(" "));
    if (tokens.some((t) => t.length > 2 && terms.includes(t))) {
      related.add(node.path);
      for (const p of [
        ...impact(g!, node.path),
        ...impact(g!, node.path, true),
      ])
        related.add(p);
    }
  }
  const score = (r: T) =>
    tokens.filter((t) =>
      [r.path, r.question, r.feature, ...Object.values(r.fields)]
        .join(" ")
        .toLowerCase()
        .includes(t),
    ).length *
      4 +
    Number(related.has(r.path)) * 2 +
    (g ? Math.min(1, impact(g, r.path).length / 10) : 0);
  return records
    .filter((r) => r.status === "current")
    .map((r) => ({ r, score: score(r) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.r);
}
export function feedback(reply: string, decision: string) {
  const used = words(reply);
  return words(decision)
    .filter(
      (t) =>
        t.length > 4 &&
        !used.includes(t) &&
        !["their", "before", "after", "should", "there", "about"].includes(t),
    )
    .slice(0, 4);
}
export function prioritize<
  T extends { priority: string; reason: string; path: string },
>(questions: T[], graph: Graph) {
  const levels = ["High", "Medium", "Low"];
  return questions
    .map((q) => {
      const count = impact(graph, q.path).length;
      return {
        ...q,
        priority:
          count >= 2
            ? "High"
            : count && q.priority === "Low"
              ? "Medium"
              : q.priority,
        reason: count
          ? (q.reason + " · " + count + " potential dependent files.").slice(
              0,
              1200,
            )
          : q.reason,
      };
    })
    .sort((a, b) => levels.indexOf(a.priority) - levels.indexOf(b.priority));
}
