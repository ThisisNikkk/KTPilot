"use client";
import { Brand, SkipLink } from "./brand";
import { useEffect, useRef, useState } from "react";
import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/geist-mono";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Box,
  LogIn,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Search,
  X,
  Check,
  Copy,
  Network,
  BookOpen,
  MessagesSquare,
  List,
  Minus,
  Plus,
  Scan,
  FileCode2,
  ArrowUpRight,
  MessageCircleQuestion,
  CornerDownLeft,
  PanelRightClose,
  PanelRightOpen,
  GitCommitHorizontal,
  Languages,
  Link2,
} from "lucide-react";
import type { Live, Decision } from "./server/workspace";
import samples from "../sample.json";
import { Diagram, ListView } from "./diagram";

import { styles, Tile, file, type Project, type Item } from "./model";
const tabs = ["Feature map", "Handover", "Questions"] as const;
const icons = [Network, BookOpen, MessagesSquare];
const ordered = (p: Project) =>
  [...samples[p].nodes].sort(
    (a, b) =>
      styles[a.symbol].y - styles[b.symbol].y ||
      styles[a.symbol].x - styles[b.symbol].x,
  );
type Modal = "help" | "search" | "project" | null;

function Source({ item }: { item: Item }) {
  return (
    <div className="code">
      <a href={item.url} target="_blank" rel="noreferrer">
        <FileCode2 size={15} />
        {file(item)}
        <ArrowUpRight size={15} />
      </a>
      <pre tabIndex={0}>
        {item.code.map((s, i) => (
          <div key={i}>
            <i>{item.line + i}</i>
            {s
              .split(
                /(\b(?:def|return|if|else|False|with|as|SELECT|FROM)\b|"[^"]*"|\b\w+(?=\())/,
              )
              .map((word, j) => (
                <span
                  key={j}
                  className={
                    j % 2 === 0
                      ? ""
                      : word.startsWith('"')
                        ? "str"
                        : /^(def|return|if|else|False|with|as|SELECT|FROM)$/.test(
                              word,
                            )
                          ? "kw"
                          : "fn"
                  }
                >
                  {word}
                </span>
              ))}
          </div>
        ))}
      </pre>
    </div>
  );
}

function Note({
  d,
  anchor,
}: {
  anchor?: string;
  d: Pick<Decision, "id" | "quote" | "summary" | "reviewer" | "location">;
}) {
  const [original, setOriginal] = useState(false);

  return (
    <section className="note" id={anchor} tabIndex={anchor ? -1 : undefined}>
      <div className="row">
        <BookOpen size={17} />
        Handover note
        <span className="approved">
          <Check size={13} />
          Approved
        </span>
      </div>
      <p>{original ? d.quote : d.summary}</p>
      <div className="row meta">
        <span>
          {d.location.startsWith(
            "https://github.com/ThisisNikkk/KTPilot/blob/",
          ) ? (
            <a href={d.location} target="_blank" rel="noreferrer">
              Source · {d.location.split("#L").pop()} <ArrowUpRight size={12} />
            </a>
          ) : (
            d.id + " · " + d.location.split(" / ").pop()
          )}
          <br />
          Verified by {d.reviewer}
        </span>
        <button onClick={() => setOriginal(!original)}>
          <Languages size={14} />
          {original ? "Summary" : "Original"}
        </button>
      </div>
    </section>
  );
}

function CopyContext({
  item,
  project,
  notes,
  gaps,
  revision,
}: {
  item: Item;
  project: Project;
  notes: { id: string; summary: string; location: string }[];
  gaps: string[];
  revision?: string;
}) {
  const [status, set] = useState("Copy context");

  const info = styles[item.symbol];
  async function copy() {
    const text = [
      "KTPilot · synthetic " + project + " · " + info.title,
      ...(revision ? ["KT revision " + revision] : []),
      item.url,
      ...item.code,
      info.description,
      ...notes.map((d) => d.id + " " + d.summary + " (" + d.location + ")"),
      ...(["direct", "indirect", "conditional"] as const).map(
        (k) => k + " callers: " + (item.impact[k].join(", ") || "none"),
      ),
      ...gaps,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      set("Copied");
    } catch {
      set("Copy failed · retry");
    }
    setTimeout(() => set("Copy context"), 2200);
  }
  return (
    <button className="primary" onClick={copy} aria-live="polite">
      {status === "Copied" ? <Check /> : <Copy />}
      {status}
    </button>
  );
}

