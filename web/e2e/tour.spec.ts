import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("Orders tour keeps drafts separate from published evidence without provider calls", async ({
  page,
}) => {
  test.setTimeout(90000);
  const unexpected: string[] = [];
  await page.route("**/*", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== "http://localhost:3214" || request.method() === "POST") {
      unexpected.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await expect(link("Try the Orders questions")).toBeVisible();
  await link("Try the Orders questions").click();
  await page.getByLabel("Your answer").fill("Private dispatch note");
  await expect(
    page.getByText("Saved on this device", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your answer")).toHaveValue(
    "Private dispatch note",
  );
  await link("Explore approved pricing decisions").click();
  await page.getByLabel("Ask a question").fill("Can I enable coupons?");
  await button("Ask KTPilot").click();
  await expect(page.getByRole("region", { name: "Answer" })).toContainText(
    "written QA approval",
  );
  const download = page.waitForEvent("download");
  await button("Download Markdown").click();
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("pricing.py#L4");
  expect(text).not.toContain("Private dispatch note");
  await button("Start Reverse KT").click();
  await page.getByLabel("Your approach").fill("Ask QA first");
  await button("Compare with evidence").click();
  await expect(
    page.getByRole("region", { name: "Suggested review" }),
  ).toContainText("written QA approval");
  await button("Simulate branch change").click();
  await expect(page.getByText(/Branch has changed/)).toBeVisible();
  await button("Reset simulation").click();
  await expect.soft(page.getByLabel("Ask a question")).toHaveValue("");
  await button("Simulate unrelated change").click();
  await expect(page.getByText(/unchanged cited files/i)).toBeVisible();
  await page.getByLabel("Ask a question").fill("Can I enable coupons?");
  await button("Ask KTPilot").click();
  await expect(page.getByRole("region", { name: "Answer" })).toContainText(
    "written QA approval",
  );
  await page.getByLabel("Search publications").fill("Pricing");
  await button("Reset demo").click();
  await button("Clear sample draft and reset").click();
  await expect(page.getByLabel("Search publications")).toHaveValue("");
  await expect(page.getByLabel("Ask a question")).toHaveValue("");
  await expect(page.getByRole("region", { name: "Answer" })).toHaveCount(0);
  await expect(button("Simulate branch change")).toBeVisible();
  await link("Inspect the checkout flow").click();
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
  await page.goto("/projects/interview?sample=orders");
  await expect(page.getByLabel("Your answer")).toHaveValue("");
  expect(unexpected).toEqual([]);
});

test("full reset is explicit and clears active practice without a branch switch", async ({
  page,
}) => {
  await page.goto("/projects/knowledge?sample=orders");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Start Reverse KT").click();
  await page.getByLabel("Your approach").fill("Keep this until confirmed");
  await expect(button("Reset demo")).toBeVisible();
  await button("Reset demo").click();
  await button("Cancel").click();
  await expect(page.getByLabel("Your approach")).toHaveValue(
    "Keep this until confirmed",
  );
  await button("Reset demo").click();
  await button("Clear sample draft and reset").click();
  await expect(button("Start Reverse KT")).toBeVisible();
});
