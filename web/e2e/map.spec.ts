import { test, expect } from "@playwright/test";
test("denied project links hide project details and offer a keyboard route back", async ({
  page,
}) => {
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({ status: 403, json: { error: "Private repo name" } }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, suffix] of [
    [1280, ""],
    [360, "&view=questions"],
    [320, "&version=1"],
  ] as const) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(
      "/projects/map?id=00000000-0000-4000-8000-000000000001" + suffix,
    );
    await expect(
      page.getByRole("heading", { name: "Access denied" }),
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Private repo name");
    await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
    const back = page.getByRole("link", { name: "Back to My Projects" });
    await expect(back).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await back.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/projects");
  }
});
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
        writeText: async (text: string) => {
          value = text;
        },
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
        interviews: [
          {
            id: "active-room",
            answered: 1,
            total: 5,
            pending: 0,
            questions: [],
          },
        ],
        review: {
          ai: {
            coverage: 2,
            findings: [
              {
                path: "Cart.ts",
                kind: "Code observation",
                line: 2,
                claim: "getCart runs only if active is truthy.",
                quote: "const cart = active && getCart();",
              },
              {
                path: "Cart.ts",
                kind: "Inferred",
                line: 1,
                claim: "Cart may render the order controls.",
                quote: "export function Cart({",
              },
            ],
          },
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
          records: statuses.map((status) => ({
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
          })),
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
  const evidence = page
    .getByRole("complementary")
    .getByRole("button", { name: "Evidence", exact: true });
  await evidence.click({ timeout: 3000 });
  await expect(page.getByRole("complementary")).toContainText("AI inference");
  await expect(page.getByRole("complementary")).toContainText(
    "Code observation",
  );
  await expect(page.getByRole("complementary")).toContainText(
    "export function Cart({",
  );
  await expect(page.getByRole("complementary")).toContainText(
    "Relationship evidence",
  );
  await btn("Overview").click();
  const connect = page.getByRole("button", { name: "Connect MCP" });
  const desktop = page.viewportSize()!;
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(connect).toBeInViewport();
  await connect.click();
  const setup = page.getByRole("dialog", { name: "Connect your coding agent" });
  await expect(setup).toContainText("/projects/map/context");
  await expect(setup).toContainText(pin.sha);
  expect(await setup.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.route(
    "**/projects/map/api",
    async (route) => {
      const body = route.request().postDataJSON();
      expect(body).toMatchObject({
        id: project,
        revision: pin.sha,
        confirmed: true,
      });
      await route.fulfill({
        json: { token: body.action === "issue" ? "fictional-token" : "" },
      });
    },
    { times: 2 },
  );
  await btn("Create 30-minute grant").click();
  await btn("Copy bearer token once").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "fictional-token",
  );
  await expect(btn("Copy bearer token once")).toHaveCount(0);
  await btn("Revoke access").click();
  await expect(setup).toContainText("Grant revoked");
  await setup.getByRole("button", { name: "Copy agent prompt" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    project,
  );
  await page.keyboard.press("Escape");
  await expect(connect).toBeFocused();
  await page.setViewportSize(desktop);
  await expect
    .soft(page.getByRole("link", { name: "Continue answering" }))
    .toHaveAttribute("href", "/projects/interview?id=active-room");
  await expect.soft(page.getByText("80%", { exact: true })).toBeVisible();
  await expect.soft(page.getByText("Version 1")).toHaveCount(0);
  await expect
    .soft(nav.getByRole("link", { name: "Handover" }))
    .toHaveAttribute("href", "/projects/knowledge?project=" + project);
  await expect
    .soft(nav.getByRole("link", { name: "Questions" }))
    .toHaveAttribute("href", "/projects/map?id=" + project + "&view=questions");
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
    await expect(
      page.getByRole("link", { name: "Continue answering" }),
    ).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  await nav.getByRole("link", { name: "Questions" }).click();
  await expect(
    page.getByRole("heading", { name: "Project questions" }),
  ).toBeVisible();
  await expect(
    page.getByText("Who approves discounts?", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Feature map", exact: true }).click();
  await expect(btn("Cart.ts")).toBeVisible();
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

test("map recovery distinguishes GitHub, empty selection and temporary failure", async ({
  page,
}) => {
  const id = "00000000-0000-4000-8000-000000000001";
  const project = {
    id,
    name: "Shop",
    review: {},
    used: 0,
    pin: { repo: "demo/shop", branch: "main", sha: "a".repeat(40) },
  };
  let empty = false;
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({
      json: { ...project, graph: empty ? { nodes: [] } : undefined },
    }),
  );
  let attempts = 0;
  await page.route("**/projects/github", (r) => {
    attempts++;
    if (attempts === 3) empty = true;
    return r.fulfill({
      status: empty ? 200 : 403,
      json:
        attempts === 1
          ? { authorize: true }
          : empty
            ? {}
            : { error: "Service unavailable" },
    });
  });
  // A second authorization request on callback must stop here instead of looping.
  await page.goto("/projects/map?id=" + id + "&mapAuth=return");
  const panel = page.getByRole("alert");
  await expect(
    panel.getByRole("heading", { name: "Reconnect GitHub" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "View connection" }),
  ).toHaveAttribute("href", "/projects?github=" + id);
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: 780 });
    await expect(panel.getByRole("button", { name: "Retry" })).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: "test-results/recovery-" + width + ".png" });
  }
  await panel.getByRole("button", { name: "Retry" }).click();
  await expect(
    panel.getByRole("heading", { name: "Feature map unavailable" }),
  ).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "View connection" }),
  ).toHaveCount(0);
  await panel.getByRole("button", { name: "Retry" }).click();
  await expect(
    page.getByRole("heading", { name: "No files to map" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Review files" }),
  ).toHaveAttribute("href", "/projects?review=" + id);
});
test("a missing map session resumes once through GitHub and loads the same file", async ({
  page,
}) => {
  const id = "00000000-0000-4000-8000-000000000001";
  const pin = { repo: "demo/shop", sha: "a".repeat(40), branch: "main" };
  const path = "src/a.ts";
  const route = "/projects/map?id=" + id + "&file=src%2Fa.ts";
  let connected = false,
    builds = 0,
    redirects = 0;
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({
      json: {
        id,
        pin,
        name: "Shop",
        review: { questions: [] },
        knowledge: { records: [] },
        interviews: [],
        used: 0,
        graph: builds
          ? {
              nodes: [
                {
                  path,
                  title: "File",
                  line: 1,
                  code: "export const x=1;",
                  symbols: [],
                  kind: "Module",
                  hash: "a",
                  operations: [],
                  external: [],
                },
              ],
              edges: [],
              skipped: 0,
              unresolved: 0,
            }
          : undefined,
      },
    }),
  );
  await page.route("**/projects/github", (r) => {
    expect(r.request().postDataJSON()).toMatchObject({
      id,
      ...pin,
      tree: true,
      map: true,
    });
    if (!connected) return r.fulfill({ json: { authorize: true } });
    builds++;
    return r.fulfill({ json: { mapped: 1 } });
  });
  await page.route("**/projects/github?**", (r) => {
    const params = new URL(r.request().url()).searchParams;
    expect(params.get("start")).toBe(id);
    expect(params.get("map")).toBe("1");
    expect(params.get("file")).toBe(path);
    redirects++;
    connected = true;
    return r.fulfill({
      status: 302,
      headers: {
        location: route + "&mapAuth=" + (builds ? "rebuild" : "return"),
      },
    });
  });
  await page.goto(route);
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible({
    timeout: 10000,
  });
  await expect(page.getByRole("button", { name: path })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  expect(builds).toBe(1);
  expect(redirects).toBe(1);
  connected = false;
  await page.getByLabel("Project options").click();
  await page.getByRole("button", { name: "Rebuild map" }).click();
  await expect.poll(() => builds).toBe(2);
  await expect(page.getByRole("heading", { name: "Shop" })).toBeVisible();
  expect(redirects).toBe(2);
});

