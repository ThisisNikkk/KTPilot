"use client";
import { useState, type ReactNode } from "react";
import { usePlayOnce } from "../use-play-once";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  FileCode2,
  GitCommitHorizontal,
  Network,
  Terminal,
  MessagesSquare,
} from "lucide-react";
import { orders } from "../../sample.json";

const revision = orders.revision.slice(0, 7);
const { decision } = orders;
const files = [
  "/checkout/total",
  "quote_total",
  "checkout",
  "cart_subtotal",
  "calculate_total",
].map((symbol) => {
  const node = orders.nodes.find((n) => n.symbol === symbol)!;
  return { ...node, file: node.path.split("/").pop()! };
});

function Jump({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="toolJump" href={href}>
      {children}
      <ArrowUpRight size={17} aria-hidden />
    </Link>
  );
}

export function Tour() {
  const ref = usePlayOnce(
    ".impactTree, .fileInspector, .decisionPaper, .sampleConsole",
  );
  return (
    <div id="guide" className="productTour" ref={ref}>
      <FileMap />
      <Decision />
      <Agent />
    </div>
  );
}

function FileMap() {
  const [active, pick] = useState(4);
  const node = files[active];
  const dependencies = [...node.impact.direct, ...node.impact.indirect].map(
    (item) => item.split("#")[0],
  );
  return (
    <section className="productMap" aria-label="Feature map">
      <div className="productMapIntro">
        <div>
          <small className="toolLabel">Feature map</small>
          <h2>What else could this change affect?</h2>
        </div>
        <div>
          <p>
            Select a file in the checkout flow. KTPilot highlights the files
            that may depend on it, so you can decide what to inspect and test.
          </p>
          <Jump href="/demo">Open the sample workspace</Jump>
        </div>
      </div>
      <div className="productWindow">
        <div className="productBar">
          <span>
            <Network size={18} />
            Orders · Fictional sample
          </span>
          <code>
            <GitCommitHorizontal size={18} />
            {revision}
          </code>
        </div>
        <div className="impactCanvas">
          <div className="impactTree">
            <svg
              className="impactLinks"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
            >
              {[
                "M50 12.5V37.5",
                "M50 37.5V62.5",
                "M50 62.5V71Q50 75 46 75H29Q25 75 25 79V87.5",
                "M50 62.5V71Q50 75 54 75H71Q75 75 75 79V87.5",
              ].map((d, i) => (
                <g key={d}>
                  <path d={d} />
                  {(active === i + 1 ||
                    dependencies.includes(files[i + 1].file)) && (
                    <path
                      key={active}
                      className="impactTrace"
                      style={{
                        animationDelay:
                          (dependencies.length - 1 - Math.min(i, 2)) * 145 +
                          "ms",
                      }}
                      pathLength="1"
                      d={d}
                    />
                  )}
                </g>
              ))}
            </svg>
            {files.map((f, i) => (
              <button
                key={f.file}
                aria-pressed={i === active}
                data-dependent={dependencies.includes(f.file)}
                onClick={() => pick(i)}
              >
                <FileCode2 size={17} aria-hidden />
                {f.file}
              </button>
            ))}
          </div>
        </div>
        <div className="fileInspector" aria-live="polite">
          <div key={active} className="toolReveal">
            <code>
              {node.file}:{node.line}
            </code>
            <h3>{node.symbol}</h3>
            <pre>{node.code[0].trim()}</pre>
            <strong>Potential impact</strong>
            {dependencies.length ? (
              <p>
                {node.impact.direct[0].split("#")[0]} depends on this file
                directly.
                {node.impact.indirect.length > 0 &&
                  " Other files in the highlighted path may be affected indirectly."}
              </p>
            ) : (
              <p>No other files in this sample depend on the checkout page.</p>
            )}
            <a className="toolJump" href={node.url}>
              Open source <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Choices({
  options,
  second,
  choose,
}: {
  options: [string, string];
  second: boolean;
  choose: (value: boolean) => void;
}) {
  return (
    <div className="toolChoices">
      {options.map((label, i) => (
        <button
          key={label}
          aria-pressed={second === (i === 1)}
          onClick={() => choose(i === 1)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Decision() {
  const [approved, setApproved] = useState(false);
  return (
    <section className="productRecord" aria-label="Decision record">
      <div className="toolCopy">
        <small className="toolLabel">Questions and handover</small>
        <h2>Keep the reason with the rule.</h2>
        <p>
          A flag tells you that coupons are off. KTPilot asks why. Compare the
          developer’s original words with the decision the team reviewed and
          published.
        </p>
        <div className="toolLinks">
          <Jump href="/projects/interview?sample=orders">
            Answer a sample question
          </Jump>
          <Jump href="/projects/knowledge?sample=orders">
            Explore published decisions
          </Jump>
        </div>
      </div>
      <div className="recordDesk">
        <Choices
          second={approved}
          choose={setApproved}
          options={["Original answer", "Approved decision"]}
        />
        <div className="decisionPaper" aria-live="polite">
          <div className="paperHead">
            <span>
              {approved ? <BookOpen size={19} /> : <MessagesSquare size={19} />}
              Orders / Q3
            </span>
            <span>{approved ? decision.id : "Hinglish"}</span>
          </div>
          <h3>Why are coupons disabled?</h3>
          <div key={String(approved)} className="toolReveal">
            <blockquote lang={approved ? "en" : "hi-Latn"}>
              {approved ? decision.summary : decision.quote}
            </blockquote>
            {approved && (
              <strong>
                <Check size={17} />
                Approved for {revision}
              </strong>
            )}
          </div>
          <cite>{decision.location}</cite>
        </div>
      </div>
    </section>
  );
}

function Agent() {
  const [connected, setConnected] = useState(false);
  return (
    <section className="productAgent" aria-label="Coding agent comparison">
      <div className="toolCopy">
        <small className="toolLabel">Coding agents</small>
        <h2>Give your agent the same answer.</h2>
        <p>
          Grant your agent read-only access through MCP. It can check a
          published decision for the revision you’re editing and show you the
          source.
        </p>
        <Jump href="/mcp">Set up MCP</Jump>
      </div>
      <div className="agentCompare">
        <Choices
          second={connected}
          choose={setConnected}
          options={["Without KTPilot", "With KTPilot"]}
        />
        <div className="sampleConsole">
          <div className="consoleHeader">
            <Terminal size={18} />
            Orders / Simulated reply
          </div>
          <h3>Can I remove the coupon code?</h3>
          <div aria-live="polite">
            <div key={String(connected)} className="toolReveal">
              <code>{connected ? "get_task_context" : "Repository only"}</code>
              <p>
                {connected
                  ? decision.summary
                  : "Checkout skips the coupon code. I can’t tell from the flag alone whether it’s safe to remove."}
              </p>
              <cite>
                {connected
                  ? decision.id + " · " + decision.location
                  : "pricing.py · " + revision}
              </cite>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
