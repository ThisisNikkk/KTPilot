import { expect, test } from "@playwright/test";
import { orders } from "../sample.json";

test("public story connects the proposal to approved evidence and resets", async ({
  page,
}) => {
  await page.goto("/");
  const title = page.getByRole("heading", { level: 1 });
  await expect(title).toHaveText(
    "Your code remembers what. KTPilot remembers why.",
  );
  await expect(title).toHaveCSS("font-family", /Host Grotesk/);
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Sign in" }),
  ).toHaveAttribute("href", "/sign-in");
  await page.getByRole("link", { name: "Try interactive demo" }).click();
  const demo = page.getByRole("region", { name: "Orders simulation" });
  await expect(demo).toContainText("Remove the coupon module");
  await expect(demo).not.toContainText(orders.decision.quote);
  await demo.getByRole("button", { name: "Accept suggestion" }).click();
  await expect(demo).toContainText(orders.decision.quote);
  await expect(demo).toContainText(orders.decision.id);
  await expect(demo).toContainText("keep it disabled");
  await expect(
    demo.getByRole("heading", { name: "Revised plan" }),
  ).toBeFocused();
  await demo.getByRole("button", { name: "Replay demo" }).click();
  await expect(demo).not.toContainText(orders.decision.quote);
  await demo.getByRole("button", { name: "Check handover" }).press("Enter");
  await expect(demo).toContainText(orders.decision.location);
  await demo.getByRole("link", { name: "Explore full demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(
    page.getByRole("heading", { name: "Checkout flow" }),
  ).toBeVisible();
  await expect(page.locator(".brand path").first()).toHaveAttribute(
    "fill",
    "#FF5C00",
  );
});

test("narrow public pages include security, reduced motion and sample access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("img", { name: /knowledge network/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Check handover" }).click();
  await expect(
    page.getByText(orders.decision.quote, { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page
    .getByRole("link", { name: "Security", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/security$/);
  await expect(page.getByRole("main")).toContainText("membership");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.getByRole("link", { name: "Demo", exact: true }).first().click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("the code and decision reconnect in the visible ticket", async ({
  page,
}) => {
  await page.goto("/");
  const ticket = page.getByRole("region", { name: "Orders simulation" });
  const network = page.getByRole("button", {
    name: "Replay network animation",
  });
  await network.click();
  await ticket.getByRole("button", { name: "Check handover" }).click();
  const source = ticket.getByRole("link", { name: "pricing.py:11" });
  await expect(source).toHaveAttribute(
    "href",
    orders.nodes.find((n) => n.symbol === "calculate_total")!.url,
  );
  await expect(source).toBeInViewport();
  await expect(
    ticket.getByRole("img", { name: "Code linked to ORD-K17" }),
  ).toBeInViewport();
  await ticket.getByRole("button", { name: "Replay demo" }).click();
  await expect(
    ticket.getByRole("img", { name: "Handover disconnected" }),
  ).toBeVisible();
});
