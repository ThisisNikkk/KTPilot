import { expect, test } from "@playwright/test";

test("create, review and resume a preview project without connecting a repository", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page
    .getByRole("link", { name: "Your projects" })
    .click({ timeout: 4500 });
  await expect(
    page.getByRole("heading", { name: "Your projects" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "New project" }).click();
  const dialog = page.getByRole("dialog");
  const review = dialog.getByRole("button", { name: "Review project" });
  await review.click();
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Project name").fill("Sample shipping");
  await dialog.getByLabel("Description").fill("Explain how dispatch works.");
  await dialog.getByLabel("Business domain").fill("Logistics");
  await dialog.getByLabel("Additional notes").fill("Fictional note");
  await dialog.getByLabel("My role").selectOption("receive");
  await review.click();
  await expect(dialog).toContainText("Logistics");
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(dialog.getByLabel("Project name")).toHaveValue(
    "Sample shipping",
  );
  await review.click();
  await dialog.getByRole("button", { name: "Create project" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "Edit draft" }).click();
  await expect(dialog.getByLabel("Additional notes")).toHaveValue(
    "Fictional note",
  );
  await dialog.getByLabel("Project name").fill("Updated shipping");
  await review.click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Updated shipping", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit draft" })).toHaveCount(1);
});

test("phone dashboard links to both samples and restores keyboard focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  const newProject = page.getByRole("button", { name: "New project" });
  await expect(newProject).toBeVisible();
  await expect(newProject).toBeEnabled();
  await newProject.press("Enter");
  await expect(page.getByLabel("Project name")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.keyboard.press("Escape");
  await expect(newProject).toBeFocused();
  await page.getByRole("link", { name: /Reports/ }).click();
  await expect(
    page.getByRole("heading", { name: "CSV export flow" }),
  ).toBeVisible();
});
