import { feedback } from "../map/model";
import { useState } from "react";
import { labels, type Knowledge, type Scenario, type Entry } from "./model";

const review = {
  decision:
    "Compare your proposed action with the decision. What would you verify before changing the code?",
  rationale:
    "Explain why this rule exists. Which risk would return if the rule changed?",
  exceptions:
    "Check whether your proposed exception is documented. Ask the decision owner before assuming a new exception.",
  unknowns:
    "Separate what you know from what still needs confirmation. Who could resolve the open question?",
};

function localScenarios(records: Entry[]): Scenario[] {
  const focus = ["decision", "exceptions", "unknowns"] as const;
  return focus.map((field, i) => {
    const record = records[i % records.length];
    const question = record.question;
    const prompts = [
      "You are covering a release. A teammate asks “" +
        question +
        "” What will you do before proceeding?",
      "An urgent fix is proposed for " +
        record.feature +
        ". Someone asks to bypass the usual rule. How would you handle this request: “" +
        question +
        "”",
      "During a handover, a new teammate asks “" +
        question +
        "” What can you confirm, and what would you escalate?",
    ];
    return { key: record.key, focus: field, prompt: prompts[i] };
  });
}
export function Practice({
  kb,
  busy,
  generate,
}: {
  kb: Knowledge;
  busy: boolean;
  generate?: () => Promise<Scenario[]>;
}) {
  const records = kb.records.filter((r) => r.status === "current");
  const [scenarios, set] = useState<Scenario[]>([]);
  const [index, move] = useState(0);
  const [mode, label] = useState("Local");
  const [choices, choose] = useState<Record<number, string>>({});
  const [texts, write] = useState<Record<number, string>>({});
  const [shown, show] = useState<Record<number, boolean>>({});
  const [error, fail] = useState("");
  const scenario = scenarios[index];
  const choice = choices[index] ?? "";
  const focus =
    choice === "exception"
      ? "exceptions"
      : choice === "escalate"
        ? "unknowns"
        : choice === "proceed"
          ? "decision"
          : scenario?.focus;
  const record = records.find((r) => r.key === scenario?.key);
  if (!records.length)
    return (
      <p>
        Reverse KT needs a current publication. Review the warnings before
        rehearsing.
      </p>
    );
  function reset(next: Scenario[], source: string) {
    set(next);
    label(source);
    move(0);
    write({});
    choose({});
    show({});
    fail("");
  }
  return (
    <section className="ktPractice" aria-label="Reverse KT">
      <div className="kbBar">
        <h2>Reverse KT</h2>
        {scenario && (
          <button onClick={() => reset([], "Local")}>End practice</button>
        )}
      </div>
      {!scenario || !record ? (
        <>
          <p>
            Rehearse three handover situations using current publications. Your
            responses stay on this page and are cleared when you leave or
            refresh. No grades or sign-off.
          </p>
          <button
            className="newDraft"
            disabled={busy}
            onClick={() => reset(localScenarios(records), "Local")}
          >
            Start Reverse KT
          </button>
          {generate && (
            <details>
              <summary>Optional Groq scenarios</summary>
              <p>
                Send selected published questions and structured fields to Groq
                for 3–5 hypothetical situations. This uses one of your five
                starts per hour. Your practice responses stay local.
              </p>
              <button
                disabled={busy}
                onClick={async () => {
                  fail("");
                  try {
                    reset(await generate(), "Groq");
                  } catch (e) {
                    fail(
                      e instanceof Error
                        ? e.message
                        : "Generation failed. Try local practice.",
                    );
                  }
                }}
              >
                Generate scenarios with Groq
              </button>
              {error && <p role="alert">{error}</p>}
            </details>
          )}
        </>
      ) : (
        <>
          <div aria-live="polite">
            <small>
              Scenario {index + 1} of {scenarios.length}
            </small>
            <p>
              {mode} · Hypothetical · {record.feature}
            </p>
            <h3>{scenario.prompt}</h3>
          </div>
          <label htmlFor="nextStep">Proposed next step</label>
          <select
            id="nextStep"
            value={choice}
            onChange={(e) => {
              choose({ ...choices, [index]: e.target.value });
              show({ ...shown, [index]: false });
            }}
          >
            <option value="">Use the scenario focus</option>
            <option value="proceed">Proceed with the change</option>
            <option value="exception">Request an exception</option>
            <option value="escalate">Escalate an unknown</option>
          </select>
          <label htmlFor="approach">Your approach</label>
          <textarea
            id="approach"
            rows={4}
            maxLength={4000}
            value={texts[index] ?? ""}
            onChange={(e) => {
              write({ ...texts, [index]: e.target.value });
              show({ ...shown, [index]: false });
            }}
            placeholder="Describe your decision, checks and remaining questions."
          />
          <div className="kbTools">
            <button disabled={!index} onClick={() => move(index - 1)}>
              Previous scenario
            </button>
            <button
              className="newDraft"
              disabled={!texts[index]?.trim()}
              onClick={() => show({ ...shown, [index]: true })}
            >
              Compare with evidence
            </button>
            {index + 1 < scenarios.length ? (
              <button onClick={() => move(index + 1)}>Next scenario</button>
            ) : (
              <button onClick={() => move(0)}>Review from start</button>
            )}
          </div>
          {shown[index] && (
            <section
              className="ktCompare"
              aria-label="Suggested review"
              aria-live="polite"
            >
              <h3>Suggested review</h3>
              <p>{review[focus]}</p>
              <p>
                Terms to compare with your response (word match only) ·{" "}
                {feedback(texts[index] ?? "", record.fields[focus]).join(
                  ", ",
                ) || "No additional terms"}
              </p>
              <strong>{labels[focus]}</strong>
              <p>{record.fields[focus]}</p>
              {focus !== "decision" && (
                <p>Decision · {record.fields.decision}</p>
              )}
              {focus !== "unknowns" && (
                <p>Open questions · {record.fields.unknowns}</p>
              )}
              <a href={record.source} target="_blank" rel="noreferrer">
                {record.path} · line {record.line} ·{" "}
                {record.pin.sha.slice(0, 8)}
              </a>
              <pre>{record.quote}</pre>
              <p>
                Compare your response with the cited rule. Revise it or revisit
                the original answer if anything is unclear.
              </p>
            </section>
          )}
        </>
      )}
    </section>
  );
}
