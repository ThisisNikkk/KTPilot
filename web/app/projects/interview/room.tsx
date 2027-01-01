"use client";
import { useState, useRef, useEffect } from "react";
import ReviewPanel from "./review-panel";
import { ProjectAccess } from "../project-access";
import { ProjectAccessError } from "../access-error";
import { progress, requestInterview, type Interview } from "./model";
import { sampleInterviewKey as key } from "./sample-key";

function example(): Interview {
  const questions = [
    [
      "Payment",
      "When is an order ready to ship?",
      "The payment check does not explain exceptions.",
      "if order.paid:",
    ],
    [
      "Payment",
      "Who can release a payment hold?",
      "The hold blocks dispatch and the owner is unknown.",
      "if order.hold: return",
    ],
    [
      "Dispatch",
      "What happens if dispatch fails?",
      "A retry could duplicate a shipment.",
      "ship(order)",
    ],
  ].map(([feature, question, reason, quote], i) => ({
    feature,
    question,
    reason,
    quote,
    line: i + 1,
    path: "orders.py",
    priority: "High" as const,
  }));
  const saved = JSON.parse(localStorage.getItem(key) ?? "null");
  return {
    id: "orders",
    name: "Orders",
    owner: false,
    pin: { repo: "example/orders", branch: "sample", sha: "fictional" },
    questions,
    answers:
      saved?.answers ?? questions.map(() => ({ text: "", skipped: false })),
    index: saved?.index ?? 0,
    version: 0,
  };
}
export default function InterviewRoom({
  id,
  join,
}: {
  id?: string;
  join?: boolean;
}) {
  const [session, set] = useState<Interview>();
  const [denied, setDenied] = useState<ProjectAccessError>();
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  async function load() {
    lock(true);
    fail("");
    try {
      set(
        id
          ? await requestInterview({ action: join ? "accept" : "read", id })
          : example(),
      );
    } catch (e) {
      if (e instanceof ProjectAccessError) return setDenied(e);
      fail(e instanceof Error ? e.message : "Questions unavailable.");
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    if (!join) void load();
  }, []);
  if (denied) return <ProjectAccess signedOut={denied.status === 401} />;
  return (
    <div className="projectsPage">
      <header className="projectsHead">
        <a href="/projects">← Your projects</a>
        <span>Knowledge transfer</span>
      </header>
      <main className="interview">
        {session ? (
          <Editor initial={session} sample={!id} />
        ) : (
          <>
            <h1>{join ? "Handover invitation" : "Handover questions"}</h1>
            {join && (
              <p>
                Use the account with the invited verified email. Accepting opens
                a shared handover and its publication history. You can edit
                answers and approve drafts. The project owner can send saved
                answers and questions to Groq and publish approved drafts.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {join || error ? (
              <button disabled={busy} className="newDraft" onClick={load}>
                {join ? "Accept invitation" : "Retry"}
              </button>
            ) : (
              <p role="status">Loading questions…</p>
            )}
          </>
        )}
      </main>
    </div>
  );
}
function Editor({ initial, sample }: { initial: Interview; sample: boolean }) {
  const [state, set] = useState(initial);
  const [reviewing, lockReview] = useState(false);
  const [status, show] = useState("");
  const [error, fail] = useState("");
  const [saving, mark] = useState(false);
  const pending = useRef<Interview | null>(null),
    inFlight = useRef(false),
    version = useRef(initial.version);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  async function flush() {
    if (inFlight.current || !pending.current) return;
    inFlight.current = true;
    fail("");
    try {
      while (pending.current) {
        const draft: Interview = pending.current;
        pending.current = null;
        try {
          const saved = await requestInterview({
            action: "save",
            id: draft.id,
            index: draft.index,
            answers: draft.answers,
            version: version.current,
          });
          version.current = saved.version;
          if (!pending.current) set(saved);
        } catch (e) {
          pending.current ??= draft;
          throw e;
        }
      }
      show("Saved to project");
    } catch (e) {
      show("");
      fail(e instanceof Error ? e.message : "Save failed.");
    } finally {
      inFlight.current = false;
      mark(false);
    }
  }
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (pending.current || inFlight.current) {
        event.preventDefault();
        event.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      clearTimeout(timer.current);
    };
  }, []);
  const { index, questions, answers, pin } = state;
  const q = questions[index],
    answer = answers[index];
  function update(next: number, text = answer.text, skipped = answer.skipped) {
    const draft = {
      ...state,
      index: next,
      answers: answers.map((a, i) => (i === index ? { text, skipped } : a)),
    };
    set(draft);
    if (next !== index) requestAnimationFrame(() => heading.current?.focus());
    if (sample) {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ index: next, answers: draft.answers }),
        );
        show("Saved on this device");
        fail("");
      } catch {
        show("");
        fail("Browser storage unavailable. Copy your answers before leaving.");
      }
      return;
    }
    pending.current = draft;
    clearTimeout(timer.current);
    if (error) return;
    mark(true);
    show("Saving…");
    if (next !== index || skipped) void flush();
    else timer.current = setTimeout(flush, 450);
  }
  const gaps = answers
    .map((a, i) => (a.text.trim() ? null : i))
    .filter((i) => i !== null);
  return (
    <>
      <div className="roomTitle">
        <small>
          {sample
            ? "Offline sample · Fictional data only"
            : initial.owner
              ? "Project owner · Shared draft"
              : "Invited developer · Shared draft"}
        </small>
        <h1>{initial.name}</h1>
        <p>
          {pin.repo} · {pin.sha.slice(0, 9)}
        </p>
        {sample && (
          <p>
            Your draft stays on this device. The next example uses separate
            published answers.{" "}
            <a href="/projects/knowledge?sample=orders">
              <u>Explore approved pricing decisions</u>
            </a>
          </p>
        )}
      </div>
      <fieldset className="roomGrid" disabled={reviewing}>
        <aside>
          <h2>Answer progress</h2>
          <p>{progress(answers)}</p>
          <nav aria-label="Handover questions">
            {answers.map((a, i) => {
              const label = a.text.trim()
                ? "answered"
                : a.skipped
                  ? "skipped"
                  : "open";
              return (
                <button
                  key={i}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={"Question " + (i + 1) + ", " + label}
                  onClick={() => update(i)}
                >
                  {i + 1} · {questions[i].feature}
                  <small>{label}</small>
                </button>
              );
            })}
          </nav>
          {!gaps.length ? (
            <p>All questions have answers.</p>
          ) : (
            <p>Unanswered gaps · {gaps.map((i) => i + 1).join(", ")}</p>
          )}
        </aside>
        <section className="questionCard">
          <small>
            Question {index + 1} of {questions.length}
          </small>
          <h2 tabIndex={-1} ref={heading}>
            {q.question}
          </h2>
          <p>
            {q.feature} · {q.priority} priority
          </p>
          <p>
            <strong>Why this matters</strong>
            <br />
            {q.reason}
          </p>
          <div className="roomSource">
            {sample ? (
              q.path + " · " + q.line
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
                  q.path.split("/").map(encodeURIComponent).join("/") +
                  "#L" +
                  q.line
                }
              >
                {q.path} · {q.line}
              </a>
            )}
            <pre>{q.quote}</pre>
          </div>
          <label htmlFor="answer">Your answer</label>
          <p id="hint">
            English, Hindi or Hinglish. Keep secrets out. Your wording is saved
            as entered.
          </p>
          <textarea
            id="answer"
            aria-describedby="hint"
            maxLength={12000}
            rows={6}
            value={answer.text}
            onBlur={() => {
              if (!error) void flush();
            }}
            onChange={(e) => update(index, e.target.value, false)}
          />
          <div role="status">{status}</div>
          {error && (
            <div role="alert">
              {error}{" "}
              {!sample && (
                <button
                  onClick={() => {
                    mark(true);
                    void flush();
                  }}
                >
                  Retry save
                </button>
              )}
            </div>
          )}
          <div className="roomActions">
            <button disabled={!index} onClick={() => update(index - 1)}>
              Previous
            </button>
            <button
              disabled={!!answer.text.trim()}
              onClick={() =>
                update(
                  Math.min(index + 1, questions.length - 1),
                  answer.text,
                  true,
                )
              }
            >
              Skip for now
            </button>
            {index + 1 < questions.length ? (
              <button className="newDraft" onClick={() => update(index + 1)}>
                Next
              </button>
            ) : (
              <button className="newDraft" onClick={() => update(gaps[0] ?? 0)}>
                {gaps.length ? "Review gaps" : "Review answers"}
              </button>
            )}
          </div>
        </section>
      </fieldset>
      {!sample && (
        <ReviewPanel
          state={state}
          busy={reviewing}
          disabled={saving || !!error}
          lock={lockReview}
          update={(next) => {
            version.current = next.version;
            set(next);
          }}
        />
      )}
      {!sample && initial.owner && (
        <Invitations
          initial={initial}
          disabled={saving || !!error || reviewing}
        />
      )}
    </>
  );
}
function Invitations({
  initial,
  disabled,
}: {
  initial: Interview;
  disabled: boolean;
}) {
  const [invite, set] = useState(initial.invitation);
  const [email, enter] = useState("");
  const [busy, lock] = useState(false);
  const [notice, tell] = useState("");
  const link =
    location.origin + "/projects/interview?id=" + initial.id + "&join=1";
  async function manage(action: "invite" | "revoke") {
    lock(true);
    tell("");
    try {
      const saved = await requestInterview({
        id: initial.id,
        action,
        email: email.trim(),
      });
      set(saved.invitation);
      enter("");
      tell(
        action === "invite"
          ? "Invitation ready. Share the link yourself."
          : "Access revoked.",
      );
    } catch (e) {
      tell(e instanceof Error ? e.message : "Invitation unavailable.");
    } finally {
      lock(false);
    }
  }
  return (
    <section className="roomInvite">
      <h2>Invite a developer</h2>
      <p>
        One verified developer can see questions, source excerpts and
        publication history, edit shared answers and approve drafts for seven
        days. Only the owner can publish. Share only material the recipient may
        access. No email is sent.
      </p>
      {invite ? (
        <>
          <p>
            {invite.accepted ? "Accepted" : "Waiting for acceptance"} · Expires{" "}
            {new Date(invite.expires).toLocaleString()}
          </p>
          <label>
            Invitation link
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
          </label>
          <div className="roomActions">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  tell("Link copied.");
                } catch {
                  tell("Select the invitation link and copy it manually.");
                }
              }}
            >
              Copy link
            </button>
            <button disabled={busy} onClick={() => manage("revoke")}>
              Revoke access
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void manage("invite");
          }}
        >
          <label>
            Developer email
            <input
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => enter(e.target.value)}
            />
          </label>
          <button className="newDraft" disabled={busy || disabled}>
            Create invitation
          </button>
        </form>
      )}
      <p role="status">{notice}</p>
    </section>
  );
}
