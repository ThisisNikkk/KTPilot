"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  FileText,
  Pencil,
  Folder,
  GitBranch,
  Network,
  Settings2,
  Plus,
  X,
  Check,
} from "lucide-react";
import { Brand, SkipLink } from "../brand";
import { draft, fields, roles, type Draft } from "./data";
import { persist } from "./action";
import { Picker } from "./picker";

const previewKey = "ktpilot.preview.projects.v1";
function readPreview(): Draft[] {
  return draft
    .array()
    .parse(JSON.parse(localStorage.getItem(previewKey) ?? "[]"));
}

function Branches() {
  return (
    <svg className="branches" viewBox="0 0 420 190" aria-hidden="true">
      <g stroke="#696969" strokeWidth="1.5" fill="none">
        <path d="M0 96H420M64 96L156 42H420M100 96L192 150H420M259 42L351 96L259 150" />
        <path
          className="pulseLine"
          stroke="#ff5c00"
          strokeWidth="3"
          d="M0 96H100L192 150H259L351 96H420"
        />
      </g>
      {[
        [64, 96],
        [156, 42],
        [259, 42],
        [351, 96],
        [100, 96],
        [192, 150],
        [259, 150],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x},${y})`}>
          <path
            d="M-16 -9 0 -18 16 -9 0 0Z"
            fill={i < 3 ? "#ddd" : "#ffaa73"}
          />
          <path
            d="M-16 -9 0 0V18L-16 9Z"
            fill={i < 3 ? "#868686" : "#ff5c00"}
          />
          <path d="M16 -9 0 0V18L16 9Z" fill={i < 3 ? "#505050" : "#c43f00"} />
        </g>
      ))}
    </svg>
  );
}

import type { Summary } from "./interview/model";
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
        : { ...data, pin: active?.pin, id: active?.id ?? crypto.randomUUID() };
      const next = [
        record,
        ...(owner ? items : readPreview()).filter((d) => d.id !== record.id),
      ];
      if (!owner) localStorage.setItem(previewKey, JSON.stringify(next));
      setItems(next);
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
  return (
    <div className="projectsPage">
      <SkipLink />
      <div className="projectsHead">
        <Brand className="wordmark" />
        {!owner && <a href="/onboarding?choose=1">Onboarding</a>}
        {account ?? (
          <a href="/sign-in">
            Sign in <ArrowUpRight size={16} />
          </a>
        )}
      </div>
      <main id="content" tabIndex={-1}>
        <div className="projectsHero">
          <div>
            <h1>Your projects</h1>
            <p>
              {owner
                ? "Pick up a handover or start a new project."
                : "Preview mode · Drafts stay in this browser. Use fictional details only."}
            </p>
            <button
              className="newDraft"
              disabled={!ready}
              onClick={(e) => open(e.currentTarget, null)}
            >
              <Plus size={19} />
              New project
            </button>
          </div>
          <Branches />
        </div>
        <div className="projectsList">
          {error && <p role="alert">{error}</p>}
          <div role="status">{message}</div>
          {(!owner || interviews.length > 0) && (
            <>
              <h2>Handover questions</h2>
              <p>
                Explain why the code works this way for the next developer. You
                can skip questions and come back later. Only published answers
                reach coding agents.
              </p>
            </>
          )}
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
                {i.waiting && <small>Waiting for invitation acceptance</small>}
              </div>
              <a className="newDraft" href={"/projects/interview?id=" + i.id}>
                Continue answering
              </a>
            </div>
          ))}
          {!owner && (
            <div className="sampleLinks">
              <a href="/projects/interview?sample=orders">
                <u>Try sample questions</u>
              </a>
              <a href="/projects/knowledge?sample=orders">
                <u>Explore published sample</u>
              </a>
            </div>
          )}
          <h2>Project drafts</h2>
          {ready && !items.length && (
            <p className="emptyDraft">
              No drafts yet. Start with a name, a short description and your
              role.
            </p>
          )}
          {items.map((item) => (
            <article className="draftCard" key={item.id}>
              <div className="draftHeading">
                <div className="draftIdentity">
                  <span>
                    <Folder size={22} />
                  </span>
                  <div>
                    <h3>{item.name}</h3>
                    <small>{roles[item.role]}</small>
                  </div>
                </div>
                {item.pin ? (
                  <div className="draftRepo">
                    <strong>{item.pin.repo}</strong>
                    <small>
                      <GitBranch size={15} /> {item.pin.branch}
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
          {projects.length > 0 && (
            <>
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
            </>
          )}
          {!owner && (
            <>
              <h2>Sample projects</h2>
              {["orders", "reports"].map((name, i) => (
                <a
                  className="projectRow"
                  key={name}
                  href={"/demo?project=" + name}
                >
                  <Box />
                  <div>
                    <strong>{i ? "Reports" : "Orders"}</strong>
                    <small>{i ? "CSV export flow" : "Checkout flow"}</small>
                  </div>
                  <span>Fictional sample</span>
                  <span>
                    Explore <ArrowUpRight size={17} />
                  </span>
                </a>
              ))}
            </>
          )}
        </div>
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
            className="draftWizard"
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              opener.current?.focus();
            }}
          >
            {active !== undefined && (
              <Wizard item={active} busy={busy} save={save} preview={!owner} />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function Wizard({
  item,
  busy,
  save,
  preview,
}: {
  item: Draft | null;
  busy: boolean;
  save: (data: Omit<Draft, "id">) => Promise<void>;
  preview: boolean;
}) {
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
    role: item?.role ?? "",
    domain: item?.domain ?? "",
    notes: item?.notes ?? "",
  });
  const title = useRef<HTMLHeadingElement>(null);
  function update(key: keyof typeof data) {
    return {
      value: data[key],
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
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
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const result = fields.safeParse(data);
        if (!result.success) {
          setError("Enter a project name, description and role.");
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
          : "Private draft · Your role does not change project access."}
      </Dialog.Description>
      {review ? (
        <div className="draftReview">
          {Object.entries({
            "Project name": data.name,
            Description: data.description,
            "My role": roles[data.role as Draft["role"]],
            "Business domain": data.domain,
            "Additional notes": data.notes,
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
          <label>
            My role
            <select required {...update("role")}>
              <option value="">Choose your role</option>
              {Object.entries(roles).map(([id, label]) => (
                <option value={id} key={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Business domain (optional)
            <input maxLength={100} {...update("domain")} />
          </label>
          <label>
            Additional notes (optional)
            <textarea rows={2} maxLength={3000} {...update("notes")} />
          </label>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="wizardButtons">
        {review ? (
          <button type="button" disabled={busy} onClick={() => step(false)}>
            Back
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
