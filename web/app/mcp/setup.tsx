"use client";
import { useState } from "react";
import { Check, Copy, ArrowUpRight, FileCode2, Globe } from "lucide-react";
import Link from "next/link";
const url = "https://ktpilot.vercel.app/projects/map/context";
const config =
  '[mcp_servers.ktpilot]\nurl = "' +
  url +
  '"\nbearer_token_env_var = "KTPILOT_TOKEN"';
export function Setup() {
  const [codex, choose] = useState(false);
  return (
    <section className="mcpGuide" id="guide" aria-labelledby="setupTitle">
      <div className="setupIntro">
        <small className="mcpLabel">Setup guide</small>
        <h2 id="setupTitle">Connect your agent.</h2>
        <p>
          Use Codex or a remote HTTP MCP client that can store a bearer token
          privately.
        </p>
        <Link className="action signal" href="/projects">
          Open My Projects <ArrowUpRight size={17} aria-hidden />
        </Link>
      </div>
      <div className="setupSteps">
        <section>
          <h3>Choose a revision</h3>
          <p>
            Sign in as the project owner. In My Projects, open the feature map
            for the revision you want to share. Select{" "}
            <strong>Connect MCP</strong> in the header.
          </p>
          <p>
            Publish a reviewed answer first so your agent has a decision to
            retrieve. Drafts stay private.
          </p>
        </section>
        <section>
          <h3>Add the server</h3>
          <div
            className="clientChoice"
            role="group"
            aria-label="Choose your MCP client"
          >
            <button aria-pressed={!codex} onClick={() => choose(false)}>
              <Globe size={17} aria-hidden />
              HTTP client
            </button>
            <button aria-pressed={codex} onClick={() => choose(true)}>
              <FileCode2 size={17} aria-hidden />
              Codex
            </button>
          </div>
          {codex ? (
            <p>
              Add this block to <code>~/.codex/config.toml</code>. See the{" "}
              <a
                className="inlineLink"
                href="https://developers.openai.com/codex/mcp/"
              >
                Codex MCP guide ↗
              </a>{" "}
              for the settings.
            </p>
          ) : (
            <p>
              In your agent’s MCP settings, add a remote HTTP server named{" "}
              <code>ktpilot</code>. Use this server URL.
            </p>
          )}
          <Snippet
            key={String(codex)}
            value={codex ? config : url}
            label={codex ? "Copy configuration" : "Copy server URL"}
          />
        </section>
        <section>
          <h3>Grant read-only access</h3>
          <p>
            In Connect MCP, choose <strong>Create 30-minute grant</strong>, then{" "}
            <strong>Copy bearer token once</strong>. A new grant replaces the
            previous one for this project.
          </p>
          {codex ? (
            <p>
              Set <code>KTPILOT_TOKEN</code> in the environment that launches
              Codex. Restart Codex from that environment. Keep the token out of
              the TOML file.
            </p>
          ) : (
            <p>
              Save the token in your client’s private bearer token field. For
              clients that use headers, set <code>Authorization</code> to{" "}
              <code>Bearer &lt;token&gt;</code>, replacing the placeholder
              locally.
            </p>
          )}
          <aside>
            Anyone with the token can read published context for that revision
            until access ends. Keep it out of chat, screenshots and committed
            files.
          </aside>
        </section>
        <section>
          <h3>Check the answer</h3>
          <p>
            Choose <strong>Copy agent prompt</strong> in Connect MCP. Paste it
            into your agent. It includes the project ID and full revision for{" "}
            <code>get_task_context</code>. Replace the task with your own
            question.
          </p>
          <blockquote>
            Before I change checkout, find the decision about coupons. Cite the
            source and tell me what remains unanswered.
          </blockquote>
          <p>
            Check that the returned revision and sources match your task. Review
            stale or conflicting evidence before relying on it.
          </p>
        </section>
        <section>
          <h3>End the session</h3>
          <p>
            Choose <strong>Revoke access</strong> in Connect MCP or let the
            grant expire after 30 minutes. Remove the token from your agent when
            you finish.
          </p>
        </section>
      </div>
    </section>
  );
}
function Snippet({ value, label }: { value: string; label: string }) {
  const [status, set] = useState("");
  return (
    <div className="serverSnippet">
      <pre>{value}</pre>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set("Copied");
          } catch {
            set("Select the text above and copy it manually.");
          }
        }}
      >
        {status === "Copied" ? <Check size={16} /> : <Copy size={16} />}
        {label}
      </button>
      <span role="status">{status}</span>
    </div>
  );
}
