import { ScrollScene, Still } from "./knowledge-scene";
import "./knowledge-scene.css";
import Link from "next/link";
import { ArrowUpRight, FileCode2, Check, Network } from "lucide-react";
import { orders } from "../sample.json";

export function DemoFilm({
  recorded,
  captions,
}: {
  recorded: boolean;
  captions: boolean;
}) {
  return (
    <section id="product" className="filmStage" aria-label="Product demo">
      {recorded ? (
        <video
          aria-label="KTPilot product demo"
          controls
          playsInline
          preload="metadata"
          src="/ktpilot-demo.mp4"
        >
          {captions && (
            <track
              kind="captions"
              srcLang="en"
              label="English"
              src="/ktpilot-demo.vtt"
              default
            />
          )}
        </video>
      ) : (
        <div className="filmCover">
          <div className="coverCopy">
            <small>Product demo</small>
            <h2>
              See a handover
              <br /> from both sides.
            </h2>
            <p>
              Step into a project, trace a feature and see the decision its
              developer left behind.
            </p>
            <Link className="action" href="/walkthrough">
              Open walkthrough <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="coverProduct" aria-hidden="true">
            <div className="coverToolbar">
              <Network size={17} />
              Orders <span>Feature map</span>
            </div>
            <div className="coverCanvas">
              <div className="coverFile">
                <FileCode2 size={21} />
                <div>
                  Checkout<code>pricing.py</code>
                </div>
              </div>
              <div className="coverDecision">
                <small>
                  <Check size={15} /> Approved handover
                </small>
                <strong>Keep coupons disabled</strong>
                <span>Client payment is pending.</span>
                <code>
                  {orders.decision.id} · {orders.revision.slice(0, 7)}
                </code>
              </div>
            </div>
          </div>
        </div>
      )}
      {recorded && (
        <Link className="quiet" href="/walkthrough">
          Open walkthrough <ArrowUpRight size={16} />
        </Link>
      )}
    </section>
  );
}

export function HandoverStory() {
  return (
    <>
      <ScrollScene />
      <section className="handoverGap" aria-label="The problem">
        <div data-handover-step="known">
          <small>The problem</small>
          <h2>
            The developer leaves. <em>The code stays.</em>
          </h2>
          <p>
            Someone switched off coupons at checkout. The commit shows the
            change. The only comment says “Disable coupons.”
          </p>
          <blockquote>Was it a temporary fix or a client request?</blockquote>
        </div>
        <div data-handover-step="lost">
          <small>First day on the project</small>
          <h2>
            A new developer <em>opens the repo.</em>
          </h2>
          <p>
            To understand the codebase, they ask Codex to walk them through
            checkout. In <code>pricing.py</code>, they spot a switch that skips
            every coupon.
          </p>
          <blockquote>“Can I turn coupons back on?”</blockquote>
          <p>
            They check the comments and commit history. Neither explains why the
            team turned them off.
          </p>
          <Still />
        </div>
      </section>
      <section className="handoverPath" aria-label="The solution">
        <div data-handover-step="captured">
          <small>During handover with KTPilot</small>
          <h2>
            The code points to <em>the right question.</em>
          </h2>
          <p>
            The outgoing developer connects their Git repository through GitHub.
            KTPilot builds a feature map, traces checkout to{" "}
            <code>pricing.py</code> and asks the developer directly.
          </p>
          <blockquote>“Do coupons need to stay disabled? Why?”</blockquote>
          <p>
            The developer explains that the client’s payment is still pending. A
            reviewer checks the answer against the project documents before
            publishing it.
          </p>
        </div>
        <div data-handover-step="published">
          <small>Codex with KTPilot MCP</small>
          <h2>
            Same question. <em>Now there’s a source.</em>
          </h2>
          <p>
            Ask Codex again. Through MCP, it can read the approved answer and
            point you to the handover for this revision.
          </p>
          <blockquote>{orders.decision.summary}</blockquote>
          <cite>
            {orders.decision.id} · {orders.decision.location}
          </cite>
          <Still published />
          <div className="actions">
            <Link className="quiet" href="/how-it-works">
              See how it works <ArrowUpRight size={16} />
            </Link>
            <Link className="quiet" href="/mcp">
              Connect your agent <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
