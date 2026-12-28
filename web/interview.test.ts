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
import { listInterviews } from "./app/projects/interview/server";
test("authenticated interview resumes original answers, rejects stale writes and confines the invited account", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kt-interview-"));
  vi.stubEnv("KTPILOT_DRAFT_DB", join(dir, "draft.sqlite"));
  vi.stubEnv("CLERK_SECRET_KEY", "fixture");
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "fixture");
  vi.useFakeTimers({ toFake: ["Date"] });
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
    const invite = { ...read, action: "invite", email: "DEV@example.test" };
    const joinRequest = { ...read, action: "accept" };
    expect((await post(invite)).ok).toBe(true);
    login(null);
    expect((await post(joinRequest)).status).toBe(401);
    login("stranger", "wrong@example.test");
    expect((await post(joinRequest)).status).toBe(403);
    login("dev", "dev@example.test", false);
    expect((await post(joinRequest)).status).toBe(403);
    login("dev");
    expect((await post(read)).ok).toBe(false);
    expect((await post(joinRequest)).ok).toBe(true);
    const guest = await (await post(read)).json();
    expect(guest.owner).toBe(false);
    expect(JSON.stringify(guest)).not.toContain("private owner note");
    expect((await post({ ...read, id: second.id })).status).toBe(403);
    expect((await post(start)).ok).toBe(false);
    expect((await post(invite)).status).toBe(403);
    expect((await post({ ...read, action: "revoke" })).status).toBe(403);
    expect((await post({ ...save, version: 1, index: 0 })).ok).toBe(true);
    expect((await listInterviews()).map((x) => x.id)).toEqual([first.id]);
    login("other");
    expect((await post(joinRequest)).status).toBe(403);
    login("owner");
    expect((await post({ ...read, action: "revoke" })).ok).toBe(true);
    login("dev");
    expect((await post(read)).status).toBe(403);
    expect((await post({ ...save, version: 2 })).status).toBe(403);
    login("owner");
    await post(invite);
    login("dev");
    expect((await post(joinRequest)).ok).toBe(true);
    vi.setSystemTime(Date.now() + 7 * 86400000);
    expect((await post(read)).status).toBe(403);
    expect(await listInterviews()).toEqual([]);
    login("owner");
    await attachVerifiedPin("owner", id, { ...pin, sha: "b".repeat(40) });
    expect((await post(read)).ok).toBe(false);
  } finally {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  }
});
