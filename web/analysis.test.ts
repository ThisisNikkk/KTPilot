import { test, expect } from "vitest";
import { summarize } from "./app/projects/analysis";
test("extracts grounded signals and withholds sensitive and binary inputs", () => {
  const report = summarize([
    { path: "src/app.ts", text: "// example\nexport function sendOrder() {}" },
    { path: "package.json", text: '{"dependencies":{"react":"19"}}' },
    { path: "src/leak.py", text: 'password = "fictional-value"' },
    { path: "a.txt", text: "bad\0bytes" },
    { path: "worker.py", text: "def checkout(): pass" },
    { path: "Main.java", text: "public class Main {}" },
  ]);
  expect(report.evidence).toContainEqual(
    expect.objectContaining({
      path: "src/app.ts",
      line: 2,
      quote: "export function sendOrder() {}",
    }),
  );
  expect(report.skipped).toHaveLength(2);
  expect(JSON.stringify(report)).not.toContain("fictional-value");
  for (const name of [
    "TypeScript",
    "Python",
    "Java",
    "react",
    "sendOrder",
    "checkout",
    "Main",
  ])
    expect(report.overview).toContain(name);
});
test("portfolio review prioritizes supported features and ignores crawler instructions", () => {
  const result = summarize([
    { path: "public/robots.txt", text: "User-agent: *" },
    {
      path: "package.json",
      text: JSON.stringify({ dependencies: { next: "15", react: "19" } }),
    },
    {
      path: "src/app/blog/page.tsx",
      text: "import Card from './card';\nexport default function BlogPage() {}",
    },
    {
      path: "src/components/project-card.tsx",
      text: "export function ProjectCard() {}",
    },
    {
      path: "src/app/page.tsx",
      text: "export default function Home() {return <h2>My projects</h2>}",
    },
  ]);
  expect(result.overview).toContain("Next.js");
  expect(result.overview).toContain("/blog");
  expect(result.overview).toContain("My projects");
  expect(result.overview).not.toContain("User-agent");
  expect(result.overview).not.toContain("react, Card");
});
test("an AI draft preserves the exact approved overview without inheriting approval", async () => {
  const { aiDraft } = await import("./app/projects/analysis");
  const original = {
    ...summarize([{ path: "index.ts", text: "export function start(){}" }]),
    edited: "Reviewed wording",
    approved: true,
  };
  const next = aiDraft(
    original,
    {
      coverage: 1,
      findings: [
        {
          claim: "Starts",
          kind: "Observed",
          line: 1,
          quote: "export function start(){}",
          path: "index.ts",
        },
      ],
    },
    [],
  );
  expect(next.previous).toEqual(original);
  expect(next.approved).toBe(false);
  expect(next.edited).toBe("Starts [1]");
});
