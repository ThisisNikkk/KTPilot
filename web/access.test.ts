import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import sample from "./sample.json";

vi.mock("server-only", () => ({}));
const session = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth: session }));
const fetchContext = vi.fn();
const revision = "a".repeat(40);
const note = {
  id: "QA",
  quote: "Approval lena hai",
  reviewer: "fixture owner",
  review: "approved",
  location: "Orders / 00:02",
};
const result = {
  project: "orders",
  revision,
  status: "grounded",
  backend: "postgres-pgvector",
  sources: [{ id: "code", path: "pricing.py" }, note],
  constraints: [
    { text: "Require written approval.", evidence: ["QA", "code"] },
  ],
  warnings: ["Confirm tie breaking."],
  suggested_tests: ["Check totals."],
  feature_flow: {
    revision: sample.orders.revision,
    knowledge_revision: revision,
    nodes: sample.orders.nodes.map((n) => ({
      id: n.id,
      knowledge: n.knowledge.length ? ["QA"] : [],
    })),
  },
};

beforeEach(() => {
  session.mockResolvedValue({ userId: "user_allowed" });
  vi.stubEnv(
    "KTPILOT_WEB_ACCESS",
    JSON.stringify({ user_allowed: ["orders"] }),
  );
  vi.stubEnv("KTPILOT_ORDERS_REVISION", revision);
  vi.stubEnv("KTPILOT_ORDERS_GRANT", "fixture-grant");
  vi.stubEnv("KTPILOT_API_URL", "http://127.0.0.1:8000");
  vi.stubGlobal("fetch", fetchContext);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

test("Clerk session and explicit project membership precede all reads", async () => {
  const { readWorkspace } = await import("./app/server/workspace");
  session.mockResolvedValueOnce({ userId: null });
  expect((await readWorkspace("orders")).status).toBe("signed-out");
  session.mockResolvedValueOnce({ userId: "user_unknown" });
  expect((await readWorkspace("orders")).status).toBe("denied");
  for (const p of [
    "reports",
    "constructor",
    "../orders",
    ["orders", "reports"],
  ]) {
    expect((await readWorkspace(p)).status).toBe("denied");
  }
  expect(fetchContext).not.toHaveBeenCalled();
});

test("server reads a scoped FastAPI snapshot and renders its notes without sample decisions or private fields", async () => {
  const { readWorkspace } = await import("./app/server/workspace");
  fetchContext.mockResolvedValueOnce(
    Response.json({ ...result, debug: "fixture-grant" }),
  );
  const data = await readWorkspace(undefined);
  expect(fetchContext).toHaveBeenCalledWith(
    "http://127.0.0.1:8000/v1/context",
    expect.objectContaining({
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: expect.objectContaining({
        Authorization: "Bearer fixture-grant",
      }),
    }),
  );
  expect(JSON.parse(fetchContext.mock.calls[0][1].body)).toEqual({
    project: "orders",
    revision,
    task: "checkout",
  });
  expect(data.status).toBe("ready");
  if (data.status !== "ready") throw Error("missing data");
  expect(data.projects).toEqual(["orders"]);
  expect(JSON.stringify(data)).not.toContain("fixture-grant");
  const { default: Workspace } = await import("./app/workspace");
  const html = renderToStaticMarkup(createElement(Workspace, { live: data }));
  expect(html).toContain("Require written approval.");
  expect(html).toContain("Confirm tie breaking.");
  expect(html).not.toContain("Client payment is pending");
  expect(html).not.toContain("Sample project");
});

test("reject stale, unapproved, mismatched and unavailable results without fallback", async () => {
  const { readWorkspace } = await import("./app/server/workspace");
  for (const patch of [
    { status: "needs_review" },
    { project: "reports" },
    { revision: "b".repeat(40) },
    { sources: [{ ...note, review: "pending" }] },
    { feature_flow: { ...result.feature_flow, revision: "stale" } },
    { constraints: [] },
  ]) {
    fetchContext.mockResolvedValueOnce(Response.json({ ...result, ...patch }));
    expect((await readWorkspace("orders")).status).not.toBe("ready");
  }
  fetchContext.mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect((await readWorkspace("orders")).status).toBe("expired");
  fetchContext.mockRejectedValueOnce(new Error("fixture-grant"));
  expect(await readWorkspace("orders")).toEqual({ status: "unavailable" });
});

test("Reports uses its own grant and no Orders evidence", async () => {
  const { readWorkspace } = await import("./app/server/workspace");
  vi.stubEnv(
    "KTPILOT_WEB_ACCESS",
    JSON.stringify({ user_allowed: ["reports"] }),
  );
  vi.stubEnv("KTPILOT_REPORTS_REVISION", revision);
  vi.stubEnv("KTPILOT_REPORTS_GRANT", "reports-grant");
  fetchContext.mockResolvedValueOnce(
    Response.json({
      ...result,
      project: "reports",
      feature_flow: undefined,
      sources: [
        { ...note, id: "CSV", quote: "Keep rows", location: "Reports / 00:01" },
      ],
      constraints: [{ text: "No header.", evidence: ["CSV"] }],
    }),
  );
  const data = await readWorkspace(undefined);
  expect(data.status).toBe("ready");
  expect(fetchContext.mock.calls[0][1].headers.Authorization).toBe(
    "Bearer reports-grant",
  );
  expect(JSON.stringify(data)).not.toContain("orders");
});

const clientAuth = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs", () => ({
  useAuth: clientAuth,
  ClerkProvider: ({ children }: { children: React.ReactNode }) => children,
  ClerkLoaded: ({ children }: { children: React.ReactNode }) => children,
  ClerkLoading: ({ children }: { children: React.ReactNode }) => children,
  ClerkFailed: () => null,
  SignIn: ({
    withSignUp,
    forceRedirectUrl,
    signUpForceRedirectUrl,
  }: {
    withSignUp?: boolean;
    forceRedirectUrl?: string;
    signUpForceRedirectUrl?: string;
  }) =>
    createElement(
      "span",
      {
        "data-login": forceRedirectUrl,
        "data-register": signUpForceRedirectUrl,
      },
      withSignUp && signUpForceRedirectUrl === "/workspace"
        ? "Clerk sign-in and embedded registration"
        : "Clerk sign-in",
    ),
  SignUp: ({
    forceRedirectUrl,
    signInForceRedirectUrl,
  }: {
    forceRedirectUrl: string;
    signInForceRedirectUrl: string;
  }) =>
    createElement("span", {
      "data-register": forceRedirectUrl,
      "data-login": signInForceRedirectUrl,
    }),
  UserButton: () => createElement("span", null, "Account menu"),
}));