export default function Workspace({
  sampleProject = "orders",
  live,
  account,
  intent,
}: {
  live?: Live;
  sampleProject?: Project;
  account?: React.ReactNode;
  intent?: string | string[];
}) {
  const [ready, setReady] = useState(false);
  const [project, setProject] = useState<Project>(
    live?.project ?? sampleProject,
  );
  const [tab, setTab] = useState(
    intent === "transfer" ? 2 : intent === "receive" ? 1 : 0,
  );
  const [symbol, setSymbol] = useState(
    project === "reports" ? "export_rows" : "calculate_total",
  );
  const [list, setList] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [panel, setPanel] = useState(true);
  const [impact, setImpact] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [query, setQuery] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const panelButton = useRef<HTMLButtonElement>(null);
  const inspectorTitle = useRef<HTMLHeadingElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  function returnToStep() {
    const step = canvas.current?.querySelector<HTMLButtonElement>(
      ".node[aria-pressed=true],.result[aria-pressed=true]",
    );
    step?.focus({ preventScroll: true });
    step?.scrollIntoView({ block: "center", inline: "center" });
  }
  function toggleInspector(show: boolean) {
    setPanel(show);
    requestAnimationFrame(() => {
      panelButton.current?.focus({ preventScroll: true });
      if (window.innerWidth <= 760) {
        if (show)
          document.querySelector("aside")?.scrollIntoView({ block: "start" });
        else window.scrollTo(0, 0);
      }
    });
  }
  const sample = samples[project],
    nodes = ordered(project);
  const notes = live?.notes ?? [sample.decision];
  const gaps = live?.gaps ?? sample.gaps;
  const refs = (n: Item) => (live ? live.linked[n.id] : n.knowledge);
  const linkedNode = nodes.find((n) => refs(n).length);
  const item = nodes.find((n) => n.symbol === symbol)!,
    info = styles[symbol];
  const linkedNotes = notes.filter((d) => refs(item).includes(d.id));
  const checkout = project === "orders";
  const title = checkout ? "Checkout flow" : "CSV export flow";
  const choices = nodes.filter((n) =>
    [n.symbol, n.path, styles[n.symbol].title]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function choose(n: Item) {
    setSymbol(n.symbol);
    setPanel(true);
    setTab(0);
    setImpact(false);
    setModal(null);
    requestAnimationFrame(() => {
      const title = inspectorTitle.current;
      if (!title) return;
      if (window.innerWidth <= 760) {
        title.focus({ preventScroll: true });
        title.closest("aside")?.scrollIntoView({ block: "start" });
      } else if (title.getBoundingClientRect().top < 0) {
        title.scrollIntoView({ block: "center" });
      }
    });
  }
  function open(m: Modal) {
    if (
      m &&
      document.activeElement instanceof HTMLElement &&
      !document.activeElement.closest("[role=dialog]")
    )
      opener.current = document.activeElement;
    setModal(m);
    setQuery("");
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("search");
      }
    }
    window.addEventListener("keydown", keys);
    setReady(true);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  const blocked = sample.edges.some(
    (e) => e.target === item.id && "disabled" in e && e.disabled,
  );
  return (
    <div className="workspace" data-ready={ready}>
      <SkipLink />
      <header>
        <Brand className="brand" />
        <button
          className="project"
          aria-label="Project switcher"
          onClick={() => open("project")}
        >
          <Box size={17} />
          {checkout ? "Orders" : "Reports"}
          <ChevronDown size={15} />
        </button>
        <nav>
          {tabs.map((t, i) => {
            const Icon = icons[i];
            return (
              <button
                key={t}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => setTab(i)}
              >
                <Icon size={17} />
                {t}
              </button>
            );
          })}
        </nav>
        <div className="tools">
          <button
            aria-label="Search workspace"
            className="search"
            onClick={() => open("search")}
          >
            <Search size={16} />
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            className="icon"
            aria-label="About this workspace"
            onClick={() => open("help")}
          >
            <CircleHelp size={20} />
          </button>
          {live ? (
            account
          ) : (
            <a
              className="enter"
              href="/workspace"
              aria-label="Private workspace"
              title="Private workspace"
            >
              <LogIn size={16} />
              <span>Sign in</span>
            </a>
          )}
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {tab === 0 ? (
          <div className="canvas" ref={canvas}>
            <div className="bar">
              <div>
                <h1>{title}</h1>
                <div className="revision">
                  <GitCommitHorizontal size={16} />
                  {sample.revision.slice(0, 7)}
                  <b>·</b>
                  {checkout ? "5 files" : "1 file"}
                  <b>·</b>
                  {live ? "Live KT" : "Sample project"}
                </div>
              </div>
              <div className="barRight">
                <div className="switch">
                  <button
                    aria-label="Map view"
                    aria-pressed={!list}
                    onClick={() => setList(false)}
                  >
                    <Network size={16} />
                    Map
                  </button>
                  <button
                    aria-label="List view"
                    aria-pressed={list}
                    onClick={() => setList(true)}
                  >
                    <List size={17} />
                    List
                  </button>
                </div>
                {!panel && (
                  <button
                    className="icon"
                    aria-label="Show inspector"
                    ref={panelButton}
                    onClick={() => toggleInspector(true)}
                  >
                    <PanelRightOpen />
                  </button>
                )}
              </div>
            </div>
            {list ? (
              <ListView nodes={nodes} item={item} choose={choose} />
            ) : (
              <>
                <Diagram
                  nodes={nodes}
                  item={item}
                  edges={sample.edges}
                  zoom={zoom}
                  choose={choose}
                />
                <div className="bottom">
                  <div className="zoom">
                    <button
                      aria-label="Zoom out"
                      disabled={zoom <= 0.7}
                      onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))}
                    >
                      <Minus />
                    </button>
                    <button aria-label="Reset zoom" onClick={() => setZoom(1)}>
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      aria-label="Zoom in"
                      disabled={zoom >= 1.6}
                      onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))}
                    >
                      <Plus />
                    </button>
                    <button aria-label="Fit map" onClick={() => setZoom(1)}>
                      <Scan />
                    </button>
                  </div>
                  <div className="legend">
                    <i />
                    Inferred
                    {checkout && (
                      <>
                        <i />
                        Disabled
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <article key={tab}>
            <div className="indexPane">
              <h1>{tab === 1 ? "Handover" : "Questions"}</h1>
              <p>
                {title} ·{" "}
                {tab === 1
                  ? live
                    ? "Approved notes · KT " + live.revision.slice(0, 7)
                    : "Sample developer notes"
                  : "Recorded analysis · " + sample.revision.slice(0, 7)}
              </p>
              <div className="readingIndex">
                {tab === 1
                  ? notes.map((d, i) => (
                      <a key={d.id} href={"#note-" + i}>
                        <BookOpen size={16} />
                        {d.id}
                        <ChevronRight size={16} />
                      </a>
                    ))
                  : sample.questions.map((q) => (
                      <a key={q.line} href={"#question-" + q.line}>
                        <FileCode2 size={16} />
                        {q.symbol} · {q.line}
                        <ChevronRight size={16} />
                      </a>
                    ))}
              </div>
            </div>
            <div className="readingBody">
              <h2>
                {tab === 1 ? "Approved decisions" : "Review with the developer"}
              </h2>
              {tab === 1 ? (
                <>
                  {notes.map((d, i) => (
                    <Note key={d.id} d={d} anchor={"note-" + i} />
                  ))}
                  <h3>What to check</h3>
                  {(live?.tests ?? sample.tests).map((t) => (
                    <p className="check" key={t}>
                      <Check />
                      {t}
                    </p>
                  ))}
                  {gaps.length > 0 && <h3>Open questions</h3>}
                  {gaps.map((gap, i) => (
                    <p key={i}>{gap}</p>
                  ))}
                  {linkedNode && (
                    <button className="jump" onClick={() => choose(linkedNode)}>
                      View linked code <ChevronRight />
                    </button>
                  )}
                </>
              ) : (
                sample.questions.map((q) => (
                  <section
                    key={q.line}
                    id={"question-" + q.line}
                    tabIndex={-1}
                    className="question"
                  >
                    <h3>{q.question}</h3>
                    <a href={q.url} target="_blank" rel="noreferrer">
                      <Link2 size={15} />
                      {q.symbol} · line {q.line}
                      <ArrowUpRight size={15} />
                    </a>
                    <pre>{q.quote.trim()}</pre>
                    <button
                      className="jump"
                      onClick={() =>
                        choose(
                          nodes.find(
                            (n) =>
                              n.symbol ===
                              (checkout
                                ? q.symbol === "quantize"
                                  ? "calculate_total"
                                  : "coupon_discount"
                                : q.symbol),
                          )!,
                        )
                      }
                    >
                      Inspect in map <ChevronRight />
                    </button>
                  </section>
                ))
              )}
            </div>
          </article>
        )}
        {panel && tab === 0 && (
          <aside>
            <div className="inspector" key={item.id}>
              <div className="headline">
                <Tile item={item} />
                <div>
                  <h2 tabIndex={-1} ref={inspectorTitle}>
                    {info.title}
                  </h2>
                  <code>{symbol}</code>
                </div>
                <button
                  className="icon"
                  aria-label="Close inspector"
                  ref={panelButton}
                  onClick={() => toggleInspector(false)}
                >
                  <PanelRightClose size={18} />
                </button>
              </div>
              <div className="tabs">
                <button aria-pressed={!impact} onClick={() => setImpact(false)}>
                  Overview
                </button>
                <button aria-pressed={impact} onClick={() => setImpact(true)}>
                  Impact
                </button>
              </div>
              <div className="inspectorContent" key={symbol + String(impact)}>
                {!impact ? (
                  <>
                    <p className="desc">{info.description}</p>
                    <Source item={item} />
                    {linkedNotes.length > 0 ? (
                      <>
                        {linkedNotes.map((d) => (
                          <Note key={d.id} d={d} />
                        ))}
                        {gaps.length > 0 && (
                          <>
                            <button
                              className="gap"
                              onClick={() => {
                                setTab(2);
                                window.scrollTo(0, 0);
                              }}
                            >
                              <MessageCircleQuestion />
                              <span>
                                Open question<small>{gaps[0]}</small>
                              </span>
                              <ChevronRight />
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <h3>Connected steps</h3>
                        {sample.edges
                          .filter(
                            (e) => e.source === item.id || e.target === item.id,
                          )
                          .map((e) => {
                            const n = nodes.find(
                              (n) =>
                                n.id ===
                                (e.source === item.id ? e.target : e.source),
                            )!;
                            return (
                              <button
                                className="jump"
                                key={n.id}
                                onClick={() => choose(n)}
                              >
                                {styles[n.symbol].title}
                                <ChevronRight />
                              </button>
                            );
                          })}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <p className="desc">
                      {blocked
                        ? "Only reachable if the coupon flag changes."
                        : "These callers may be affected by a change to this step."}
                    </p>
                    {(["direct", "indirect", "conditional"] as const).map(
                      (k) => (
                        <section className="affected" key={k}>
                          <h3>{k[0].toUpperCase() + k.slice(1)}</h3>
                          {item.impact[k].length ? (
                            item.impact[k].map((id) => {
                              const n = nodes.find((x) => x.id === id)!;
                              return (
                                <button
                                  key={id}
                                  className="jump"
                                  onClick={() => choose(n)}
                                >
                                  <Tile item={n} />
                                  {styles[n.symbol].title}
                                  <ChevronRight />
                                </button>
                              );
                            })
                          ) : (
                            <small>No callers</small>
                          )}
                        </section>
                      ),
                    )}
                  </>
                )}
              </div>
            </div>
            <footer>
              <CopyContext
                notes={linkedNotes}
                gaps={gaps}
                revision={live?.revision}
                key={item.id}
                item={item}
                project={project}
              />
              <button className="backToStep" onClick={returnToStep}>
                Back to selected step
              </button>
            </footer>
          </aside>
        )}
      </main>
      <Dialog.Root
        open={modal !== null}
        onOpenChange={(v) => {
          if (!v) open(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content
            aria-describedby={undefined}
            className="dialog"
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              opener.current?.focus({ preventScroll: true });
            }}
          >
            <Dialog.Close className="close icon" aria-label="Close">
              <X />
            </Dialog.Close>
            <Dialog.Title>
              {modal === "project"
                ? live
                  ? "Switch project"
                  : "Switch sample project"
                : modal === "search"
                  ? "Find a step"
                  : "About KTPilot"}
            </Dialog.Title>
            {modal === "project" ? (
              (live?.projects ?? (["orders", "reports"] as const)).map((p) => (
                <button
                  className="result"
                  key={p}
                  onClick={() => {
                    if (live) {
                      window.location.assign("/workspace?project=" + p);
                      return;
                    }
                    setProject(p);
                    setTab(0);
                    setSymbol(
                      p === "orders" ? "calculate_total" : "export_rows",
                    );
                    setImpact(false);
                    setPanel(true);
                    setZoom(1);
                    open(null);
                  }}
                >
                  <Box />
                  {p === "orders" ? "Orders" : "Reports"}
                  {project === p && <Check />}
                </button>
              ))
            ) : modal === "search" ? (
              <>
                <input
                  autoFocus
                  type="search"
                  aria-label="Search steps"
                  placeholder="Function, file or step"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && choices.length) choose(choices[0]);
                  }}
                />
                {choices.map((n) => (
                  <button
                    key={n.id}
                    className="result"
                    onClick={() => choose(n)}
                  >
                    <Tile item={n} />
                    {styles[n.symbol].title}
                    <small>{file(n)}</small>
                    <CornerDownLeft />
                  </button>
                ))}
                {!choices.length && <p>No matching steps in this project.</p>}
              </>
            ) : (
              <>
                <p>
                  Select a step to inspect its source and see which callers
                  could be affected.
                </p>
                <a href="/projects">Your projects ↗</a>
                <p>
                  {live
                    ? "Approved handover notes come from FastAPI and Supabase. The map and questions use pinned reference code. Your KT snapshot is " +
                      live.revision.slice(0, 7) +
                      "."
                    : "Connections are inferred from pinned code. Notes and questions are offline examples. No live project is connected."}
                </p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
