"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  FileCode2,
  GitCommitHorizontal,
  Globe,
  KeyRound,
  LockKeyhole,
  RotateCcw,
  ShieldCheck,
  Terminal,
  UserRound,
} from "lucide-react";
import { usePlayOnce } from "../use-play-once";

const accessPaths = [
  {
    role: "Visitor",
    Icon: Globe,
    gate: "Public demo",
    Gate: FileCode2,
    resource: "Fictional samples",
    detail:
      "Anyone can explore Orders and Reports. The sample workspace uses fictional code and decisions. It gives visitors no access to private projects.",
  },
  {
    role: "Project member",
    Icon: UserRound,
    gate: "Owner approval",
    Gate: ShieldCheck,
    resource: "Private project",
    detail:
      "Signing in verifies your identity. The project owner must approve your membership before you can read private notes for that project.",
  },
  {
    role: "Coding agent",
    Icon: Terminal,
    gate: "Valid MCP grant",
    Gate: KeyRound,
    resource: "Published decisions",
    detail:
      "The agent can request published context for one project and one revision with a valid grant. It can’t edit the project or publish answers through this tool.",
  },
] as const;

export function Access() {
  const [index, pick] = useState(0);
  const { role, Icon, gate, Gate, resource, detail } = accessPaths[index];
  const ref = usePlayOnce(".accessDiagram");
  return (
    <section
      className="accessCompare"
      id="access"
      aria-label="Access comparison"
    >
      <div>
        <small className="accessLabel">Access by role</small>
        <h2>Who can see what?</h2>
        <p>
          Choose who’s asking to see what they can read and what KTPilot checks
          first.
        </p>
        <div className="rolePicker">
          {accessPaths.map(({ role, Icon }, i) => (
            <button
              key={role}
              aria-pressed={index === i}
              onClick={() => pick(i)}
            >
              <Icon size={20} aria-hidden />
              {role}
              <ArrowRight aria-hidden size={20} />
            </button>
          ))}
        </div>
      </div>
      <div ref={ref}>
        <div className="accessDiagram">
          <div key={role} className="permissionPath" aria-hidden>
            <div className="actor">
              <Icon size={26} />
              {role}
            </div>
            <div className="accessWire" />
            <div className="gate">
              <Gate size={26} />
              {gate}
            </div>
            <div className="accessWire" />
            <div className="resource">
              <BookOpen size={26} />
              {resource}
            </div>
          </div>
          <div role="status" className="permissionResult">
            <div key={role}>
              <small>{gate}</small>
              <h3>{resource}</h3>
              <p>{detail}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Grant() {
  const [elapsed, setElapsed] = useState(0);
  const [revoked, revoke] = useState(false);
  const remaining = revoked ? 0 : 30 - elapsed;
  const active = remaining > 0;
  const state = active ? "Active" : revoked ? "Revoked" : "Expired";
  return (
    <section className="grantLab" id="grant" aria-label="Grant simulator">
      <div className="grantCopy">
        <small className="accessLabel">MCP access</small>
        <h2>
          One revision.
          <br />
          Up to 30 minutes.
        </h2>
        <p>
          In the feature map, the project owner can create a read-only grant and
          copy its bearer token once. Anyone with the token can use that access
          until it ends.
        </p>
        <p>
          A new grant replaces the previous one for the project. Choose{" "}
          <strong>Revoke access</strong> to stop future reads immediately.
          Earlier responses may remain with the agent.
        </p>
        <Link className="agentSetup" href="/mcp">
          See MCP setup <ArrowUpRight size={17} aria-hidden />
        </Link>
      </div>
      <div className="grantPanel">
        <div className="grantTop">
          <span>
            <Clock3 size={17} aria-hidden />
            Simulation
          </span>
          <span>No token created</span>
        </div>
        <div className="grantReadout" data-active={active}>
          <div className="grantDial" aria-hidden>
            <svg viewBox="0 0 200 200" fill="none">
              <circle
                cx="100"
                cy="100"
                r="91"
                stroke="#383838"
                strokeWidth="6"
              />
              <circle
                className="remainingArc"
                cx="100"
                cy="100"
                r="91"
                stroke="#ff7023"
                strokeWidth="6"
                pathLength="30"
                strokeDasharray="30 30"
                strokeDashoffset={30 - remaining}
                transform="rotate(-90 100 100)"
              />
              {Array.from({ length: 60 }, (_, i) => (
                <path
                  key={i}
                  transform={`rotate(${i * 6} 100 100)`}
                  d={i % 5 ? "M100 20v5" : "M100 20v10"}
                  stroke={i % 5 ? "#696969" : "#ddd"}
                  strokeWidth={i % 5 ? 1 : 2}
                />
              ))}
            </svg>
            <span>
              {String(remaining).padStart(2, "0")}
              <small>min</small>
            </span>
          </div>
          <div role="status">
            <strong>
              {active ? (
                <ShieldCheck aria-hidden />
              ) : (
                <LockKeyhole aria-hidden />
              )}
              {state}
            </strong>
            <p>
              {active
                ? remaining + " minute" + (remaining === 1 ? "" : "s") + " left"
                : "Future reads blocked"}
            </p>
            <code>
              <GitCommitHorizontal size={16} aria-hidden />
              One revision
            </code>
          </div>
        </div>
        <label htmlFor="elapsed">Minutes elapsed</label>
        <input
          type="range"
          min="0"
          max="30"
          step="1"
          id="elapsed"
          value={elapsed}
          disabled={revoked}
          onChange={(e) => setElapsed(e.target.valueAsNumber)}
        />
        <div className="grantTicks" aria-hidden>
          <span>0 min</span>
          <span>15 min</span>
          <span>30 min</span>
        </div>
        <div className="grantActions">
          <button disabled={!active} onClick={() => revoke(true)}>
            Revoke simulated access
          </button>
          <button
            onClick={() => {
              setElapsed(0);
              revoke(false);
            }}
          >
            <RotateCcw size={15} aria-hidden />
            Reset simulation
          </button>
        </div>
      </div>
    </section>
  );
}
