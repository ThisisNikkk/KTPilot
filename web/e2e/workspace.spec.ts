import { expect, test } from "@playwright/test";

test("inspect pricing, a guarded call, evidence and impact", async ({
  page,
}) => {
  await page.goto("/demo");
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
  const detail = page.getByRole("complementary");
  await expect(detail).toContainText("calculate_total");
  await expect(detail).toContainText("payment");
  await page
    .getByRole("button", { name: /Coupon discount/ })
    .first()
    .click();
  await expect(detail).toContainText("COUPONS_ENABLED");
  await detail.getByRole("button", { name: "Impact" }).click();
  await expect(detail).toContainText("Conditional");
  await expect(detail).toContainText("Checkout form");
  await page.getByRole("button", { name: "List view" }).click();
  await expect(
    page.getByRole("button", { name: /Cart items/ }).first(),
  ).toBeVisible();
});

test("find a function with the keyboard and change project", async ({
  page,
}) => {
  await page.goto("/demo");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await page.getByRole("button", { name: "Search workspace" }).focus();
  await page.keyboard.press("Control+k");
  await page.getByRole("searchbox").fill("cart_subtotal");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("complementary")).toContainText("cart_subtotal");
  await page.getByRole("button", { name: "Questions" }).click();
  await expect(page.getByText(/halfway between/).first()).toBeVisible();
  await page.getByRole("button", { name: "Project switcher" }).click();
  await page.getByRole("button", { name: "Reports" }).click();
  await expect(page.getByText(/CSV export/i).first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("coupon");
});

test("narrow screens and reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  await page.getByRole("button", { name: "Handover" }).click();
  await expect(page.getByText(/payment/i).first()).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});

test("question links select the matching code in each project", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Questions" }).click();
  await page
    .locator(".question")
    .filter({ hasText: "fractional cents" })
    .getByRole("button", { name: "Inspect in map" })
    .click();
  const detail = page.getByRole("complementary");
  await expect(
    detail.getByRole("heading", { name: "Coupon discount" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Project switcher" }).click();
  await page.getByRole("button", { name: "Reports" }).click();
  await page.getByRole("button", { name: "Questions" }).click();
  await page.getByRole("button", { name: "Inspect in map" }).click();
  await expect(
    detail.getByRole("heading", { name: "Create writer" }),
  ).toBeVisible();
});

test("keyboard dialogs restore focus to the opener", async ({ page }) => {
  await page.goto("/demo");
  const about = page.getByRole("button", { name: "About this workspace" });
  await about.click();
  await page.keyboard.press("Escape");
  await expect(about).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("searchbox")).toBeFocused();
});

test("open the private workspace without disclosing data when Clerk is unavailable", async ({
  page,
}) => {
  await page.goto("/demo");
  await page
    .getByRole("link", { name: "Private workspace" })
    .click({ timeout: 4000 });
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByText("Clerk is not configured")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Client payment");
  await page.getByRole("link", { name: "Explore sample" }).click();
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
});
