import { useState } from "react";
import {
  requestInterview,
  type Interview,
  type Fields,
  type ReviewDraft,
} from "./model";

const labels = {
  decision: "Decision",
  rationale: "Rationale",
  exceptions: "Exceptions",
  unknowns: "Open questions",
};
const names = Object.keys(labels) as (keyof Fields)[];
function ReadFields({ fields }: { fields: Fields }) {
  return (
    <dl>
      {names.map((name) => (
        <div key={name}>
          <dt>{labels[name]}</dt>
          <dd>{fields[name]}</dd>
        </div>
      ))}
    </dl>
  );
}
function exact({ key, fields }: ReviewDraft) {
  return { key, fields };
}
export default function ReviewPanel({
  state,
  busy,
  disabled,
  lock,
  update,
}: {
  state: Interview;
  busy: boolean;
  disabled: boolean;
  lock: (b: boolean) => void;
  update: (next: Interview) => void;
}) {
  const [consentedVersion, allow] = useState<number>();
  const permission =
    consentedVersion !== undefined && consentedVersion === state.version;
  const [edits, edit] = useState<Record<string, Fields>>({});
  const [selected, select] = useState<string[]>([]);
  const [notice, show] = useState("");
  const [error, fail] = useState("");
  const { owner, questions, answers, reviews = [], publications = [] } = state;
  const ready = reviews.filter((d) => d.status === "approved");
  const checked = reviews.filter(
    (d) => d.status === "draft" && selected.includes(d.key),
  );
  const pending = answers
    .flatMap((a, i) =>
      a.text.trim() && !a.skipped && !reviews.some((r) => r.index === i)
        ? [i + 1]
        : [],
    )
    .slice(0, 4);
  async function act(
    action: "generate" | "edit" | "approve" | "publish",
    data: object,
  ) {
    lock(true);
    fail("");
    show(action === "generate" ? "Preparing drafts with Groq…" : "Saving…");
    try {
      const next = await requestInterview({ id: state.id, action, ...data });
      update(next);
      select([]);
      show(
        {
          generate: "Drafts ready for developer review.",
          edit: "Correction saved. Review the new text before approval.",
          approve: "Approval saved. Publication is a separate step.",
          publish: "Approved answers published to this project.",
        }[action],
      );
    } catch (e) {
      show("");
      fail(e instanceof Error ? e.message : "Could not complete the review.");
    } finally {
      allow(undefined);
      lock(false);
    }
  }
  if (!reviews.length && !publications.length && !pending.length) return null;
  return (
    <section className="roomInvite answerReview">
      <h2>Answer review</h2>
      <p>
        Compare each English draft with the original answer. Save corrections
        before approving. Editing the interview answer clears its current
        review. Earlier publications remain in the history.
      </p>
      <fieldset disabled={disabled || busy}>
        {owner && pending.length > 0 && (
          <div className="draftConsent">
            <p>
              Questions {pending.join(", ")} · One Groq request for up to four
              answered questions. Five starts per account per hour across all AI
              features. Check for sensitive information first.
            </p>
            <label>
              <input
                type="checkbox"
                checked={permission}
                onChange={(e) =>
                  allow(e.target.checked ? state.version : undefined)
                }
              />{" "}
              Send saved answers and their questions to Groq for this batch
            </label>
            <button
              className="newDraft"
              disabled={!permission}
              onClick={() =>
                act("generate", { version: state.version, confirmed: true })
              }
            >
              Generate answer drafts
            </button>
          </div>
        )}
        {!owner && pending.length > 0 && (
          <p>The owner can request drafts for your saved answers.</p>
        )}
        {reviews.map((d) => {
          const q = questions[d.index],
            fields = edits[d.key] ?? d.fields;
          const dirty = names.some((name) => fields[name] !== d.fields[name]);
          const canApprove = state.canReview && !(owner && d.requiresDeveloper);
          return (
            <article key={d.key}>
              <small>
                Question {d.index + 1} · Groq · {d.status}
              </small>
              <h3>{q.question}</h3>
              <div className="roomSource">
                <a
                  href={
                    "https://github.com/" +
                    state.pin.repo +
                    "/blob/" +
                    state.pin.sha +
                    "/" +
                    q.path.split("/").map(encodeURIComponent).join("/") +
                    "#L" +
                    q.line
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {q.path} · {q.line} · {state.pin.sha.slice(0, 8)}
                </a>
                <pre>{q.quote}</pre>
              </div>
              <div className="compareDraft">
                <div>
                  <strong>Original answer</strong>
                  <blockquote>{d.original}</blockquote>
                </div>
                {d.status !== "draft" ? (
                  <ReadFields fields={d.fields} />
                ) : (
                  <div>
                    {names.map((name) => (
                      <div key={name}>
                        <label htmlFor={d.key + "-" + name}>
                          {labels[name]}
                        </label>
                        <textarea
                          id={d.key + "-" + name}
                          maxLength={2400}
                          rows={2}
                          value={fields[name]}
                          onChange={(e) => {
                            select(selected.filter((k) => k !== d.key));
                            show("");
                            fail("");
                            edit({
                              ...edits,
                              [d.key]: { ...fields, [name]: e.target.value },
                            });
                          }}
                        />
                      </div>
                    ))}
                    {dirty && (
                      <button
                        disabled={names.some((n) => !fields[n].trim())}
                        onClick={() => act("edit", { key: d.key, fields })}
                      >
                        Save correction
                      </button>
                    )}
                  </div>
                )}
              </div>
              {d.status === "draft" &&
                (canApprove ? (
                  <label>
                    <input
                      type="checkbox"
                      disabled={dirty}
                      checked={selected.includes(d.key)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...selected, d.key]
                            : selected.filter((k) => k !== d.key),
                        )
                      }
                    />{" "}
                    I approve this exact draft for question {d.index + 1}
                  </label>
                ) : (
                  <p>Awaiting invited developer approval.</p>
                ))}
            </article>
          );
        })}
        {reviews.some((d) => d.status === "draft") && state.canReview && (
          <button
            className="newDraft"
            disabled={!checked.length}
            onClick={() =>
              act("approve", { items: checked.map(exact), confirmed: true })
            }
          >
            Approve selected drafts
          </button>
        )}
        {owner && ready.length > 0 && (
          <div className="draftConsent">
            <p>
              Publish questions {ready.map((d) => d.index + 1).join(", ")} to
              this local project. This records the approved wording, original
              answer and pinned evidence.
            </p>
            <button
              className="newDraft"
              onClick={() =>
                act("publish", { items: ready.map(exact), confirmed: true })
              }
            >
              Publish approved answers
            </button>
          </div>
        )}
      </fieldset>
      <p role="status">{notice}</p>
      {error && <p role="alert">{error}</p>}
      {publications.length > 0 && (
        <>
          <h3>Published answers · {publications.length}</h3>
          <a href={"/projects/knowledge?interview=" + state.id}>
            Open interview knowledge and export →
          </a>
          {publications.map((item) => (
            <details key={item.key}>
              <summary>
                {item.question.question} · {item.pin.sha.slice(0, 8)}
              </summary>
              <p>
                {item.pin.repo} · {item.question.path} · {item.question.line}
              </p>
              <pre>{item.question.quote}</pre>
              <strong>Original answer</strong>
              <blockquote>{item.original}</blockquote>
              <ReadFields fields={item.fields} />
            </details>
          ))}
        </>
      )}
    </section>
  );
}
