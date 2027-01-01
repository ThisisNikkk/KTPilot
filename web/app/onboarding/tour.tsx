"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  GitFork,
  MessageSquareText,
  Terminal,
} from "lucide-react";
import Link from "next/link";

const steps = [
  {
    icon: GitFork,
    label: "Code",
    title: "Map a feature",
    detail:
      "Connect a GitHub repository and choose a branch. Follow the feature map to see which files work together and what a change could affect.",
  },
  {
    icon: MessageSquareText,
    label: "Decisions",
    title: "Capture a decision",
    detail:
      "Ask the developer who knows the code why it works this way. Review their answer together and publish it with a link to the source.",
  },
  {
    icon: Terminal,
    label: "Agents",
    title: "Give your agent context",
    detail:
      "Connect a coding agent through MCP so it can read approved decisions before suggesting changes. To begin, open your projects and select New project.",
  },
];

export function Tour() {
  const [step, setStep] = useState(0);
  const current = steps[step - 1];
  return (
    <section className="introTour" aria-label="KTPilot tour">
      <div className="tourRoute" aria-hidden>
        {steps.map(({ icon: Icon, label }, index) => (
          <div
            key={label}
            data-active={step === index + 1}
            data-reached={index < step}
          >
            <Icon size={26} strokeWidth={1.7} />
            {label}
          </div>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="tourCopy" key={step}>
          <small>
            {current ? `Step ${step} of ${steps.length}` : "Quick tour"}
          </small>
          <h2>{current?.title ?? "How KTPilot works"}</h2>
          <p>
            {current?.detail ??
              "See how a decision travels from your codebase to your team and their coding agents in three short steps."}
          </p>
        </div>
      </div>
      <div className="tourActions">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}>
            <ArrowLeft size={18} aria-hidden /> Back
          </button>
        )}
        {step === steps.length ? (
          <Link className="go" href="/projects" ref={(link) => link?.focus()}>
            Go to my projects <ArrowRight size={19} aria-hidden />
          </Link>
        ) : (
          <button
            className="go"
            type="button"
            onClick={() => setStep(step + 1)}
          >
            {step ? "Next" : "Get started"} <ArrowRight size={19} aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}
