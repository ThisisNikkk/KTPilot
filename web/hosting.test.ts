import { test, expect, vi } from "vitest";
import { mkdtempSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "test" }),
}));
import { saveDraft } from "./app/projects/store";

test("hosted requests never silently persist to local disk", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-host-"));
  const file = join(dir, "local.sqlite");
  vi.stubEnv("KTPILOT_DRAFT_DB", file);
  vi.stubEnv("VERCEL", "1");
  try {
    for (const url of ["", "postgres://test:test@127.0.0.1:1/postgres"]) {
      vi.stubEnv("KTPILOT_WEB_DATABASE_URL", url);
      await expect(
        saveDraft("test", {
          name: "Orders",
          description: "Example",
          domain: "",
          role: "transfer",
          notes: "",
        }),
      ).rejects.toThrow();
      expect(existsSync(file)).toBe(false);
    }
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Vercel deploys the Next server and keeps local state outside the upload", async () => {
  const { readFile } = await import("node:fs/promises");
  const ignore = (await readFile(".vercelignore", "utf8")).split(/\r?\n/);
  expect(ignore).toEqual(
    expect.arrayContaining(["private/", ".env*", ".next/", "test-results/"]),
  );
  expect(JSON.parse(await readFile("vercel.json", "utf8")).framework).toBe(
    "nextjs",
  );
});

test("production functions run near the Frankfurt database", async () => {
  const { readFile } = await import("node:fs/promises");
  expect(JSON.parse(await readFile("vercel.json", "utf8")).regions).toEqual([
    "fra1",
  ]);
});
