import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi, afterEach } from "vitest";
import Home from "./app/page";
import Security from "./app/security/page";

const session = vi.hoisted(() => ({ isLoaded: true, isSignedIn: true }));
vi.mock("@clerk/nextjs", () => ({
  ClerkProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => session,
  UserButton: () => React.createElement("button", null, "Account menu"),
}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
test("home and security offer My Projects and the Clerk account menu only when signed in", () => {
  vi.stubGlobal("React", React);
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "fixture");
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  for (const Page of [Home, Security]) {
    session.isSignedIn = true;
    const html = renderToStaticMarkup(React.createElement(Page));
    const nav = html.split("</nav>")[0];
    expect(nav.includes('href="/projects"')).toBe(true);
    expect(nav).toContain("My Projects");
    expect(nav).toContain("Account menu");
    expect(html).not.toContain('href="/sign-up"');
    expect(html).not.toContain('href="/sign-in"');
    session.isSignedIn = false;
    const guest = renderToStaticMarkup(React.createElement(Page));
    expect(guest).toContain('href="/sign-in"');
    expect(guest).toContain('href="/sign-up"');
    expect(guest).not.toContain("Account menu");
  }
});
vi.mock("./app/projects/action", () => ({ persist: vi.fn() }));
test("connected draft offers the map and connection without a published knowledge shortcut", async () => {
  const { default: Dashboard } = await import("./app/projects/dashboard");
  const html = renderToStaticMarkup(
    React.createElement(Dashboard, {
      owner: "demo",
      initial: [
        {
          id: "00000000-0000-4000-8000-000000000001",
          name: "Demo",
          description: "Example",
          domain: "",
          notes: "",
          pin: { branch: "main", repo: "example/demo", sha: "a".repeat(40) },
        },
      ],
    }),
  );
  expect(html).toContain("Feature map");
  expect(html).toContain("Example");
  expect(html).toContain("aaaaaaaa");
  expect(html).not.toContain("Saved in this browser only.");
  expect(html).toContain("Explore files, dependencies and impact");
  expect(html).toContain("Review files or change the repository");
  expect(html).toMatch(/Edit draft<\/button>/);
  expect(html.match(/class="newDraft"/g)).toHaveLength(2);
  expect(html).toContain("View connection");
  expect(html.includes("Published knowledge")).toBe(false);
  expect(html.includes("/projects/knowledge?project=")).toBe(false);
});

test("only guests see Onboarding in the projects header", async () => {
  const { default: Dashboard } = await import("./app/projects/dashboard");
  const render = (owner?: string) =>
    renderToStaticMarkup(
      React.createElement(Dashboard, {
        owner,
        account: owner && "Account menu",
      }),
    );
  expect(render()).toContain("/onboarding?choose=1");
  expect(render("demo")).toContain("Account menu");
  expect(render("demo").includes("/onboarding?choose=1")).toBe(false);
});

test("guest samples stay separate from signed-in interviews", async () => {
  const { default: Dashboard } = await import("./app/projects/dashboard");
  const interview = {
    id: "demo",
    name: "Demo",
    owner: true,
    progress: "1 answered",
    sha: "a".repeat(40),
    waiting: false,
  };
  const render = (owner?: string, interviews: (typeof interview)[] = []) =>
    renderToStaticMarkup(React.createElement(Dashboard, { owner, interviews }));
  const active = render("owner", [interview]);
  expect(active).toContain("Continue answering");
  expect(active).toContain("Handover questions");
  for (const label of ["Try sample questions", "Explore published sample"]) {
    expect(render()).toContain(label);
    expect(active.includes(label)).toBe(false);
    expect(render("owner").includes(label)).toBe(false);
  }
  expect(render("owner").includes("Handover questions")).toBe(false);
});

test("only guests see Sample projects and both demo links", async () => {
  const { default: Dashboard } = await import("./app/projects/dashboard");
  const render = (owner?: string) =>
    renderToStaticMarkup(
      React.createElement(Dashboard, { owner, projects: ["orders"] }),
    );
  const signedIn = render("owner");
  expect(signedIn).toContain("Assigned projects");
  for (const item of [
    "Sample projects",
    "/demo?project=orders",
    "/demo?project=reports",
  ]) {
    expect(render()).toContain(item);
    expect(signedIn.includes(item)).toBe(false);
  }
});

test("the projects page excludes private demo assignments", async () => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "fixture");
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  vi.doMock("./app/projects/store", () => ({
    loadProjects: async () => ({
      owner: "demo",
      drafts: [],
      projects: ["orders", "reports"],
    }),
  }));
  vi.doMock("./app/projects/interview/server", () => ({
    listInterviews: async () => [],
  }));
  vi.doMock("./app/workspace/session", () => ({
    Session: ({ children }: { children: React.ReactNode }) => children,
  }));
  const { default: Projects } = await import("./app/projects/page");
  const html = renderToStaticMarkup(await Projects());
  expect(html).toContain("Project drafts");
  expect(html.includes("Assigned projects")).toBe(false);
  expect(html.includes("/workspace?project=")).toBe(false);
});

import Explorer from "./app/projects/map/explorer";
test("loading explains the saved map read without a recovery card", () => {
  const html = renderToStaticMarkup(
    React.createElement(Explorer, {
      modern: true,
      id: "demo",
      questionsOnly: false,
    }),
  );
  expect(html).toContain("Loading saved files and dependencies");
  expect(html).not.toContain("mapRecovery");
});

test("public navigation gives each guide its own address", () => {
  vi.stubGlobal("React", React);
  const html = renderToStaticMarkup(React.createElement(Home));
  const nav = html.split("</nav>")[0];
  for (const path of ["product", "how-it-works", "mcp", "security"])
    expect.soft(nav).toContain('href="/' + path + '"');
  expect(nav).not.toContain('href="/demo"');
  expect(html.split("<footer")[1]).toContain('href="/demo"');
});

test("the homepage uses native playback and captions when a recording is supplied", async () => {
  vi.stubGlobal("React", React);
  const fs = await import("node:fs");
  const spy = vi.spyOn(fs.default, "existsSync").mockReturnValue(true);
  try {
    const html = renderToStaticMarkup(React.createElement(Home));
    expect(html).toContain("<video");
    expect(html).toContain('src="/ktpilot-demo.mp4"');
    expect(html).toContain('src="/ktpilot-demo.vtt"');
    expect(html).toContain('controls=""');
    expect(html).not.toContain("autoPlay");
  } finally {
    spy.mockRestore();
  }
});
