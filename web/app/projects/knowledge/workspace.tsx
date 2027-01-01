"use client";
import { useState, useEffect } from "react";
import { Download, ArrowUpRight, Search, RefreshCw } from "lucide-react";
import { Brand, SkipLink } from "../../brand";
import { ProjectAccess } from "../project-access";
import { ProjectAccessError } from "../access-error";
import { sampleInterviewKey } from "../interview/sample-key";
import { Practice } from "./practice";
import { sample, offlineAnswer } from "./sample";
import {
  needsReview,
  labels,
  names,
  statuses,
  markdown,
  type Scope,
  type Knowledge,
  type Result,
  type Entry,
} from "./model";

async function request(scope: Scope, data: object) {
  const res = await fetch("/projects/knowledge/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...scope, ...data }),
    cache: "no-store",
  });
  if (res.status === 403 || res.status === 401)
    throw new ProjectAccessError(res.status);
  if (!res.ok)
    throw Error(
      res.status === 429
        ? "Groq is busy or your account reached five starts this hour. Try again later."
        : res.status === 409
          ? "Published knowledge changed. Refresh before asking or exporting again."
          : res.status === 422
            ? "Check the question and approved material for sensitive text."
            : res.status === 502
              ? "Groq returned an invalid citation or response. No answer was shown."
              : "Could not load verified knowledge. Check the connection and server configuration.",
    );
  return res;
}
function Source({ record: r }: { record: Entry }) {
  return (
    <a href={r.source} target="_blank" rel="noreferrer">
      {r.path} · line {r.line} · {r.pin.sha.slice(0, 8)}{" "}
      <ArrowUpRight size={15} />
    </a>
  );
}
function Answer({
  result,
  kb,
  reveal,
}: {
  result: Result;
  kb: Knowledge;
  reveal: (key: string) => void;
}) {
  return (
    <section aria-label="Answer" className="kbResponse">
      <h3>
        {result.status === "answer"
          ? "From published answers"
          : result.status === "conflict"
            ? "Conflicting evidence · ask the developer"
            : result.status === "stale"
              ? "Only older evidence is available"
              : "No published answer found"}
      </h3>
      {result.citations.map((c, i) => {
        const record = kb.records.find((r) => r.key === c.key);
        if (!record) return null;
        return (
          <div key={i}>
            <strong>{labels[c.field]}</strong>
            <p>{c.text}</p>
            <Source record={record} /> ·{" "}
            <a href={"#entry-" + record.key} onClick={() => reveal(record.key)}>
              View publication
            </a>
            {c.field !== "unknowns" && (
              <p>Open questions · {record.fields.unknowns}</p>
            )}
          </div>
        );
      })}
      {result.partial && (
        <p>
          Only part of this project fit the request. Search the full list below.
        </p>
      )}
    </section>
  );
}
export default function Workspace({ scope }: { scope?: Scope }) {
  const [kb, set] = useState<Knowledge>();
  const [filter, search] = useState("");
  const [feature, choose] = useState("");
  const [question, type] = useState("");
  const [result, answer] = useState<Result>();
  const [busy, work] = useState("Opening published knowledge…");
  const [reconnect, setReconnect] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [session, restart] = useState(0);
  const [error, fail] = useState("");
  const [denied, setDenied] = useState<ProjectAccessError>();
  async function run(label: string, action: () => Promise<void>) {
    setReconnect(false);
    work(label);
    fail("");
    try {
      await action();
    } catch (e) {
      if (e instanceof ProjectAccessError) return setDenied(e);
      fail(e instanceof Error ? e.message : "Request failed.");
    } finally {
      work("");
    }
  }
  async function load() {
    if (!scope) {
      work("");
      set(sample);
      return;
    }
    answer(undefined);
    choose("");
    search("");
    set(undefined);
    await run("Checking published records…", async () =>
      set(await (await request(scope, { action: "read" })).json()),
    );
  }
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (!kb?.projectId || !scope) return;
    const url = new URL(location.href);
    const result = url.searchParams.get("handoverAuth");
    if (!result || url.searchParams.get("project") !== kb.projectId) return;
    url.searchParams.delete("handoverAuth");
    history.replaceState(history.state, "", url);
    if (result === "return")
      void run("Checking the saved GitHub branch…", () => checkBranch(true));
    else {
      setReconnect(true);
      fail(
        "GitHub authorization was cancelled or failed. Your saved knowledge is still available.",
      );
    }
  }, [kb?.projectId]);
  const authorize = (id: string) =>
    "/projects/github?start=" + encodeURIComponent(id) + "&handover=1";
  function resetSample() {
    type("");
    search("");
    choose("");
    answer(undefined);
    fail("");
    setConfirmReset(false);
    restart((value) => value + 1);
    set(sample);
  }
  function simulate(unrelated: boolean) {
    const revision = {
      checkedAt: Date.now(),
      status: "changed" as const,
      head: (unrelated ? "c" : "b").repeat(40),
      unchangedPaths: unrelated
        ? [...new Set(sample.records.map((r) => r.path))]
        : [],
    };
    answer(undefined);
    set({
      ...sample,
      version: "simulation",
      revision,
      records: sample.records.map((r) =>
        needsReview(revision, r.path) ? { ...r, status: "stale" } : r,
      ),
    });
  }
  async function checkBranch(resumed = false) {
    if (!kb) return;
    answer(undefined);
    if (!scope) {
      if (kb.revision) resetSample();
      else simulate(false);
      return;
    }
    if (!kb.projectId) return;
    const response = await fetch("/projects/github", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: kb.projectId, checkRevision: true }),
      cache: "no-store",
    });
    const result = await response.json();
    if (result.authorize) {
      if (!resumed) {
        location.replace(authorize(kb.projectId));
        return;
      }
      setReconnect(true);
      throw Error(
        "GitHub access is required to check this branch. Your saved knowledge is still available.",
      );
    }
    if (!response.ok || !result.revision)
      throw Error(
        result.error ||
          "Could not check the branch. Try again later. Showing the last saved state.",
      );
    set(undefined);
    set(await (await request(scope, { action: "read" })).json());
  }
  async function download() {
    if (!kb) return;
    const blob = scope
      ? await (
          await request(scope, { action: "export", version: kb.version })
        ).blob()
      : new Blob([markdown(kb)], { type: "text/markdown;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "ktpilot-handover.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  function ask() {
    if (!kb) return;
    answer(undefined);
    void run("Checking the published evidence…", async () => {
      answer(
        scope
          ? await (
              await request(scope, {
                action: "ask",
                question,
                version: kb.version,
                confirmed: true,
              })
            ).json()
          : !kb.records.some((r) => r.status === "current")
            ? { status: "stale", citations: [] }
            : offlineAnswer(question),
      );
    });
  }
  if (denied) return <ProjectAccess signedOut={denied.status === 401} />;
  const records = kb?.records ?? [];
  const shown = records.filter(
    (r) =>
      (!feature || r.feature === feature) &&
      [
        r.feature,
        r.question,
        r.path,
        r.original,
        r.quote,
        ...Object.values(r.fields),
      ]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const warnings = records.filter((r) => r.status !== "current");
  return (
    <div className="projectsPage">
      <SkipLink />
      <header className="projectsHead">
        <Brand className="wordmark" />
        <a href="/projects">Your projects</a>
      </header>
      <main key={session} className="knowledge" id="content" tabIndex={-1}>
        <div className="kbBar">
          <div>
            <small>
              {scope
                ? "project" in scope
                  ? "Project"
                  : "Handover"
                : "Offline sample · Fictional answers"}
            </small>
            <h1>Published knowledge</h1>
            {kb && (
              <p>
                <strong>{kb.name}</strong> · {kb.pin.repo} ·{" "}
                {kb.pin.sha.slice(0, 9)}
              </p>
            )}
          </div>
          <div className="kbTools">
            {!scope && !confirmReset && (
              <button disabled={!!busy} onClick={() => setConfirmReset(true)}>
                Reset demo
              </button>
            )}
            {!scope && confirmReset && (
              <div className="kbTools" role="group" aria-label="Reset demo">
                <p>
                  Clear the Orders sample handover saved on this device,
                  filters, question and practice? Connected projects stay
                  unchanged.
                </p>
                <button onClick={() => setConfirmReset(false)}>Cancel</button>
                <button
                  onClick={() =>
                    void run("Resetting demo…", async () => {
                      localStorage.removeItem(sampleInterviewKey);
                      resetSample();
                    })
                  }
                >
                  Clear sample draft and reset
                </button>
              </div>
            )}
            {scope && (
              <button disabled={!!busy} onClick={load}>
                <RefreshCw size={16} />
                Refresh
              </button>
            )}
            {kb && (
              <button
                className="newDraft"
                disabled={!!busy}
                onClick={() => run("Preparing handover…", download)}
              >
                <Download size={17} />
                Download Markdown
              </button>
            )}
          </div>
        </div>
        {!scope && (
          <p>
            Ask “Can I enable coupons?” and compare the answer with your plan in
            Reverse KT. Simulate a branch change to see when to recheck the
            evidence.{" "}
            <a href="/demo">
              <u>Inspect the checkout flow</u>
            </a>
          </p>
        )}
        <div role="status">{busy}</div>
        {error && (
          <p role="alert">
            {error}{" "}
            {reconnect && kb?.projectId && (
              <a href={authorize(kb.projectId)}>
                <u>Reconnect GitHub</u>
              </a>
            )}
          </p>
        )}
        {kb && (
          <>
            <section className="branchCheck" aria-label="Revision check">
              <div>
                <strong>
                  {kb.pin.branch} ·{" "}
                  {kb.revision
                    ? kb.revision.status === "matched"
                      ? "Matched at last check"
                      : kb.revision.status === "changed"
                        ? "Branch has changed · knowledge may be stale"
                        : "Branch missing · knowledge may be stale"
                    : scope
                      ? "Not checked against GitHub"
                      : "Offline revision simulation"}
                </strong>
                {kb.revision ? (
                  <p>
                    {scope ? "GitHub" : "Simulated"} ·{" "}
                    {new Date(kb.revision.checkedAt).toLocaleString()} · Saved{" "}
                    {kb.pin.sha.slice(0, 9)} · Head{" "}
                    {kb.revision.head?.slice(0, 9) ?? "unavailable"}
                  </p>
                ) : (
                  <p>
                    {!scope
                      ? "Try a fictional branch change."
                      : kb.projectId
                        ? "Compare the saved commit with GitHub without updating the connection."
                        : "The project owner can check GitHub."}
                  </p>
                )}
                {kb.revision && kb.revision.status !== "matched" && (
                  <p>
                    {kb.revision.unchangedPaths?.length
                      ? "Unchanged cited files remain eligible. Review changed or unverified files."
                      : "Review the branch with the developer. No cited files were confirmed unchanged."}{" "}
                    Prior approvals are preserved.
                  </p>
                )}
              </div>
              {!scope && !kb.revision && (
                <button disabled={!!busy} onClick={() => simulate(true)}>
                  Simulate unrelated change
                </button>
              )}
              {(!scope || kb.projectId) && (
                <button
                  disabled={!!busy}
                  onClick={() =>
                    run("Checking the saved GitHub branch…", checkBranch)
                  }
                >
                  {scope
                    ? "Check GitHub revision"
                    : kb.revision
                      ? "Reset simulation"
                      : "Simulate branch change"}
                </button>
              )}
            </section>
            {!records.length ? (
              <p className="emptyDraft">
                No published answers yet. Return to the questions to review and
                publish approved drafts.
              </p>
            ) : (
              <>
                {warnings.length > 0 && (
                  <div className="kbWarning">
                    <strong>Review before relying on these records</strong>
                    {(["stale", "historical", "conflict"] as const).map((s) => {
                      const list = warnings.filter((r) => r.status === s);
                      return list.length ? (
                        <p key={s}>
                          {statuses[s]} · {list.length} ·{" "}
                          {s === "stale"
                            ? "The source revision needs review. The approved business decision has not been changed."
                            : s === "historical"
                              ? "The original answer changed."
                              : "Published answers disagree. Confirm the rule with a developer."}
                        </p>
                      ) : null;
                    })}
                  </div>
                )}
                <Practice
                  key={kb.version}
                  kb={kb}
                  busy={!!busy}
                  generate={
                    scope
                      ? async () => {
                          work("Creating Reverse KT scenarios with Groq…");
                          try {
                            return (
                              await (
                                await request(scope, {
                                  action: "practice",
                                  version: kb.version,
                                  confirmed: true,
                                })
                              ).json()
                            ).scenarios;
                          } finally {
                            work("");
                          }
                        }
                      : undefined
                  }
                />
                <section className="kbAsk">
                  <h2>Ask KTPilot</h2>
                  <p>
                    {scope
                      ? "Asking sends your question and selected current published fields to Groq. Five starts per account per hour across AI features. Keep secrets out."
                      : "Offline example · Choose one of these two questions. No AI request is made."}
                  </p>
                  {!scope && (
                    <div className="kbTools">
                      {records.map((r) => (
                        <button
                          key={r.key}
                          onClick={() => {
                            type(r.question);
                            answer(undefined);
                          }}
                        >
                          {r.question}
                        </button>
                      ))}
                    </div>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      ask();
                    }}
                  >
                    <input
                      aria-label="Ask a question"
                      placeholder="Ask a question about this handover"
                      maxLength={800}
                      disabled={!!busy}
                      value={question}
                      onChange={(e) => {
                        type(e.target.value);
                        answer(undefined);
                      }}
                    />
                    <button
                      disabled={!question.trim() || !!busy}
                      className="newDraft"
                    >
                      Ask KTPilot <ArrowUpRight size={18} />
                    </button>
                  </form>
                  <div aria-live="polite">
                    {result && (
                      <Answer
                        result={result}
                        kb={kb}
                        reveal={(key) => {
                          search("");
                          choose("");
                          requestAnimationFrame(() =>
                            document.getElementById("entry-" + key)?.focus(),
                          );
                        }}
                      />
                    )}
                  </div>
                </section>
                <div className="kbBar">
                  <h2>Publications · {shown.length}</h2>
                  <div className="kbTools">
                    <label className="kbSearch">
                      <Search size={16} />
                      <input
                        aria-label="Search publications"
                        type="search"
                        placeholder="Search publications"
                        value={filter}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="Filter by feature"
                      value={feature}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="">All features</option>
                      {Array.from(new Set(records.map((r) => r.feature))).map(
                        (f) => (
                          <option key={f}>{f}</option>
                        ),
                      )}
                    </select>
                  </div>
                </div>
                {!shown.length && <p>No matching publications.</p>}
                {shown.map((r) => (
                  <article key={r.key} tabIndex={-1} id={"entry-" + r.key}>
                    <div className="kbBar">
                      <small>
                        {r.feature} · {statuses[r.status]}
                      </small>
                      {!!r.publishedAt && (
                        <time>
                          {new Date(r.publishedAt).toLocaleDateString()}
                        </time>
                      )}
                    </div>
                    <h3>{r.question}</h3>
                    <p className="kbDecision">{r.fields.decision}</p>
                    <dl>
                      {names.slice(1).map((n) => (
                        <div key={n}>
                          <dt>{labels[n]}</dt>
                          <dd>{r.fields[n]}</dd>
                        </div>
                      ))}
                    </dl>
                    <details>
                      <summary>Original answer and source excerpt</summary>
                      <blockquote>{r.original}</blockquote>
                      <pre>{r.quote}</pre>
                    </details>
                    <Source record={r} />
                    {kb.projectId && r.pin.sha === kb.pin.sha && (
                      <a
                        href={
                          "/projects/map?id=" +
                          kb.projectId +
                          "&file=" +
                          encodeURIComponent(r.path)
                        }
                      >
                        View impact on feature map
                      </a>
                    )}
                  </article>
                ))}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