test("a cancelled map authorization pauses without restarting GitHub", async ({
  page,
}) => {
  const id = "00000000-0000-4000-8000-000000000001";
  const pin = { repo: "demo/shop", sha: "a".repeat(40), branch: "main" };
  let requests = 0;
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({
      json: { id, pin, name: "Shop", review: { questions: [] }, used: 0 },
    }),
  );
  await page.route("**/projects/github*", (r) => {
    requests++;
    return r.fulfill({ json: { authorize: true } });
  });
  await page.goto("/projects/map?id=" + id + "&mapAuth=failed");
  await expect(
    page.getByRole("button", { name: "Reconnect GitHub" }),
  ).toBeVisible();
  expect(requests).toBe(0);
  await expect(page).not.toHaveURL(/mapAuth/);
});

test("map loading text stays light on the dark canvas with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/projects/map/api", () => {});
  await page.goto("/projects/map?id=00000000-0000-4000-8000-000000000001");
  const loading = page
    .getByRole("status")
    .filter({ hasText: "Loading saved files" });
  await expect(loading.locator("path")).toHaveCSS("animation-name", "none");
  await expect(loading.locator("p")).toHaveCSS("color", "rgb(255, 255, 255)");
});

test("graph opens connected routes, traces every pair and restores map from List", async ({
  page,
}) => {
  const home = "app/(root)/(home)/page.tsx",
    room = "components/Room.tsx";
  const paths = ["readme.md", home, room, "lib/api.ts", "User.tsx", "Auth.tsx"];
  const nodes = paths.map((path, i) => ({
    path,
    title: ["Intro", "/(root)/(home)", "Room", "api", "User", "Auth"][i],
    kind: i === 1 ? "Page" : "Module",
    line: 1,
    code: "export {}",
    hash: path,
    symbols: [],
    external: [],
    operations: [],
  }));
  const edges = [
    [1, 2],
    [1, 2],
    [2, 3],
    [1, 4],
    [1, 5],
    [4, 3],
  ].map(([a, b], i) => ({
    from: paths[a],
    to: paths[b],
    kind: i === 1 ? "renders" : "imports",
    line: i + 1,
    quote: "import",
  }));
  const id = "00000000-0000-4000-8000-000000000001";
  const gate = Promise.withResolvers<void>();
  await page.route("**/projects/map/api", async (r) => {
    await gate.promise;
    await r.fulfill({
      json: {
        id,
        name: "Meetings",
        used: 0,
        interviews: [],
        knowledge: { records: [] },
        pin: { repo: "demo/meetings", branch: "main", sha: "a".repeat(40) },
        graph: { nodes, edges, skipped: 0, unresolved: 0 },
      },
    });
  });
  await page.goto("/projects/map?id=" + id);
  await expect
    .soft(page.getByRole("status"))
    .toContainText("Building your feature map", { timeout: 1500 });
  gate.resolve();
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(btn(home)).toHaveAttribute("aria-pressed", "true");
  await expect(btn(home)).toContainText("Home page");
  const wires = page.locator(".mapScroll path[data-from][marker-end]");
  await expect(wires).toHaveCount(3);
  await expect(page.locator(".mapTitle")).toContainText("5 links");
  await btn("Network").click();
  await expect(wires).toHaveCount(5);
  await expect(btn("readme.md")).toBeVisible();
  await btn("List").click();
  await page.getByLabel("Search map").fill("Room");
  await btn(room).click();
  await expect(btn("Map")).toHaveAttribute("aria-pressed", "true");
  await expect(wires).toHaveCount(2);
  await expect(btn(room)).toContainText("Component");
  await page.setViewportSize({ width: 360, height: 760 });
  await expect(btn(room)).toBeInViewport();
  await expect(wires).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("dense network fits every connected file without a vertical stack", async ({
  page,
}) => {
  const id = "00000000-0000-4000-8000-000000000001";
  const nodes = Array.from({ length: 48 }, (_, i) => ({
    path: "file" + i + ".ts",
    title: "File" + i,
    kind: "Module",
    line: 1,
    code: "export {}",
    hash: String(i),
    symbols: [],
    external: [],
    operations: [],
  }));
  const edges = nodes.flatMap((n, i) =>
    [1, 4].map((skip) => ({
      from: n.path,
      to: nodes[(i + skip) % nodes.length].path,
      kind: "imports",
      line: 1,
      quote: "import",
    })),
  );
  await page.route("**/projects/map/api", (r) =>
    r.fulfill({
      json: {
        id,
        name: "Shop",
        used: 0,
        interviews: [],
        knowledge: { records: [] },
        pin: { repo: "demo/shop", branch: "main", sha: "b".repeat(40) },
        graph: { nodes, edges, skipped: 0, unresolved: 0 },
      },
    }),
  );
  await page.goto("/projects/map?id=" + id);
  await page.getByRole("button", { name: "Network", exact: true }).click();
  const canvas = page.locator(".mapScroll");
  await expect(canvas.locator(".mapCard")).toHaveCount(48);
  await expect(canvas.locator("path[data-from]")).toHaveCount(96);
  expect(
    await canvas.evaluate(
      (el) =>
        el.scrollHeight <= el.clientHeight + 1 &&
        el.scrollWidth <= el.clientWidth + 1,
    ),
  ).toBe(true);
  await canvas.getByRole("button", { name: "file34.ts", exact: true }).click();
  await expect(page.locator("aside h2")).toHaveText("File34");
});
