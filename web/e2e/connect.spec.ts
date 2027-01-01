import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("connect once, approve privately, reuse questions and recover from a public quota error", async ({
  page,
}) => {
  const { build } = await import("vite");
  const entry = resolve("picker-fixture.tsx");
  const output = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [
      {
        name: "fixture",
        resolveId(id) {
          if (id === entry) return id;
        },
        load(id) {
          if (id === entry)
            return `
 import {createRoot} from "react-dom/client";
 import {useState} from "react";
 import {Picker} from "./app/projects/picker";
 function Demo(){
 const resume=location.search.includes("choose=1");
 const [pin,save]=useState(resume?{repo:"example/orders",branch:"main",sha:"a".repeat(40)}:undefined);
 return <Picker chooseRepository={resume} item={{id:"fixture",name:"Orders",pin}} save={save} live close={()=>{}}/>
 }
 createRoot(document.body).render(<Demo/>);
 `;
        },
      },
    ],
    build: { write: false, lib: { entry, name: "Fixture", formats: ["iife"] } },
  });
  if (!Array.isArray(output)) throw Error("Expected fixture bundle");
  await page.route("http://fixture.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  let calls = 0;
  const pinGate = Promise.withResolvers<void>();
  const aiGate = Promise.withResolvers<void>();
  let isPrivate = true;
  const repo = "example/orders",
    branch = "main",
    sha = "a".repeat(40);
  await page.route("**/projects/github", async (route) => {
    const body = route.request().postDataJSON();
    if (body.sha && !body.tree) await pinGate.promise;
    if (body.kt) {
      expect(body.kt).toMatchObject({
        approved: true,
        overview: "Dispatch after payment.",
      });
      expect(body.allowPrivate).toBe(isPrivate);
      calls++;
      if (calls === 3)
        return route.fulfill({
          status: 429,
          json: { error: "Hourly quota reached." },
        });
      return route.fulfill({
        json: {
          questions: [
            {
              feature: "Dispatch",
              priority: "High",
              question: "When is dispatch blocked?",
              reason: "The hold rule is missing.",
              path: "README.md",
              line: 1,
              quote: "# Orders",
            },
          ],
        },
      });
    }
    if (body.ai) {
      await aiGate.promise;
      calls++;
      expect(body).toMatchObject({
        confirmed: true,
        allowPrivate: true,
        paths: ["README.md"],
      });
    }
    return route.fulfill({
      json: body.ai
        ? {
            coverage: 1,
            findings: [
              {
                kind: "Observed",
                claim: "Orders service",
                path: "README.md",
                line: 1,
                quote: "# Orders",
              },
            ],
            gaps: [],
          }
        : body.paths
          ? { files: [{ path: "README.md", text: "# Orders" }] }
          : body.tree
            ? {
                tree: [
                  { path: "README.md", size: 8, mode: "100644", type: "blob" },
                ],
                truncated: false,
                private: isPrivate,
              }
            : body.sha
              ? { pin: { repo, branch, sha } }
              : body.repo
                ? { branches: [{ name: branch, sha }] }
                : {
                    repos: [
                      {
                        full_name: repo,
                        private: isPrivate,
                        default_branch: branch,
                      },
                    ],
                  },
    });
  });
  await page.goto("http://fixture.test/");
  await page.addScriptTag({ content: output[0].output[0].code });
  await page.getByText(repo).click({ timeout: 4000 });
  const connect = page.getByRole("button", { name: "Connect and analyze" });
  await expect(
    page.getByRole("button", { name: "Save connection" }),
  ).toHaveCount(0);
  await expect(connect).toBeDisabled();
  await page.getByRole("checkbox", { name: /private repository/i }).check();
  await connect.click();
  const status = page.getByRole("status");
  await expect(status).toContainText("Connecting repository");
  await expect(
    page.getByRole("button", { name: "Close connection" }),
  ).toBeDisabled();
  pinGate.resolve();
  await expect(status).toContainText("Preparing project overview");
  await expect(page.getByRole("button", { name: "Done" })).toBeHidden();
  await expect(page.getByLabel("Project overview")).toBeHidden();
  aiGate.resolve();
  await expect(
    page.getByRole("heading", { name: "Review project understanding" }),
  ).toBeFocused();
  await expect(page.getByLabel("Project overview")).toHaveValue(
    "Orders service [1]",
  );
  await expect(
    page.getByRole("button", { name: "Approve overview" }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await page
    .getByRole("button", { name: "Reanalyze with AI" })
    .click({ timeout: 2500 });
  await expect(
    page.getByRole("button", { name: "Run Groq once" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(calls).toBe(1);
  await page.getByLabel("Project overview").fill("Dispatch after payment.");
  await page
    .getByRole("checkbox", { name: /private excerpts for questions/i })
    .check({ timeout: 3000 });
  await page.getByRole("button", { name: "Approve overview" }).click();
  await expect(page.getByText("When is dispatch blocked?")).toBeVisible();
  await expect(page.getByText("The hold rule is missing.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Reanalyze with AI" }),
  ).toHaveCount(0);
  expect(calls).toBe(2);
  await expect(
    page.getByRole("button", { name: "Answer handover questions" }),
  ).toBeVisible();
  await page.reload();
  await page.addScriptTag({ content: output[0].output[0].code });
  await page.getByText(repo).click();
  await page.getByRole("checkbox", { name: /private repository/i }).check();
  await connect.click();
  await expect(page.getByText("When is dispatch blocked?")).toBeVisible();
  expect(calls).toBe(2);
  await page.getByLabel("Project overview").fill("New draft");
  await expect(page.getByText("When is dispatch blocked?")).toHaveCount(0);
  await page.getByRole("button", { name: "Save review draft" }).click();
  await expect(page.getByText("Review draft saved.")).toBeVisible();
  isPrivate = false;
  await page.reload();
  await page.addScriptTag({ content: output[0].output[0].code });
  await page.getByText(repo).click();
  await connect.click();
  await expect(page.getByLabel("Project overview")).toHaveValue("New draft");
  await page.getByLabel("Project overview").fill("Dispatch after payment.");
  await page.getByRole("button", { name: "Approve overview" }).click();
  await expect(page.getByText("Hourly quota reached.")).toBeVisible();
  await expect(
    page.getByText("Overview approved", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Generate KT questions" }).click();
  await expect(page.getByText("When is dispatch blocked?")).toBeVisible();
  expect(calls).toBe(4);
  await page.getByLabel("Project overview").fill("Local only");
  await page
    .getByRole("button", { name: "Approve without Groq" })
    .click({ timeout: 2500 });
  await expect(
    page.getByText("Overview approved", { exact: true }),
  ).toBeVisible();
  expect(calls).toBe(4);
  await page.route(
    "**/projects/github",
    (r) => r.fulfill({ json: { authorize: true } }),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Change connection" }).click();
  await expect(page).toHaveURL(
    "http://fixture.test/projects/github?start=fixture&choose=1",
  );
  await page.goto("http://fixture.test/?choose=1");
  await page.addScriptTag({ content: output[0].output[0].code });
  await expect(page.getByLabel("Search authorized repositories")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /example\/orders/ }),
  ).toBeVisible();
  await expect(page.getByText("Connect GitHub", { exact: true })).toHaveCount(
    0,
  );
  expect(calls).toBe(4);
});