test("the configured private page hides the previous user's notes after a session change", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  const { default: Page } = await import("./app/workspace/page");
  const props = { searchParams: Promise.resolve({ project: "orders" }) };
  session.mockResolvedValueOnce({ userId: null });
  expect(renderToStaticMarkup(await Page(props))).toContain(
    "Clerk sign-in and embedded registration",
  );
  expect(fetchContext).not.toHaveBeenCalled();
  fetchContext.mockResolvedValueOnce(Response.json(result));
  const tree = await Page(props);
  clientAuth.mockReturnValue({ isLoaded: true, userId: "user_allowed" });
  expect(renderToStaticMarkup(tree)).toContain("Require written approval.");
  for (const userId of [null, "user_other"]) {
    clientAuth.mockReturnValue({ isLoaded: true, userId });
    const markup = renderToStaticMarkup(tree);
    expect(markup.includes("Require written approval.")).toBe(false);
    expect(markup).toContain("Reload workspace");
  }
});

test("Next dev and start bind the same localhost origin as Clerk rewrites", async () => {
  const { scripts } = await import("./package.json");
  for (const command of [scripts.dev, scripts.start]) {
    expect(command).toMatch(/--hostname localhost(?: |$)/);
  }
});

test("private onboarding intent selects a view only after authorization", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  const { default: Page } = await import("./app/workspace/page");
  const show = async (intent: string, project = "orders") =>
    renderToStaticMarkup(
      await Page({ searchParams: Promise.resolve({ project, intent }) }),
    );
  expect(await show("transfer", "reports")).toContain("No project access");
  expect(await show("transfer", "reports")).toContain("Back to My Projects");
  expect(fetchContext).not.toHaveBeenCalled();
  clientAuth.mockReturnValue({ isLoaded: true, userId: "user_allowed" });
  for (const [intent, title] of [
    ["transfer", "Questions"],
    ["receive", "Handover"],
    ["other", "Checkout flow"],
  ]) {
    fetchContext.mockResolvedValueOnce(Response.json(result));
    expect(await show(intent)).toContain("<h1>" + title + "</h1>");
  }
});

