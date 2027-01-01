import { expect, test } from "@playwright/test";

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
  await page.getByRole("radio", { name: /Explore a sample/ }).check();
  await page.getByRole("link", { name: "Open sample project" }).click();
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
});

test("choose either handover direction by keyboard on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/onboarding");
  const transfer = page.getByRole("radio", { name: /Transfer knowledge/ });
  await transfer.focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("link", { name: "Review questions" }),
  ).toHaveAttribute("href", "/workspace?intent=transfer");
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("radio", { name: /Receive knowledge/ }),
  ).toBeChecked();
  await expect(
    page.getByRole("link", { name: "Read handover" }),
  ).toHaveAttribute("href", "/workspace?intent=receive");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("link", { name: "Try with sample data" }).click();
  await expect(
    page.getByRole("heading", { name: "Handover", exact: true }),
  ).toBeVisible();
  await page.goto("/onboarding");
  await transfer.check();
  await page.getByRole("link", { name: "Try with sample data" }).click();
  await expect(
    page.getByRole("heading", { name: "Questions", exact: true }),
  ).toBeVisible();
});
