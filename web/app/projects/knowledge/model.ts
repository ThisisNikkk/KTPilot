import type { Fields } from "../interview/model";
import type { Pin } from "../data";
export type Scope = { project: string } | { interview: string };
export type Entry = {
  key: string;
  feature: string;
  question: string;
  fields: Fields;
  original: string;
  pin: Pin;
  path: string;
  line: number;
  quote: string;
  source: string;
  publishedAt: number;
  status: "current" | "historical" | "stale" | "conflict";
};
export type Scenario = { key: string; prompt: string; focus: keyof Fields };
export type Revision = {
  head: string | null;
  unchangedPaths?: string[];
  checkedAt: number;
  status: "matched" | "changed" | "missing";
};
export function needsReview(revision: Revision | undefined, path: string) {
  if (!revision || revision.status === "matched") return false;
  return (
    revision.status !== "changed" ||
    !revision.head ||
    !revision.unchangedPaths?.includes(path)
  );
}
export type Knowledge = {
  projectId?: string;
  revision?: Revision;
  name: string;
  pin: Pin;
  version: string;
  records: Entry[];
};
export const labels = {
  decision: "Decision",
  rationale: "Rationale",
  exceptions: "Exceptions",
  unknowns: "Open questions",
};
export const names = Object.keys(labels) as (keyof Fields)[];
export const statuses = {
  current: "Current",
  stale: "Stale revision",
  historical: "Historical answer",
  conflict: "Possible conflict",
};
export function citation(record: Entry, field: keyof Fields) {
  return {
    key: record.key,
    source: record.source,
    text: record.fields[field],
    field,
  };
}
export type Result = {
  status: "answer" | "unknown" | "conflict" | "stale";
  citations: ReturnType<typeof citation>[];
  partial?: boolean;
};
export function sourceLink(pin: Pin, path: string, line: number, quote = "") {
  const end = line + quote.split("\n").length - 1;
  return (
    "https://github.com/" +
    pin.repo +
    "/blob/" +
    pin.sha +
    "/" +
    path
      .split("/")
      .map((p) =>
        encodeURIComponent(p).replaceAll("(", "%28").replaceAll(")", "%29"),
      )
      .join("/") +
    "#L" +
    line +
    (end > line ? "-L" + end : "")
  );
}
// Indented blocks keep original wording, including embedded Markdown, inert.
function block(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((s) => "    " + s)
    .join("\n");
}
function plain(s: string) {
  return s.replace(/\s+/g, " ").replace(/[\\`*_{}[\]()<>#+!|~-]/g, "\\$&");
}
export function markdown(kb: Knowledge) {
  const lines = [
    "# " + plain(kb.name) + " handover",
    "Repository · " + plain(kb.pin.repo),
    "Saved revision · " + kb.pin.sha,
    "Branch · " + plain(kb.pin.branch),
    kb.revision
      ? "GitHub check · " +
        new Date(kb.revision.checkedAt).toISOString() +
        " · " +
        (kb.revision.status === "matched"
          ? "Matched at check time"
          : "Possibly stale — " + kb.revision.status) +
        " · " +
        (kb.revision.head ?? "Branch absent")
      : "No live GitHub check recorded.",
    "Only current publications are eligible for answers. Check conflicts and earlier revisions with the developer.",
  ];
  if (!kb.records.length) lines.push("No published answers.");
  for (const r of kb.records) {
    lines.push(
      "## " + plain(r.feature) + " · " + statuses[r.status],
      block(r.question),
    );
    for (const name of names)
      lines.push("**" + labels[name] + "**", block(r.fields[name]));
    lines.push(
      "**Original answer**",
      block(r.original),
      "**Source evidence**",
      "[" +
        plain(r.pin.repo + " / " + r.path + " · line " + r.line) +
        "](" +
        r.source +
        ")",
      block(r.quote),
      "Revision · " + r.pin.sha,
      "Publication · " +
        r.key +
        (r.publishedAt ? " · " + new Date(r.publishedAt).toISOString() : ""),
    );
  }
  return lines.join("\n\n") + "\n";
}
