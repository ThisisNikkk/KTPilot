import { test, expect, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth }));
test("legacy project drafts drop the role and preserve the repository pin", async () => {
  const { draft } = await import("./app/projects/data");
  const project = {
    id: crypto.randomUUID(),
    name: "Shipping",
    description: "Costs",
    domain: "",
    notes: "",
    pin: { repo: "example/shipping", branch: "main", sha: "a".repeat(40) },
  };
  expect(draft.parse({ ...project, role: "manage" })).toEqual(project);
});

test("draft persistence validates each session, isolates accounts and never grants membership", async () => {
  const temp = mkdtempSync(join(tmpdir(), "ktpilot-project-test-"));
  try {
    vi.stubEnv("KTPILOT_DRAFT_DB", join(temp, "projects.sqlite"));
    vi.stubEnv("KTPILOT_WEB_ACCESS", JSON.stringify({ alice: ["reports"] }));
    const { saveDraft, loadProjects } = await import("./app/projects/store");
    const data = {
      name: " Shipping ",
      description: "Costs",
    };
    auth.mockResolvedValue({ userId: null });
    await expect(saveDraft("alice", data)).rejects.toThrow();
    auth.mockResolvedValue({ userId: "alice" });
    const draft = await saveDraft("alice", data);
    expect(draft.name).toBe("Shipping");
    expect(draft).not.toHaveProperty("role");
    expect(draft).not.toHaveProperty("domain");
    expect(draft).not.toHaveProperty("notes");
    expect((await loadProjects()).drafts).toEqual([draft]);
    expect((await loadProjects()).projects).toEqual(["reports"]);
    await expect(saveDraft("alice", { ...data, name: "  " })).rejects.toThrow();
    auth.mockResolvedValue({ userId: "bob" });
    await expect(saveDraft("alice", data)).rejects.toThrow();
    await expect(
      saveDraft("bob", { ...draft, name: "Hijack" }),
    ).rejects.toThrow();
    expect((await loadProjects()).drafts).toEqual([]);
    expect((await loadProjects()).projects).toEqual([]);
  } finally {
    vi.unstubAllEnvs();
    rmSync(temp, { recursive: true, force: true });
  }
});

test("delete project checks ownership and revokes the pinned map grant", async () => {
  const temp = mkdtempSync(join(tmpdir(), "ktpilot-delete-"));
  try {
    vi.stubEnv("KTPILOT_DRAFT_DB", join(temp, "drafts.sqlite"));
    const { saveDraft, attachVerifiedPin, loadProjects, deleteDraft } =
      await import("./app/projects/store");
    const { grant, resolveGrant } = await import("./app/projects/map/grant");
    auth.mockResolvedValue({ userId: "alice" });
    const { id } = await saveDraft("alice", {
      name: "Orders",
      description: "Checkout",
    });
    const pin = { repo: "example/orders", branch: "main", sha: "a".repeat(40) };
    await attachVerifiedPin("alice", id, pin);
    const token = await grant("alice", id, pin, false);
    expect(await resolveGrant(token!)).toBe("alice");
    auth.mockResolvedValue({ userId: "bob" });
    await expect(deleteDraft("alice", id)).rejects.toThrow();
    await expect(deleteDraft("bob", id)).rejects.toThrow();
    auth.mockResolvedValue({ userId: null });
    await expect(deleteDraft("alice", id)).rejects.toThrow();
    auth.mockResolvedValue({ userId: "alice" });
    expect((await loadProjects()).drafts).toHaveLength(1);
    await deleteDraft("alice", id);
    expect((await loadProjects()).drafts).toEqual([]);
    expect(await resolveGrant(token!)).toBeNull();
    await expect(deleteDraft("alice", id)).rejects.toThrow();
  } finally {
    vi.unstubAllEnvs();
    rmSync(temp, { recursive: true, force: true });
  }
});
