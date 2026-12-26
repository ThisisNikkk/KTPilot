"use client";
import { useState } from "react";
import { ArrowRight, BookOpen, MessagesSquare, Boxes } from "lucide-react";
const paths = [
  {
    id: "transfer",
    name: "Transfer knowledge",
    detail: "Review the questions your successor will need answered.",
    icon: MessagesSquare,
    action: "Review questions",
  },
  {
    id: "receive",
    name: "Receive knowledge",
    detail: "Read approved decisions and trace them back to code.",
    icon: BookOpen,
    action: "Read handover",
  },
  {
    id: "sample",
    name: "Explore a sample project",
    detail: "Try Orders and Reports without an account.",
    icon: Boxes,
    action: "Open sample project",
  },
] as const;

export function Choices() {
  const [current, select] = useState<(typeof paths)[number]>(paths[0]);
  const sample = current.id === "sample";
  return (
    <div className="choices">
      <fieldset>
        <legend>What brings you here?</legend>
        {paths.map((path) => (
          <label key={path.id}>
            <path.icon size={25} strokeWidth={1.65} />
            <span>
              <strong>{path.name}</strong>
              {path.detail}
            </span>
            <input
              type="radio"
              name="intent"
              value={path.id}
              checked={current === path}
              onChange={() => select(path)}
            />
          </label>
        ))}
      </fieldset>
      <div aria-live="polite">
        <a
          className="go"
          href={sample ? "/demo" : "/workspace?intent=" + current.id}
        >
          {current.action}
          <ArrowRight size={19} />
        </a>
        {sample ? (
          <p>Fictional data only. No project access required.</p>
        ) : (
          <p>
            Private projects require membership.{" "}
            <a href={"/demo?intent=" + current.id}>Try with sample data</a>
          </p>
        )}
      </div>
      <p>
        <a href="/projects">Your projects</a>
      </p>
    </div>
  );
}
