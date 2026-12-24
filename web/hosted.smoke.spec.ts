import { test, vi, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import Workspace from "./app/workspace";
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "test_reader" }),
}));
import { readWorkspace } from "./app/server/workspace";
test("hosted context through FastAPI and rendering with simulated identity", async () => {
  vi.stubEnv(
    "KTPILOT_WEB_ACCESS",
    JSON.stringify({ test_reader: ["orders", "reports"] }),
  );
  for (const p of ["orders", "reports"]) {
    const data = await readWorkspace(p);
    expect(data.status).toBe("ready");
    if (data.status !== "ready") throw Error("unavailable");
    const html = renderToStaticMarkup(createElement(Workspace, { live: data }));
    console.log(
      p,
      data.notes.length,
      "approved notes",
      data.gaps.length,
      "warnings",
    );
    expect(html.includes("Live KT")).toBe(true);
    expect(html.includes("Client payment")).toBe(p === "orders");
    expect(html.includes("headerless")).toBe(p === "reports");
    if (p === "orders") {
      expect(data.notes.length).toBeGreaterThanOrEqual(3);
      expect(html.includes("QA")).toBe(true);
      expect(
        data.linked["pricing.py#calculate_total"].length,
      ).toBeGreaterThanOrEqual(3);
    }
    for (const k of ["ORDERS", "REPORTS"])
      expect(html.includes(process.env["KTPILOT_" + k + "_GRANT"]!)).toBe(
        false,
      );
  }
  vi.stubEnv("KTPILOT_ORDERS_GRANT", process.env.KTPILOT_REPORTS_GRANT);
  expect((await readWorkspace("orders")).status).toBe("expired");
}, 50000);
