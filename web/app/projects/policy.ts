import { z } from "zod";
export const tree = z.object({
  truncated: z.literal(false),
  tree: z.array(
    z.object({
      path: z.string(),
      mode: z.string(),
      type: z.string(),
      size: z.number().optional(),
    }),
  ),
});
type Entry = z.infer<typeof tree>["tree"][number];
export function classify({ path, mode, size, type }: Entry) {
  const name = path.split("/").pop()!;
  if (
    type !== "blob" ||
    !["100644", "100755"].includes(mode) ||
    path.split("/").some((s) => !s || s === "..") ||
    /[\x00-\x1f\\]/.test(path)
  )
    return "Unsafe path or link";
  if (
    /(^|\/)(\.|node_modules\/|vendor\/|target\/|coverage\/|dist\/|build\/|out\/|__pycache__\/)|(\.min\.|\.generated\.|\.bundle\.|package-lock\.|\.lock$)/i.test(
      path,
    )
  )
    return "Hidden or generated";
  if (
    /secret|credential|password|token|private[-_.]?key|api[-_.]?key|(^|\/)env[./]/i.test(
      path,
    )
  )
    return "Potential secret";
  if (!size || size > 512000) return "Empty or over 500 KB";
  if (
    /^(package\.json|requirements\.txt|pom\.xml|pyproject\.toml|build\.gradle)$/i.test(
      name,
    )
  )
    return "Dependencies";
  if (/\.(md|txt)$/i.test(name)) return "Documentation";
  if (/\.(py|js|jsx|ts|tsx|java|mjs|cjs)$/i.test(name))
    return /(^|\/)(__tests__|tests?)[/.]|[._]test[. ]|\.spec\.|^test_/i.test(
      path,
    )
      ? "Tests"
      : "Source";
  if (/\.(json|css|html|sql|yml|yaml)$/i.test(name)) return "Supporting file";
  return "Unsupported format";
}
export const allowed = [
  "Dependencies",
  "Documentation",
  "Source",
  "Tests",
  "Supporting file",
];
