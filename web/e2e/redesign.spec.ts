import { expect, test } from "@playwright/test";
import { orders } from "../sample.json";

test.beforeEach(async ({ page }) => {
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
});

test("the active path and copy action use the site identity", async ({
  page,
}) => {
  await expect(page.locator(".workspace")).toHaveCSS(
    "font-family",
    /Host Grotesk/,
  );
  await expect(page.locator(".canvas")).toHaveCSS(
    "background-color",
    "rgb(16, 16, 16)",
  );
  await expect(page.locator(".node[aria-pressed=true]")).toHaveCSS(
    "background-color",
    "rgb(255, 92, 0)",
  );
  await expect(page.locator(".code pre")).toHaveCSS(
    "font-family",
    /Geist Mono/,
  );
  await expect(page.getByRole("button", { name: "Copy context" })).toHaveCSS(
    "background-color",
    "rgb(255, 92, 0)",
  );
});

test("mobile keeps fit and help accessible and returns from the inspector", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("About this workspace")).toBeInViewport();
  await button("Zoom in").click();
  await expect(button("Reset zoom")).toHaveText("115%");
  await button("Fit map").click();
  await expect(button("Reset zoom")).toHaveText("100%");
  await page.locator(".node").filter({ hasText: "Cart items" }).click();
  await expect(
    page.getByRole("heading", { name: "Cart items" }),
  ).toBeInViewport();
  await button("Close inspector").click();
  await expect(button("Show inspector")).toBeFocused();
  await button("Show inspector").press("Enter");
  await expect(button("Close inspector")).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Cart items" }),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

test("the reading index leads to the original decision and a specific question", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Handover" }).click();
  await page.getByRole("link", { name: orders.decision.id }).click();
  await page.getByRole("button", { name: "Original" }).click();
  await expect(page.getByText(orders.decision.quote)).toBeVisible();
  await page.getByRole("button", { name: "Summary" }).click();
  await expect(page.getByText(orders.decision.summary)).toBeVisible();
  await page.getByRole("button", { name: "Questions" }).click();
  const question = orders.questions[1];
  await page
    .getByRole("link", {
      name: question.symbol + " · " + question.line,
      exact: true,
    })
    .click();
  await expect(
    page.locator(".question").filter({ hasText: question.question }),
  ).toBeFocused();
});

test("copy retains the pinned code, decision and uncertainty without touching the system clipboard", async ({
  page,
}) => {
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.sampleCopy = text;
        },
      },
    }),
  );
  await page.getByRole("button", { name: "Copy context" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  const text = await page.locator("body").getAttribute("data-sample-copy");
  for (const part of [
    orders.decision.id,
    orders.revision,
    orders.gaps[0],
    "calculate_total",
  ])
    expect(text).toContain(part);
});

test("selecting another step starts at its heading on short screens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 550 });
  const inspector = page.locator(".inspector");
  await inspector.evaluate((el) => (el.scrollTop = el.scrollHeight));
  expect(await inspector.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
  await page.locator(".node").filter({ hasText: "Coupon discount" }).click();
  await expect(
    page.getByRole("heading", { name: "Coupon discount" }),
  ).toBeInViewport();
  await expect(inspector).toHaveJSProperty("scrollTop", 0);
});