test("Clerk middleware covers both account routes and private workspace only", async () => {
  const { config } = await import("./proxy");
  expect(config.matcher).toEqual(
    expect.arrayContaining([
      "/sign-in/:path*",
      "/sign-up/:path*",
      "/workspace/:path*",
    ]),
  );
  expect(config.matcher).not.toContain("/demo/:path*");
});

test("account pages send sign-ins and active sessions to projects and only new registrations to onboarding", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  vi.stubEnv("KTPILOT_WEB_ACCESS", "{}");
  const { Account } = await import("./app/account");
  for (const register of [true, false]) {
    session.mockResolvedValueOnce({ userId: null });
    const html = renderToStaticMarkup(await Account({ register }));
    expect(html).not.toContain("accountLoading");
    expect(html).toContain("Back to home");
    expect(html).not.toContain("Preview onboarding");
    expect(html).toContain('data-login="/projects"');
    expect(html).toContain('data-register="/onboarding"');
    await expect(Account({ register })).rejects.toMatchObject({
      digest: expect.stringContaining(";/projects;"),
    });
  }
  expect(fetchContext).not.toHaveBeenCalled();
});

test("direct workspace login keeps selected intent and offers a matching sample", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  const { default: Page } = await import("./app/workspace/page");
  session.mockResolvedValue({ userId: null });
  for (const intent of ["transfer", "receive", "unknown"]) {
    const query = intent === "unknown" ? "" : "?intent=" + intent;
    const html = renderToStaticMarkup(
      await Page({ searchParams: Promise.resolve({ intent }) }),
    );
    expect(html).toContain('data-login="/workspace' + query + '"');
    expect(html).toContain('data-register="/workspace' + query + '"');
    expect(html).toContain('href="/demo' + query + '"');
    expect(html).toContain("KTPilot home");
  }
  expect(fetchContext).not.toHaveBeenCalled();
});

test("signed-out project links offer sign-in and a way back without showing private details", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  session.mockResolvedValue({ userId: null });
  const params = {
    searchParams: Promise.resolve({ id: "private-id", project: "private-id" }),
  };
  const map = await import("./app/projects/map/page");
  const interview = await import("./app/projects/interview/page");
  const knowledge = await import("./app/projects/knowledge/page");
  for (const route of [map, interview, knowledge]) {
    const html = renderToStaticMarkup(await route.default(params));
    expect(html).toContain('href="/sign-in"');
    expect(html).toContain("Back to My Projects");
    expect(html).not.toContain("private-id");
  }
});

test("project dashboard receives Clerk session checks", async () => {
  const { config } = await import("./proxy");
  expect(config.matcher).toContain("/projects/:path*");
});

test("returning members reach projects and can revisit onboarding", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "test-publishable");
  vi.stubEnv("CLERK_SECRET_KEY", "test-secret");
  const { default: Page } = await import("./app/onboarding/page");
  const render = async (choose?: string) =>
    Page({ searchParams: Promise.resolve({ choose }) });
  await expect(render()).rejects.toMatchObject({
    digest: expect.stringContaining(";/projects;"),
  });
  expect(await render("1")).toBeTruthy();
});

test("landing initializes Clerk only when configured", async () => {
  const { default: Home } = await import("./app/page");
  const { ClerkProvider } = await import("@clerk/nextjs");
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "fixture");
  vi.stubEnv("CLERK_SECRET_KEY", "");
  expect(Home().type).not.toBe(ClerkProvider);
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  expect(Home().type).toBe(ClerkProvider);
});
