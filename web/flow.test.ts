import { test, expect } from "vitest";
test("offline sample keeps source evidence and separates conditional impact", async () => {
  const { default: projects } = await import("./sample.json");
  const orders = projects.orders;
  expect(orders.nodes).toHaveLength(7);
  const discount = orders.nodes.find((n) => n.symbol === "coupon_discount")!;
  expect(discount.impact.conditional).toContain("service.py#checkout");
  expect(discount.impact.direct).toEqual([]);
  expect(discount.url).toContain(orders.revision);
  expect(JSON.stringify(projects.reports)).not.toContain("coupon");
});
