"use client";
import { useState } from "react";
import { ArrowRight, Terminal, CheckCircle2, CircleHelp } from "lucide-react";
import { orders } from "../../sample.json";

const questions = ["Can I enable coupons?", "How should I round a half-cent?"];

export function RequestExample() {
  const [selected, select] = useState(0);
  const answered = selected === 0;
  const Icon = answered ? CheckCircle2 : CircleHelp;
  return (
    <section
      className="mcpExample"
      id="example"
      aria-label="Fictional Orders example"
    >
      <div>
        <small className="mcpLabel">Fictional Orders example</small>
        <h2>What can your agent find?</h2>
        <p>
          Choose a question to see how an agent could use the project’s
          published decisions. This preview runs locally without a token or a
          live AI call.
        </p>
        <div className="requestChoices">
          {questions.map((question, i) => (
            <button
              key={question}
              aria-pressed={i === selected}
              onClick={() => select(i)}
            >
              {question}
              <ArrowRight size={20} aria-hidden />
            </button>
          ))}
        </div>
      </div>
      <div className="mcpTerminal">
        <div className="mcpTool">
          <Terminal size={21} aria-hidden />
          <code>get_task_context</code>
        </div>
        <div className="mcpReadout">
          <code>Orders / {orders.revision.slice(0, 7)}</code>
          <div aria-live="polite" aria-atomic="true">
            <div key={selected} className="mcpResponse">
              <strong>
                <Icon size={21} aria-hidden />
                {answered ? "Published decision" : "Open question"}
              </strong>
              <p>{answered ? orders.decision.summary : orders.gaps[0]}</p>
              <cite>
                {answered
                  ? orders.decision.id + " · " + orders.decision.location
                  : "Ask the project owner to confirm the rounding rule before changing it."}
              </cite>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
