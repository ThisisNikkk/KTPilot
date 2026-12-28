import { test, expect, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => vi.fn());
const currentUser = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth, currentUser }));
import { saveDraft, attachVerifiedPin } from "./app/projects/store";
import { POST } from "./app/projects/interview/api/route";
import { database, reserveAnalysis } from "./app/projects/store";
test("Groq review binds approvals to exact text, role and answer and retries publication once", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-interview-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "draft.sqlite"));
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "fixture");
  vi.useFakeTimers();
  const origin = "http://localhost:3214";
  const post = (data: object, from = origin) =>
    POST(
      new Request(origin + "/projects/interview/api", {
        method: "POST",
        headers: { origin: from, "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  const login = (
    userId: string | null,
    email = "dev@example.test",
    verified = true,
  ) => {
    auth.mockResolvedValue({ userId });
    currentUser.mockResolvedValue({
      id: userId,
      emailAddresses: [
        {
          emailAddress: email,
          verification: { status: verified ? "verified" : "unverified" },
        },
      ],
    });
  };
  try {
    login("owner");
    const draft = {
      name: "Orders",
      role: "transfer",
      description: "Example",
      notes: "private owner note",
      domain: "",
    };
    const { id } = await saveDraft("owner", draft);
    const other = await saveDraft("owner", { ...draft, name: "Reports" });
    const pin = { repo: "sample/orders", branch: "main", sha: "a".repeat(40) };
    for (const key of [id, other.id])
      await attachVerifiedPin("owner", key, pin);
    const q = {
      question: "When can dispatch start?",
      reason: "Hold unknown",
      priority: "High",
      feature: "Shipping",
      path: "README.md",
      line: 1,
      quote: "# Orders",
    };
    const start = {
      action: "start",
      project: id,
      pin,
      approved: true,
      overview: "Shipping",
      questions: [q, { ...q, question: "Who releases a hold?" }],
    };
    expect((await post(start, "https://elsewhere.test")).status).toBe(403);
    expect((await post({ ...start, approved: false })).ok).toBe(false);
    expect(
      (await post({ ...start, pin: { ...pin, sha: "b".repeat(40) } })).ok,
    ).toBe(false);
    const first = await (await post(start)).json();
    const second = await (await post({ ...start, project: other.id })).json();
    expect(first.id).toBeTruthy();
    expect((await (await post(start)).json()).id).toBe(first.id);
    const read = { id: first.id, action: "read" };
    const answer = "पहले payment confirm karo.  ";
    const save = {
      ...read,
      action: "save",
      version: 0,
      index: 1,
      answers: [
        { text: answer, skipped: false },
        { text: "", skipped: true },
      ],
    };
    expect((await post(save)).ok).toBe(true);
    expect((await post(save)).status).toBe(409);
    expect(await (await post(read)).json()).toMatchObject({
      index: 1,
      answers: save.answers,
      version: 1,
    });

    const fields = {
      decision: "Confirm payment first.",
      rationale: "Not stated",
      exceptions: "Not stated",
      unknowns: "Who handles a reversal?",
    };
    const send = vi.fn().mockImplementation(async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({ drafts: [{ index: 0, ...fields }] }),
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", send);
    vi.stubEnv("GROQ_API_KEY", "fixture");
    vi.stubEnv("CI", "false");
    const generate = {
      ...read,
      action: "generate",
      version: 1,
      confirmed: true,
    };
    expect((await post({ ...generate, confirmed: false })).ok).toBe(false);
    expect(send).not.toHaveBeenCalled();
    const generated = await post(generate);
    expect(generated.status).toBe(200);
    const result = await generated.json();
    expect(result.reviews).toHaveLength(1);
    const item = result.reviews[0];
    expect(item).toMatchObject({
      index: 0,
      original: answer,
      status: "draft",
      fields,
    });
    expect(result.publications).toEqual([]);
    expect(send).toHaveBeenCalledOnce();
    const [url, opts] = send.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(opts.headers.Authorization).toBe("Bearer fixture");
    const body = JSON.parse(opts.body);
    expect(body.response_format.json_schema).toMatchObject({
      strict: true,
      name: "answers",
    });
    expect(body.messages[1].content).toContain(answer);
    expect(body.messages[1].content).not.toContain("Who releases");
    expect(body.messages[1].content).not.toContain("private owner note");
    const selection = { key: item.key, fields };
    const approve = {
      ...read,
      action: "approve",
      confirmed: true,
      items: [selection],
    };
    const publish = { ...approve, action: "publish" };
    expect((await post(publish)).status).toBe(409);
    expect((await post({ ...approve, confirmed: false })).ok).toBe(false);
    expect((await post({ ...approve, id: second.id })).ok).toBe(false);
    const corrected = { ...fields, decision: "Verify the payment receipt." };
    expect(
      (await post({ ...approve, items: [{ ...selection, fields: corrected }] }))
        .status,
    ).toBe(409);
    const edited = await (
      await post({ ...read, action: "edit", key: item.key, fields: corrected })
    ).json();
    expect(edited.reviews[0].fields).toEqual(corrected);
    expect((await post(approve)).status).toBe(409);
    const items = [{ key: edited.reviews[0].key, fields: corrected }];
    await post({ ...read, action: "invite", email: "dev@example.test" });
    login("dev");
    await post({ ...read, action: "accept" });
    expect((await post(generate)).status).toBe(403);
    login("owner");
    expect((await post({ ...approve, items })).status).toBe(403);
    login("dev");
    const approved = await (await post({ ...approve, items })).json();
    expect(approved.reviews[0].status).toBe("approved");
    expect(approved.publications).toEqual([]);
    expect((await post({ ...publish, items })).status).toBe(403);
    login("owner");
    const alter = async (decision: string) =>
      await database((db) =>
        db
          .prepare(
            "UPDATE kt_reviews SET body=json_set(body,'$.fields.decision',?) WHERE key=?",
          )
          .run(decision, items[0].key),
      );
    await alter("Unreviewed change");
    expect(
      (
        await post({
          ...publish,
          items: [
            {
              key: items[0].key,
              fields: { ...corrected, decision: "Unreviewed change" },
            },
          ],
        })
      ).status,
    ).toBe(409);
    await alter(corrected.decision);
    await database((db) =>
      db.exec(
        "CREATE TRIGGER interrupt_publish BEFORE INSERT ON kt_publications BEGIN SELECT RAISE(ABORT,'offline'); END",
      ),
    );
    expect((await post({ ...publish, items })).status).toBe(503);
    expect((await (await post(read)).json()).reviews[0].status).toBe(
      "approved",
    );
    await database((db) => db.exec("DROP TRIGGER interrupt_publish"));
    const published = await (await post({ ...publish, items })).json();
    expect(published.publications).toHaveLength(1);
    expect(published.publications[0]).toMatchObject({
      fields: corrected,
      original: answer,
      question: q,
      pin,
    });
    expect(
      (await (await post({ ...publish, items })).json()).publications,
    ).toEqual(published.publications);
    expect(
      (await (await post({ ...read, id: second.id })).json()).publications,
    ).toEqual([]);
    const changed = {
      ...save,
      version: 1,
      answers: [{ text: "Changed", skipped: false }, save.answers[1]],
    };
    const updated = await (await post(changed)).json();
    expect(updated.reviews).toEqual([]);
    expect(updated.publications).toEqual(published.publications);
    expect((await post({ ...approve, items })).ok).toBe(false);
    for (let i = 0; i < 4; i++) await (await reserveAnalysis("owner"))!();
    expect((await post({ ...generate, version: 2 })).status).toBe(429);
    expect(send).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(3600000);
    await post({
      ...changed,
      version: 2,
      answers: [
        { text: "password = fictional", skipped: false },
        save.answers[1],
      ],
    });
    expect((await post({ ...generate, version: 3 })).ok).toBe(false);
    expect(send).toHaveBeenCalledOnce();

    // The provider returns after an answer changed. Never attach that response.
    await post({ ...save, version: 3 });
    const reply = (drafts: unknown[]) =>
      Response.json({
        choices: [{ message: { content: JSON.stringify({ drafts }) } }],
      });
    send.mockImplementationOnce(async () => {
      await post({
        ...save,
        version: 4,
        answers: [
          save.answers[0],
          { text: "QA releases holds.", skipped: false },
        ],
      });
      return reply([{ index: 0, ...fields }]);
    });
    expect((await post({ ...generate, version: 4 })).status).toBe(409);
    expect((await (await post(read)).json()).reviews).toEqual([]);
    const batch = { ...generate, version: 5 };
    send.mockResolvedValueOnce(
      reply([
        { index: 0, ...fields, approved: true },
        { index: 1, ...fields },
      ]),
    );
    expect((await post(batch)).status).toBe(502);
    expect((await (await post(read)).json()).reviews).toEqual([]);
    send.mockResolvedValueOnce(
      reply([
        { index: 1, ...fields },
        { index: 0, ...fields },
      ]),
    );
    const pair = await (await post(batch)).json();
    expect(pair.reviews.map((d: { index: number }) => d.index)).toEqual([0, 1]);
    const both = pair.reviews.map((d: { key: string }) => ({
      key: d.key,
      fields,
    }));
    login("dev");
    expect(
      (
        await post({
          ...approve,
          items: [both[0], { ...both[1], fields: corrected }],
        })
      ).status,
    ).toBe(409);
    expect(
      (await (await post(read)).json()).reviews.map(
        (d: { status: string }) => d.status,
      ),
    ).toEqual(["draft", "draft"]);
    expect((await post({ ...approve, items: both })).status).toBe(200);
    login("owner");
    expect(
      (await (await post({ ...publish, items: both })).json()).publications,
    ).toHaveLength(3);
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
