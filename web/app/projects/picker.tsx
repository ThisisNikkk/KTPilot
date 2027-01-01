import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState, useRef } from "react";
import {
  X,
  GitBranch,
  ArrowRight,
  ArrowUpRight,
  FolderGit2,
  BookMarked,
  ShieldCheck,
  Folder,
  ChevronRight,
  RefreshCw,
  GitCommitHorizontal,
  Check,
} from "lucide-react";
import type { Draft, Pin } from "./data";
import { publicRevision } from "./publicRepo";
import { Inputs } from "./inputs";

type Repo = { full_name: string; default_branch: string; private: boolean };
type Branch = { name: string; sha: string };
type Result = {
  publicOnly?: boolean;
  repos?: Repo[];
  branches?: Branch[];
  pin?: Pin;
  error?: string;
  authorize?: boolean;
  install?: string;
};
const examples = ["example/orders", "example/reports"].map((full_name) => ({
  full_name,
  default_branch: "main",
  private: false,
}));
export function Picker({
  chooseRepository = false,
  item,
  live,
  close,
  save,
}: {
  chooseRepository?: boolean;
  item: Draft;
  live: boolean;
  close: () => void;
  save: (pin: Pin) => void;
}) {
  const [result, setResult] = useState<Result>({});
  const [repo, setRepo] = useState("");
  const [branch, setBranch] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [isPublic, setPublic] = useState(!!item.pin?.publicPreview);
  const [failure, setFailure] = useState("");
  async function lookup(previous?: Pin) {
    setBusy(true);
    setFailure("");
    try {
      const found = await publicRevision(previous?.repo ?? search, previous);
      setPublic(true);
      setRepo(found.full_name);
      setBranch(
        found.branches.find((b) => b.name === found.default_branch)?.name ??
          found.branches[0]?.name ??
          "",
      );
      setResult({ branches: found.branches });
      if (previous) {
        save({ ...previous, publicPreview: true });
        setAutomatic({ allowPrivate: false });
        setReview(true);
      }
    } catch (error) {
      setResult(live ? { publicOnly: true, repos: [] } : { repos: examples });
      setRepo("");
      setPublic(false);
      setFailure(
        error instanceof Error && error.constructor === Error
          ? error.message
          : "Could not verify this repository. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const [privateRepo, setPrivateRepo] = useState(false);
  const [consent, setConsent] = useState(false);
  const [automatic, setAutomatic] = useState<{ allowPrivate: boolean }>();
  const [connecting, setConnecting] = useState(false);
  const [activity, setActivity] = useState("");
  const [review, setReview] = useState(!!item.pin && !chooseRepository);
  const current = result.branches?.find((b) => b.name === branch);
  async function load(selected?: Repo, pin?: Pin, changing = false) {
    if (!pin) {
      setPrivateRepo(!!selected?.private);
      setConsent(false);
      setAutomatic(undefined);
    }
    if (!live && isPublic && pin) return lookup(pin);
    setPublic(false);
    setFailure("");
    setBusy(true);
    try {
      const data: Result = live
        ? await (
            await fetch("/projects/github", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: item.id,
                repo: selected?.full_name,
                ...pin,
                ...(pin && isPublic ? { publicPreview: true } : {}),
              }),
            })
          ).json()
        : pin
          ? { pin }
          : selected
            ? {
                branches: ["main", "release/demo"].map((name, i) => ({
                  name,
                  sha: (selected.full_name === "example/orders" ? "ab" : "cd")[
                    i
                  ].repeat(40),
                })),
              }
            : { repos: examples };
      if (changing && data.authorize) {
        location.assign(start);
        return;
      }
      if (data.pin) {
        save(data.pin);
        setAutomatic({ allowPrivate: privateRepo && consent });
        setReview(true);
      }
      setRepo(selected?.full_name ?? "");
      setBranch(
        data.branches?.find((b) => b.name === selected?.default_branch)?.name ??
          data.branches?.[0]?.name ??
          "",
      );
      setResult(data);
    } catch {
      setResult({
        error: "Could not load or save this connection. Please retry.",
      });
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!item.pin || chooseRepository) void load();
  }, []);
  const query = search
    .trim()
    .toLowerCase()
    .replace(/^https:\/\/github\.com\//, "")
    .replace(/\/$/, "")
    .replace(/\.git$/, "");
  const publicLookup = !live || result.publicOnly;
  const matches = result.repos?.filter((r) =>
    r.full_name.toLowerCase().includes(query),
  );
  const start =
    "/projects/github?start=" + encodeURIComponent(item.id) + "&choose=1";
  const heading = useRef<HTMLHeadingElement>(null);
  const pending = connecting || !!automatic;
  const title = pending
    ? "Analyzing project"
    : review
      ? "Prepare analysis"
      : result.branches
        ? "Select revision"
        : matches
          ? "Choose a repository"
          : "Connect repository";
  useEffect(() => {
    if (!busy || pending) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.closest("[role=dialog]")?.scrollTo(0, 0);
    }
  }, [title, busy, pending]);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy && !pending) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          className="draftWizard draftFields projectWizard repoPicker"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            heading.current?.focus();
          }}
        >
          <div className="draftProgress">
            {live
              ? "GitHub · Read only"
              : isPublic
                ? "Public GitHub · Browser only"
                : result.branches || review
                  ? "Offline · Fictional repository"
                  : "Preview · Browser only"}
            <Dialog.Close
              disabled={busy || pending}
              aria-label="Close connection"
            >
              <X size={18} />
            </Dialog.Close>
          </div>
          <Dialog.Title tabIndex={-1} ref={heading}>
            {title}
          </Dialog.Title>
          <Dialog.Description className="repoTrail">
            <Folder size={16} aria-hidden />
            <span>{item.name}</span>
            {(review || repo) && (
              <>
                <ChevronRight size={15} aria-hidden />
                <strong>{review ? item.pin?.repo : repo}</strong>
              </>
            )}
          </Dialog.Description>
          {pending && (
            <Flight
              pin={
                automatic && item.pin
                  ? item.pin
                  : { repo, branch, sha: current?.sha ?? "" }
              }
              activity={
                automatic
                  ? activity || "Finding relevant files"
                  : "Connecting repository"
              }
            />
          )}
          {review && item.pin ? (
            <div hidden={pending}>
              <div className="revisionInfo">
                <strong>
                  <GitBranch size={16} aria-hidden />
                  {item.pin.branch}
                </strong>
                <code>{item.pin.sha}</code>
              </div>
              <Inputs
                automatic={automatic}
                reportActivity={setActivity}
                finished={() => {
                  setAutomatic(undefined);
                  setActivity("");
                }}
                id={item.id}
                pin={item.pin}
                live={live}
              />
              <div className="wizardButtons">
                <button
                  onClick={() => {
                    setReview(false);
                    setSearch("");
                    void load(undefined, undefined, true);
                  }}
                >
                  Change connection
                </button>
                <Dialog.Close className="newDraft">Done</Dialog.Close>
              </div>
            </div>
          ) : pending ? null : busy ? (
            <p role="status">Loading connection…</p>
          ) : (
            <>
              {result.error && (
                <>
                  <p role="alert">{result.error}</p>
                  <div className="wizardButtons">
                    <button onClick={() => load()}>Retry</button>
                    {live && !result.publicOnly && (
                      <a href={start}>Reconnect GitHub</a>
                    )}
                  </div>
                </>
              )}
              {result.authorize && (
                <>
                  <div className="githubIntro">
                    <FolderGit2 size={32} aria-hidden />
                    <div>
                      <strong>Choose what to share</strong>
                      <p>
                        KTPilot can only list repositories you share with the
                        GitHub App. Pick one to connect to this project.
                      </p>
                    </div>
                  </div>
                  <p className="repoPrivacy">
                    <ShieldCheck size={18} aria-hidden />
                    KTPilot can read your code but can’t change it.
                  </p>
                  <a className="newDraft githubStart" href={start}>
                    Connect GitHub <ArrowRight size={19} aria-hidden />
                  </a>
                </>
              )}
              {matches && (
                <>
                  <form
                    className="repoSearch"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (publicLookup) void lookup();
                    }}
                  >
                    <label>
                      {!publicLookup
                        ? "Search authorized repositories"
                        : "Public GitHub repository"}
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setFailure("");
                        }}
                        placeholder="owner/repository"
                      />
                    </label>
                    {publicLookup && (
                      <button className="newDraft" disabled={!search.trim()}>
                        Find repository <ArrowRight size={17} aria-hidden />
                      </button>
                    )}
                  </form>
                  {result.publicOnly && (
                    <p>
                      Paste a public GitHub URL. Private repositories require
                      the GitHub App.
                    </p>
                  )}
                  {failure && <p role="alert">{failure}</p>}
                  {!live && !!matches.length && (
                    <h3 className="repoSamples">Offline samples</h3>
                  )}
                  <div className="repoChoices">
                    {matches.map((r) => (
                      <button key={r.full_name} onClick={() => load(r)}>
                        <BookMarked size={18} aria-hidden />
                        <span>{r.full_name}</span>
                        <small>
                          {!live ? "Sample" : r.private ? "Private" : "Public"}
                        </small>
                        <ChevronRight size={16} aria-hidden />
                      </button>
                    ))}
                  </div>
                  {!publicLookup && !matches.length && (
                    <p>
                      No accessible repositories match.{" "}
                      {live && "Check the app’s repository permissions."}
                    </p>
                  )}
                </>
              )}
              {result.install && (
                <div className="githubManage">
                  <a href={result.install} target="_blank" rel="noreferrer">
                    Install or manage GitHub access{" "}
                    <ArrowUpRight size={16} aria-hidden />
                  </a>
                </div>
              )}
              {!publicLookup && matches && (
                <button className="repoRefresh" onClick={() => load()}>
                  <RefreshCw size={16} aria-hidden />
                  Refresh repositories
                </button>
              )}
              {result.branches && (
                <>
                  {current ? (
                    <>
                      <label>
                        Branch
                        <select
                          value={branch}
                          onChange={(e) => {
                            setConsent(false);
                            setBranch(e.target.value);
                          }}
                        >
                          {result.branches.map((b) => (
                            <option key={b.name}>{b.name}</option>
                          ))}
                        </select>
                      </label>
                      <div className="revisionInfo">
                        <strong>
                          <GitCommitHorizontal size={17} aria-hidden />
                          Pinned commit
                        </strong>
                        <code>{current.sha}</code>
                      </div>
                      {live && (
                        <>
                          <p>
                            KTPilot saves this revision and sends file paths and
                            up to 11,500 characters of selected code to Groq for
                            analysis. Limit of five starts per hour per account.
                          </p>
                          {privateRepo && (
                            <label className="repoConsent">
                              <input
                                type="checkbox"
                                checked={consent}
                                onChange={(e) => setConsent(e.target.checked)}
                              />{" "}
                              Allow private repository excerpts for this run
                            </label>
                          )}
                        </>
                      )}
                    </>
                  ) : (
                    <p>This repository has no branches.</p>
                  )}
                  {current && !live && (
                    <p>
                      This saves the connection and analyzes suggested files in
                      this browser.
                    </p>
                  )}
                  <div className="wizardButtons repoActions">
                    <button onClick={() => load()}>Back</button>
                    {current && (
                      <button
                        className="newDraft"
                        disabled={privateRepo && !consent}
                        onClick={async () => {
                          setConnecting(true);
                          try {
                            await load(undefined, {
                              repo,
                              branch,
                              sha: current.sha,
                            });
                          } finally {
                            setConnecting(false);
                          }
                        }}
                      >
                        Connect and analyze <ArrowRight size={17} aria-hidden />
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Flight({ pin, activity }: { pin: Pin; activity: string }) {
  const step =
    activity === "Connecting repository"
      ? 0
      : activity === "Preparing project overview"
        ? 2
        : 1;
  return (
    <div className="repoFlight">
      <div className="flightPanel">
        <svg viewBox="0 0 460 148" aria-hidden="true" fill="none">
          <g stroke="#565656" strokeWidth="1.5">
            <path d="M0 100H66L99 67H168L192 91H251L282 60H370L406 24H460M0 36H70L101 67M125 148L182 91H208M269 73L305 109H380L408 137H460M304 60L331 33H367" />
            <circle cx="229" cy="74" r="61" stroke="#333" />
            <circle cx="229" cy="74" r="48" strokeDasharray="2 6" />
          </g>
          <path
            className="flightTrace"
            stroke="#ff711d"
            strokeWidth="2"
            strokeLinecap="round"
            d="M0 100H66L99 67H168L192 91H251L282 60H370L406 24H460"
          />
          <g fill="#151515" stroke="#ff8c48" strokeWidth="2">
            <circle cx="99" cy="67" r="5" />
            <circle cx="168" cy="67" r="4" />
            <circle cx="282" cy="60" r="4" />
            <circle cx="370" cy="60" r="5" />
          </g>
          <g className="flightPlane">
            <path fill="#ff5c00" d="M184 67 274 32 239 120 221 87Z" />
            <path fill="#ffae76" d="M184 67 274 32 214 79Z" />
            <path fill="#bc3c00" d="M214 79 274 32 221 87 210 101Z" />
            <path fill="#ff8437" d="M221 87 274 32 239 120Z" />
          </g>
        </svg>
        <div className="flightRef">
          <GitBranch size={15} aria-hidden />
          <span>{pin.branch}</span>
          <span>{pin.sha.slice(0, 8)}</span>
        </div>
      </div>
      <div className="flightStatus" role="status" aria-atomic="true">
        <span aria-hidden />
        {activity}…
      </div>
      <ol>
        {["Connect", "Read files", "Overview"].map((label, i) => (
          <li
            key={label}
            aria-current={step === i ? "step" : undefined}
            className={i < step ? "complete" : undefined}
          >
            {i < step && <Check size={14} aria-hidden />}
            {label}
          </li>
        ))}
      </ol>
      <p>Keep this window open. Your overview will appear here for review.</p>
    </div>
  );
}
