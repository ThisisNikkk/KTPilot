import { test, expect } from "@playwright/test";
test("offline interview autosaves multilingual drafts, restores position and tracks skipped gaps", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/projects");
  await page
    .getByRole("link", { name: "Try sample questions" })
    .click({ timeout: 5000 });
  const answer = page.getByLabel("Your answer");
  await answer.fill("पहले payment confirm karo");
  await expect(
    page.getByText("Saved on this device", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(answer).toHaveValue("");
  await page.reload();
  await expect(page.getByText("Question 2 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Skip for now" }).click();
  await expect(page.getByText("Question 3 of 3")).toBeVisible();
  await expect(page.getByText("1 answered · 1 skipped · 1 open")).toBeVisible();
  await page.getByRole("button", { name: "Question 1, answered" }).click();
  await expect(answer).toHaveValue("पहले payment confirm karo");
  await expect(
    page.getByRole("button", { name: "Create invitation" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("signed-in editor keeps unsaved text on failure, retries and scopes invitation controls", async ({
  page,
}) => {
  const { build } = await import("vite");
  const { resolve } = await import("node:path");
  const entry = resolve("room-fixture.tsx");
  const bundle = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [
      {
        name: "room",
        resolveId(id) {
          if (id === entry) return id;
        },
        load(id) {
          if (id === entry)
            return `
 import {createRoot} from "react-dom/client";
 import InterviewRoom from "./app/projects/interview/room";
 createRoot(document.body).render(<InterviewRoom id="fictional" join={location.search.includes("join")}/>);
 `;
        },
      },
    ],
    build: { write: false, lib: { entry, name: "Room", formats: ["iife"] } },
  });
  if (!Array.isArray(bundle)) throw Error("Fixture failed");
  const url = "http://fixture.test/projects/interview";
  await page.route(url + "**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  const room = {
    name: "Orders",
    id: "fictional",
    pin: { repo: "example/orders", sha: "a".repeat(40), branch: "main" },
    questions: [
      {
        feature: "Shipping",
        priority: "High",
        question: "When can we ship?",
        reason: "Unknown hold",
        path: "README.md",
        line: 1,
        quote: "# Orders",
      },
    ],
    answers: [{ text: "", skipped: false }],
    index: 0,
    version: 0,
    owner: true,
  };
  const fields = {
    decision: "Wait for QA.",
    rationale: "Not stated",
    exceptions: "None stated",
    unknowns: "Who signs off?",
  };
  let status = "draft";
  const review = {
    key: "key",
    index: 0,
    fields,
    original: "Wait for QA",
    status,
  };
  let attempts = 0;
  await page.route("**/interview/api", (route) => {
    const req = route.request().postDataJSON();
    expect(req.id).toBe(room.id);
    if (req.action === "save") {
      if (!attempts++) return route.fulfill({ status: 503, json: {} });
      expect(req.version).toBe(room.version);
      room.version++;
      room.answers = req.answers;
    }
    if (["generate", "approve", "publish"].includes(req.action)) {
      expect(req.confirmed).toBe(true);
      if (req.action !== "generate")
        expect(req.items).toEqual([{ key: "key", fields }]);
      status =
        req.action === "approve"
          ? "approved"
          : req.action === "publish"
            ? "published"
            : "draft";
      return route.fulfill({
        json: {
          ...room,
          canReview: true,
          reviews: [{ ...review, status }],
          publications:
            status === "published"
              ? [{ ...review, question: room.questions[0], pin: room.pin }]
              : [],
        },
      });
    }
    if (req.action === "invite") {
      expect(req.email).toBe("dev@example.test");
      return route.fulfill({
        json: {
          ...room,
          invitation: { accepted: false, expires: Date.now() + 86400000 },
        },
      });
    }
    if (req.action === "accept") room.owner = false;
    return route.fulfill({ json: room });
  });
  await page.goto(url);
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await page.getByLabel("Your answer").fill("Wait for QA");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Your answer")).toHaveValue("Wait for QA");
  await page.getByRole("button", { name: "Retry save" }).click();
  await expect(page.getByText("Saved to project")).toBeVisible();
  const generate = page.getByRole("button", { name: "Generate answer drafts" });
  await expect(generate).toBeDisabled();
  await page.getByLabel(/Send saved answers/).check();
  await page.getByLabel("Your answer").fill("Wait for QA confirmation");
  await expect(page.getByText("Saved to project")).toBeVisible();
  await expect(page.getByLabel(/Send saved answers/)).not.toBeChecked();
  await page.getByLabel("Your answer").fill("Wait for QA");
  await expect(page.getByText("Saved to project")).toBeVisible();
  await page.getByLabel(/Send saved answers/).check();
  await generate.click();
  await expect(page.getByLabel("Decision", { exact: true })).toHaveValue(
    "Wait for QA.",
  );
  await expect(
    page.getByRole("button", { name: "Publish approved answers" }),
  ).toHaveCount(0);
  await page.getByLabel(/I approve this exact draft/).check();
  await page.getByLabel("Decision", { exact: true }).fill("Changed");
  await expect(page.getByLabel(/I approve this exact draft/)).not.toBeChecked();
  await page.getByLabel("Decision", { exact: true }).fill("Wait for QA.");
  await page.getByLabel(/I approve this exact draft/).check();
  await page.getByRole("button", { name: "Approve selected drafts" }).click();
  await page.getByRole("button", { name: "Publish approved answers" }).click();
  await expect(page.getByText("Published answers · 1")).toBeVisible();
  await page.getByLabel("Developer email").fill("dev@example.test");
  await page.getByRole("button", { name: "Create invitation" }).click();
  await expect(page.getByLabel("Invitation link")).toHaveValue(
    url + "?id=fictional&join=1",
  );
  await page.getByRole("button", { name: "Revoke access" }).click();
  await expect(page.getByText("Access revoked.")).toBeVisible();
  await page.getByLabel("Developer email").fill("dev@example.test");
  await page.getByRole("button", { name: "Create invitation" }).click();
  await page.goto(await page.getByLabel("Invitation link").inputValue());
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await page.getByRole("button", { name: "Accept invitation" }).click();
  await expect(page.getByLabel("Your answer")).toHaveValue("Wait for QA");
  await expect(page.getByLabel("Developer email")).toHaveCount(0);
  await page.route("**/projects/interview/api", (r) =>
    r.fulfill({ status: 403, json: {} }),
  );
  await page.goto(url);
  await page.addScriptTag({ content: bundle[0].output[0].code });
  await expect(
    page.getByRole("link", { name: "Back to My Projects" }),
  ).toHaveAttribute("href", "/projects");
});
