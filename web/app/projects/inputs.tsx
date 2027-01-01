import { useState, useRef, useEffect } from "react";
import {
  aiDraft,
  analyze,
  connectReview,
  type Snapshot,
  type Review,
} from "./analysis";
import { tree, classify, allowed } from "./policy";
import { requestInterview } from "./interview/model";
import type { Pin } from "./data";
async function discover(
  id: string,
  pin: Pin,
  live: boolean,
  visibility: (privateRepo: boolean) => void,
) {
  if (!live && !pin.publicPreview)
    return [
      "README.md",
      pin.repo === "example/orders" ? "src/orders.py" : "src/reports.ts",
      "tests/flow.ts",
      ".env",
      "dist/app.js",
    ].map((path) => ({ path, type: "blob", mode: "100644", size: 50 }));
  const response =
    live && !pin.publicPreview
      ? await fetch("/projects/github", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...pin, tree: true, visibility: true }),
        })
      : await fetch(
          "https://api.github.com/repos/" +
            pin.repo +
            "/git/trees/" +
            pin.sha +
            "?recursive=1",
          {
            redirect: "error",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(15000),
          },
        );
  const data = await response.json();
  if (data.authorize) throw Error("Reconnect GitHub using Change connection.");
  if (!response.ok)
    throw Error(
      "Cannot read this commit. Check repository access or retry later.",
    );
  visibility(live && !pin.publicPreview && data.private !== false);
  if (data.truncated)
    throw Error(
      "GitHub returned a partial file list. This repository is too large to review.",
    );
  return tree.parse(data).tree.filter((e) => e.type !== "tree");
}
export function clearProjectInputs(live: boolean, id: string) {
  // Keys include the repository, branch and pinned commit after this prefix.
  const prefix = JSON.stringify([live, id]).slice(0, -1) + ",";
  return storage(IDBKeyRange.bound(prefix, prefix + "\uffff"));
}
export function storage(key: string | IDBKeyRange, value?: Snapshot) {
  return new Promise<Snapshot | undefined>((resolve, reject) => {
    const open = indexedDB.open("ktpilot-inputs", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("inputs");
    open.onerror = () => reject(Error("Browser storage unavailable."));
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(
        "inputs",
        value || typeof key !== "string" ? "readwrite" : "readonly",
      );
      const store = tx.objectStore("inputs");
      const req =
        typeof key !== "string"
          ? store.delete(key)
          : value
            ? store.put(value, key)
            : store.get(key);
      tx.oncomplete = () => {
        db.close();
        resolve(value ?? req.result);
      };
      tx.onabort = () => {
        db.close();
        reject(Error("Browser storage unavailable. Check available space."));
      };
    };
  });
}
export function Inputs({
  id,
  pin,
  live,
  automatic,
  reportActivity,
  finished,
}: {
  reportActivity: (activity: string) => void;
  finished: () => void;
  automatic?: { allowPrivate: boolean };
  id: string;
  pin: Pin;
  live: boolean;
}) {
  const key = JSON.stringify([live, id, pin.repo, pin.branch, pin.sha]);
  const [rows, setRows] = useState<{ path: string; reason: string }[]>();
  const [selection, set] = useState<Snapshot>({
    paths: [],
    docs: [],
    context: "",
  });
  const [status, message] = useState("");
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const [query, filter] = useState("");
  const [limit, expand] = useState(60);
  const { paths, docs, context, report } = selection;
  const result = useRef<HTMLHeadingElement>(null);
  const [progress, setProgress] = useState("");
  const [confirmAI, askAI] = useState(false);
  const [allowPrivate, permitPrivate] = useState(false);
  const [privateRepo, setPrivateRepo] = useState(false);
  const [shareQuestions, consent] = useState(false);
  const [aiError, setAIError] = useState("");
  const evidence = report
    ? (report.ai?.findings ?? report.evidence.filter((e) => !e.origin))
        .filter((e) => e.quote.trim() && paths.includes(e.path))
        .slice(0, 24)
        .map(({ path, line, quote }) => ({ path, line, quote }))
    : [];
  const needsConsent = privateRepo || !!context.trim() || !!docs.length;
  async function approve(current: Review) {
    const approved = { ...current, approved: true };
    if (!current.approved) await persistReport(approved);
    if (
      !live ||
      approved.questions ||
      !evidence.length ||
      (needsConsent && !shareQuestions)
    )
      return;
    consent(false);
    setProgress("Verifying cited lines and generating KT questions with Groq…");
    const response = await fetch("/projects/github", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        ...pin,
        tree: true,
        ai: true,
        confirmed: true,
        allowPrivate: privateRepo && shareQuestions,
        paths: [...new Set(evidence.map((e) => e.path))],
        kt: { approved: true, overview: approved.edited, evidence },
      }),
    });
    const data = await response.json();
    if (data.authorize) throw Error("Reconnect GitHub to generate questions.");
    if (!response.ok || !Array.isArray(data.questions))
      throw Error(
        data.error || "Questions unavailable. Your approval is saved.",
      );
    await persistReport({ ...approved, questions: data.questions });
    message(data.questions.length + " KT questions saved in this browser.");
  }
  async function explain(
    current: Review,
    inputs = selection,
    privateConsent = allowPrivate,
  ) {
    askAI(false);
    setAIError("");
    setProgress(
      "Rechecking GitHub access and tracing the selected code with Groq…",
    );
    try {
      const response = await fetch("/projects/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          ...pin,
          tree: true,
          paths: inputs.paths,
          ai: true,
          confirmed: true,
          allowPrivate: privateConsent,
        }),
      });
      const data = await response.json();
      if (data.authorize)
        throw Error(
          "Reconnect GitHub using Change connection, then reopen the review.",
        );
      if (!response.ok || !data.findings?.length)
        throw Error(data.error || "No AI findings returned.");
      const ai: NonNullable<Review["ai"]> = {
        findings: data.findings,
        coverage: data.coverage,
        provider: "Groq",
      };
      await persistSnapshot({
        ...inputs,
        report: aiDraft(current, ai, data.gaps),
      });
    } catch (e) {
      setAIError(
        e instanceof Error
          ? e.message
          : "Could not run Groq. Your draft is unchanged.",
      );
    } finally {
      permitPrivate(false);
    }
  }
  function showReview() {
    if (automatic) return;
    requestAnimationFrame(() => {
      result.current?.focus({ preventScroll: true });
      result.current?.scrollIntoView({ block: "start" });
    });
  }
  async function persistReport(next: Review) {
    await persistSnapshot({ ...selection, report: next });
  }
  async function persistSnapshot(snapshot: Snapshot) {
    if (live && !snapshot.docs.length && !snapshot.context.trim()) {
      const { previous, ...review } = snapshot.report ?? {
        previous: undefined,
      };
      const response = await fetch("/projects/map/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          pin,
          paths: snapshot.paths,
          review: snapshot.report ? review : null,
        }),
      }).catch(() => null);
      if (!response?.ok)
        message("Saved in this browser only. Server sync unavailable.");
    }
    await storage(key, snapshot);
    set(snapshot);
    showReview();
  }
  function change(update: Partial<Snapshot>) {
    consent(false);
    askAI(false);
    permitPrivate(false);
    setAIError("");
    set({ ...selection, ...update, report: undefined });
    message("");
    fail("");
  }
  async function run(action: () => Promise<void>) {
    lock(true);
    fail("");
    message("");
    try {
      await action();
    } catch (e) {
      fail(
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Could not prepare inputs. Check your connection and try again.",
      );
    } finally {
      setProgress("");
      lock(false);
    }
  }
  const started = useRef(false);
  useEffect(() => {
    if (!automatic && started.current) {
      showReview();
      return;
    }
    if (!automatic || started.current) return;
    started.current = true;
    void run(() => review(automatic)).finally(finished);
  }, [automatic]);
  async function review(auto?: { allowPrivate: boolean }) {
    const files = (await discover(id, pin, live, setPrivateRepo)).map((e) => ({
      path: e.path,
      reason: classify(e),
    }));
    let saved = await storage(key);
    if (live && !saved && !auto) {
      const remote = await fetch("/projects/map/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (remote?.review && remote.pin.sha === pin.sha)
        saved = {
          paths: remote.paths,
          report: remote.review,
          context: "",
          docs: [],
        };
    }
    const available = new Set(
      files.filter((f) => allowed.includes(f.reason)).map((f) => f.path),
    );
    const inputs: Snapshot = saved
      ? {
          ...saved,
          paths: saved.paths.filter((p) => available.has(p)),
          report: saved.paths.every((p) => available.has(p))
            ? saved.report
            : undefined,
        }
      : {
          paths: files
            .filter((f) => allowed.slice(0, 3).includes(f.reason))
            .map((f) => f.path),
          docs: [],
          context: "",
        };
    if (auto && !saved) inputs.paths = inputs.paths.slice(0, 120);
    set(inputs);
    setRows(files);
    if (inputs.report) showReview();
    else if (auto)
      await connectReview(
        id,
        pin,
        inputs,
        persistSnapshot,
        async (local) => {
          reportActivity("Preparing project overview");
          await explain(local.report!, local, auto.allowPrivate);
        },
        reportActivity,
        live,
      );
  }
  async function attach(files: File[]) {
    if (files.length + docs.length > 5)
      throw Error("Choose up to five documents.");
    const names = new Set(docs.map((d) => d.name.toLowerCase()));
    for (const f of files) {
      const name = f.name.toLowerCase();
      if (
        names.has(name) ||
        !/\.(pdf|md|txt)$/.test(name) ||
        !f.size ||
        f.size > 5242880 ||
        /secret|credential|password|token|^\.|private[-_.]?key/.test(name)
      )
        throw Error(
          "Use unique, non-sensitive PDF, MD or TXT files up to 5 MB each.",
        );
      names.add(name);
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (
        name.endsWith(".pdf")
          ? new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-"
          : bytes.includes(0) ||
            !new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim()
      )
        throw Error("Check the file format. Use PDF or UTF-8 text.");
    }
    change({ docs: [...docs, ...files] });
  }
  const eligible = rows?.filter((f) => allowed.includes(f.reason)) ?? [];
  const excluded = rows?.filter((f) => !allowed.includes(f.reason)) ?? [];
  const matches = eligible.filter((f) =>
    f.path.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section className="inputs">
      {!rows ? (
        <button
          className="newDraft"
          disabled={busy}
          onClick={() => run(review)}
        >
          {busy ? "Reading file list…" : "Review files"}
        </button>
      ) : (
        <fieldset disabled={busy}>
          <legend>Repository files</legend>
          <p>
            {paths.length} selected · {eligible.length} available ·{" "}
            {excluded.length} excluded
          </p>
          <p>
            Suggested from file names and sizes. Review for sensitive content
            before analysis.
          </p>
          <input
            aria-label="Filter files"
            placeholder="Filter by path"
            value={query}
            onChange={(e) => {
              filter(e.target.value);
              expand(60);
            }}
          />
          <div className="fileList">
            {matches.slice(0, limit).map((f) => (
              <label key={f.path}>
                <input
                  type="checkbox"
                  checked={paths.includes(f.path)}
                  onChange={(e) =>
                    change({
                      paths: e.target.checked
                        ? [...paths, f.path]
                        : paths.filter((p) => p !== f.path),
                    })
                  }
                />
                <span>
                  {f.path}
                  <small>{f.reason}</small>
                </span>
              </label>
            ))}
            {!matches.length && <p>No matching files</p>}
            {matches.length > limit && (
              <button onClick={() => expand(limit + 60)}>Show more</button>
            )}
          </div>
          <details>
            <summary>Why files were excluded</summary>
            {Array.from(new Set(excluded.map((e) => e.reason))).map(
              (reason) => (
                <p key={reason}>
                  {reason} ·{" "}
                  {excluded.filter((e) => e.reason === reason).length}
                </p>
              ),
            )}
          </details>
          <label>
            Add documents
            <input
              type="file"
              multiple
              accept=".pdf,.md,.txt"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                void run(() => attach(files));
              }}
            />
          </label>
          <p>Optional · Up to 5 PDF, Markdown or text files, 5 MB each.</p>
          {docs.map((f) => (
            <div key={f.name}>
              <span>{f.name}</span>{" "}
              <button
                aria-label={"Remove " + f.name}
                onClick={() => change({ docs: docs.filter((d) => d !== f) })}
              >
                Remove
              </button>
            </div>
          ))}
          <label>
            Additional context
            <textarea
              maxLength={3000}
              value={context}
              onChange={(e) => change({ context: e.target.value })}
            />
          </label>
          <p>
            Inputs stay in this browser for this revision. No analysis runs when
            you save.
          </p>
          <div className="analysisActions">
            <button
              className="newDraft"
              disabled={!paths.length}
              onClick={() =>
                run(async () => {
                  await storage(key, selection);
                  message("Inputs saved in this browser.");
                })
              }
            >
              Save inputs
            </button>
            {!report && (
              <button
                className="newDraft"
                disabled={!paths.length || busy}
                onClick={() =>
                  run(async () => {
                    const next = await analyze(
                      id,
                      pin,
                      live,
                      paths,
                      docs,
                      context,
                      setProgress,
                    );
                    await persistReport(next);
                  })
                }
              >
                Analyze project
              </button>
            )}
          </div>
          {progress && (
            <p className="analysisProgress" role="status">
              {progress}
            </p>
          )}
          {report && (
            <article className="understanding">
              <h3 ref={result} tabIndex={-1}>
                Review project understanding
              </h3>
              {live && (
                <a href={"/projects/map?id=" + id}>
                  <u>Open feature map</u>
                </a>
              )}
              <p>
                {!live && !pin.publicPreview
                  ? "Offline example"
                  : report.ai
                    ? (report.ai.provider ?? "Codex") + " · Saved AI analysis"
                    : "Local static analysis"}{" "}
                · {report.count} files · {pin.sha.slice(0, 8)}
              </p>
              <p>
                Check the summary against the evidence and correct anything
                missing.{" "}
                {report.ai
                  ? (report.ai.provider ?? "Codex") +
                    " reviewed excerpts from " +
                    report.ai.coverage +
                    " files. Check each interpretation against its cited line."
                  : "Local analysis · No code was executed."}
              </p>
              {live && (!report.ai?.provider || !report.approved) && (
                <div className="aiReview">
                  {!confirmAI ? (
                    <button
                      className="newDraft"
                      disabled={busy}
                      onClick={() => {
                        askAI(true);
                        setAIError("");
                      }}
                    >
                      {report.ai?.provider
                        ? "Reanalyze with AI"
                        : "Analyze with AI"}
                    </button>
                  ) : (
                    <>
                      <strong>Send source excerpts to Groq?</strong>
                      <p>
                        One GPT-OSS 120B request uses the Groq API quota. Up to
                        11,500 characters from {paths.length} selected files,
                        plus paths, may be sent. Uploads and notes stay local.
                        Check for secrets first.
                      </p>
                      <p>
                        The current overview is kept for comparison. The review
                        stays unapproved.
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={allowPrivate}
                          onChange={(e) => permitPrivate(e.target.checked)}
                        />{" "}
                        Allow private repository excerpts for this run
                      </label>
                      <div className="analysisActions">
                        <button
                          onClick={() => {
                            askAI(false);
                            permitPrivate(false);
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          className="newDraft"
                          disabled={privateRepo && !allowPrivate}
                          onClick={() => run(() => explain(report))}
                        >
                          Run Groq once
                        </button>
                      </div>
                    </>
                  )}
                  {aiError && <p role="alert">{aiError}</p>}
                </div>
              )}
              {report.skipped.length > 0 && (
                <p role="alert">
                  Skipped empty, unreadable or potentially sensitive inputs —{" "}
                  {report.skipped.join(", ")}
                </p>
              )}
              <label>
                Project overview
                <textarea
                  rows={9}
                  value={report.edited}
                  onChange={(e) => {
                    message("");
                    consent(false);
                    set({
                      ...selection,
                      report: {
                        ...report,
                        edited: e.target.value,
                        questions: undefined,
                        approved: false,
                      },
                    });
                  }}
                />
              </label>
              {report.previous && (
                <details>
                  <summary>
                    {report.previous.approved
                      ? "Previous approved overview"
                      : "Previous overview"}
                  </summary>
                  <p style={{ whiteSpace: "pre-wrap" }}>
                    {report.previous.edited}
                  </p>
                </details>
              )}
              {report.ai && (
                <details open>
                  <summary>AI citations</summary>
                  <div className="sources">
                    {report.ai.findings.map((f, i) => (
                      <div key={i}>
                        <small>
                          [{i + 1}] {f.kind} ·{" "}
                        </small>
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={
                            "https://github.com/" +
                            pin.repo +
                            "/blob/" +
                            pin.sha +
                            "/" +
                            f.path
                              .split("/")
                              .map(encodeURIComponent)
                              .join("/") +
                            "#L" +
                            f.line
                          }
                        >
                          {f.path} · {f.line}
                        </a>
                        <code>{f.quote}</code>
                      </div>
                    ))}
                  </div>
                </details>
              )}
              {report.edited !== report.overview && (
                <details>
                  <summary>Original findings</summary>
                  <p style={{ whiteSpace: "pre-wrap" }}>{report.overview}</p>
                </details>
              )}
              <h4>Needs confirmation</h4>
              <ul>
                {report.gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <details open>
                <summary>Source evidence ({report.evidence.length})</summary>
                <div className="sources">
                  {report.evidence.map((e, i) => {
                    const label = e.path + " · " + e.line;
                    return (
                      <div key={i}>
                        <small>{e.kind}</small>{" "}
                        {e.origin || (!live && !pin.publicPreview) ? (
                          <span>{label}</span>
                        ) : (
                          <a
                            target="_blank"
                            rel="noreferrer"
                            href={
                              "https://github.com/" +
                              pin.repo +
                              "/blob/" +
                              pin.sha +
                              "/" +
                              e.path
                                .split("/")
                                .map(encodeURIComponent)
                                .join("/") +
                              "#L" +
                              e.line
                            }
                          >
                            {label}
                          </a>
                        )}
                        <code>{e.quote}</code>
                      </div>
                    );
                  })}
                </div>
              </details>
              {live &&
                !report.questions &&
                (evidence.length ? (
                  <div className="aiReview">
                    <h4>KT questions</h4>
                    <p>
                      {report.approved
                        ? "Generate questions"
                        : "Approval starts question generation"}{" "}
                      using one Groq request. The approved text and{" "}
                      {evidence.length} cited repository lines will be shared.
                      Check the overview for sensitive content, including any
                      text derived from local notes or uploads. Reviews and
                      questions share five starts per account per hour.
                    </p>
                    {needsConsent && (
                      <label>
                        <input
                          type="checkbox"
                          checked={shareQuestions}
                          onChange={(e) => consent(e.target.checked)}
                        />
                        {privateRepo
                          ? "Allow private excerpts for questions"
                          : "Allow the overview derived from local inputs"}{" "}
                        for this request
                      </label>
                    )}
                    {needsConsent && !shareQuestions && !report.approved && (
                      <p>
                        Without permission, approval only saves the overview.
                      </p>
                    )}
                    {report.approved && (
                      <button
                        className="newDraft"
                        disabled={busy || (needsConsent && !shareQuestions)}
                        onClick={() => run(() => approve(report))}
                      >
                        Generate KT questions
                      </button>
                    )}
                  </div>
                ) : (
                  <p>
                    Questions require a cited repository line. Review your file
                    selection.
                  </p>
                ))}
              {!live && (
                <p>
                  Preview approval stays local. Sign in to generate KT
                  questions.
                </p>
              )}
              {report.approved ? (
                <strong role="status">Overview approved</strong>
              ) : (
                <div className="analysisActions">
                  <button
                    onClick={() =>
                      run(async () => {
                        await persistReport(report);
                        message("Review draft saved.");
                      })
                    }
                  >
                    Save review draft
                  </button>
                  {live && !needsConsent && evidence.length > 0 && (
                    <button
                      disabled={!report.edited.trim()}
                      onClick={() =>
                        run(() => persistReport({ ...report, approved: true }))
                      }
                    >
                      Approve without Groq
                    </button>
                  )}
                  <button
                    className="newDraft"
                    disabled={!report.edited.trim()}
                    onClick={() => run(() => approve(report))}
                  >
                    Approve overview
                  </button>
                </div>
              )}
              {report.approved && report.questions && (
                <section className="ktQuestions">
                  <h4>KT questions · {report.questions.length}</h4>
                  <p>
                    Groq draft · {pin.repo} · {pin.sha.slice(0, 8)}
                  </p>
                  {live && report.questions.length > 0 && (
                    <>
                      <p>
                        Start a shared draft on this server with these questions
                        and quoted lines. Only you have access until you invite
                        someone.
                      </p>
                      <button
                        className="newDraft"
                        onClick={() =>
                          run(async () => {
                            const interview = await requestInterview({
                              action: "start",
                              project: id,
                              pin,
                              approved: report.approved,
                              overview: report.edited,
                              questions: report.questions,
                            });
                            location.assign(
                              "/projects/interview?id=" + interview.id,
                            );
                          })
                        }
                      >
                        Answer handover questions
                      </button>
                    </>
                  )}
                  {!report.questions.length && (
                    <p>
                      No unanswered gaps were identified in the supplied
                      evidence.
                    </p>
                  )}
                  {Array.from(
                    new Set(report.questions.map((q) => q.feature)),
                  ).map((feature) => (
                    <section key={feature}>
                      <h5>{feature}</h5>
                      {report
                        .questions!.filter((q) => q.feature === feature)
                        .map((q) => (
                          <div key={q.question} className="sources">
                            <small>{q.priority} priority</small>
                            {live && (
                              <a
                                href={
                                  "/projects/map?id=" +
                                  id +
                                  "&file=" +
                                  encodeURIComponent(q.path)
                                }
                              >
                                View impact on feature map
                              </a>
                            )}
                            <strong>{q.question}</strong>
                            <p>{q.reason}</p>
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href={
                                "https://github.com/" +
                                pin.repo +
                                "/blob/" +
                                pin.sha +
                                "/" +
                                q.path
                                  .split("/")
                                  .map(encodeURIComponent)
                                  .join("/") +
                                "#L" +
                                q.line
                              }
                            >
                              {q.path} · {q.line}
                            </a>
                            <code>{q.quote}</code>
                          </div>
                        ))}
                    </section>
                  ))}
                </section>
              )}
            </article>
          )}
        </fieldset>
      )}
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
