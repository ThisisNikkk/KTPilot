"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  FileText,
  Search,
  Monitor,
  ShoppingBag,
  Sheet,
  BookOpen,
  MessagesSquare,
  Pencil,
  Trash2,
  Folder,
  GitBranch,
  Network,
  Settings2,
  Plus,
  X,
  Check,
} from "lucide-react";
import { Brand, SkipLink } from "../brand";
import { draft, fields, type Draft } from "./data";
import { persist, removeProject } from "./action";
import { clearProjectInputs } from "./inputs";
import { Picker } from "./picker";

import type { Summary } from "./interview/model";
import { ProjectFolder } from "./project-art";

const previewKey = "ktpilot.preview.projects.v1";
function readPreview(): Draft[] {
  return draft
    .array()
    .parse(JSON.parse(localStorage.getItem(previewKey) ?? "[]"));
}

type Props = {
  interviews?: Summary[];
  owner?: string;
  initial?: Draft[];
  projects?: string[];
  account?: ReactNode;
};
export default function Dashboard({
  owner,
  initial = [],
  interviews = [],
  projects = [],
  account,
}: Props) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const create = useRef<HTMLButtonElement>(null);
  const [items, setItems] = useState(initial);
  const [chooseRepository, setChooseRepository] = useState(false);
  const [connection, setConnection] = useState<Draft>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState<Draft | null | undefined>();
  const opener = useRef<HTMLButtonElement | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      if (!owner) setItems(readPreview());
      else {
        const id =
          new URLSearchParams(location.search).get("github") ||
          new URLSearchParams(location.search).get("review");
        if (id) {
          const found = initial.find((i) => i.id === id);
          if (found) {
            const params = new URLSearchParams(location.search);
            setChooseRepository(
              params.get("github") === id && params.get("choose") === "1",
            );
            setConnection(found);
          } else setError("GitHub authorization failed. Try connecting again.");
          history.replaceState(history.state, "", "/projects");
        }
      }
      setReady(true);
    } catch {
      setError(
        "Browser storage is unavailable or contains invalid project data. Check your browser settings.",
      );
    }
  }, [owner]);
  function open(button: HTMLButtonElement, item: Draft | null) {
    opener.current = button;
    setMessage("");
    setActive(item);
  }
  async function save(data: Omit<Draft, "id">) {
    setBusy(true);
    try {
      const record = owner
        ? await persist(owner, { ...data, id: active?.id })
        : { ...active, ...data, id: active?.id ?? crypto.randomUUID() };
      const next = [
        record,
        ...(owner ? items : readPreview()).filter((d) => d.id !== record.id),
      ];
      if (!owner) localStorage.setItem(previewKey, JSON.stringify(next));
      setItems(next);
      setQuery("");
      setMessage(
        record.name +
          " saved as a draft." +
          (record.pin ? "" : " GitHub connection is pending."),
      );
      setActive(undefined);
    } finally {
      setBusy(false);
    }
  }
  async function remove(item: Draft) {
    setBusy(true);
    try {
      const next = (owner ? items : readPreview()).filter(
        (d) => d.id !== item.id,
      );
      if (owner) await removeProject(owner, item.id);
      else localStorage.setItem(previewKey, JSON.stringify(next));
      setItems(next);
      setQuery("");
      setActive(undefined);
      setMessage(item.name + " deleted.");
      void clearProjectInputs(!!owner, item.id).catch(() =>
        setMessage(
          item.name +
            " deleted. Could not clear saved inputs from this browser.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  const term = query.trim().toLowerCase();
  const visible = items.filter(
    ({ name, pin }) =>
      !term ||
      [name, pin?.repo, pin?.branch].some((value) =>
        value?.toLowerCase().includes(term),
      ),
  );
  const empty =
    !items.length && !interviews.length && !projects.length && !error;
  const newProject = (
    <button
      ref={create}
      className="newDraft"
      disabled={!ready}
      onClick={(e) => open(e.currentTarget, null)}
    >
      <Plus size={19} aria-hidden />
      New project
    </button>
  );
  return (
    <div className="projectsPage projectDesk">
      <SkipLink />
      <header className="projectsHead">
        <Brand className="wordmark" />
        {!owner && <a href="/onboarding?choose=1">Quick tour</a>}
        {account ?? (
          <a className="deskSignIn" href="/sign-in">
            Sign in <ArrowUpRight size={16} aria-hidden />
          </a>
        )}
      </header>
      <main id="content" tabIndex={-1} className="projectsList">
        <div className="deskTitle">
          <h1>
            Your projects<span aria-hidden>.</span>
          </h1>
          {!empty && newProject}
        </div>
        {!owner && (
          <div className="previewNotice">
            <Monitor size={17} aria-hidden />
            <strong>Preview mode</strong>
            <span>Saved in this browser only.</span>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <div role="status">{message}</div>
        <section aria-labelledby="draftsTitle" className="deskDrafts">
          <div className={empty ? "sr-only" : "draftToolbar"}>
            <h2 id="draftsTitle">Project drafts</h2>
            {items.length > 0 && (
              <>
                <span className="draftTotal" aria-live="polite">
                  {term ? visible.length + " of " : ""}
                  {items.length}
                </span>
                <div className="draftSearch">
                  <Search size={18} aria-hidden />
                  <input
                    ref={search}
                    type="search"
                    aria-label="Search projects"
                    placeholder="Search projects"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery("");
                        search.current?.focus();
                      }}
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
          {empty ? (
            <div className="deskWelcome">
              <div>
                <h3>No drafts yet.</h3>
                <p>
                  {owner
                    ? "Create a project, then connect GitHub to see how your code fits together."
                    : "Try creating a project with fictional details. You can connect a sample repository next."}
                </p>
                {newProject}
              </div>
              <ProjectFolder />
            </div>
          ) : !error && !items.length ? (
            <p>No drafts yet. Start with a name and a short description.</p>
          ) : null}
          {term && !visible.length && (
            <div className="noMatches">
              <h3>No matching projects</h3>
              <p>Try a different project name, repository or branch.</p>
            </div>
          )}
          {visible.map((item) => (
            <article className="draftCard" key={item.id}>
              <div className="draftHeading">
                <div className="draftIdentity">
                  <span>
                    <Folder size={22} />
                  </span>
                  <div>
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                  </div>
                </div>
                {item.pin ? (
                  <div className="draftRepo">
                    <strong>{item.pin.repo}</strong>
                    <small>
                      <GitBranch size={15} /> {item.pin.branch}{" "}
                      <code>{item.pin.sha.slice(0, 8)}</code>
                    </small>
                  </div>
                ) : (
                  <small className="draftRepo">No repository connected</small>
                )}
                <button
                  className="draftEdit"
                  onClick={(e) => open(e.currentTarget, item)}
                >
                  <Pencil size={15} aria-hidden="true" />
                  Edit draft
                </button>
              </div>
              <div className="draftChoices">
                {owner && item.pin && (
                  <a className="newDraft" href={"/projects/map?id=" + item.id}>
                    <Network size={22} />
                    <span>
                      Feature map
                      <small>Explore files, dependencies and impact</small>
                    </span>
                    <ArrowRight size={20} />
                  </a>
                )}
                <button
                  className={item.pin ? "draftSettings" : "newDraft"}
                  aria-label={
                    item.pin ? "View connection" : "Connect repository"
                  }
                  aria-describedby={"repo-help-" + item.id}
                  onClick={(e) => {
                    opener.current = e.currentTarget;
                    setMessage("");
                    setConnection(item);
                  }}
                >
                  <Settings2 size={22} />
                  <span>
                    {item.pin ? "View connection" : "Connect repository"}
                    <small id={"repo-help-" + item.id}>
                      {item.pin
                        ? "Review files or change the repository"
                        : "Choose a GitHub repository and branch"}
                    </small>
                  </span>
                  <ArrowRight size={20} />
                </button>
              </div>
            </article>
          ))}
        </section>
        {interviews.length > 0 && (
          <section className="deskGroup">
            <h2>Handover questions</h2>
            <p>
              Resume where you left off. Only published answers reach coding
              agents.
            </p>
            {interviews.map((i) => (
              <div className="projectRow" key={i.id}>
                <FileText />
                <div>
                  <strong>{i.name}</strong>
                  <small>
                    {i.owner ? "Owner" : "Invited developer"} ·{" "}
                    {i.sha.slice(0, 8)}
                  </small>
                </div>
                <div>
                  {i.progress}
                  {i.waiting && (
                    <small>Waiting for invitation acceptance</small>
                  )}
                </div>
                <a className="newDraft" href={"/projects/interview?id=" + i.id}>
                  Continue answering
                </a>
              </div>
            ))}
          </section>
        )}
        {projects.length > 0 && (
          <section className="deskGroup">
            <h2>Assigned projects</h2>
            {projects.map((name) => (
              <a
                className="projectRow"
                key={name}
                href={"/workspace?project=" + name}
              >
                <Box />
                <strong>{name === "orders" ? "Orders" : "Reports"}</strong>
                <span>Private workspace</span>
                <span>
                  Open project <ArrowRight size={17} />
                </span>
              </a>
            ))}
          </section>
        )}
        {!owner && (
          <section
            className="deskGroup sampleGroup"
            aria-labelledby="sampleTitle"
          >
            <h2 id="sampleTitle">Sample projects</h2>
            <div className="sampleShelf">
              <a href="/demo?project=orders">
                <ShoppingBag aria-hidden />
                <div>
                  <h3>Orders</h3>
                  <p>Trace a checkout from cart to payment.</p>
                </div>
                <ArrowUpRight size={20} aria-hidden />
              </a>
              <a href="/demo?project=reports">
                <Sheet aria-hidden />
                <div>
                  <h3>Reports</h3>
                  <p>Follow a CSV export through the code.</p>
                </div>
                <ArrowUpRight size={20} aria-hidden />
              </a>
            </div>
            <div className="sampleLinks">
              <a href="/projects/interview?sample=orders">
                <MessagesSquare size={17} aria-hidden />
                Try sample questions
              </a>
              <a href="/projects/knowledge?sample=orders">
                <BookOpen size={17} aria-hidden />
                Explore published sample
              </a>
            </div>
          </section>
        )}
      </main>
      {connection && (
        <Picker
          chooseRepository={chooseRepository}
          item={connection}
          live={!!owner}
          close={() => {
            setChooseRepository(false);
            setConnection(undefined);
            opener.current?.focus();
          }}
          save={(pin) => {
            const next = (owner ? items : readPreview()).map((d) =>
              d.id === connection.id ? { ...d, pin } : d,
            );
            if (!owner) localStorage.setItem(previewKey, JSON.stringify(next));
            setItems(next);
            setConnection({ ...connection, pin });
          }}
        />
      )}
      <Dialog.Root
        open={active !== undefined}
        onOpenChange={(v) => {
          if (!v && !busy) setActive(undefined);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="shade" />
          <Dialog.Content
            className="draftWizard projectWizard"
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              (opener.current?.isConnected
                ? opener.current
                : create.current
              )?.focus();
            }}
          >
            {active !== undefined && (
              <Wizard
                item={active}
                busy={busy}
                save={save}
                remove={remove}
                preview={!owner}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function Wizard({
  item,
  remove,
  busy,
  save,
  preview,
}: {
  item: Draft | null;
  remove: (item: Draft) => Promise<void>;
  busy: boolean;
  save: (data: Omit<Draft, "id">) => Promise<void>;
  preview: boolean;
}) {
  const [review, setReview] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
  });
  const title = useRef<HTMLHeadingElement>(null);
  function update(key: keyof typeof data) {
    return {
      value: data[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => setData({ ...data, [key]: e.target.value }),
    };
  }
  function step(next: boolean) {
    setError("");
    setReview(next);
    requestAnimationFrame(() => {
      title.current?.focus();
      title.current?.closest("[role=dialog]")?.scrollTo(0, 0);
    });
  }
  if (deleting && item)
    return (
      <div className="deleteConfirm">
        <Trash2 aria-hidden size={26} />
        <Dialog.Title>Delete project?</Dialog.Title>
        <Dialog.Description>
          <strong>{item.name}</strong> will be removed from{" "}
          {preview ? "this browser" : "your projects"}. This can’t be undone.
        </Dialog.Description>
        <p>
          {!preview &&
            "Shared links will stop working. Review records are retained. "}
          Your GitHub repository won’t change.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="wizardButtons">
          <button
            autoFocus
            disabled={busy}
            onClick={() => {
              setError("");
              setDeleting(false);
            }}
          >
            Cancel
          </button>
          <button
            className="confirmDelete"
            disabled={busy}
            onClick={async () => {
              try {
                await remove(item);
              } catch {
                setError(
                  "Could not delete this project. Check your session and try again.",
                );
              }
            }}
          >
            {busy ? "Deleting…" : "Delete project"}
          </button>
        </div>
      </div>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const result = fields.safeParse(data);
        if (!result.success) {
          setError("Enter a project name and description.");
          return;
        }
        if (!review) {
          setData(result.data);
          step(true);
          return;
        }
        try {
          await save(result.data);
        } catch {
          setError(
            "Could not save this draft. Check your session or browser storage and retry.",
          );
        }
      }}
    >
      <div className="draftProgress">
        Step {review ? 2 : 1} of 2{" "}
        <Dialog.Close type="button" disabled={busy} aria-label="Close wizard">
          <X size={20} />
        </Dialog.Close>
      </div>
      <Dialog.Title ref={title} tabIndex={-1}>
        {review ? "Review project" : item ? "Edit draft" : "New project"}
      </Dialog.Title>
      <Dialog.Description>
        {preview
          ? "Fictional preview · Saved in this browser only."
          : "This draft is private to you."}
      </Dialog.Description>
      {review ? (
        <div className="draftReview">
          {Object.entries({
            "Project name": data.name,
            Description: data.description,
          }).map(
            ([key, value]) =>
              value && (
                <div key={key}>
                  <strong>{key}</strong>
                  <p>{value}</p>
                </div>
              ),
          )}
          <p>
            Manage the repository from your dashboard. Saving this draft won’t
            access GitHub or run AI analysis.
          </p>
        </div>
      ) : (
        <div className="draftFields">
          <label>
            Project name
            <input autoFocus required maxLength={100} {...update("name")} />
          </label>
          <label>
            Description
            <textarea
              required
              maxLength={1500}
              rows={3}
              {...update("description")}
            />
          </label>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="wizardButtons">
        {review ? (
          <button type="button" disabled={busy} onClick={() => step(false)}>
            Back
          </button>
        ) : item ? (
          <button
            className="deleteProject"
            type="button"
            onClick={() => {
              setError("");
              setDeleting(true);
            }}
          >
            <Trash2 size={16} aria-hidden />
            Delete project
          </button>
        ) : (
          <Dialog.Close type="button">Cancel</Dialog.Close>
        )}
        <button type="submit" className="newDraft" disabled={busy}>
          {busy
            ? "Saving…"
            : review
              ? item
                ? "Save changes"
                : "Create project"
              : "Review project"}
          {review ? <Check size={18} /> : <ArrowRight size={18} />}
        </button>
      </div>
    </form>
  );
}
