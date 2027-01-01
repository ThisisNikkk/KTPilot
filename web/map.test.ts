import { test, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth }));
const files = [
  {
    path: "src/app/page.tsx",
    text: 'import {Tile} from "@/components/tile";\nexport default function Home(){return <Tile/>}',
  },
  {
    path: "src/components/tile.tsx",
    text: 'import {cost} from "../lib/cost";\nexport function Tile(){return <div>{cost()}</div>}',
  },
  {
    path: "src/lib/cost.ts",
    text: 'import "../components/tile";\nexport function cost(){return 42}',
  },
  {
    path: "src/unused.ts",
    text: '// import "./app/page";\nconst fake="call()";',
  },
  { path: "src/unsafe.ts", text: 'const password="dont-expose";' },
];
test("map resolves pinned JSX, calls, transitive impact, cycles and changed files without secret excerpts", async () => {
  const { extract } = await import("./app/projects/map/extract");
  const { impact, delta } = await import("./app/projects/map/model");
  const g = extract(files);
  expect(g.nodes).toHaveLength(4);
  expect(JSON.stringify(g)).not.toContain("dont-expose");
  expect(g.edges).toContainEqual(
    expect.objectContaining({
      from: files[0].path,
      to: files[1].path,
      line: 2,
      kind: "renders",
    }),
  );
  expect(g.edges).toContainEqual(
    expect.objectContaining({
      from: files[1].path,
      to: files[2].path,
      line: 2,
      kind: "calls",
    }),
  );
  expect(impact(g, files[2].path)).toEqual([files[1].path, files[0].path]);
  expect(
    delta(
      g,
      extract(
        files.map((f, i) =>
          i === 2 ? { ...f, text: f.text.replace("42", "43") } : f,
        ),
      ),
    ).affected,
  ).toContain(files[0].path);
});
test("stored map and review are scoped to the signed-in owner and revision", async () => {
  const { saveDraft, attachVerifiedPin } = await import("./app/projects/store");
  const { snapshot } = await import("./app/projects/map/storage");
  const { extract } = await import("./app/projects/map/extract");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("private-map-");
  vi.stubEnv("KTPILOT_DRAFT_DB", dir + "/test.sqlite");
  try {
    auth.mockResolvedValue({ userId: "owner" });
    const { id } = await saveDraft("owner", {
      name: "Demo",
      description: "Demo",
      domain: "",
      notes: "",
      role: "transfer",
    });
    const pin = { repo: "demo/shop", branch: "main", sha: "a".repeat(40) };
    await attachVerifiedPin("owner", id, pin);
    await snapshot("owner", id, pin, { graph: extract(files) });
    expect((await snapshot("owner", id, pin))?.graph?.nodes.length).toBe(4);
    expect(await snapshot("other", id, pin)).toBeNull();
    await attachVerifiedPin("owner", id, { ...pin, sha: "b".repeat(40) });
    expect(await snapshot("owner", id, pin)).toBeNull();
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("map API denies guests and stores an owner review for the correct pin", async () => {
  const { POST } = await import("./app/projects/map/api/route");
  const { saveDraft, attachVerifiedPin } = await import("./app/projects/store");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("private-map-");
  vi.stubEnv("KTPILOT_DRAFT_DB", dir + "/test.sqlite");
  try {
    auth.mockResolvedValue({ userId: "owner" });
    const { id } = await saveDraft("owner", {
      name: "Shop",
      description: "Test",
      notes: "",
      domain: "",
      role: "transfer",
    });
    const pin = { repo: "example/shop", sha: "d".repeat(40), branch: "main" };
    const post = (data = {}) =>
      POST(
        new Request("http://localhost/projects/map/api", {
          method: "POST",
          headers: {
            origin: "http://localhost",
            "content-type": "application/json",
          },
          body: JSON.stringify({ id, ...data }),
        }),
      );
    expect((await post()).status).toBe(409);
    await attachVerifiedPin("owner", id, pin);
    const review = {
      edited: "Shop",
      overview: "Shop",
      evidence: [],
      count: 1,
      approved: false,
      skipped: [],
      languages: [],
      gaps: [],
    };
    expect((await post({ pin, review, paths: ["index.ts"] })).status).toBe(200);
    expect(await (await post()).json()).toMatchObject({
      review,
      used: 0,
      name: "Shop",
    });
    expect(
      (await post({ pin: { ...pin, sha: "b".repeat(40) }, review, paths: [] }))
        .ok,
    ).toBe(false);
    auth.mockResolvedValue({ userId: "guest" });
    expect((await post()).status).toBe(403);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("authorized GitHub map generation reads only safe pinned files, no model", async () => {
  const { POST } = await import("./app/projects/github/route");
  const { saveDraft, attachVerifiedPin } = await import("./app/projects/store");
  const { snapshot } = await import("./app/projects/map/storage");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("private-map-");
  vi.stubEnv("KTPILOT_DRAFT_DB", dir + "/test.sqlite");
  vi.stubEnv("CLERK_SECRET_KEY", "test");
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test");
  vi.stubEnv("GITHUB_APP_ORIGIN", "");
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        truncated: false,
        tree: [files[0].path, ".env"].map((path) => ({
          path,
          mode: "100644",
          type: "blob",
          size: 90,
        })),
      }),
    )
    .mockResolvedValueOnce(new Response(files[0].text));
  vi.stubGlobal("fetch", fetcher);
  try {
    auth.mockResolvedValue({ userId: "owner", sessionId: "s" });
    const { id } = await saveDraft("owner", {
      name: "Shop",
      description: "Test",
      notes: "",
      domain: "",
      role: "transfer",
    });
    const pin = {
      publicPreview: true as const,
      repo: "example/shop",
      sha: "d".repeat(40),
      branch: "main",
    };
    await attachVerifiedPin("owner", id, pin);
    const res = await POST(
      new Request("http://localhost/projects/github", {
        method: "POST",
        headers: {
          origin: "http://localhost",
          "content-type": "application/json",
        },
        body: JSON.stringify({ id, ...pin, tree: true, map: true }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await snapshot("owner", id, pin))?.graph?.nodes[0].path).toBe(
      files[0].path,
    );
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("context ranks linked modules, excludes stale evidence and flags missing reasoning terms", async () => {
  const { extract } = await import("./app/projects/map/extract");
  const { rank, feedback, prioritize } =
    await import("./app/projects/map/model");
  const g = extract(files);
  const row = {
    question: "rule",
    feature: "fees",
    fields: {
      decision: "Check written approval",
      exceptions: "",
      rationale: "",
      unknowns: "",
    },
    status: "current" as const,
  };
  const records = [
    { ...row, path: files[3].path },
    { ...row, path: files[2].path },
    { ...row, path: files[0].path, status: "stale" as const },
  ];
  expect(rank(records, "Home", g)[0].path).toBe(files[2].path);
  expect(rank(records, "Home", g)).toHaveLength(2);
  expect(feedback("Check approval", row.fields.decision)).toContain("written");
  expect(
    prioritize(
      [{ path: files[2].path, priority: "Low", reason: "Needs review" }],
      g,
    )[0].priority,
  ).toBe("High");
});
test("selective rebuild reuses only unchanged blobs with identical selection", async () => {
  const { extract, plan } = await import("./app/projects/map/extract");
  const graph = extract(files.slice(0, 3));
  const listing = graph.nodes.map((n, i) => ({
    path: n.path,
    sha: i === 2 ? "b".repeat(40) : n.hash,
  }));
  const paths = listing.map((x) => x.path);
  expect(plan(graph, paths, listing).read).toEqual([files[2].path]);
  expect(plan(graph, paths.slice(1), listing).read).toEqual(paths.slice(1));
});
test("MCP capability is read only, expiring, project scoped and revocable", async () => {
  const { grant, resolveGrant } = await import("./app/projects/map/grant");
  const { saveDraft, attachVerifiedPin } = await import("./app/projects/store");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const dir = mkdtempSync("private-map-");
  vi.stubEnv("KTPILOT_DRAFT_DB", dir + "/test.sqlite");
  try {
    auth.mockResolvedValue({ userId: "owner" });
    const { id } = await saveDraft("owner", {
      name: "Shop",
      description: "Test",
      notes: "",
      domain: "",
      role: "transfer",
    });
    const pin = { repo: "demo/shop", branch: "main", sha: "a".repeat(40) };
    await attachVerifiedPin("owner", id, pin);
    expect(await grant("guest", id, pin, false)).toBeNull();
    const token = await grant("owner", id, pin, false);
    expect(await resolveGrant(token!, id, pin.sha)).toBe("owner");
    expect(await resolveGrant(token!, id, "b".repeat(40))).toBeNull();
    expect(await resolveGrant(token!, "another", pin.sha)).toBeNull();
    const { POST } = await import("./app/projects/map/context/route");
    const rpc = (bearer: string) =>
      POST(
        new Request("http://localhost/projects/map/context", {
          method: "POST",
          headers: {
            authorization: "Bearer " + bearer,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: {
              name: "get_task_context",
              arguments: { project: id, revision: pin.sha, task: "Shop" },
            },
          }),
        }),
      );
    expect((await rpc("invalid")).status).toBe(403);
    expect((await (await rpc(token!)).json()).result.content[0].text).toContain(
      pin.sha,
    );
    vi.useFakeTimers();
    vi.advanceTimersByTime(31 * 60 * 1000);
    try {
      expect(await resolveGrant(token!, id, pin.sha)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
    await grant("owner", id, pin, true);
    expect(await resolveGrant(token!, id, pin.sha)).toBeNull();
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("grouped app routes, root components and package imports have accurate map labels", async () => {
  const { extract } = await import("./app/projects/map/extract");
  const graph = extract([
    {
      path: "app/(root)/(home)/page.tsx",
      text: 'import Room from "@/components/Room";\nimport React from "react";\nexport default function Home(){return <Room/>}',
    },
    {
      path: "components/Room.tsx",
      text: "export default function Room(){return null}",
    },
    { path: "react.ts", text: "export const fake=true" },
    {
      path: "app/(root)/meeting/[id]/page.tsx",
      text: "export default function Join(){}",
    },
  ]);
  expect(graph.nodes.map((n) => n.title)).toMatchObject([
    "/",
    "Room",
    "fake",
    "/meeting/[id]",
  ]);
  expect(graph.nodes[1].kind).toBe("Component");
  expect(graph.nodes[0].external).toContain("react");
  expect(graph.edges.map((e) => e.kind)).toEqual(["imports", "renders"]);
});
