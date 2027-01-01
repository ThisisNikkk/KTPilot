import { expect, test } from "@playwright/test";

test("skip repeated navigation and reach main content with a keyboard", async ({
  page,
}) => {
  for (const url of ["/", "/security", "/demo"]) {
    await page.goto(url);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  }
});

test("mobile navigation and reading controls have generous touch targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const [path, selector] of [
    ["/", "nav a,nav button"],
    [
      "/demo",
      ".tools button,.tools a,.zoom button,.switch button,.meta button",
    ],
    ["/demo?intent=transfer", ".readingIndex a,.question a,.question button"],
    ["/onboarding", ".tourActions button"],
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    if (path === "/")
      await page.getByRole("button", { name: "Open menu" }).click();
    const targets = page.locator(selector);
    expect(await targets.count()).toBeGreaterThan(0);
    for (const target of await targets.all()) {
      const size = await target.boundingBox();
      expect(size?.height, selector).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});

test("landscape starts at the top of the map and keeps both branches reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(
    page.locator(".node").filter({ hasText: "Checkout form" }),
  ).toBeInViewport({ ratio: 1 });
  const view = page.locator(".viewport");
  expect(
    await view.evaluate((el) => el.scrollHeight - el.clientHeight),
  ).toBeLessThanOrEqual(1);
  await page.locator(".node").filter({ hasText: "Coupon discount" }).click();
  await expect(
    page.getByRole("heading", { name: "Coupon discount" }),
  ).toBeInViewport();
});

test("keyboard selection on a phone follows the inspector and can return to the step", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const node = page.locator(".node").filter({ hasText: "Cart items" });
  await node.press("Enter");
  const title = page.getByRole("heading", { name: "Cart items" });
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await page
    .getByRole("button", { name: "Back to selected step" })
    .press("Enter");
  await expect(node).toBeFocused();
  await expect(node).toBeInViewport();
});

test("reduced motion keeps controls still on press and inspector changes instant", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const target = page.getByRole("button", { name: "Impact" });
  await target.hover();
  await page.mouse.down();
  await expect(target).toHaveCSS("scale", "none", { timeout: 500 });
  await page.mouse.up();
  await expect(page.getByText("Conditional", { exact: true })).toBeVisible();
  expect(
    await page
      .locator(".inspector")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
});

test("compact map keeps revision details on one line with either inspector state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.evaluate(() => document.fonts.ready);
  for (const name of ["Close inspector", "Show inspector"]) {
    const revision = page.locator(".revision");
    const lines = await revision.evaluate(
      (el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
    );
    expect(lines).toBeLessThan(1.2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await expect
      .poll(() =>
        page
          .locator(".viewport")
          .evaluate((el) => el.scrollHeight - el.clientHeight),
      )
      .toBeLessThanOrEqual(1);
    await page.getByRole("button", { name }).click();
  }
});
