import { test, expect } from "@playwright/test";
test("preview connects one fictional branch, persists and prepares without GitHub", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Example");
  await page.getByLabel("Description").fill("Example");
  await expect(page.getByLabel("My role")).toHaveCount(0);
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 4000 });
  await click("Review project");
  await click("Create project");
  await click("Connect repository");
  await expect(page.getByRole("dialog")).toContainText("Offline");
  await page.getByRole("searchbox").fill("https://github.com/example/orders");
  await page.getByRole("button", { name: /example\/orders/ }).click();
  await expect(page.getByLabel("Branch")).toHaveValue("main");
  await page.getByLabel("Branch").selectOption("release/demo");
  await click("Connect and analyze");
  await expect(page.getByLabel("Project overview")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Prepare analysis");
  await page.reload();
  await click("View connection");
  await expect(page.getByRole("dialog")).toContainText("release/demo");
  await click("Review files");
  const readme = page.getByRole("checkbox", { name: /README.md/ });
  await expect(readme).toBeChecked();
  await readme.uncheck();
  await expect(page.getByRole("checkbox", { name: /\.env/ })).toHaveCount(0);
  await page.getByLabel("Add documents").setInputFiles({
    name: "handover.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("# Notes"),
  });
  await page.getByLabel("Additional context").fill("Verify dispatch");
  await click("Save inputs");
  await expect(
    page.getByRole("status").filter({ hasText: "Inputs saved" }),
  ).toBeVisible();
  await page.reload();
  await click("View connection");
  await click("Review files");
  await expect(readme).not.toBeChecked();
  await expect(page.getByText("handover.md", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Additional context")).toHaveValue(
    "Verify dispatch",
  );
  await click("Analyze project");
  await expect(page.getByText("Review project understanding")).toBeVisible();
  await expect(
    page.getByText("Verify dispatch", { exact: true }).last(),
  ).toBeVisible();
  await page
    .getByLabel("Project overview")
    .fill("Dispatch orders after payment.");
  await click("Approve overview");
  await expect(
    page.getByText("Overview approved", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await click("View connection");
  await click("Review files");
  await expect(page.getByLabel("Project overview")).toHaveValue(
    "Dispatch orders after payment.",
  );
  await expect(
    page.getByText("Overview approved", { exact: true }),
  ).toBeVisible();
  await readme.check();
  await expect(
    page.getByText("Overview approved", { exact: true }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("preview looks up public URLs and saves a verified revision", async ({
  page,
}) => {
  await page.goto("/projects");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 3000 });
  await click("New project");
  await page.getByLabel("Project name").fill("Example");
  await page.getByLabel("Description").fill("Example");
  await expect(page.getByLabel("My role")).toHaveCount(0);
  await click("Review project");
  await click("Create project");
  const connect = page.getByRole("button", { name: "Connect repository" });
  await expect
    .soft(connect)
    .toHaveCSS("background-color", "rgb(255, 92, 0)", { timeout: 1000 });
  await expect
    .soft(connect)
    .toHaveCSS("white-space", "nowrap", { timeout: 1000 });
  await connect.click();
  let reads = 0;
  await page.route("https://api.github.com/repos/demo/site**", (route) => {
    const branches = route.request().url().includes("/branches");
    if (branches) reads++;
    return route.fulfill({
      json: branches
        ? [
            { name: "dev", commit: { sha: "c".repeat(40) } },
            { name: "main", commit: { sha: "d".repeat(40) } },
          ]
        : { full_name: "demo/site", private: false, default_branch: "main" },
    });
  });
  await page.getByRole("searchbox").fill("https://github.com/demo/site.git");
  await click("Find repository");
  await expect(page.getByLabel("Branch")).toHaveValue("main");
  await page.route(
    "**/repos/demo/site/git/trees/" + "d".repeat(40) + "?recursive=1",
    (r) =>
      r.fulfill({
        json: {
          truncated: false,
          tree: [
            "src/app.ts",
            "dist/generated.js",
            "secrets.json",
            "private.pem",
            "logo.png",
          ].map((path) => ({ path, type: "blob", mode: "100644", size: 30 })),
        },
      }),
  );
  let attempts = 0;
  await page.route(
    "https://raw.githubusercontent.com/demo/site/" +
      "d".repeat(40) +
      "/src/app.ts",
    (r) =>
      r.fulfill(
        ++attempts <= 2
          ? { status: 503 }
          : { body: "export function shipOrder() { return true; }" },
      ),
  );
  await click("Connect and analyze");
  await expect(page.getByRole("dialog")).toContainText("d".repeat(40));
  await expect(page.getByRole("dialog")).toContainText("Could not read");
  expect(reads).toBe(2);
  await page.reload();
  await click("View connection");
  await expect(page.getByRole("dialog")).toContainText("demo/site");
  await click("Review files");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await expect(
    page.getByRole("checkbox", { name: /src\/app.ts/ }),
  ).toBeChecked();
  await click("Analyze project");
  await expect(page.getByRole("dialog")).toContainText("Could not read");
  await click("Analyze project");
  await expect(page.getByRole("dialog")).toContainText("shipOrder");
  await expect(
    page.getByRole("link", { name: /src\/app.ts/ }).first(),
  ).toHaveAttribute("href", /d{40}\/src\/app.ts#L1/);
});
