import { test, expect, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => vi.fn());
const currentUser = vi.hoisted(() => vi.fn());
vi.mock("@clerk/nextjs/server", () => ({ auth, currentUser }));
import { saveDraft, attachVerifiedPin, database } from "./app/projects/store";
import { POST as github } from "./app/projects/github/route";
import { POST as interview } from "./app/projects/interview/api/route";
import { POST as knowledge } from "./app/projects/knowledge/api/route";

test("workspace, export and Groq use the same current approved evidence with project and guest boundaries", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-knowledge-"));
  const origin = "http://localhost:3214";
  const post = (data: object, handler = knowledge) =>
    handler(
      new Request(origin + "/projects/api", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  const login = (userId: string | null) =>
    auth.mockResolvedValue({ userId, sessionId: "session" });
  const reply = (value: unknown) =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(value) } }],
    });
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  for (const [k, v] of Object.entries({
    KTPILOT_DRAFT_DB: join(dir, "fixture.sqlite"),
    CLERK_SECRET_KEY: "fixture",
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "fixture",
    CI: "false",
    GROQ_API_KEY: "fixture",
  }))
    vi.stubEnv(k, v);
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    login("owner");
    const data = {
      name: "Orders",
      description: "fixture",
      domain: "",
      notes: "private note",
      role: "manage",
    };
    const { id: project } = await saveDraft("owner", data);
    const pin = {
      publicPreview: true as const,
      repo: "example/orders",
      branch: "main",
      sha: "a".repeat(40),
    };
    await attachVerifiedPin("owner", project, pin);
    const scope = { project };
    const read = { ...scope, action: "read" };
    expect((await (await post(read)).json()).records).toEqual([]);
    const q = {
      question: "When can we ship?",
      reason: "Hold unknown",
      feature: "Dispatch",
      priority: "High",
      path: "src/ship orders.ts",
      line: 4,
      quote: "if (paid) ship();",
    };
    const fields = {
      decision: "Wait for written QA approval.",
      rationale: "Avoid a duplicate shipment.",
      exceptions: "None stated",
      unknowns: "Weekend policy is unknown.",
    };
    const start = async (
      overview: string,
      decision: string,
      answer: string,
    ) => {
      const create = await post(
        {
          action: "start",
          project,
          pin,
          approved: true,
          overview,
          questions: [q],
        },
        interview,
      );
      const { id } = await create.json();
      const call = (action: string, extra = {}) =>
        post({ id, action, ...extra }, interview);
      await call("save", {
        index: 0,
        version: 0,
        answers: [{ text: answer, skipped: false }],
      });
      send.mockResolvedValueOnce(
        reply({ drafts: [{ index: 0, ...fields, decision }] }),
      );
      const result = await (
        await call("generate", { confirmed: true, version: 1 })
      ).json();
      const items = [
        { key: result.reviews[0].key, fields: { ...fields, decision } },
      ];
      await call("approve", { confirmed: true, items });
      return {
        id,
        call,
        publish: () => call("publish", { confirmed: true, items }),
      };
    };
    const one = await start(
      "First",
      fields.decision,
      "QA से पूछो. ![x](https://example.test)",
    );
    expect((await (await post(read)).json()).records).toEqual([]);
    await one.publish();
    const other = await start("Second", "Other draft", "Do not send this");
    const kb = await (await post(read)).json();
    expect(kb.records).toHaveLength(1);
    const record = kb.records[0];
    expect(record).toMatchObject({
      fields,
      question: q.question,
      quote: q.quote,
      status: "current",
      source:
        "https://github.com/example/orders/blob/" +
        pin.sha +
        "/src/ship%20orders.ts#L4",
    });
    expect(JSON.stringify(kb)).not.toMatch(
      /private note|Other draft|Do not send|reviewer/,
    );
    const download = await post({ ...scope, action: "export" });
    expect(download.headers.get("content-disposition")).toContain("attachment");
    const md = await download.text();
    for (const part of [
      fields.decision,
      fields.unknowns,
      record.source,
      q.quote,
      "QA से पूछो",
    ])
      expect(md).toContain(part);
    expect(md).not.toContain("Other draft");
    const ask = {
      action: "ask",
      ...scope,
      confirmed: true,
      version: kb.version,
      question: "When can we ship?",
    };
    send.mockReset();
    expect((await post({ ...ask, confirmed: false })).ok).toBe(false);
    expect((await post({ ...ask, question: "password = fictional" })).ok).toBe(
      false,
    );
    login(null);
    expect((await post(read)).status).toBe(401);
    login("outsider");
    for (const req of [read, ask, { ...scope, action: "export" }])
      expect((await post(req)).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
    login("owner");
    send.mockResolvedValueOnce(
      reply({
        status: "answer",
        citations: [{ source: 1, field: "decision" }],
      }),
    );
    const result = await (await post(ask)).json();
    expect(result).toMatchObject({
      status: "answer",
      citations: [
        { text: fields.decision, source: record.source, key: record.key },
      ],
    });
    expect(send).toHaveBeenCalledOnce();
    const [url, opts] = send.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(JSON.parse(opts.body).response_format.json_schema.name).toBe("ask");
    expect(opts.body).toContain(fields.decision);
    expect(opts.body).not.toMatch(
      /QA से पूछो|Other draft|private note|Do not send|if \(paid/,
    );
    send.mockResolvedValueOnce(
      reply({
        status: "answer",
        citations: [{ source: 99, field: "decision" }],
      }),
    );
    expect((await post(ask)).status).toBe(502);
    send.mockResolvedValueOnce(reply({ status: "unknown", citations: [] }));
    expect((await (await post(ask)).json()).status).toBe("unknown");
    expect((await post(ask)).status).toBe(429);
    expect(send).toHaveBeenCalledTimes(3);
    await other.publish();
    const conflict = await (await post(read)).json();
    expect(conflict.records.map((r: { status: string }) => r.status)).toEqual([
      "conflict",
      "conflict",
    ]);
    expect((await post(ask)).status).toBe(409);
    expect
      .soft(
        (await post({ ...scope, action: "export", version: kb.version }))
          .status,
      )
      .toBe(409);
    expect(
      (await (await post({ ...ask, version: conflict.version })).json()).status,
    ).toBe("conflict");
    await one.call("invite", { email: "dev@example.test" });
    login("dev");
    currentUser.mockResolvedValue({
      id: "dev",
      emailAddresses: [
        {
          emailAddress: "dev@example.test",
          verification: { status: "verified" },
        },
      ],
    });
    await one.call("accept");
    const limited = { action: "read", interview: one.id };
    expect((await post(read)).status).toBe(403);
    expect((await (await post(limited)).json()).records).toHaveLength(1);
    expect((await post({ ...limited, interview: other.id })).status).toBe(403);
    const guestView = await (await post(limited)).json();
    const guestAsk = {
      action: "ask",
      interview: one.id,
      question: ask.question,
      version: guestView.version,
      confirmed: true,
    };
    send.mockImplementationOnce(async () => {
      login("owner");
      await one.call("revoke");
      login("dev");
      return reply({
        status: "answer",
        citations: [{ source: 1, field: "decision" }],
      });
    });
    expect((await post(guestAsk)).status).toBe(403);
    expect(send).toHaveBeenCalledTimes(4);
    expect((await post({ ...limited, action: "export" })).status).toBe(403);
    expect((await post(limited)).status).toBe(403);
    login("owner");
    await other.call("save", {
      index: 0,
      version: 1,
      answers: [{ text: "Changed", skipped: false }],
    });
    expect(
      (await (await post(read)).json()).records.map(
        (r: { status: string }) => r.status,
      ),
    ).toContain("historical");
    const latest = await (await post(read)).json();
    const practice = {
      ...scope,
      action: "practice",
      version: latest.version,
      confirmed: true,
    };
    expect.soft((await post(practice)).status).toBe(429);
    expect(send).toHaveBeenCalledTimes(4);
    vi.setSystemTime(Date.now() + 3600000);
    expect((await post({ ...practice, confirmed: false })).ok).toBe(false);
    const scenarios = [
      "A teammate asks to ship. What do you check?",
      "A deadline moves. What exception applies?",
      "A weekend order arrives. What needs confirmation?",
    ].map((prompt, i) => ({
      source: 1,
      prompt,
      focus: ["decision", "exceptions", "unknowns"][i],
    }));
    send.mockResolvedValueOnce(reply({ scenarios }));
    const exercise = await (await post(practice)).json();
    expect.soft(exercise.scenarios?.[0]).toMatchObject({
      key: record.key,
      prompt: scenarios[0].prompt,
      focus: "decision",
    });
    const last = send.mock.calls.at(-1)!;
    expect
      .soft(JSON.parse(last[1].body).response_format.json_schema.name)
      .toBe("practice");
    expect(last[1].body).not.toMatch(/Other draft|Do not send|QA से पूछो/);
    send.mockResolvedValueOnce(
      reply({ scenarios: scenarios.map((s) => ({ ...s, source: 99 })) }),
    );
    expect.soft((await post(practice)).status).toBe(502);
    send.mockReset();
    const check = { id: project, checkRevision: true };
    login("outsider");
    expect((await post(check, github)).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
    login("owner");
    const branch = (sha: string) =>
      send
        .mockResolvedValueOnce(
          Response.json({
            full_name: pin.repo,
            private: false,
            default_branch: "main",
          }),
        )
        .mockResolvedValueOnce(
          Response.json([{ name: pin.branch, commit: { sha } }]),
        );
    const moved = "c".repeat(40);
    const treeReply = (blob: string, truncated = false) =>
      Response.json({
        truncated,
        tree: [
          {
            path: record.path,
            type: "blob",
            mode: "100644",
            sha: blob.repeat(40),
          },
          {
            path: "elsewhere.ts",
            type: "blob",
            mode: "100644",
            sha: "d".repeat(40),
          },
        ],
      });
    for (const [blob, truncated, expected] of [
      ["a", false, "current"],
      ["b", false, "stale"],
      ["a", true, "stale"],
    ] as const) {
      branch(moved);
      send
        .mockResolvedValueOnce(treeReply("a"))
        .mockResolvedValueOnce(treeReply(blob, truncated));
      expect((await post(check, github)).ok).toBe(true);
      const updated = await (await post(read)).json();
      expect(
        updated.records.find((r: { key: string }) => r.key === record.key)
          .status,
      ).toBe(expected);
      expect(updated.pin.sha).toBe(pin.sha);
    }
    branch(moved);
    expect
      .soft(await (await post(check, github)).json())
      .toMatchObject({ revision: { head: moved, status: "changed" } });
    const warned = await (await post(read)).json();
    expect.soft(warned.revision?.head).toBe(moved);
    expect(warned.pin.sha).toBe(pin.sha);
    expect.soft(warned.records[0].status).toBe("stale");
    expect
      .soft((await post({ ...practice, version: warned.version })).status)
      .toBe(409);
    expect
      .soft(await (await post({ ...scope, action: "export" })).text())
      .toContain(moved);
    send.mockReset().mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect.soft((await post(check, github)).ok).toBe(false);
    expect.soft((await (await post(read)).json()).revision?.head).toBe(moved);
    branch(pin.sha);
    await post(check, github);
    const restored = await (await post(read)).json();
    expect(
      restored.records.find((r: { key: string }) => r.key === record.key)
        .status,
    ).toBe("current");
    expect(restored.records).toHaveLength(2);
    await attachVerifiedPin("owner", project, { ...pin, sha: "b".repeat(40) });
    const stale = await (await post(read)).json();
    expect(
      stale.records.every((r: { status: string }) => r.status === "stale"),
    ).toBe(true);
    expect(
      (await (await post({ ...ask, version: stale.version })).json()).status,
    ).toBe("stale");
    expect(send).toHaveBeenCalledTimes(3);
    await database((db) =>
      db.postgres
        ? db
            .prepare("UPDATE kt_publications SET body=replace(body,?,?)")
            .run("published", "tampered")
        : db.exec(
            "UPDATE kt_publications SET body=json_set(body,'$.fields.decision','forged')",
          ),
    );
    expect((await post(read)).ok).toBe(false);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("source links highlight the full conditional citation", async () => {
  const { sourceLink } = await import("./app/projects/knowledge/model");
  const pin = { repo: "example/shop", branch: "main", sha: "a".repeat(40) };
  expect(
    sourceLink(pin, "order.tsx", 3, "save();\n\nif (ok)\n  go();"),
  ).toMatch(/#L3-L6$/);
  expect(sourceLink(pin, "order.tsx", 3, "save();")).toMatch(/#L3$/);
});
