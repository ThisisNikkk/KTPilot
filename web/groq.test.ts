import { test, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { runGroq } from "./app/projects/groq";
test("only Groq receives the analysis and quota failures do not retry", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        choices: [{ message: { content: '{"findings":[],"gaps":[]}' } }],
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  vi.stubGlobal("fetch", send);
  vi.stubEnv("GROQ_API_KEY", "fixture");
  try {
    expect(await runGroq("[]")).toEqual({ findings: [], gaps: [] });
    expect(send.mock.calls[0][0]).toBe(
      "https://api.groq.com/openai/v1/chat/completions",
    );
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
      model: "openai/gpt-oss-120b",
      response_format: { json_schema: { strict: true } },
    });
    await expect(runGroq("[]")).rejects.toThrow("Groq limit");
    expect(send).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("KT questions use only the shared Groq endpoint with strict question output", async () => {
  const send = vi.fn().mockResolvedValue(
    Response.json({
      choices: [{ message: { content: '{"questions":[]}' } }],
    }),
  );
  vi.stubGlobal("fetch", send);
  vi.stubEnv("GROQ_API_KEY", "fixture");
  try {
    await runGroq("{}", "questions");
    expect(send).toHaveBeenCalledOnce();
    const [url, opts] = send.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(opts.headers.Authorization).toBe("Bearer fixture");
    expect(JSON.parse(opts.body).response_format.json_schema).toMatchObject({
      name: "questions",
      strict: true,
      schema: { required: ["questions"] },
    });
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("overview prompt accepts sparse evidence and distinguishes imports from behavior", async () => {
  const send = vi
    .fn()
    .mockResolvedValue(
      Response.json({ choices: [{ message: { content: "{}" } }] }),
    );
  vi.stubGlobal("fetch", send);
  vi.stubEnv("GROQ_API_KEY", "fixture");
  try {
    await runGroq("[]");
    const prompt = JSON.parse(send.mock.calls[0][1].body).messages[0].content;
    expect(prompt).toContain("An import alone");
    expect(prompt).not.toContain("4 to 8");
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("overview requests bounded line ranges and preserves conditional behavior", async () => {
  const send = vi
    .fn()
    .mockResolvedValue(
      Response.json({ choices: [{ message: { content: "{}" } }] }),
    );
  vi.stubGlobal("fetch", send);
  vi.stubEnv("GROQ_API_KEY", "fixture");
  try {
    await runGroq("[]");
    const body = JSON.parse(send.mock.calls[0][1].body);
    expect(
      body.response_format.json_schema.schema.properties.findings.items
        .required,
    ).toContain("endLine");
    expect(body.messages[0].content).toContain("Preserve the condition");
    expect(body.messages[0].content).toContain("short-circuit");
    expect(body.messages[0].content).toContain("existing record");
    expect(body.messages[0].content).toContain("incomplete literal");
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
