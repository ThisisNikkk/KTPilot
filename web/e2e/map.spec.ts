import { test, expect } from "@playwright/test";
test("connected project map traces impact, filters priorities and links evidence", async ({
  page,
}) => {
  const unit = (path: string, title: string) => ({
    path,
    title,
    line: 1,
    code: "export function " + title + "() {}",
    symbols: [title],
    kind: "Component",
    hash: title,
    external: [],
    operations: [],
  });
  const project = "00000000-0000-4000-8000-000000000001";
  let statuses = ["current", "conflict", "historical", "stale"];
  await page.addInitScript(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => { value = text; },
        readText: async () => value,
      },
    });
  });
  const pin = { repo: "demo/shop", sha: "a".repeat(40), branch: "main" };
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({
      json: {
        id: project,
        name: "Shop",
        pin,
        used: 2,
        interviews: [],
        review: {
          questions: [
            {
              path: "Cost.ts",
              priority: "High",
              question: "Who approves discounts?",
              reason: "Unknown",
              line: 1,
            },
          ],
        },
        knowledge: {
          records: statuses.map(
            (status) => ({
              key: status,
              status,
              pin,
              path: "Cost.ts",
              source: "approved-source",
              fields: {
                decision: status + " policy",
                rationale: "Avoid drift",
                exceptions: "Trials",
                unknowns: "Renewals",
              },
            }),
          ),
        },
        graph: {
          nodes: [
            {
              ...unit("Cart.ts", "Cart"),
              code: "export function Cart({\n  delay = 0,\n  visible = false,",
              external: ["react"],
            },
            unit("Cost.ts", "Cost"),
            ...Array.from({ length: 9 }, (_, i) => unit("sub" + i, "Child")),
          ],
          edges: [
            ...Array.from({ length: 9 }, (_, i) => ({
              from: "Cart.ts",
              to: "sub" + i,
              kind: "imports",
              line: 1,
              quote: "import",
            })),
            {
              from: "Cart.ts",
              to: "Cost.ts",
              kind: "calls",
              line: 1,
              quote: "cost()",
            },
          ],
          skipped: 0,
          unresolved: 0,
        },
      },
    }),
  );
  await page.goto("/projects/map?id=" + project);
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const nav = page.getByRole("navigation", { name: "Project views" });
  await expect(nav).toBeVisible();
  await expect.soft(page.getByText("80%", { exact: true })).toBeVisible();
  await expect.soft(page.getByText("Version 1")).toHaveCount(0);
  await expect.soft(nav.getByRole("link", { name: "Handover" })).toHaveAttribute("href", "/projects/knowledge?project=" + project);
  await expect.soft(nav.getByRole("link", { name: "Questions" })).toHaveAttribute("href", "/projects?review=" + project);
  await expect(btn("Cart.ts")).toBeInViewport({ ratio: 0.95 });
  await page.goto("/projects/map?id=" + project + "&file=Cost.ts");
  await page.reload();
  await expect(btn("Cost.ts")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/projects/map?id=" + project);
  await page.reload();
  await expect(btn("Cart.ts")).toBeInViewport({ ratio: 0.95 });
  await expect(btn("Cost.ts")).toBeVisible();
  const copy = async () => {
    await page.getByRole("button", { name: "Copy context" }).click();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const cart = await copy();
  expect(cart).toContain("# Cart");
  for (const text of [
    "delay = 0",
    "visible = false",
    "## Configuration",
    "react",
    "No current approved",
    "## Suggested checks",
    pin.sha,
    "Cart.ts#L1",
  ])
    expect(cart).toContain(text);
  expect(cart).not.toContain("current policy");
  await btn("Cost.ts").click();
  const cost = await copy();
  for (const text of [
    "Cart.ts",
    "calls",
    "current policy",
    "Avoid drift",
    "Trials",
    "Renewals",
    "approved-source",
    "Who approves discounts?",
    "conflict",
  ])
    expect(cost).toContain(text);
  expect(cost).not.toMatch(/(conflict|historical|stale) policy/);
  statuses = [];
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  await page.goto("/projects/map?id=" + project + "&file=Cost.ts&version=1");
  await expect(btn("Cost.ts")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Try version 2" }).click();
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  await expect(btn("Cost.ts")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Used by 1 file")).toBeVisible();
  await page.goto("/projects/map?id=" + project + "&file=Cost.ts&version=1");
  await expect(btn("Cost.ts")).toHaveAttribute("aria-pressed", "true");
  await btn("Handover").click();
  await expect(page.getByText(/No approved publication/)).toBeVisible();
  await btn("Impact").click();
  await expect(page.getByRole("complementary")).toContainText("Cart.ts");
  await btn("Questions").click();
  await expect(
    page.getByText("Who approves discounts?", { exact: true }),
  ).toBeVisible();
  await btn("List").click();
  await page.getByLabel("Search map").fill("Cost");
  await expect(btn("Cart.ts")).toHaveCount(0);
  await expect(btn("Cost.ts")).toBeVisible();
  await page.setViewportSize({ width: 360, height: 780 });
  await btn("Overview").click();
  await expect(
    page.getByRole("complementary").getByRole("link", { name: /Cost.ts:1/ }),
  ).toHaveAttribute("href", /Cost.ts#L1/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Try version 2" }).click();
  await expect(btn("Cost.ts")).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(new RegExp(project));
  await btn("Overview").click();
  await expect(
    page.getByRole("complementary").getByRole("link", { name: /Cost.ts:1/ }),
  ).toHaveAttribute("href", /Cost.ts#L1/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
