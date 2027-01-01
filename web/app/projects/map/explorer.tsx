"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowUpRight,
  Network,
  List,
  FileCode2,
  Search,
  Copy,
  ChevronLeft,
  Unplug,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from "lucide-react";
import { Brand } from "../../brand";
import { ProjectAccess } from "../project-access";
import { ProjectAccessError } from "../access-error";
import {
  PanelsTopLeft,
  Box,
  Database,
  BookOpen,
  MessagesSquare,
  MoreHorizontal,
  GitBranch,
  Layers,
  Route,
  ArrowUpLeft,
} from "lucide-react";
import "./compare.css";
import { mapBrief } from "./brief";
import { impact, delta, type Graph, type Unit } from "./model";
import type { Review, Question } from "../analysis";
import type { Pin } from "../data";
import { sourceLink, type Knowledge } from "../knowledge/model";
type Data = {
  id: string;
  pin: Pin;
  name: string;
  used: number;
  graph?: Graph;
  previous?: Graph;
  previousSha?: string;
  paths?: string[];
  knowledge: Knowledge;
  review?: Review;
  interviews: {
    id: string;
    answered: number;
    total: number;
    pending: number;
    questions: Question[];
  }[];
};
class ConnectionRequired extends Error {}
async function post(url: string, data: object) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (url === "/projects/map/api" && (res.status === 403 || res.status === 401))
    throw new ProjectAccessError(res.status);
  const result = await res.json();
  if (result.authorize)
    throw new ConnectionRequired("Reconnect GitHub to load this map.");
  if (!res.ok) throw Error(result.error || "Could not load this map.");
  return result;
}
export default function Explorer({
  questionsOnly,
  id,
  modern,
}: {
  questionsOnly: boolean;
  id: string;
  modern: boolean;
}) {
  const [data, set] = useState<Data>(),
    [error, fail] = useState(""),
    [busy, work] = useState("Loading saved files and dependencies…");
  const [reconnect, setReconnect] = useState(false);
  const [denied, setDenied] = useState<ProjectAccessError>();
  const started = useRef(false);
  function authorizeMap(rebuild: boolean) {
    const params = new URLSearchParams({ start: id, map: "1" });
    const file = new URLSearchParams(location.search).get("file");
    if (file) params.set("file", file);
    if (!modern) params.set("version", "1");
    if (rebuild) params.set("rebuild", "1");
    location.replace("/projects/github?" + params);
  }
  async function load(rebuild = false, authResult: string | null = null) {
    let redirecting = false;
    setReconnect(false);
    fail("");
    work("Loading saved files and dependencies…");
    try {
      const read = () => post("/projects/map/api", { id }) as Promise<Data>;
      let current = await read();
      if (!current.review) {
        const { repo, branch, sha } = current.pin;
        const saved = await (
          await import("../inputs")
        )
          .storage(JSON.stringify([true, id, repo, branch, sha]))
          .catch(() => undefined);
        if (saved?.report && !saved.context.trim() && !saved.docs.length) {
          const { previous, ...review } = saved.report;
          current = { ...current, review, paths: saved.paths };
        }
      }
      set(current);
      if (authResult === "failed")
        throw new ConnectionRequired("GitHub authorization was not completed.");
      if (!questionsOnly && (!current.graph || rebuild)) {
        work("Tracing imports, routes and calls at the saved commit…");
        try {
          await post("/projects/github", {
            id,
            ...current.pin,
            tree: true,
            map: true,
            paths: current.paths?.length ? current.paths : undefined,
          });
        } catch (error) {
          if (
            !(error instanceof ConnectionRequired) ||
            authResult ||
            current.pin.publicPreview
          )
            throw error;
          work("Restoring GitHub access…");
          authorizeMap(rebuild);
          redirecting = true;
          return;
        }
        const next = await read();
        current = { ...next, review: next.review ?? current.review };
        set(current);
      }
    } catch (e) {
      if (e instanceof ProjectAccessError) {
        set(undefined);
        setDenied(e);
        return;
      }
      setReconnect(e instanceof ConnectionRequired);
      fail(e instanceof Error ? e.message : "Could not open this project.");
    } finally {
      if (!redirecting) work("");
    }
  }
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      const url = new URL(location.href);
      const result = url.searchParams.get("mapAuth");
      if (result) {
        url.searchParams.delete("mapAuth");
        history.replaceState(history.state, "", url);
      }
      void load(result === "rebuild", result);
    }
  }, []);
  if (denied) return <ProjectAccess signedOut={denied.status === 401} />;
  if (questionsOnly) {
    const questions = data?.review?.questions?.length
      ? data.review.questions
      : (data?.interviews[0]?.questions ?? []);
    return (
      <div className="repoMap studio">
        <header>
          <a href={"/projects/map?id=" + encodeURIComponent(id)}>
            <ChevronLeft size={16} />
            Feature map
          </a>
          <b>{data?.name}</b>
          <a href="/projects">My Projects</a>
        </header>
        <section className="projectQuestions">
          <h1>Project questions</h1>
          {busy ? (
            <p role="status">Loading questions…</p>
          ) : error || !data ? (
            <div role="alert">
              Couldn’t load questions.{" "}
              <button onClick={() => load()}>Retry</button>
            </div>
          ) : (
            <>
              <code>
                {data.pin.repo} · {data.pin.branch} · {data.pin.sha.slice(0, 8)}
              </code>
              {questions.length ? (
                <ol>
                  {questions.map((q, i) => (
                    <li key={i}>
                      <small>
                        {q.priority} priority · {q.feature}
                      </small>
                      <h2>{q.question}</h2>
                      <p>{q.reason}</p>
                      <a href={sourceLink(data.pin, q.path, q.line)}>
                        {q.path}:{q.line} <ArrowUpRight size={15} />
                      </a>
                    </li>
                  ))}
                </ol>
              ) : (
                <article>
                  <MessagesSquare size={34} />
                  <h2>No questions yet</h2>
                  <p>
                    Review the selected files and generate questions for this
                    revision. You can edit them before answering.
                  </p>
                </article>
              )}
              {data.interviews.map((item) => (
                <a key={item.id} href={"/projects/interview?id=" + item.id}>
                  View answers · {item.answered}/{item.total} answered
                </a>
              ))}
              <a
                className="questionAction"
                href={"/projects?review=" + encodeURIComponent(id)}
              >
                Review files and questions <ArrowUpRight size={16} />
              </a>
            </>
          )}
        </section>
      </div>
    );
  }
  const g = data?.graph;
  return (
    <div className={modern ? "repoMap studio" : "repoMap"}>
      {(!modern || !g?.nodes.length) && (
        <header>
          <a href="/projects">
            <ChevronLeft size={17} /> My Projects
          </a>
          <b>{data?.name}</b>
          {data && (
            <>
              <a href={"/projects?review=" + id}>Review & answer</a>
              <a href={"/projects/knowledge?project=" + id}>
                Ask · Reverse KT · Export
              </a>
              <small>Groq {data.used}/5 · last hour</small>
            </>
          )}
        </header>
      )}
      {!g?.nodes.length ? (
        busy ? (
          <div className="mapLoading" role="status">
            <div>
              <p>{busy}</p>
              {data && (
                <code>
                  {data.pin.repo} · {data.pin.sha.slice(0, 8)}
                </code>
              )}
              <svg aria-hidden="true" viewBox="0 0 500 160">
                <path d="M250 46V110 M80 110V78H420V110" />
                {[250, 80, 250, 420].map((x, i) => (
                  <rect
                    key={i}
                    x={x - 65}
                    y={i ? 110 : 4}
                    width="130"
                    height="42"
                    rx="6"
                  />
                ))}
              </svg>
            </div>
          </div>
        ) : (
          <div className="mapRecovery">
            <section role={error ? "alert" : "status"}>
              <div className="recoveryMark" aria-hidden="true">
                {reconnect ? <Unplug size={30} /> : <Network size={30} />}
              </div>
              <small>Feature map</small>
              <h1>
                {reconnect
                  ? "Reconnect GitHub"
                  : error
                    ? "Feature map unavailable"
                    : "No files to map"}
              </h1>
              <p>
                {reconnect
                  ? "GitHub access couldn’t be restored automatically. Retry to authorize this repository and return here, or check the saved connection."
                  : error
                    ? "We couldn’t load the map. Try again, or return to My Projects to check the repository connection."
                    : "The current selection has no supported files. Choose source files in project review to build a map."}
              </p>
              {data && (
                <code>
                  {data.pin.repo} · {data.pin.branch} ·{" "}
                  {data.pin.sha.slice(0, 8)}
                </code>
              )}
              <div className="recoveryActions">
                {reconnect && (
                  <button onClick={() => authorizeMap(false)}>
                    Reconnect GitHub <ArrowUpRight size={17} />
                  </button>
                )}
                {error ? (
                  <button onClick={() => load(true)}>
                    <RefreshCw size={16} /> Retry
                  </button>
                ) : (
                  <a href={"/projects?review=" + encodeURIComponent(id)}>
                    Review files <ArrowUpRight size={17} />
                  </a>
                )}
                {reconnect && (
                  <a href={"/projects?github=" + encodeURIComponent(id)}>
                    View connection
                  </a>
                )}
                {error && !reconnect && <a href="/projects">My Projects</a>}
              </div>
            </section>
          </div>
        )
      ) : (
        data && (
          <>
            {busy && <p role="status">{busy}</p>}
            {error && (
              <div role="alert">
                {error}{" "}
                {reconnect && (
                  <button onClick={() => authorizeMap(true)}>
                    Reconnect GitHub
                  </button>
                )}{" "}
                <button onClick={() => load(true)}>Retry</button>
              </div>
            )}
            <Board
              key={data.pin.sha}
              modern={modern}
              data={data}
              g={g}
              refresh={() => load(true)}
              busy={!!busy}
            />
          </>
        )
      )}
    </div>
  );
}
function Board({
  modern,
  data,
  g,
  refresh,
  busy,
}: {
  modern: boolean;
  data: Data;
  g: Graph;
  refresh: () => void;
  busy: boolean;
}) {
  const { pin, knowledge, review, interviews } = data;
  const requested = new URLSearchParams(location.search).get("file");
  const [path, select] = useState(
    (
      g.nodes.find((n) => n.path === requested) ??
      g.nodes.find((n) => n.title === "/") ??
      g.nodes[0]
    ).path,
  );
  const [tab, open] = useState("Overview"),
    [list, show] = useState(false),
    [q, filter] = useState(""),
    [scale, zoom] = useState(0.8),
    [notice, notify] = useState("");
  const search = useRef<HTMLInputElement>(null),
    canvas = useRef<HTMLDivElement>(null);
  const [columns, resize] = useState(1);
  useEffect(() => {
    const target = canvas.current!;
    const observer = new ResizeObserver(() =>
      resize(Math.max(1, Math.floor((target.clientWidth / scale - 32) / 220))),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [scale]);
  useEffect(() => {
    if (!list && !q) {
      const el = canvas.current;
      const selected = el?.querySelector<HTMLElement>(
        ".mapCard[aria-pressed=true]",
      );
      if (el && selected) {
        const rect = selected.getBoundingClientRect(),
          box = el.getBoundingClientRect();
        el.scrollBy(
          rect.left - box.left - (box.width - rect.width) / 2,
          rect.top - box.top - (box.height - rect.height) / 2,
        );
      }
    }
  }, [columns, scale, list, q, path]);
  const drag = useRef<number[]>([]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  const node = g.nodes.find((n) => n.path === path) ?? g.nodes[0];
  const upstream = impact(g, path),
    downstream = impact(g, path, true);
  const parents = g.nodes.filter((n) =>
    g.edges.some((e) => e.from === n.path && e.to === path),
  );
  const children = g.nodes.filter((n) =>
    g.edges.some((e) => e.to === n.path && e.from === path),
  );
  const changes = data.previous ? delta(data.previous, g) : null;
  const stale = knowledge.revision && knowledge.revision.status !== "matched";
  const questions = review?.questions ?? interviews[0]?.questions ?? [];
  const notes = knowledge.records.filter(
    (r) => r.path === path && r.pin.sha === pin.sha,
  );
  const claims = review?.ai?.findings.filter((f) => f.path === path) ?? [];
  const current = interviews[0];
  const matches = g.nodes.filter((n) =>
    [n.path, n.title, ...n.symbols, ...n.external]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const priority = (n: Unit) => impact(g, n.path).length;
  const ranked = [...g.nodes].sort((a, b) => priority(b) - priority(a));
  function choose(n: Unit) {
    const url = new URL(location.href);
    url.searchParams.set("file", n.path);
    history.replaceState(history.state, "", url);
    select(n.path);
    notify("");
    filter("");
    canvas.current?.scrollTo(0, 0);
  }
  function title(n: Unit) {
    return modern && n.title === "/" ? "Home page" : n.title;
  }
  function icon(n: Unit) {
    const Icon =
      n.kind === "Page"
        ? PanelsTopLeft
        : n.kind === "Component"
          ? Box
          : n.kind === "Data"
            ? Database
            : n.kind === "API route"
              ? Route
              : n.kind === "Layout"
                ? Layers
                : FileCode2;
    return <Icon size={19} />;
  }
  function card(n: Unit) {
    const edge = g.edges
      .filter(
        (e) =>
          (e.from === path && e.to === n.path) ||
          (e.to === path && e.from === n.path),
      )
      .at(-1);
    return (
      <button
        key={n.path}
        className="mapCard"
        title={n.path}
        aria-label={n.path}
        aria-pressed={n.path === path}
        onClick={() => choose(n)}
      >
        {modern ? icon(n) : <FileCode2 size={19} />}
        <span>
          <small>
            {n.kind} {edge && " · " + edge.kind}
          </small>
          <b>{title(n)}</b>
          <code>
            {n.path.split("/").pop()}:{n.line}
          </code>
        </span>
      </button>
    );
  }
  function group(items: Unit[], up: boolean) {
    const size = Math.min(columns, items.length);
    return (
      items.length > 0 && (
        <div className={"mapGroup " + (up ? "ancestors" : "descendants")}>
          <svg
            aria-hidden="true"
            preserveAspectRatio="none"
            viewBox="0 0 100 50"
          >
            {items.slice(0, size).map((n, i) => {
              const x = (100 * (i + 0.5)) / size;
              return (
                <path
                  key={n.path}
                  d={
                    up
                      ? "M" + x + " 0 V12 Q" + x + " 24 50 24 V49"
                      : "M50 0 V14 Q50 25 " + x + " 25 V50"
                  }
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              );
            })}
          </svg>
          {items.slice(0, size).map((n, i) => (
            <div key={n.path} className="mapColumn">
              {items.filter((_, j) => j % size === i).map(card)}
            </div>
          ))}
        </div>
      )
    );
  }
  const link = sourceLink(pin, path, node.line);
  function related(paths: string[]) {
    return paths.length ? (
      paths.map((p) => (
        <button
          key={p}
          onClick={() => choose(g.nodes.find((n) => n.path === p)!)}
        >
          {p}
        </button>
      ))
    ) : (
      <p>None traced in these files.</p>
    );
  }
  const resume =
    current && !current.pending && current.answered < current.total;
  const step = current
    ? current.pending
      ? "Review drafts"
      : resume
        ? "Continue answering"
        : knowledge.records.length
          ? "Published"
          : "Review answers"
    : questions.length
      ? "Answer questions"
      : review?.approved
        ? "Generate questions"
        : "Review overview";
  const switchUrl =
    "/projects/map?id=" +
    encodeURIComponent(data.id) +
    "&file=" +
    encodeURIComponent(path) +
    (modern ? "&version=1" : "");
  const tools = useRef<HTMLDetailsElement>(null);
  function inspect(t: string) {
    if (tools.current) tools.current.open = false;
    open(t);
    const panel = document.querySelector(".studio aside");
    panel?.querySelector(".mapDetails")?.scrollTo(0, 0);
    if (window.innerWidth <= 860) panel?.scrollIntoView({ block: "start" });
  }
  return (
    <>
      {modern && (
        <header className="studioNav">
          <Brand className="studioLogo" />
          <a href="/projects">
            <ChevronLeft size={15} /> My Projects
          </a>
          <nav aria-label="Project views">
            <button
              aria-pressed={true}
              onClick={() => {
                show(false);
                filter("");
                open("Overview");
                canvas.current?.focus();
              }}
            >
              <Network size={16} />
              Feature map
            </button>
            <a href={"/projects/knowledge?project=" + data.id}>
              <BookOpen size={16} />
              Handover
            </a>
            <a href={"/projects/map?id=" + data.id + "&view=questions"}>
              <MessagesSquare size={16} />
              Questions
            </a>
          </nav>
          <McpSetup
            key={pin.sha}
            project={data.id}
            revision={pin.sha}
            name={data.name}
          />
          <details ref={tools}>
            <summary aria-label="Project options">
              <MoreHorizontal />
            </summary>
            <div>
              <a href={"/projects?review=" + data.id}>Review & answer</a>
              <a href={"/projects/knowledge?project=" + data.id}>
                Ask · Reverse KT · Export
              </a>
              <button onClick={() => inspect("Progress")}>
                Project progress
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (tools.current) tools.current.open = false;
                  refresh();
                }}
              >
                Rebuild map
              </button>
              <small>Groq {data.used}/5 · last hour</small>
            </div>
          </details>
        </header>
      )}
      <main>
        <section className="mapCanvas">
          <div className="mapTitle">
            <div>
              <h1>{modern ? data.name : "Feature map"}</h1>
              {requested && !g.nodes.some((n) => n.path === requested) && (
                <p>Requested file outside the mapped selection.</p>
              )}
              <small>
                {modern && <GitBranch size={13} />} {pin.branch} ·{" "}
                {pin.sha.slice(0, 8)} · {g.nodes.length} files ·{" "}
                {g.edges.length} links
              </small>
            </div>
            <div>
              <button
                aria-pressed={!list}
                onClick={() => {
                  show(false);
                  filter("");
                }}
              >
                <Network size={16} /> Map
              </button>
              <button aria-pressed={list} onClick={() => show(true)}>
                <List size={16} /> List
              </button>
            </div>
          </div>
          <div className="mapTools">
            <label>
              <Search size={16} />
              <input
                ref={search}
                aria-label="Search map"
                placeholder="Search files or symbols · Ctrl K"
                value={q}
                onChange={(e) => filter(e.target.value)}
              />
            </label>
            <button
              onClick={() =>
                modern ? inspect("KT priorities") : open("KT priorities")
              }
            >
              KT priorities {modern && <ArrowUpRight size={14} />}
            </button>
            {!modern && (
              <McpSetup
                key={pin.sha}
                project={data.id}
                revision={pin.sha}
                name={data.name}
              />
            )}
            {!modern && <a href={switchUrl}>Try version 2</a>}
            {!modern && (
              <button disabled={busy} onClick={refresh}>
                Rebuild
              </button>
            )}
          </div>
          {stale && (
            <p role="alert">
              Branch changed or missing. This map shows the saved revision.
            </p>
          )}
          <div
            className="mapScroll"
            ref={canvas}
            tabIndex={0}
            aria-label="Repository dependencies"
            onPointerDown={(e) => {
              if (
                e.pointerType !== "mouse" ||
                (e.target as HTMLElement).closest("button")
              )
                return;
              drag.current = [
                e.clientX,
                e.clientY,
                e.currentTarget.scrollLeft,
                e.currentTarget.scrollTop,
              ];
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current.length && e.buttons === 1) {
                const [x, y, l, t] = drag.current;
                e.currentTarget.scrollTo(l + x - e.clientX, t + y - e.clientY);
              }
            }}
            onPointerUp={() => (drag.current = [])}
          >
            {list || q ? (
              <div className="mapList">
                {matches.map(card)}
                {!matches.length && "No matching files"}
              </div>
            ) : (
              <div style={{ zoom: scale }} className="mapTree">
                <small>
                  {modern
                    ? parents.length
                      ? "Used by " +
                        parents.length +
                        (parents.length === 1 ? " file" : " files")
                      : "Select a file to explore its connections"
                    : parents.length + " direct dependents"}
                </small>
                {group(parents, true)}
                {card(node)}
                {group(children, false)}
                <small>
                  {modern
                    ? "Uses " +
                      children.length +
                      (children.length === 1 ? " file" : " files")
                    : children.length + " direct dependencies"}
                </small>
                {!children.length && !parents.length && (
                  <p>
                    No local relationships found. Use List to explore other
                    files.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="mapBottom">
            <button
              aria-label="Zoom out"
              onClick={() => zoom(Math.max(0.3, scale - 0.1))}
            >
              <ZoomOut size={17} />
            </button>
            <output aria-label="Map zoom">{Math.round(scale * 100)}%</output>
            <button
              aria-label="Zoom in"
              onClick={() => zoom(Math.min(2, scale + 0.1))}
            >
              <ZoomIn size={17} />
            </button>
            <button
              aria-label="Fit map"
              onClick={() =>
                zoom(
                  Math.min(
                    1,
                    (canvas.current?.clientWidth ?? 700) /
                      (Math.min(
                        4,
                        Math.max(parents.length, children.length, 1),
                      ) *
                        220 +
                        32),
                  ),
                )
              }
            >
              <Maximize2 size={17} />
            </button>
            <small>
              {g.skipped} skipped · {g.unresolved} unresolved · static evidence
            </small>
          </div>
        </section>
        <aside>
          <small>
            {node.kind} · {upstream.length} potential dependents
          </small>
          <h2>
            {modern && icon(node)}
            {title(node)}
          </h2>
          <code>{node.path}</code>
          <div className="mapTabs">
            {(modern
              ? [
                  "Overview",
                  "Impact",
                  ...(["Overview", "Impact"].includes(tab) ? [] : [tab]),
                ]
              : ["Overview", "Impact", "Questions", "Handover", "Progress"]
            ).map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => open(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="mapDetails">
            {tab === "Overview" && (
              <>
                {modern && (
                  <p className="studioIntro">
                    {title(node)} uses {children.length} local{" "}
                    {children.length === 1 ? "file" : "files"}.{" "}
                    {parents.length
                      ? parents.length +
                        (parents.length === 1 ? " file uses" : " files use") +
                        " it directly."
                      : "No other mapped file directly references it."}
                  </p>
                )}
                {claims.map((c, i) => (
                  <p key={i}>
                    {c.kind} · {c.claim}{" "}
                    <a href={sourceLink(pin, path, c.line)}>L{c.line}</a>
                  </p>
                ))}
                <a href={link} target="_blank" rel="noreferrer">
                  {path.split("/").pop()}:{node.line} <ArrowUpRight size={14} />
                </a>
                <pre>
                  {node.code
                    .split("\n")
                    .map((s, i) => node.line + i + "  " + s)
                    .join("\n")}
                </pre>
                {modern && (
                  <section className="studioNote">
                    <h3>
                      <BookOpen size={16} /> Handover note
                    </h3>
                    <p>
                      {notes.find((r) => r.status === "current")?.fields
                        .decision ?? "No current approved note for this file."}
                    </p>
                    <button onClick={() => inspect("Questions")}>
                      <MessagesSquare size={16} />
                      Questions for this file (
                      {questions.filter((x) => x.path === path).length}){" "}
                      <ArrowUpRight size={14} />
                    </button>
                  </section>
                )}
                <h3>Symbols</h3>
                <p>{node.symbols.join(", ") || "None identified"}</p>
                {!!node.operations.length && (
                  <>
                    <h3>Potential API or data operations</h3>
                    {node.operations.map((op, i) => (
                      <a key={i} href={sourceLink(pin, path, op.line)}>
                        L{op.line} {op.text}
                      </a>
                    ))}
                  </>
                )}
                {!!node.external.length && (
                  <>
                    <h3>External or unresolved imports</h3>
                    <p>{node.external.join(", ")}</p>
                  </>
                )}
                <h3>Relationship evidence</h3>
                {g.edges
                  .filter((e) => e.from === path || e.to === path)
                  .map((e, i) => (
                    <details key={i}>
                      <summary>
                        {e.from === path
                          ? e.kind + " " + e.to
                          : e.from + " · " + e.kind}
                      </summary>
                      <a href={sourceLink(pin, e.from, e.line)}>
                        {e.from}:{e.line}
                      </a>
                      <pre>{e.quote}</pre>
                    </details>
                  ))}
              </>
            )}
            {tab === "Impact" && (
              <>
                <h3>Could be affected · {upstream.length}</h3>
                {related(upstream)}
                <h3>Depends on · {downstream.length}</h3>
                {related(downstream)}
                {changes && (
                  <>
                    <h3>
                      Selection changes since {data.previousSha?.slice(0, 8)}
                    </h3>
                    {changes.changed.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                    <p>
                      {changes.affected.length} potentially affected files
                      including dependents.
                    </p>
                  </>
                )}
                <p>
                  Static reachability only. A link does not prove runtime
                  execution.
                </p>
              </>
            )}
            {tab === "KT priorities" && (
              <>
                <h3>KT priorities</h3>
                <p>
                  Ranked by how many files depend on each module. Question
                  priority also considers developer context.
                </p>
                {ranked.map((n) => (
                  <button
                    key={n.path}
                    onClick={() => {
                      choose(n);
                      open("Questions");
                    }}
                  >
                    {priority(n)} dependents · {n.path}
                  </button>
                ))}
              </>
            )}
            {tab === "Questions" && (
              <>
                <h3>Questions for this file</h3>
                {!questions.some((x) => x.path === path) && (
                  <p>No linked questions yet.</p>
                )}
                {[...questions]
                  .sort(
                    (a, b) => Number(b.path === path) - Number(a.path === path),
                  )
                  .map((x, i) => (
                    <article key={i}>
                      <small>
                        {x.priority} · {impact(g, x.path).length} potential
                        dependents
                      </small>
                      <p>{x.question}</p>
                      <p>{x.reason}</p>
                      <a href={sourceLink(pin, x.path, x.line)}>
                        {x.path}:{x.line}
                      </a>
                    </article>
                  ))}
              </>
            )}
            {tab === "Handover" && (
              <>
                <h3>Published evidence</h3>
                {!notes.length && (
                  <p>No approved publication linked to this file.</p>
                )}
                {notes.map((r) => (
                  <article key={r.key}>
                    <strong>
                      {r.status} · {r.question}
                    </strong>
                    <p>{r.fields.decision}</p>
                    <p>{r.fields.rationale}</p>
                    <a href={r.source}>Source · L{r.line}</a>
                  </article>
                ))}
              </>
            )}
            {tab === "Progress" && (
              <>
                <h3>{step}</h3>
                <p>
                  {questions.length} questions · {knowledge.records.length}{" "}
                  published entries
                </p>
                {interviews.map((i) => (
                  <p key={i.id}>
                    <a href={"/projects/interview?id=" + i.id}>
                      Questions · {i.answered}/{i.total} answered (
                      {Math.round((100 * i.answered) / i.total)}%) · {i.pending}{" "}
                      pending
                    </a>
                  </p>
                ))}
                <p>{review?.edited}</p>

                <p>
                  JavaScript and TypeScript syntax analysis. Python and Java use
                  limited import hints. Other files show excerpts only.
                </p>
              </>
            )}
          </div>
          <div className="mapFoot">
            <small>
              {resume ? (
                <a
                  href={
                    "/projects/interview?id=" + encodeURIComponent(current.id)
                  }
                >
                  <u>{step}</u>
                </a>
              ) : (
                !notice && step
              )}
              {notice && (
                <span role="status">
                  {resume && " · "}
                  {notice}
                </span>
              )}
            </small>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    mapBrief(pin, node, g, knowledge, questions),
                  );
                  notify("Copied Markdown brief");
                } catch {
                  notify("Clipboard unavailable");
                }
              }}
            >
              <Copy size={16} /> Copy context
            </button>
          </div>
        </aside>
      </main>
    </>
  );
}

function McpSetup({
  project,
  revision,
  name,
}: {
  project: string;
  revision: string;
  name: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [token, showToken] = useState(""),
    [message, feedback] = useState(""),
    [pending, changing] = useState(false);
  const endpoint = location.origin + "/projects/map/context";
  const prompt =
    "Use KTPilot get_task_context with project " +
    project +
    ", revision " +
    revision +
    ' and task "Summarize published decisions for this project". Cite sources and flag missing evidence.';
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      feedback(label + " copied");
      if (value === token) showToken("");
    } catch {
      feedback("Clipboard unavailable. Allow clipboard access and retry.");
    }
  }
  async function permission(action: "issue" | "revoke") {
    changing(true);
    try {
      const res = await post("/projects/map/api", {
        id: project,
        revision,
        action,
        confirmed: true,
      });
      showToken(res.token);
      feedback(res.token ? "Grant created" : "Grant revoked");
    } catch {
      feedback("Could not change access");
    } finally {
      changing(false);
    }
  }

  return (
    <>
      <button
        className="connectMcp"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Unplug size={16} />
        Connect MCP
      </button>
      <dialog ref={dialog} className="mcpSetup" aria-labelledby="mcpTitle">
        <button className="dismiss" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <h2 id="mcpTitle">Connect your coding agent</h2>
        <p>
          {name} · Read-only access to published answers and file dependencies.
        </p>
        <h3>1. Add an HTTP MCP server</h3>
        <p>
          In your agent’s MCP settings, name the server KTPilot and enter this
          URL.
        </p>
        <code>{endpoint}</code>
        <button onClick={() => copy(endpoint, "URL")}>Copy server URL</button>
        <h3>2. Set the bearer token</h3>
        <p>
          Creating a token replaces the previous grant. Copy it once into your
          agent’s bearer token field. Keep it out of chat and source files.
        </p>
        {token ? (
          <button
            className="issue"
            disabled={pending}
            onClick={() => copy(token, "Token")}
          >
            Copy bearer token once
          </button>
        ) : (
          <button
            className="issue"
            disabled={pending}
            onClick={() => permission("issue")}
          >
            Create 30-minute grant
          </button>
        )}
        <button disabled={pending} onClick={() => permission("revoke")}>
          Revoke access
        </button>
        <h3>3. Ask about this revision</h3>
        <p>
          Save the connection, then paste the prompt into your agent to request
          published decisions with sources.
        </p>
        <code>
          {project}
          <br />
          {revision}
        </code>
        <button onClick={() => copy(prompt, "Prompt")}>
          Copy agent prompt
        </button>
        <div role="status">{pending ? "Updating access…" : message}</div>
      </dialog>
    </>
  );
}
