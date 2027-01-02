import { test, expect, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => vi.fn());
const model = vi.hoisted(() => vi.fn());
vi.mock("./app/projects/groq", () => ({ runGroq: model }));
vi.mock("@clerk/nextjs/server", () => ({ auth }));
import { GET, POST } from "./app/projects/github/route";
import { saveDraft, loadProjects } from "./app/projects/store";

test("GitHub authorization is session-bound, checks installation access and pins the verified branch only", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-git-"));
  try {
    const origin = "http://localhost:3218",
      url = origin + "/projects/github";
    for (const [key, value] of Object.entries({
      KTPILOT_DRAFT_DB: join(dir, "sample.sqlite"),
      GITHUB_APP_CLIENT_ID: "fixture",
      GITHUB_APP_CLIENT_SECRET: "fixture-secret",
      GITHUB_APP_SLUG: "fixture",
      GITHUB_APP_ORIGIN: origin,
      CLERK_SECRET_KEY: "fixture",
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "fixture",
    }))
      vi.stubEnv(key, value);
    const user = { userId: "alice", sessionId: "one" };
    auth.mockResolvedValue(user);
    const data = {
      name: "Orders",
      description: "Example",
      domain: "",
      notes: "",
      role: "manage",
    };
    const draft = await saveDraft("alice", data);
    const get = (query: string) => GET(new Request(url + "?" + query));
    const post = (body = {}) =>
      POST(
        new Request(url, {
          method: "POST",
          headers: { Origin: origin, "content-type": "application/json" },
          body: JSON.stringify({ id: draft.id, ...body }),
        }),
      );
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "");
    expect
      .soft((await get("start=" + draft.id)).headers.get("location"))
      .toBe("/projects");
    expect
      .soft(await (await post()).json())
      .toEqual({ publicOnly: true, repos: [] });
    const publicPin = {
      repo: "example/public",
      branch: "main",
      sha: "d".repeat(40),
      publicPreview: true as const,
    };
    const publicAccess = () =>
      fetcher
        .mockResolvedValueOnce(
          Response.json({
            full_name: publicPin.repo,
            private: false,
            default_branch: "main",
          }),
        )
        .mockResolvedValueOnce(
          Response.json([{ name: "main", commit: { sha: publicPin.sha } }]),
        );
    publicAccess();
    expect((await post({ ...publicPin, sha: "e".repeat(40) })).ok).toBe(false);
    publicAccess();
    expect(await (await post(publicPin)).json()).toEqual({ pin: publicPin });
    expect((await loadProjects()).drafts[0].pin).toEqual(publicPin);
    expect(fetcher).toHaveBeenCalledTimes(4);
    publicAccess();
    expect
      .soft(await (await post({ checkRevision: true })).json())
      .toMatchObject({ revision: { head: publicPin.sha, status: "matched" } });
    fetcher
      .mockResolvedValueOnce(
        Response.json({
          full_name: publicPin.repo,
          private: false,
          default_branch: "main",
        }),
      )
      .mockResolvedValueOnce(Response.json([]));
    expect
      .soft(await (await post({ checkRevision: true })).json())
      .toMatchObject({ revision: { head: null, status: "missing" } });
    fetcher.mockReset();
    vi.stubEnv("CI", "false");
    vi.stubEnv("GROQ_API_KEY", "fixture");
    const publicRun = async () => {
      fetcher
        .mockResolvedValueOnce(
          Response.json({
            truncated: false,
            tree: [
              { type: "blob", mode: "100644", path: "README.md", size: 10 },
            ],
          }),
        )
        .mockResolvedValueOnce(new Response("# Orders"));
      model.mockResolvedValue({
        findings: [{ claim: "Orders", kind: "Observed", source: 1, line: 1 }],
        gaps: [],
      });
      return post({
        ...publicPin,
        tree: true,
        paths: ["README.md"],
        ai: true,
        confirmed: true,
      });
    };
    expect.soft((await publicRun()).status).toBe(200);
    expect
      .soft(
        fetcher.mock.calls
          .slice(0)
          .every(([, opts]) => !opts.headers?.Authorization),
      )
      .toBe(true);
    fetcher.mockReset();
    model.mockReset();
    fetcher.mockClear();
    vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "fixture-secret");
    const start = await get("start=" + draft.id + "&choose=1");
    expect(start.status).toBe(302);
    const redirect = new URL(start.headers.get("location")!);
    expect(redirect.hostname).toBe("github.com");
    expect(redirect.searchParams.get("code_challenge_method")).toBe("S256");
    const query =
      "state=" + redirect.searchParams.get("state") + "&code=example";
    auth.mockResolvedValueOnce({ ...user, sessionId: "two" });
    await get(query);
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce(
      Response.json({
        access_token: "test-token",
        expires_in: 60,
        refresh_token: "fixture-refresh",
        refresh_token_expires_in: 3600,
      }),
    );
    expect
      .soft((await get(query)).headers.get("location"))
      .toBe(origin + "/projects?github=" + draft.id + "&choose=1");
    await get(query);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const repo = {
      id: 7,
      full_name: "sample/orders",
      default_branch: "main",
      private: true,
    };
    const sha = "a".repeat(40);
    const access = () =>
      fetcher
        .mockResolvedValueOnce(
          Response.json({
            installations: [{ id: 4, permissions: { contents: "read" } }],
          }),
        )
        .mockResolvedValueOnce(Response.json({ repositories: [repo] }));
    access();
    const list = await post();
    expect(await list.json()).toEqual({
      repos: [repo],
      install:
        "https://github.com/apps/" +
        process.env.GITHUB_APP_SLUG +
        "/installations/new",
    });
    access();
    expect((await post({ repo: "other/private" })).ok).toBe(false);
    const pin = { repo: repo.full_name, branch: "release/test", sha };
    const branches = () => {
      access();
      fetcher.mockResolvedValueOnce(
        Response.json([{ name: pin.branch, commit: { sha } }]),
      );
    };
    branches();
    expect((await post({ ...pin, sha: "b".repeat(40) })).ok).toBe(false);
    branches();
    expect((await post(pin)).ok).toBe(true);
    fetcher
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(
        Response.json({
          access_token: "recovered",
          expires_in: 60,
          refresh_token: "rotated-refresh",
          refresh_token_expires_in: 3600,
        }),
      );
    access();
    expect((await (await post()).json()).repos).toEqual([repo]);
    expect(fetcher.mock.calls.at(-1)?.[1].headers.Authorization).toBe(
      "Bearer recovered",
    );
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 61000);
    fetcher.mockResolvedValueOnce(
      Response.json({
        access_token: "rotated",
        expires_in: 3600,
        refresh_token: "next",
        refresh_token_expires_in: 7200,
      }),
    );
    access();
    const changed = "b".repeat(40);
    fetcher.mockResolvedValueOnce(
      Response.json([{ name: pin.branch, commit: { sha: changed } }]),
    );
    const check = await post({
      checkRevision: true,
      repo: "untrusted/name",
      branch: "fake",
      sha: changed,
    });
    clock.mockRestore();
    expect(fetcher.mock.calls.at(-1)?.[1].headers.Authorization).toBe(
      "Bearer rotated",
    );
    expect(
      fetcher.mock.calls.some(
        ([url, opts]) =>
          String(url).endsWith("/access_token") &&
          opts.body.get("refresh_token") === "fixture-refresh",
      ),
    ).toBe(true);
    expect
      .soft(await check.json())
      .toMatchObject({ revision: { head: changed, status: "changed" } });
    expect
      .soft(String(fetcher.mock.calls.at(-1)?.[0]))
      .toContain("/repos/" + pin.repo + "/branches");
    expect((await loadProjects()).drafts[0].pin).toEqual(pin);
    fetcher.mockReset();
    access();
    const tree = {
      truncated: false,
      tree: [{ type: "blob", mode: "100644", path: "README.md", size: 20 }],
    };
    fetcher.mockResolvedValueOnce(Response.json(tree));
    expect(await (await post({ ...pin, tree: true })).json()).toEqual(tree);
    expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain(
      "/git/trees/" + sha + "?recursive=1",
    );
    access();
    fetcher.mockResolvedValueOnce(Response.json(tree));
    expect((await post({ ...pin, tree: true, paths: [".env"] })).ok).toBe(
      false,
    );
    access();
    fetcher
      .mockResolvedValueOnce(Response.json(tree))
      .mockResolvedValueOnce(new Response("# Shipping"));
    expect(
      await (await post({ ...pin, tree: true, paths: ["README.md"] })).json(),
    ).toEqual({ files: [{ path: "README.md", text: "# Shipping" }] });
    expect(String(fetcher.mock.calls.at(-1)?.[0])).toContain(
      "/contents/README.md?ref=" + sha,
    );
    expect((await loadProjects()).drafts[0]).toMatchObject({ pin });
    const ai = { ...pin, tree: true, paths: ["README.md"], ai: true };
    vi.stubEnv("CI", "false");
    vi.stubEnv("KTPILOT_AI_USER", "alice");
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await post({ ...ai, confirmed: true })).status).toBe(503);
    vi.stubEnv("GROQ_API_KEY", "fixture");
    expect((await post(ai)).ok).toBe(false);
    expect(model).not.toHaveBeenCalled();
    fetcher.mockReset();
    access();
    expect((await post({ ...ai, confirmed: true })).status).toBe(403);
    const analyze = () => {
      access();
      fetcher
        .mockResolvedValueOnce(Response.json(tree))
        .mockResolvedValueOnce(
          new Response("# Shipping\nOrders ship after payment."),
        );
      return post({ ...ai, confirmed: true, allowPrivate: true });
    };
    const finding = {
      claim: "Payment precedes dispatch.",
      source: 1,
      line: 2,
      kind: "Observed",
    };
    model.mockResolvedValueOnce({
      findings: [finding],
      gaps: ["Retry behavior is unknown."],
    });
    const report = await (await analyze()).json();
    expect(report.findings?.[0]).toMatchObject({
      claim: finding.claim,
      path: "README.md",
      line: 2,
      quote: "Orders ship after payment.",
    });
    model.mockResolvedValueOnce({
      findings: [{ ...finding, line: 999 }],
      gaps: [],
    });
    expect((await analyze()).ok).toBe(false);
    vi.stubEnv("KTPILOT_AI_USER", "other");
    model.mockResolvedValueOnce({ findings: [finding], gaps: [] });
    expect((await analyze()).ok).toBe(true);
    auth.mockResolvedValue({ userId: "bob", sessionId: "two" });
    expect(
      (await post({ ...ai, confirmed: true, allowPrivate: true })).status,
    ).toBe(403);
    expect(model).toHaveBeenCalledTimes(3);
    auth.mockResolvedValue(user);
    model.mockResolvedValue({ findings: [finding], gaps: [] });
    expect((await analyze()).status).toBe(200);
    expect.soft((await analyze()).status).toBe(429);
    auth.mockResolvedValue({ userId: "bob", sessionId: "two" });
    const second = await saveDraft("bob", data);
    const { attachVerifiedPin } = await import("./app/projects/store");
    await attachVerifiedPin("bob", second.id, publicPin);
    fetcher.mockReset();
    const originalId = draft.id;
    draft.id = second.id;
    expect.soft((await publicRun()).status).toBe(200);
    const question = {
      feature: "Dispatch",
      priority: "High",
      question: "When is dispatch blocked?",
      reason: "The hold rule is missing.",
      source: 1,
    };
    const review = {
      approved: true,
      overview: "Orders await payment.",
      evidence: [{ path: "README.md", line: 1, quote: "# Orders" }],
    };
    const ask = async (input: unknown, questions: unknown[] = [question]) => {
      model.mockResolvedValue({ questions });
      fetcher
        .mockReset()
        .mockResolvedValueOnce(
          Response.json({
            truncated: false,
            tree: [
              { type: "blob", mode: "100644", path: "README.md", size: 8 },
            ],
          }),
        )
        .mockResolvedValueOnce(new Response("# Orders"));
      return post({
        ...publicPin,
        tree: true,
        paths: ["README.md"],
        ai: true,
        confirmed: true,
        kt: input,
      });
    };
    model.mockClear();
    expect.soft((await ask({ ...review, approved: false })).status).toBe(400);
    expect
      .soft((await ask({ ...review, overview: "password = fictional" })).status)
      .toBe(400);
    expect
      .soft(
        (
          await ask({
            ...review,
            evidence: [{ ...review.evidence[0], quote: "Fake" }],
          })
        ).status,
      )
      .toBe(400);
    expect.soft(model).not.toHaveBeenCalled();
    const result = await (
      await ask(review, [
        { ...question, priority: "Low", question: "Who owns dispatch?" },
        question,
      ])
    ).json();
    expect
      .soft(result.questions?.[0])
      .toMatchObject({ ...question, ...review.evidence[0] });
    expect
      .soft(model)
      .toHaveBeenCalledWith(
        expect.stringContaining(review.overview),
        "questions",
      );
    expect
      .soft((await ask(review, [{ ...question, source: 2 }])).status)
      .toBe(502);
    expect.soft((await ask(review, [question, question])).status).toBe(502);
    expect
      .soft(await (await ask(review, [])).json())
      .toEqual({ questions: [] });
    expect.soft((await ask(review)).status).toBe(429);
    expect.soft(model).toHaveBeenCalledTimes(4);
    draft.id = originalId;
    auth.mockResolvedValue(user);
    expect(
      await saveDraft("alice", { ...draft, pin: { ...pin, sha: "fake" } }),
    ).toMatchObject({ pin });
    auth.mockResolvedValue({ userId: "bob", sessionId: "one" });
    expect((await post()).ok).toBe(false);
    expect(fetcher.mock.calls.map(([u]) => String(u))).not.toContainEqual(
      expect.stringContaining("other/private"),
    );
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("active runs and rolling starts are scoped to each account", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-limit-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  vi.useFakeTimers();
  try {
    const { understand } = await import("./app/projects/ai");
    const files = [{ path: "README.md", text: "Orders" }];
    model.mockResolvedValue({
      findings: [{ claim: "Orders", kind: "Observed", source: 1, line: 1 }],
      gaps: [],
    });
    const run = (owner: string) => understand(files, owner);
    const first = run("alice");
    const duplicate = run("alice");
    const other = run("bob");
    expect(await duplicate).toBeNull();
    expect(await other).toBeTruthy();
    await first;
    for (let i = 0; i < 4; i++) expect(await run("alice")).toBeTruthy();
    expect(await run("alice")).toBeNull();
    expect(await run("bob")).toBeTruthy();
    vi.advanceTimersByTime(3600000);
    expect(await run("alice")).toBeTruthy();
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("standalone Groq tokens never reach the shared provider", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-screen-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const token = "gsk_" + "x".repeat(48);
    model.mockResolvedValue({
      findings: [{ claim: "Orders", kind: "Observed", source: 1, line: 1 }],
      gaps: [],
    });
    await understand(
      [
        { path: "README.md", text: "Orders" },
        { path: "docs.md", text: token },
      ],
      "alice",
    );
    expect(model.mock.calls.at(-1)?.[0]).not.toContain(token);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("configured local grants survive module restart encrypted and session scoped", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-grant-"));
  try {
    vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "local.sqlite"));
    vi.stubEnv("KTPILOT_GRANT_KEY", "a".repeat(64));
    const grants = await import("./app/projects/github/grants");
    await grants.saveGrant("restart", {
      token: "fixture-token",
      expires: Date.now() + 60000,
    });
    vi.resetModules();
    const fresh = await import("./app/projects/github/grants");
    expect((await fresh.readGrant("restart"))?.token).toBe("fixture-token");
    expect(await fresh.readGrant("other")).toBeUndefined();
    expect(
      (await import("node:fs"))
        .readFileSync(join(dir, "local.sqlite"))
        .includes("fixture-token"),
    ).toBe(false);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("overview samples implementation beyond imports in a 48-file selection with exact citations", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-context-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const { extract } = await import("./app/projects/map/extract");
    const files = Array.from({ length: 48 }, (_, i) => ({
      path: "lib/task" + i + ".ts",
      text:
        'import { helper } from "library";\n'.repeat(18) +
        "export async function task" +
        i +
        '(){\n  return fetch("/api/task' +
        i +
        '");\n}',
    }));
    model.mockResolvedValueOnce({
      findings: [
        {
          claim: "Task 47 requests its endpoint.",
          kind: "Observed",
          source: 48,
          line: 20,
        },
      ],
      gaps: [],
    });
    const result = await understand(files, "fiction", extract(files));
    expect(result?.findings[0]).toMatchObject({
      path: "lib/task47.ts",
      line: 20,
      quote: '  return fetch("/api/task47");',
    });
    const payload = model.mock.calls.at(-1)![0];
    expect(Buffer.byteLength(payload)).toBeLessThanOrEqual(16000);
    const lines: string[] = JSON.parse(payload).flatMap(
      (s: { lines: string[] }) => s.lines,
    );
    expect(lines.filter((l) => l.includes("return fetch"))).toHaveLength(48);
    expect(lines.join("").length).toBeLessThanOrEqual(11500);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("overview keeps a conditional outcome with the action and validates the full range", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-window-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand, generateQuestions } = await import("./app/projects/ai");
    const { extract } = await import("./app/projects/map/extract");
    const flow = [
      "  const order = await saveOrder(input);",
      "",
      "  if (order) {",
      '    router.push("/receipt");',
    ];
    const files = Array.from({ length: 48 }, (_, i) => ({
      path: "orders/form" + i + ".tsx",
      text: [
        'import { saveOrder, Banner, Label, Form, Field, Icon, Heading } from "./widgets";',
        "export async function submit() {",
        ...flow,
        "  }",
        "  return <Form>",
        "    <Banner title={order.title} />",
        "    <Field name={order.name}/>",
        "    <Icon name={order.icon}/>",
        "    <Heading level={2}/>",
        "    <Label text={order.description} />",
        "  </Form>;",
        "}",
        ...Array.from(
          { length: 8 },
          (_, j) => "export const option" + j + " = { enabled: true };",
        ),
      ].join("\r\n"),
    }));
    files.push({
      path: "orders/widgets.tsx",
      text: "export function saveOrder() {}",
    });
    const finding = {
      claim: "If saveOrder returns a truthy order, submit calls router.push.",
      kind: "Observed",
      source: 1,
      line: 3,
      endLine: 6,
    };
    const graph = extract(files);
    model.mockResolvedValueOnce({ findings: [finding], gaps: [] });
    const report = await understand(files, "fiction", graph);
    const first = JSON.parse(model.mock.calls.at(-1)![0])[0];
    expect(first.lines).toContain("6|" + flow[3]);
    expect(first.lines).toContain("5|" + flow[2]);
    expect(report?.findings[0].quote).toBe(flow.join("\n"));
    const evidence = { path: files[0].path, line: 3, quote: flow.join("\n") };
    const draft = {
      approved: true,
      overview: finding.claim,
      evidence: [evidence],
    };
    model.mockResolvedValueOnce({ questions: [] });
    expect(await generateQuestions(files, "fiction", draft)).toEqual({
      questions: [],
    });
    expect(
      await generateQuestions(files, "fiction", {
        ...draft,
        evidence: [
          {
            ...evidence,
            quote: evidence.quote.replace("if (order)", "if (!order)"),
          },
        ],
      }),
    ).toBe("invalid");
    model.mockResolvedValueOnce({
      findings: [{ ...finding, endLine: 99 }],
      gaps: [],
    });
    await expect(understand(files, "fiction", graph)).rejects.toThrow(
      "Unknown evidence",
    );
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a multiline guarded action stays complete under competing files and unsupported spans are omitted", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-multiline-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const block = [
      "const item = await addItem(data);",
      "",
      "if (item) {",
      "  form.reset();",
      "  router.push(",
      '    "/item/" + item.id',
      "  );",
    ];
    const files = Array.from({ length: 48 }, (_, i) => ({
      path: "lib/step" + i + ".ts",
      text:
        i === 0
          ? [
              ...block,
              "}",
              ...Array(20).fill("export const more = somethingElse;"),
            ].join("\n")
          : "export const task = async () => await updateInventory(id);\n".repeat(
              12,
            ),
    }));
    const action = {
      kind: "Observed",
      claim: "An item result triggers reset and navigation.",
      source: 1,
      line: 1,
      endLine: 7,
    };
    model.mockResolvedValueOnce({
      findings: [action, { ...action, line: 8, endLine: 10 }],
      gaps: [],
    });
    const report = await understand(files, "orders");
    expect(report?.findings.map((f) => f.quote)).toEqual([block.join("\n")]);
    expect(report?.gaps.join(" ")).toContain("omitted");
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("nested guards keep all actions together including the destination", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-nested-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const { extract } = await import("./app/projects/map/extract");
    const block = [
      "if (active)",
      "  if (ready) {",
      "    closeDialog();",
      '    navigate("/desk");',
    ];
    const files = Array.from({ length: 96 }, (_, i) => ({
      path: "step" + i + ".ts",
      text: [
        ...block,
        "  }",
        ...Array(15).fill("export const rule = chooseRule(active, ready);"),
      ].join("\n"),
    }));
    model.mockResolvedValueOnce({
      findings: [
        {
          kind: "Observed",
          claim:
            "When active and ready, close the dialog and navigate to the desk.",
          source: 96,
          line: 1,
          endLine: 4,
        },
      ],
      gaps: [],
    });
    const report = await understand(files, "orders", extract(files));
    expect(report?.findings[0].quote).toBe(block.join("\n"));
    const partial = { kind: "Observed", source: 96, line: 2, endLine: 4 };
    model.mockResolvedValueOnce({
      findings: [
        { ...partial, claim: "If ready, navigate to the desk." },
        { ...partial, claim: "If active and ready, navigate to the desk." },
      ],
      gaps: [],
    });
    const checked = await understand(files, "orders", extract(files));
    expect(checked?.findings).toEqual([
      expect.objectContaining({
        claim: "If active and ready, navigate to the desk.",
        line: 1,
        quote: block.join("\n"),
      }),
    ]);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("overview excludes unsupported helper guarantees and sequencing from a lone call", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-guarantee-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const files = [
      {
        path: "checkout.ts",
        text: "const output = encryptValue(value);\nawait notifyBuyer(order);",
      },
    ];
    const observed = { kind: "Observed", source: 1 };
    model.mockResolvedValueOnce({
      findings: [
        { ...observed, claim: "The helper encrypts the value.", line: 1 },
        {
          ...observed,
          claim: "After saving the order, notifyBuyer runs.",
          line: 2,
        },
        {
          ...observed,
          claim: "The code calls encryptValue with value.",
          line: 1,
        },
        { ...observed, claim: "The code awaits notifyBuyer(order).", line: 2 },
      ],
      gaps: [],
    });
    const report = await understand(files, "orders");
    expect(report?.findings.map((f) => f.claim)).toEqual([
      "The code calls encryptValue with value.",
      "The code awaits notifyBuyer(order).",
    ]);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("overview preserves a conflict lookup, truthy navigation and a short-circuit call even when AI misses them", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-branches-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand, generateQuestions } = await import("./app/projects/ai");
    const files = [
      {
        path: "orders.ts",
        text: [
          "export async function createOrder(input) {",
          "  try { return await orders.create(input); }",
          "  catch (problem) {",
          "    if (problem && problem?.code === 409) {",
          "      const matches = await orders.list([",
          '        Query.equal("reference", [input.reference]),',
          "      ]);",
          "      return matches.orders[0];",
          "    }",
          "  }",
          "}",
        ].join("\n"),
      },
      {
        path: "form.tsx",
        text: [
          'import { createOrder } from "./orders";',
          "async function submit(input) {",
          "  const record = await createOrder(input);",
          "  if (record) {",
          '    router.push("/receipt/" + record.id);',
          "  }",
          "}",
        ].join("\n"),
      },
      {
        path: "dialog.tsx",
        text: [
          "const item = cached && readItem(cached);",
          "if (visible)",
          "  if (item === expected) {",
          "    setOpen(false);",
          '    router.push("/desk");',
          "  }",
        ].join("\n"),
      },
    ];
    const ai = [
      {
        source: 2,
        line: 3,
        endLine: 5,
        kind: "Observed",
        claim: "A newly created order opens the receipt.",
      },
      {
        source: 3,
        line: 1,
        endLine: 5,
        kind: "Observed",
        claim: "readItem always runs before the visible check.",
      },
    ];
    model.mockResolvedValueOnce({ findings: ai, gaps: [] });
    const report = await understand(files, "orders");
    const findings = report!.findings;
    expect(findings.map((f) => f.claim).join(" ")).not.toMatch(
      /newly created|always runs/,
    );
    const byFile = (path: string) => findings.find((f) => f.path === path)!;
    expect(byFile("orders.ts").claim).toMatch(
      /createOrder.*409.*orders\.list.*reference.*matches\.orders\[0\]/,
    );
    expect(byFile("orders.ts").quote).toContain("catch (problem)");
    expect(byFile("form.tsx").claim).toMatch(/createOrder.*truthy.*receipt/);
    expect(byFile("dialog.tsx").claim).toMatch(
      /readItem.*only if .*cached.*truthy/i,
    );
    expect(byFile("dialog.tsx").claim).toMatch(
      /visible.*item === expected.*setOpen.*desk/,
    );
    expect(byFile("dialog.tsx").quote).toBe(
      files[2].text.split("\n").slice(0, 5).join("\n"),
    );
    for (const f of findings) {
      expect(f.kind).toBe("Code observation");
      expect(f.quote).toBe(
        files[f.source - 1].text
          .split("\n")
          .slice(f.line - 1, f.endLine)
          .join("\n"),
      );
    }
    model.mockResolvedValueOnce({ questions: [] });
    expect(
      await generateQuestions(files, "orders", {
        approved: true,
        overview: findings.map((f) => f.claim).join("\n"),
        evidence: findings,
      }),
    ).toEqual({ questions: [] });
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("short-circuit observations respect opposite guards and do not attach unrelated assignments", async () => {
  const { extract } = await import("./app/projects/map/extract");
  const { understand } = await import("./app/projects/ai");
  const dir = mkdtempSync(join(tmpdir(), "kt-short-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const files = [
      {
        path: "a.ts",
        text: "const key = first || loadKey();\nif (other) {\n  open();\n}",
      },
      { path: "b.ts", text: "const choice = stored ?? getChoice();" },
      {
        path: "c.ts",
        text: "const previous = await createTask(data);\nif (unrelated) {\n  router.push('/done');\n}",
      },
    ];
    const graph = extract(files);
    model.mockResolvedValueOnce({
      findings: [
        { source: 1, line: 1, kind: "Observed", claim: "loadKey always runs." },
      ],
      gaps: [],
    });
    const report = await understand(files, "orders", graph);
    expect(report?.findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: "a.ts",
          claim: expect.stringMatching(/loadKey.*first.*falsy/),
          quote: files[0].text.split("\n")[0],
        }),
        expect.objectContaining({
          path: "b.ts",
          claim: expect.stringMatching(/getChoice.*stored.*null or undefined/),
        }),
      ]),
    );
    expect(report?.findings.some((f) => f.path === "c.ts")).toBe(false);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a fallback object keeps its defaults and crowded code observations leave room for independent findings", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-defaults-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const files = [
      {
        path: "orders.ts",
        text: [
          "export async function dashboard() {",
          " const totals = (await getTotals()) || {",
          "   pending: 0,",
          "   completed: 0,",
          "   items: [],",
          " };",
          " return totals;",
          "}",
        ].join("\n"),
      },
      { path: "main.ts", text: "startWorker();" },
      ...Array.from({ length: 14 }, (_, i) => ({
        path: "other" + i + ".ts",
        text: "const output = cached && read" + i + "(cached);",
      })),
    ];
    model.mockResolvedValueOnce({
      findings: [
        {
          kind: "Observed",
          source: 1,
          line: 1,
          endLine: 2,
          claim: "getTotals falls back to an empty object.",
        },
        { kind: "Observed", source: 2, line: 1, claim: "Calls startWorker()." },
      ],
      gaps: [],
    });

    const report = await understand(files, "fiction");
    model.mockResolvedValueOnce({
      findings: [
        {
          kind: "Observed",
          source: 1,
          line: 1,
          endLine: 2,
          claim: "getTotals falls back to an empty object.",
        },
      ],
      gaps: [],
    });
    const single = await understand(files.slice(0, 1), "fixture");
    const first = single!.findings[0];
    expect(first.claim).toMatch(
      /getTotals.*falsy.*pending: 0.*completed: 0.*items: \[\]/,
    );
    expect(first.quote).toBe(files[0].text.split("\n").slice(1, 6).join("\n"));
    expect(report!.findings).toContainEqual(first);
    expect(report!.findings.length).toBeLessThanOrEqual(12);
    expect(
      report!.findings.some((f) => f.claim === "Calls startWorker()."),
    ).toBe(true);
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an optional callback never hides the unconditional reset inside a truthy update branch", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-update-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "quota.sqlite"));
  try {
    const { understand } = await import("./app/projects/ai");
    const files = [
      {
        path: "editor.ts",
        text: [
          "const saved = await updateDraft(change);",
          "if (saved) {",
          "  onOpen && onOpen(false);",
          "  editor.reset();",
          "}",
        ].join("\n"),
      },
    ];
    model.mockResolvedValueOnce({
      findings: [
        {
          kind: "Observed",
          source: 1,
          line: 1,
          endLine: 4,
          claim: "Updating leaves the UI state unchanged.",
        },
      ],
      gaps: [],
    });
    const report = await understand(files, "editor");
    expect(report?.findings[0].claim).toMatch(
      /updateDraft.*truthy.*onOpen\(false\).*only if onOpen is truthy.*editor\.reset\(\)/,
    );
    expect(report?.findings[0].claim).not.toContain("unchanged");
  } finally {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("overview attribution separates code-only, mixed and model findings", async () => {
  const { overviewLabel } = await import("./app/projects/analysis");
  const code = { kind: "Code observation" };
  const modelClaim = { kind: "Observed" };
  expect(overviewLabel([code])).toBe("Code observations");
  expect(overviewLabel([code, modelClaim])).toBe(
    "Code observations and AI findings",
  );
  expect(overviewLabel([modelClaim])).toBe("Saved AI analysis");
});
