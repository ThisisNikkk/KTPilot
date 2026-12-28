import { test, expect, vi } from "vitest";
import { connectReview } from "./app/projects/analysis";
test("connect saves a local review before a single Groq request and preserves existing reviews", async () => {
  const paths = ["src/orders.ts"];
  const snapshot = { paths, docs: [], context: "" };
  const pin = { repo: "example/orders", branch: "main", sha: "a".repeat(40) };
  const save = vi.fn(),
    explain = vi.fn();
  vi.stubGlobal("requestAnimationFrame", (fn: () => void) => fn());
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({
          files: [{ path: paths[0], text: "export function orders() {}" }],
        }),
      ),
  );
  try {
    await connectReview("id", pin, snapshot, save, explain, vi.fn());
    expect(save).toHaveBeenCalledOnce();
    const review = save.mock.calls[0][0].report;
    expect(review.approved).toBe(false);
    expect(explain).toHaveBeenCalledWith(save.mock.calls[0][0]);
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(
      explain.mock.invocationCallOrder[0],
    );
    await connectReview(
      "id",
      pin,
      { ...snapshot, report: review },
      save,
      explain,
      vi.fn(),
    );
    expect(explain).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
