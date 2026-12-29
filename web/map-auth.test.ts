import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GET, POST } from "./app/projects/github/route";
import { saveGrant, readGrant } from "./app/projects/github/grants";
import {
  saveDraft,
  attachVerifiedPin,
  loadProjects,
} from "./app/projects/store";

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: "owner", sessionId: "demo" }),
}));
const key = JSON.stringify(["owner", "demo"]);
const origin = "http://localhost:3218";
const url = origin + "/projects/github";
const pin = { repo: "demo/shop", branch: "main", sha: "a".repeat(40) };
let id: string, dir: string;
const pair = {
  access_token: "fresh",
  expires_in: 3600,
  refresh_token: "new-refresh",
  refresh_token_expires_in: 7200,
};
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "kt-map-auth-"));
  for (const [name, value] of Object.entries({
    KTPILOT_DRAFT_DB: join(dir, "test.sqlite"),
    KTPILOT_GRANT_KEY: "a".repeat(64),
    GITHUB_APP_ORIGIN: origin,
    GITHUB_APP_CLIENT_ID: "demo",
    GITHUB_APP_CLIENT_SECRET: "demo",
    GITHUB_APP_SLUG: "demo",
    CLERK_SECRET_KEY: "fixture",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "fixture",
  }))
    vi.stubEnv(name, value);
  id = (
    await saveDraft("owner", {
      name: "Shop",
      role: "transfer",
      description: "Demo",
      domain: "",
      notes: "",
    })
  ).id;
  await attachVerifiedPin("owner", id, pin);
  await saveGrant(key, {
    token: "old",
    refresh: "old-refresh",
    accessUntil: Date.now() + 60000,
    expires: Date.now() + 120000,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

function map(publicPreview = false) {
  return POST(
    new Request(url, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        ...pin,
        publicPreview,
        tree: true,
        map: true,
      }),
    }),
  );
}
function fixture(fail: "branch" | "tree" | "files" | "always" | "public") {
  let rotations = 0;
  vi.stubGlobal("fetch", async (target: string, init: RequestInit) => {
    if (target.endsWith("/access_token")) {
      rotations++;
      expect(String(init.body)).toContain("refresh_token=old-refresh");
      return Response.json(pair);
    }
    const auth = new Headers(init.headers).get("Authorization");
    if (fail === "public") expect(auth).toBeNull();
    if (target.includes("/user/installations?"))
      return Response.json({
        installations: [{ id: 1, permissions: { contents: "read" } }],
      });
    if (target.includes("/repositories?"))
      return Response.json({
        repositories: [
          { id: 1, full_name: pin.repo, default_branch: "main", private: true },
        ],
      });
    if (fail === "branch" && target.includes("/branches?"))
      return auth === "Bearer old"
        ? new Response(null, { status: 401 })
        : Response.json([{ name: "main", commit: { sha: pin.sha } }]);
    expect(target).toContain(pin.sha);
    const tree = target.includes("/git/trees/");
    if (
      fail === "always" ||
      fail === "public" ||
      (auth === "Bearer old" && tree === (fail === "tree"))
    )
      return new Response(null, { status: 401 });
    if (tree)
      return Response.json({
        truncated: false,
        tree: ["a.ts", "b.ts"].map((path) => ({
          type: "blob",
          path,
          mode: "100644",
          size: 20,
        })),
      });
    return new Response("export const a = 1;");
  });
  return () => rotations;
}

