import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("sample published workspace filters, cites a pinned answer, admits unknowns and downloads Markdown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/projects");
  await page
    .getByRole("link", { name: "Explore published sample" })
    .click({ timeout: 5000 });
  await expect(
    page.getByRole("heading", { name: "Published knowledge" }),
  ).toBeVisible();
  await page.getByLabel("Search publications").fill("zzz");
  await expect(page.getByText("No matching publications.")).toBeVisible();
  await page.getByLabel("Search publications").fill("");
  const ask = page.getByLabel("Ask a question");
  await ask.fill("Can I enable coupons?");
  await page.getByRole("button", { name: "Ask KTPilot", exact: true }).click();
  const result = page.getByRole("region", { name: "Answer" });
  await expect(result).toContainText("written QA approval");
  await expect(
    result.getByRole("link", { name: /pricing.py/ }).first(),
  ).toHaveAttribute("href", /876f774.*pricing.py#L4/);
  await page.getByLabel("Filter by feature").selectOption("Pricing");
  await result.getByRole("link", { name: "View publication" }).click();
  await expect(page.locator("#entry-coupon")).toBeVisible({ timeout: 2000 });
  await ask.fill("What is the warehouse address?");
  await page.getByRole("button", { name: "Ask KTPilot", exact: true }).click();
  await expect(result).toContainText("No published answer");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Markdown" }).click();
  const markdown = await readFile(await (await file).path(), "utf8");
  expect(markdown).toContain("written QA approval");
  expect(markdown).toContain("pricing.py#L4");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("Reverse KT offers three private rehearsals and flags a simulated changed branch", async ({
  page,
}) => {
  await page.goto("/projects/knowledge?sample=orders");
  await page
    .getByRole("button", { name: "Start Reverse KT" })
    .click({ timeout: 4000 });
  await expect(page.getByText("Scenario 1 of 3")).toBeVisible();
  const compare = page.getByRole("button", { name: "Compare with evidence" });
  await expect(compare).toBeDisabled();
  await page.getByLabel("Your approach").fill("I would check with QA.");
  await compare.click();
  const feedback = page.getByRole("region", { name: "Suggested review" });
  await expect(feedback).toContainText("written QA approval");
  await expect(feedback.getByRole("link").first()).toHaveAttribute(
    "href",
    /pricing.py#L4/,
  );
  await page.getByRole("button", { name: "Next scenario" }).click();
  await expect(page.getByText("Scenario 2 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Simulate branch change" }).click();
  await expect(page.getByText(/Branch has changed/)).toBeVisible();
  await expect(page.getByLabel("Your approach")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Start Reverse KT" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Reset simulation" }).click();
  await expect(
    page.getByRole("button", { name: "Start Reverse KT" }),
  ).toBeVisible();
});

test("signed-in workspace tailors a local review and keeps responses off the network during a revision check", async ({
  page,
}) => {
  const { build } = await import("vite");
  const { resolve } = await import("node:path");
  const entry = resolve("knowledge-fixture.tsx");
  const bundle = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [
      {
        name: "fixture",
        resolveId(id) {
          if (id === entry) return id;
        },
        load(id) {
          if (id === entry)
            return `
 import {createRoot} from "react-dom/client";
 import Workspace from "./app/projects/knowledge/workspace";
 createRoot(document.body).render(<Workspace scope={{project:"fixture"}}/>);
 `;
        },
      },
    ],
    build: { write: false, lib: { entry, name: "Fixture", formats: ["iife"] } },
  });
  if (!Array.isArray(bundle)) throw Error("Expected bundle");
  const { sample } = await import("../app/projects/knowledge/sample");
  let checked = false,
    starts = 0;
  const requests: string[] = [];
  await page.route("http://fixture.test/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.route("**/projects/knowledge/api", (route) => {
    const data = route.request().postDataJSON();
    requests.push(JSON.stringify(data));
    if (data.action === "practice") {
      starts++;
      expect(data).toEqual({
        action: "practice",
        version: sample.version,
        confirmed: true,
        project: "fixture",
      });
      return route.fulfill({
        json: {
          scenarios: [
            "A new release is proposed.",
            "A change is requested.",
            "A teammate asks for an exception.",
          ].map((prompt) => ({ key: "coupon", focus: "decision", prompt })),
        },
      });
    }
    return route.fulfill({
      json: checked
        ? {
            ...sample,
            projectId: "fixture",
            version: "changed",
            revision: {
              head: "d".repeat(40),
              status: "changed",
              checkedAt: Date.now(),
            },
            records: sample.records.map((r) => ({ ...r, status: "stale" })),
          }
        : { ...sample, projectId: "fixture" },
    });
  });
  await page.route("**/projects/github", (route) => {
    const data = route.request().postDataJSON();
    requests.push(JSON.stringify(data));
    expect(data).toEqual({ id: "fixture", checkRevision: true });
    if (requests.filter((x) => x.includes("checkRevision")).length <= 2)
      return route.fulfill({ json: { authorize: true } });
    checked = true;
    return route.fulfill({ json: { revision: { status: "changed" } } });
  });
  test.setTimeout(60000);
  await page.route("**/projects/github?start=fixture&handover=1", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body>GitHub</body>" }),
  );
  await page.goto("http://fixture.test/");
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await page.getByText("Optional Groq scenarios").click({ timeout: 5000 });
  await page
    .getByRole("button", { name: "Generate scenarios with Groq" })
    .click();
  await expect(page.getByText("A new release is proposed.")).toBeVisible();
  await page.getByLabel("Your approach").fill("Private learner response");
  await page
    .getByLabel("Proposed next step")
    .selectOption("exception", { timeout: 2000 });
  await page.getByRole("button", { name: "Compare with evidence" }).click();
  await expect(
    page.getByRole("region", { name: "Suggested review" }),
  ).toContainText("No exceptions are documented.");
  await page.getByRole("button", { name: "Check GitHub revision" }).click();
  await expect(page).toHaveURL(/handover=1/);
  await page.goto("http://fixture.test/");
  await page.evaluate(() =>
    history.replaceState(null, "", "/?handoverAuth=return&project=fixture"),
  );
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await expect(
    page.getByRole("link", { name: "Reconnect GitHub" }),
  ).toHaveAttribute("href", "/projects/github?start=fixture&handover=1");
  await page.getByRole("button", { name: "Check GitHub revision" }).click();
  await expect(page.getByText(/Branch has changed/)).toBeVisible();
  await expect(page.getByLabel("Your approach")).toHaveCount(0);
  expect(starts).toBe(1);
  expect(requests.join(" ")).not.toContain("Private learner response");
  await page.route("**/projects/knowledge/api", (r) =>
    r.fulfill({ status: 403, json: {} }),
  );
  await page.goto("http://fixture.test/");
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await expect(
    page.getByRole("link", { name: "Back to My Projects" }),
  ).toHaveAttribute("href", "/projects");
});
