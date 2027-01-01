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
  const [review, setReview] = useState(!!item.pin && !chooseRepository);
  const current = result.branches?.find((b) => b.name === branch);
  async function load(
    selected?: Repo,
    pin?: Pin,
    auto = false,
    changing = false,
  ) {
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
        setAutomatic(
          auto ? { allowPrivate: privateRepo && consent } : undefined,
        );
        save(data.pin);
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
  const title = review
    ? "Prepare analysis"
    : result.branches
      ? "Select revision"
      : matches
        ? "Choose a repository"
        : "Connect repository";
  useEffect(() => {
    if (!busy) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.closest("[role=dialog]")?.scrollTo(0, 0);
    }
  }, [title, busy]);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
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
            <Dialog.Close disabled={busy} aria-label="Close connection">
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
          {review && item.pin ? (
            <>
              <div className="revisionInfo">
                <strong>
                  <GitBranch size={16} aria-hidden />
                  {item.pin.branch}
                </strong>
                <code>{item.pin.sha}</code>
              </div>
              <Inputs
                automatic={automatic}
                id={item.id}
                pin={item.pin}
                live={live}
              />
              <div className="wizardButtons">
                <button
                  onClick={() => {
                    setReview(false);
                    setSearch("");
                    void load(undefined, undefined, false, true);
                  }}
                >
                  Change connection
                </button>
                <Dialog.Close className="newDraft">Done</Dialog.Close>
              </div>
            </>
          ) : busy ? (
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
                            Connect and analyze sends paths and up to 11,500
                            characters of suggested source excerpts to Groq
                            once. Five starts per account per hour. Save the
                            connection alone to select files first.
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
                  <div className="wizardButtons repoActions">
                    <button onClick={() => load()}>Back</button>
                    {current && live && (
                      <button
                        className="analyzeNow"
                        disabled={privateRepo && !consent}
                        onClick={() =>
                          load(
                            undefined,
                            { repo, branch, sha: current.sha },
                            true,
                          )
                        }
                      >
                        Connect and analyze
                      </button>
                    )}
                    {current && (
                      <button
                        className="newDraft"
                        onClick={() =>
                          load(undefined, { repo, branch, sha: current.sha })
                        }
                      >
                        Save connection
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
