"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  RotateCcw,
  GitPullRequest,
  MessageSquareText,
} from "lucide-react";
import { Network } from "./network";
import type { orders } from "../sample.json";

type Choice = "accept" | "check" | null;

export function Story({
  navigation,
  pricing,
  decision,
  children,
}: {
  navigation: ReactNode;
  pricing: Pick<(typeof orders.nodes)[number], "line" | "url">;
  decision: typeof orders.decision;
  children: ReactNode;
}) {
  const [choice, setChoice] = useState<Choice>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  function choose(value: Choice) {
    setChoice(value);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "center" });
  }
  return (
    <div className="site" data-restored={!!choice}>
      <div className="frame">
        {navigation}
        <main id="content" tabIndex={-1}>
          <section className="intro">
            <div className="pitch">
              <h1>
                Your code
                <br /> remembers what. <br />
                KTPilot
                <br /> remembers <span>why.</span>
              </h1>
              <p>
                Bring the decisions behind your code into Codex, even after the
                developer who made them moves on.
              </p>
              <div className="actions">
                <a className="action signal" href="#product">
                  Try interactive demo <ArrowDown size={18} />
                </a>
                <Link prefetch={true} className="quiet" href="/sign-up">
                  Get started <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
            <Network restored={!!choice} />
          </section>
          <section id="product" className="pair problem">
            <h2>
              The developer left.
              <br />
              The code stayed.
              <br />
              <span>The context disappeared.</span>
            </h2>
            <div>
              <p>
                You just inherited checkout. Your first ticket is to fix a
                rounding bug and tidy up discounts. There’s a coupon module
                nobody seems to use.
              </p>
              <a className="quiet" href="#ticket">
                Review the suggestion <ArrowDown size={17} />
              </a>
            </div>
          </section>
          <section
            id="ticket"
            aria-label="Orders simulation"
            className="ticket"
          >
            <div className="ticketTitle">
              <code>Orders / pricing.py</code>Fictional simulation · 30 sec
            </div>
            <div className="pair">
              <div>
                <GitPullRequest />
                <h3>AI suggestion</h3>
                <p>
                  Remove the coupon module. The flag is off and checkout skips
                  it.
                </p>
                <code>COUPONS_ENABLED = False</code>
                <div className="trace">
                  <a href={pricing.url}>pricing.py:{pricing.line}</a>
                  <svg
                    role="img"
                    aria-label={
                      choice
                        ? `Code linked to ${decision.id}`
                        : "Handover disconnected"
                    }
                    viewBox="0 0 120 60"
                    fill="none"
                    strokeWidth="2"
                  >
                    <path
                      stroke="currentColor"
                      opacity=".45"
                      strokeDasharray="3 5"
                      d="M0 15H60V45H120"
                    />
                    <path
                      className="bridge"
                      stroke="var(--signal)"
                      pathLength="1"
                      d="M0 15H60V45H120"
                    />
                  </svg>
                  <span>{choice ? decision.id : "Unknown"}</span>
                </div>
              </div>
              <div aria-live="polite">
                <MessageSquareText />
                <h3 tabIndex={-1} ref={heading}>
                  {choice ? "Revised plan" : "Would you accept this change?"}
                </h3>
                {choice ? (
                  <>
                    <p>
                      {choice === "accept"
                        ? "That would delete a feature the client still expects."
                        : "Good call. The flag is off for a reason."}{" "}
                      {decision.summary}
                    </p>
                    <p>
                      Limit the fix to rounding. Ask how to handle half cents
                      before choosing a rule.
                    </p>
                    <blockquote>
                      <p>{decision.quote}</p>
                      <cite>
                        Approved · {decision.id}
                        <br />
                        {decision.location}
                      </cite>
                    </blockquote>
                    <div className="actions">
                      <a className="action" href="/demo">
                        Explore full demo <ArrowUpRight size={17} />
                      </a>
                      <button onClick={() => choose(null)}>
                        <RotateCcw size={16} />
                        Replay demo
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      Try either option to see what the outgoing developer
                      recorded. No code will change.
                    </p>
                    <div className="actions">
                      <button
                        className="action"
                        onClick={() => choose("accept")}
                      >
                        Accept suggestion
                      </button>
                      <button
                        className="action signal"
                        onClick={() => choose("check")}
                      >
                        Check handover
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
          <div className="more">{children}</div>
        </main>
      </div>
    </div>
  );
}
