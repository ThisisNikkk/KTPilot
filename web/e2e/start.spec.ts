import { expect, test } from "@playwright/test";

test("guided onboarding reaches projects without choosing a role or creating a draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/onboarding");
  const start = page.getByRole("button", { name: "Get started" });
  await expect(start).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await start.focus();
  await page.keyboard.press("Enter");
  const next = page.getByRole("button", { name: "Next" });
  await expect(
    page.getByRole("heading", { name: "Map a feature" }),
  ).toBeVisible();
  await next.click();
  await expect(
    page.getByRole("heading", { name: "Capture a decision" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByText("Step 1 of 3")).toBeVisible();
  await next.click();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Give your agent context" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("link", { name: "Go to my projects" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(page.getByText(/No drafts yet/)).toBeVisible();
  await expect(page.locator(".draftCard")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New project" })).toBeEnabled();
});

test("account pages offer a keyboard route home on desktop and phone", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: 760 });
    for (const path of ["/sign-in", "/sign-up"]) {
      await page.goto(path);
      const back = page.getByRole("link", { name: "Back to home" });
      await expect(back).toBeInViewport();
      await expect(back).toHaveAttribute("href", "/");
      await expect(
        page.getByRole("link", { name: "Explore sample project" }),
      ).toHaveAttribute("href", "/demo");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
      await back.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL("/");
    }
  }
});

test("account routes keep a no-key path into onboarding", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Get started" }).first().click();
  await expect(page).toHaveURL(/\/sign-up$/);
  await expect(page.getByText("Account setup is unavailable")).toBeVisible();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole("link", { name: "Create account" }),
  ).toHaveAttribute("href", "/sign-up");
  await expect(
    page.getByRole("link", { name: "Preview onboarding" }),
  ).toHaveCount(0);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
  await page.goto("/sign-in");
  await page.getByRole("link", { name: "Explore sample project" }).click();
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
});

test("both handover directions remain available through direct sample links on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [intent, title] of [
    ["receive", "Handover"],
    ["transfer", "Questions"],
  ]) {
    await page.goto("/demo?intent=" + intent);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(360);
  }
});
