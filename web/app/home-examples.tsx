"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  CodeXml,
  GitBranch,
  Terminal,
  FileCode2,
  CornerDownRight,
  BookOpen,
  CircleHelp,
} from "lucide-react";
import Link from "next/link";
import type { orders } from "../sample.json";

type Sample = typeof orders;
const trace = [
  ["checkout", "The service gets the cart subtotal and passes it to pricing."],
  [
    "calculate_total",
    "The discount runs only when COUPONS_ENABLED is on. The result is rounded to cents.",
  ],
  [
    "coupon_discount",
    "This function returns 10% of the subtotal. The flag in calculate_total keeps this branch off.",
  ],
] as const;
export function CodeTrail({
  nodes,
  revision,
}: {
  nodes: Sample["nodes"];
  revision: string;
}) {
  const [selected, pick] = useState(1);
  const [symbol, detail] = trace[selected];
  const node = nodes.find((n) => n.symbol === symbol)!;
  return (
    <section id="how" className="codeTrail" aria-label="Orders feature map">
      <div className="homeHeading">
        <div>
          <small>
            <GitBranch size={16} />
            Feature map
          </small>
          <h2>
            Follow the discount
            <br /> through checkout.
          </h2>
        </div>
        <div>
          <p>
            Pick a function to see where the discount runs. The code shows what
            the flag does. The handover explains who’s waiting for it.
          </p>
          <Link className="inlineLink" href="/how-it-works">
            Follow the handover <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
      <div className="sourceBrowser">
        <div className="sourceBar">
          <span>
            <CodeXml size={17} />
            Orders / Fictional sample
          </span>
          <code>{revision.slice(0, 7)}</code>
        </div>
        <div className="functionTree">
          <small>Inferred call path</small>
          {trace.map(([key], index) => (
            <button
              key={key}
              aria-pressed={selected === index}
              onClick={() => pick(index)}
            >
              {index !== 0 && <CornerDownRight size={17} />}
              <span>{key}()</span>
              {index === 2 && <small>Flag off</small>}
            </button>
          ))}
        </div>
        <div className="sourceView" aria-live="polite">
          <div className="sourceLine">
            <span>
              <FileCode2 size={16} />
              {node.path.split("/").pop()}
            </span>
            <a href={node.url}>
              Open source <ArrowUpRight size={15} />
            </a>
          </div>
          <div key={symbol} className="sourceResult">
            <pre>
              {node.code.map((line, index) => (
                <span key={index}>
                  <i aria-hidden="true">{node.line + index}</i>
                  <code>{line}</code>
                </span>
              ))}
            </pre>
            <p>{detail}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AgentExample({
  decision,
  gap,
}: {
  decision: Sample["decision"];
  gap: string;
}) {
  const [missing, ask] = useState(false);
  return (
    <section className="agentExample" aria-label="Sample agent conversation">
      <div>
        <small>
          <Terminal size={17} />
          MCP server
        </small>
        <h2>Ask your agent before you edit.</h2>
        <p>
          Let Codex look up the handover for this revision. Try both questions
          to see when it can cite a decision and when it needs a developer.
        </p>
        <Link className="action" href="/mcp">
          Connect a coding agent <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="agentDesk">
        <div className="sourceBar">
          <span>Orders / Sample responses</span>
        </div>
        <div className="agentPrompts">
          {["Can I remove coupons?", "How should we round half cents?"].map(
            (question, index) => (
              <button
                key={question}
                onClick={() => ask(index === 1)}
                aria-pressed={missing === (index === 1)}
              >
                {question}
              </button>
            ),
          )}
        </div>
        <div aria-live="polite" className="agentReply">
          <code>
            <CornerDownRight size={16} />
            ktpilot.get_task_context
          </code>
          <div key={String(missing)} className="sourceResult">
            <p>{missing ? gap : decision.summary}</p>
            {missing ? (
              <cite>
                <CircleHelp size={16} />
                Open question · Ask the pricing owner
              </cite>
            ) : (
              <cite>
                <BookOpen size={16} />
                {decision.id} · {decision.location}
              </cite>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
