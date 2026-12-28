import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("Orders tour keeps drafts separate from published evidence without provider calls", async ({ page }) => {
  test.setTimeout(90000);
  const unexpected: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== "http://localhost:3214" || request.method() === "POST") {
      unexpected.push(url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await expect(link("Try the Orders interview")).toBeVisible();
  await link("Try the Orders interview").click();
  await page.getByLabel("Your answer").fill("Private dispatch note");
  await expect(page.getByText("Saved on this device", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your answer")).toHaveValue("Private dispatch note");
  await link("Explore approved pricing decisions").click();
  await page.getByLabel("Ask a question").fill("Can I enable coupons?");
  await button("Ask KTPilot").click();
  await expect(page.getByRole("region", { name: "Answer" })).toContainText("written QA approval");
  const download = page.waitForEvent("download");
  await button("Download Markdown").click();
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("pricing.py#L4");
  expect(text).not.toContain("Private dispatch note");
  await button("Start Reverse KT").click();
  await page.getByLabel("Your approach").fill("Ask QA first");
  await button("Compare with evidence").click();
  await expect(page.getByRole("region", { name: "Suggested review" })).toContainText("written QA approval");
  await button("Simulate branch change").click();
  await expect(page.getByText(/Branch has changed/)).toBeVisible();
  await button("Reset simulation").click();
  await link("Inspect the checkout flow").click();
  await expect(page.getByRole("heading", { name: "Checkout flow" })).toBeVisible();
  expect(unexpected).toEqual([]);
});