test.each(["tree", "files"] as const)(
  "a 401 reading %s renews once and completes the pinned map",
  async (fail) => {
    const count = fixture(fail);
    expect(await (await map()).json()).toEqual({ mapped: 2 });
    expect(count()).toBe(1);
    expect((await loadProjects()).drafts[0].pin).toEqual(pin);
  },
);
test("repeated 401s stop at one renewal and public reads never use credentials", async () => {
  const count = fixture("always");
  expect(await (await map()).json()).toMatchObject({ authorize: true });
  expect(count()).toBe(1);
  await attachVerifiedPin("owner", id, { ...pin, publicPreview: true });
  const anonymous = fixture("public");
  const result = await (await map(true)).json();
  expect(result).not.toHaveProperty("authorize");
  expect(result.error).toBe("Cannot read this revision.");
  expect(anonymous()).toBe(0);
});
test("map callback restores the file, keeps access during authorization and returns to the map on cancellation", async () => {
  const begin = async () => {
    const start = await GET(
      new Request(
        url +
          "?start=" +
          id +
          "&map=1&file=src%2Fa.ts&rebuild=1&returnTo=https://example.invalid",
      ),
    );
    return new URL(start.headers.get("location")!).searchParams.get("state");
  };
  const state = await begin();
  const next = await begin();
  expect.soft((await readGrant(key))?.token).toBe("old");
  const denied = await GET(
    new Request(url + "?state=" + state + "&error=access_denied"),
  );
  expect
    .soft(denied.headers.get("location"))
    .toContain("/projects/map?id=" + id + "&mapAuth=failed");
  expect.soft((await readGrant(key))?.token).toBe("old");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(pair)),
  );
  const result = await GET(
    new Request(url + "?state=" + next + "&code=fixture"),
  );
  const location = new URL(result.headers.get("location")!);
  expect(location.origin + location.pathname).toBe(origin + "/projects/map");
  expect(Object.fromEntries(location.searchParams)).toEqual({
    id,
    mapAuth: "rebuild",
    file: "src/a.ts",
  });
  expect((await readGrant(key))?.token).toBe("fresh");
});
test("handover retries rejected branch access once", async () => {
  const rotations = fixture("branch");
  const result = await POST(
    new Request(url, {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify({ id, checkRevision: true }),
    }),
  );
  expect((await result.json()).revision?.head).toBe(pin.sha);
  expect(rotations()).toBe(1);
});
test("handover returns on denied authorization", async () => {
  const start = await GET(new Request(url + "?start=" + id + "&handover=1"));
  const state = new URL(start.headers.get("location")!).searchParams.get(
    "state",
  );
  const denied = await GET(
    new Request(url + "?state=" + state + "&error=access_denied"),
  );
  expect(denied.headers.get("location")).toBe(
    origin + "/projects/knowledge?project=" + id + "&handoverAuth=failed",
  );
});

vi.mock("./app/projects/ai", () => ({
  understand: vi.fn(async () => ({ findings: [] })),
  generateQuestions: vi.fn(async () => ({ questions: [] })),
}));
test.each(["branch", "save", "review", "sources", "overview", "questions"])(
  "shared recovery completes %s",
  async (flow) => {
    const { understand, generateQuestions } = await import("./app/projects/ai");
    vi.clearAllMocks();
    vi.stubEnv("CI", "false");
    vi.stubEnv("GROQ_API_KEY", "fixture");
    const branch = flow === "branch" || flow === "save";
    const count = fixture(
      branch ? "branch" : flow === "review" ? "tree" : "files",
    );
    const input = branch
      ? flow === "save"
        ? pin
        : { repo: pin.repo }
      : {
          ...pin,
          tree: true,
          visibility: true,
          paths: flow === "review" ? undefined : ["a.ts", "b.ts"],
          ai: flow === "overview" || flow === "questions",
          confirmed: true,
          allowPrivate: true,
          kt: flow === "questions" ? { approved: true } : undefined,
        };
    const result = await POST(
      new Request(url, {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...input }),
      }),
    );
    const data = await result.json();
    const field = {
      branch: "branches",
      save: "pin",
      review: "tree",
      sources: "files",
      overview: "findings",
      questions: "questions",
    }[flow]!;
    expect(data).toHaveProperty(field);
    expect(count()).toBe(1);
    expect(understand).toHaveBeenCalledTimes(flow === "overview" ? 1 : 0);
    expect(generateQuestions).toHaveBeenCalledTimes(
      flow === "questions" ? 1 : 0,
    );
  },
);
