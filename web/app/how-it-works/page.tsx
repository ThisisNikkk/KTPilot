import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Navigation, SiteFooter, withSiteAccount } from "../site";
import { orders } from "../../sample.json";
import { Layers, Illustration } from "./illustrations";
import { Flow, Reader } from "./flow";
import "./workflow.css";

export const metadata = {
  title: "How it works · KTPilot",
  description:
    "See how KTPilot connects engineering decisions to a Git revision and shares the evidence with developers and AI coding agents.",
};

const pricing = orders.nodes.find((node) => node.symbol === "calculate_total")!;
const decision = orders.decision;
const chapters = [
  {
    id: "connect",
    link: null,
    label: "Connect",
    title: "Start with a snapshot.",
    body: (
      <>
        Connect GitHub and choose a repository and branch. KTPilot pins the
        commit so everyone can trace a decision back to the same version of the
        code.
      </>
    ),
    evidence: (
      <>
        In this fictional Orders project, a new developer wants to know if they
        can turn coupons back on.
      </>
    ),
    description:
      "The Orders repository opens at Git commit " +
      orders.revision.slice(0, 7) +
      ".",
  },
  {
    id: "map",
    label: "Map",
    title: "Follow a feature across files.",
    body: (
      <>
        KTPilot builds a feature map from the code. Follow checkout from the
        page to the API, then into the service that calculates the total.
      </>
    ),
    evidence: (
      <>
        In <code>pricing.py</code>, a flag skips the discount. The code shows
        where it happens. The reason is still missing.
      </>
    ),
    link: (
      <a className="inlineLink" href={pricing.url}>
        View pricing.py:{pricing.line} on GitHub ↗
      </a>
    ),
    description:
      "checkout.html leads to api.py, then service.py. The service calls store.py and pricing.py, where the coupon flag is off.",
  },
  {
    id: "capture",
    label: "Capture",
    title: "Ask about the gap.",
    body: (
      <>
        KTPilot turns the disabled flag into a question for the team. A
        developer can answer directly or use project notes and documents. If
        nobody knows, the question stays open.
      </>
    ),
    evidence: (
      <>
        <blockquote lang="hi-Latn">{decision.quote}</blockquote>
        <cite>{decision.location}</cite>
      </>
    ),
    link: (
      <Link className="inlineLink" href="/projects/interview?sample=orders">
        Try answering a question ↗
      </Link>
    ),
    description:
      "KTPilot asks why coupons are off and whether they can be enabled. The developer’s original answer is kept with its source.",
  },
  {
    id: "review",
    link: null,
    label: "Review",
    title: "Check the reason before sharing it.",
    body: (
      <>
        A reviewer compares the English draft with the developer’s original
        words. Once the project owner approves and publishes it, the answer
        carries its source and revision.
      </>
    ),
    evidence: (
      <>
        <blockquote>{decision.summary}</blockquote>
        <cite>
          {decision.id} · Approved for {orders.revision.slice(0, 7)}
        </cite>
      </>
    ),
    description:
      "The original and draft are checked for the payment hold and the instruction to keep coupons disabled. Decision " +
      decision.id +
      " is approved.",
  },
  {
    id: "retrieve",
    label: "Retrieve",
    title: "One decision. Two ways to find it.",
    body: (
      <>
        A developer opens the handover. An authorized coding agent calls{" "}
        <code>get_task_context</code> through the read-only MCP server. Both can
        check the same published answer and its source.
      </>
    ),
    evidence: (
      <>
        For this revision, keep coupons disabled. The answer says nothing about
        rounding, so that question stays open.
      </>
    ),
    link: (
      <Link className="inlineLink" href="/mcp">
        Connect your agent ↗
      </Link>
    ),
    description:
      "The same approved decision reaches a developer in the handover and an AI coding agent through MCP.",
  },
] as const;

export default function Workflow() {
  return withSiteAccount(
    <div className="site workflow">
      <div className="frame">
        <Navigation current="how-it-works" />
        <main id="content" tabIndex={-1}>
          <section className="flowOpening">
            <div>
              <small>How it works</small>
              <h1>
                How a decision stays with <span>your code.</span>
              </h1>
              <p>
                KTPilot connects engineering decisions to the files they
                explain, so developers and AI coding agents can check the reason
                before making a change.
              </p>
              <a className="action signal" href="#guide">
                Follow a decision <ArrowDown size={18} aria-hidden />
              </a>
            </div>
            <Layers />
          </section>
          <Flow>
            <ol className="chapterIndex" aria-label="Jump to a step">
              {chapters.map(({ id, label }, i) => (
                <li key={id}>
                  <a href={"#" + id}>
                    <span>0{i + 1}</span>
                    {label}
                  </a>
                </li>
              ))}
            </ol>
            {chapters.map(
              ({ id, label, title, body, evidence, description, link }, i) => (
                <section
                  data-flow-step={id}
                  id={id}
                  key={id}
                  aria-labelledby={id + "-title"}
                >
                  <div className="flowCopy">
                    <small>
                      0{i + 1} / {label}
                    </small>
                    <h2 id={id + "-title"}>{title}</h2>
                    <p>{body}</p>
                    <div className="flowEvidence">{evidence}</div>
                    {link}
                  </div>
                  <Illustration stage={id} description={description} />
                </section>
              ),
            )}
          </Flow>
          <Reader
            summary={decision.summary}
            source={decision.location}
            decisionId={decision.id}
            revision={orders.revision.slice(0, 7)}
          />
          <section className="flowEnd">
            <h2>Ready to review a change?</h2>
            <Link className="action signal" href="/walkthrough#ticket">
              Try the Orders walkthrough <ArrowUpRight size={18} aria-hidden />
            </Link>
          </section>
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
