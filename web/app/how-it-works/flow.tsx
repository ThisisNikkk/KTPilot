"use client";
import { BookOpen, Terminal } from "lucide-react";
import { usePlayOnce } from "../use-play-once";
import { useState, type ReactNode } from "react";

export function Flow({ children }: { children: ReactNode }) {
  const ref = usePlayOnce(".flowDrawing");
  return (
    <div className="flowGuide" id="guide" ref={ref}>
      {children}
    </div>
  );
}

export function Reader({
  summary,
  source,
  decisionId,
  revision,
}: {
  summary: string;
  source: string;
  decisionId: string;
  revision: string;
}) {
  const [agent, setAgent] = useState(false);
  return (
    <section
      className="flowReader"
      role="group"
      aria-label="Fictional Orders preview"
    >
      <div>
        <small>Fictional Orders preview</small>
        <h2>Can I turn coupons back on?</h2>
        <div className="readerChoice">
          <button
            type="button"
            aria-pressed={!agent}
            onClick={() => setAgent(false)}
          >
            <BookOpen size={18} aria-hidden />
            Developer
          </button>
          <button
            type="button"
            aria-pressed={agent}
            onClick={() => setAgent(true)}
          >
            <Terminal size={18} aria-hidden />
            AI agent
          </button>
        </div>
      </div>
      <div className="readerResult" aria-live="polite" aria-atomic="true">
        <div
          key={String(agent)}
          className={agent ? "agentResult" : "humanResult"}
        >
          <code>
            {agent ? "MCP / get_task_context" : "Handover / Checkout"}
          </code>
          <strong>{agent ? "Keep the flag off." : "Coupon policy"}</strong>
          <p>{summary}</p>
          <cite>
            {decisionId} · {source}
          </cite>
          <cite>pricing.py · {revision}</cite>
        </div>
      </div>
    </section>
  );
}
