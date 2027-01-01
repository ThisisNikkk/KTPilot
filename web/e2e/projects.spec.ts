import { expect, test } from "@playwright/test";

test("project dashboard separates the preview, searches drafts and clears an empty result", async ({
  page,
}) => {
  await page.goto("/projects");
  await expect(
    page.getByText("Saved in this browser only.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "New project" })).toHaveCount(
    1,
  );
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await page.evaluate(() =>
    localStorage.setItem(
      "ktpilot.preview.projects.v1",
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          name: "Shipping",
          description: "Calculate delivery fees",
          pin: {
            repo: "shop/dispatch",
            branch: "staging",
            sha: "c".repeat(40),
          },
        },
        {
          id: crypto.randomUUID(),
          name: "Billing",
          description: "Validate invoices",
        },
      ]),
    ),
  );
  await page.reload();
  const search = page.getByRole("searchbox", { name: "Search projects" });
  await expect(page.getByText("Calculate delivery fees")).toBeVisible();
  for (const term of ["shipping", " DISPATCH ", "staging"]) {
    await search.fill(term);
    await expect(page.locator(".draftCard")).toHaveCount(1);
    await expect(page.locator(".draftCard")).toContainText("Shipping");
  }
  await search.fill("missing");
  await expect(page.getByText("No matching projects")).toBeVisible();
  await expect(page.getByRole("link", { name: /Reports/ })).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toBeFocused();
  await expect(page.locator(".draftCard")).toHaveCount(2);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await search.fill("Billing");
  await page.getByRole("button", { name: "Edit draft" }).click();
  await page.getByLabel("Project name").fill("Invoices");
  await page.getByRole("button", { name: "Review project" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("heading", { name: "Invoices" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("create, review and resume a preview project without connecting a repository", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Get started" }).focus();
  for (const label of ["Get started", "Next", "Next"]) {
    await expect(page.getByRole("button", { name: label })).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(
    page.getByRole("link", { name: "Go to my projects" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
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
  await expect(dialog.getByRole("textbox")).toHaveCount(2);
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await review.click();
  await expect(dialog).toContainText("Explain how dispatch works.");
  await expect(dialog).not.toContainText(/Business domain|Additional notes/);
  await expect(dialog).not.toContainText(/my role|your role/i);
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(dialog.getByLabel("Project name")).toHaveValue(
    "Sample shipping",
  );
  await review.click();
  await dialog.getByRole("button", { name: "Create project" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByRole("button", { name: "Edit draft" }).click();
  await expect(dialog.getByRole("combobox")).toHaveCount(0);
  await expect(dialog.getByRole("textbox")).toHaveCount(2);
  await expect(dialog.getByLabel("Description")).toHaveValue(
    "Explain how dispatch works.",
  );
  await dialog.getByLabel("Project name").fill("Updated shipping");
  await review.click();
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByText("Updated shipping", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit draft" })).toHaveCount(1);
});

test("old project cards and edits omit the saved handover role", async ({
  page,
}) => {
  await page.goto("/projects");
  await page.evaluate(() => {
    localStorage.setItem(
      "ktpilot.preview.projects.v1",
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          name: "Legacy shipping",
          description: "Costs",
          role: "receive",
          domain: "Logistics",
          notes: "Fictional note",
        },
      ]),
    );
  });
  await page.reload();
  const card = page.locator(".draftCard");
  await expect(card).toContainText("Legacy shipping");
  await expect(card).not.toContainText("Receive knowledge");
  await card.getByRole("button", { name: "Edit draft" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).not.toContainText(/my role|your role/i);
  await expect(dialog.getByRole("textbox")).toHaveCount(2);
  await dialog.getByRole("button", { name: "Review project" }).click();
  await expect(dialog).not.toContainText(/Logistics|Fictional note/);
  await expect(dialog).not.toContainText(/my role|receive knowledge/i);
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("ktpilot.preview.projects.v1")!)[0],
  );
  expect(saved).not.toHaveProperty("role");
  expect(saved).toMatchObject({ domain: "Logistics", notes: "Fictional note" });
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

test("draft repository stays near the row center with room for actions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.setContent(
    `<article class="draftCard" style="max-width:1140px">
    <div class="draftHeading"><div class="draftIdentity">Portfolio</div>
    <div class="draftRepo"><strong id="repo">example/portfolio-main</strong><small>main</small></div>
    <button class="draftEdit">Edit draft</button></div>
    <div class="draftChoices"><a class="newDraft">Feature map<small>Explore files, dependencies and impact</small></a>
    <button class="draftSettings">View connection<small>Review files or change the repository</small></button></div></article>`,
  );
  await page.addStyleTag({ path: "app/projects/projects.css" });
  const offset = await page.locator("#repo").evaluate((el) => {
    const row = el.closest(".draftCard")!.getBoundingClientRect();
    const repo = el.getBoundingClientRect();
    return Math.abs((repo.left + repo.right - row.left - row.right) / 2);
  });
  expect(offset).toBeLessThan(60);
  const positions = () =>
    page
      .locator(".draftChoices > *")
      .evaluateAll((items) =>
        items.map((el) => el.getBoundingClientRect().top),
      );
  const desktop = await positions();
  expect(desktop[0]).toBe(desktop[1]);
  await page.setViewportSize({ width: 320, height: 700 });
  const phone = await positions();
  expect(phone[1]).toBeGreaterThan(phone[0]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("repository steps and confirmed project deletion on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/projects");
  await page.evaluate(() =>
    localStorage.setItem(
      "ktpilot.preview.projects.v1",
      JSON.stringify([
        { id: crypto.randomUUID(), name: "Dispatch", description: "Shipping" },
      ]),
    ),
  );
  await page.reload();
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 3000 });
  await click("Connect repository");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Dispatch", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Choose a repository")).toBeVisible();
  await dialog.getByRole("button", { name: /example\/orders/ }).click();
  await expect(
    dialog.getByText("example/orders", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByLabel("Branch")).toHaveValue("main");
  expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
    true,
  );
  await click("Connect and analyze");
  await expect(page.getByLabel("Project overview")).toBeVisible();
  await click("Done");
  await click("Edit draft");
  await page.getByLabel("Project name").fill("Changed");
  await click("Delete project");
  await expect(dialog).toContainText("Dispatch");
  await expect(dialog).toContainText("GitHub");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await click("Cancel");
  await expect(page.getByLabel("Project name")).toHaveValue("Changed");
  await click("Delete project");
  await click("Delete project");
  await expect(page.getByText("No drafts yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "New project" })).toBeFocused();
  await page.reload();
  await expect(page.getByText("No drafts yet.")).toBeVisible();
});
