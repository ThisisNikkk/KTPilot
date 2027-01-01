import { test, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "worker" }),
}));
test("Postgres preserves reservations, drafts and session grants across workers", async () => {
  const url = process.env.KTPILOT_WEB_DATABASE_URL;
  if (!url || new URL(url).hostname !== "127.0.0.1")
    throw Error("Use disposable PostgreSQL");
  const first = await import("./app/projects/store");
  await first.saveDraft("worker", {
    name: "Orders",
    description: "Demo",
    domain: "",
    role: "transfer",
    notes: "",
  });
  const release = await first.reserveAnalysis("worker");
  vi.resetModules();
  const second = await import("./app/projects/store");
  expect((await second.loadProjects()).drafts[0].name).toBe("Orders");
  expect(await second.reserveAnalysis("worker")).toBeNull();
  await release!();
  const grants = await import("./app/projects/github/grants");
  await grants.saveGrant("session", {
    token: "fictional",
    expires: Date.now() + 60000,
  });
  vi.resetModules();
  const other = await import("./app/projects/github/grants");
  expect((await other.readGrant("session"))?.token).toBe("fictional");
  expect(await other.readGrant("else")).toBeUndefined();
  await other.clearGrant("session");
  expect(await grants.readGrant("session")).toBeUndefined();
});

test("delete project with the hosted runtime role", async () => {
  const { saveDraft, deleteDraft, loadProjects } =
    await import("./app/projects/store");
  const { id } = await saveDraft("worker", {
    name: "Shipping",
    description: "Fees",
  });
  await deleteDraft("worker", id);
  expect((await loadProjects()).drafts.some((d) => d.id === id)).toBe(false);
});
