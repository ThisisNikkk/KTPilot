import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  LockKeyhole,
  Timer,
  GitCommitHorizontal,
} from "lucide-react";
import { Navigation, SiteFooter, withSiteAccount } from "../site";
import { Setup } from "./setup";
import { Connection } from "./connection";
import { RequestExample } from "./request-example";
import "./mcp.css";

export const metadata = {
  title: "MCP server · KTPilot",
  description:
    "Give coding agents read-only access to published engineering decisions and their sources. Set up Codex or another HTTP MCP client.",
};

export default function MCP() {
  return withSiteAccount(
    <div className="site mcpPage">
      <div className="frame">
        <Navigation current="mcp" />
        <main id="content" tabIndex={-1}>
          <section className="mcpOpening">
            <div>
              <small className="mcpLabel">MCP server</small>
              <h1>
                Let your agent <span>ask why.</span>
              </h1>
              <p>
                Connect your coding agent to KTPilot through the Model Context
                Protocol (MCP). Before it suggests a change, it can check the
                decisions behind the code and cite the source.
              </p>
              <div className="actions">
                <a className="action signal" href="#guide">
                  Set up MCP <ArrowDown size={17} aria-hidden />
                </a>
                <a className="quiet" href="#example">
                  Try a request <ArrowUpRight size={17} aria-hidden />
                </a>
              </div>
            </div>
            <Connection />
          </section>
          <ul className="mcpScope">
            <li>
              <LockKeyhole />
              Read-only access
            </li>
            <li>
              <GitCommitHorizontal />
              One project and revision
            </li>
            <li>
              <Timer />
              30-minute grant
            </li>
          </ul>
          <RequestExample />
          <Setup />
          <section className="mcpTrouble">
            <h2>Connection help</h2>
            <div>
              <details>
                <summary>Access denied?</summary>
                <p>
                  Copy a fresh agent prompt from the feature map. Check the
                  project ID and full revision. If a grant expired or was
                  replaced, create a new one and update the token in your
                  client.
                </p>
              </details>
              <details>
                <summary>No decisions returned?</summary>
                <p>
                  Open Handover and check for published answers that apply to
                  this revision. Drafts stay private. An empty result leaves the
                  question open.
                </p>
              </details>
              <details>
                <summary>What happens when I revoke access?</summary>
                <p>
                  Revoking a grant stops future reads. Your agent may retain
                  earlier results. Remove its saved token and check your
                  client’s retention settings.
                </p>
              </details>
              <Link className="inlineLink" href="/security">
                Review access and security ↗
              </Link>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
