import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { AccountLinks } from "./account-links";
import "./closing.css";

const questions = [
  [
    "Can I use KTPilot if the developer has already left?",
    "Yes. Start with a GitHub repository and any notes or documents the team kept. The feature map shows how the files connect. Your team can use the questions it raises to record what they know and flag what still needs an answer.",
  ],
  [
    "What if nobody wrote down why a change was made?",
    "The code can show that coupons are off. It can’t tell you who asked for that change. Leave the question open until someone can confirm the reason or point to a source.",
  ],
  [
    "How does KTPilot decide what to ask?",
    "KTPilot maps files and their dependencies at a specific Git revision. It uses that map and the context you provide to suggest questions about features, constraints and decisions that matter to the next developer.",
  ],
  [
    "Do we need to record a handover call?",
    "No. You can add written notes, attach PDF, Markdown or text files, and answer questions directly. A reviewer can check each answer against its source before publishing it.",
  ],
  [
    "Who can read a private handover?",
    "A project owner approves membership. Signing in alone doesn’t give someone access to private project notes. Owners can also grant a coding agent read-only access to published context.",
  ],
  [
    "How do I connect Codex or another coding agent?",
    <>
      As the project owner, open the feature map and select Connect MCP. Follow
      the{" "}
      <Link className="inlineLink" href="/mcp">
        setup guide
      </Link>{" "}
      for Codex or an HTTP MCP client that supports bearer tokens. The agent can
      request published decisions and their sources for the selected revision.
      Drafts stay private.
    </>,
  ],
  [
    "What happens when the code changes?",
    "Each answer belongs to a specific revision. Compare that revision with the one you’re working on and verify that the decision still applies before using it in a change.",
  ],
  [
    "Can I try it without connecting GitHub?",
    "Yes. The Orders sample lets you explore a fictional checkout, answer a handover question and see what the next developer receives. You don’t need an account or an API key.",
  ],
] as const;

export function Closing() {
  return (
    <>
      <section id="faq" className="homeFaq" aria-labelledby="faq-title">
        <h2 id="faq-title">Frequently asked questions</h2>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question} name="homepage-faq">
              <summary>
                {question}
                <Plus size={22} aria-hidden />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="sendOff" aria-labelledby="start-title">
        <div>
          <h2 id="start-title">Give your next developer a head start.</h2>
          <div className="actions">
            <AccountLinks variant="footer" />
            <Link
              className="action sampleAction"
              href="/projects/interview?sample=orders"
            >
              Try the Orders questions <ArrowUpRight size={17} aria-hidden />
            </Link>
          </div>
          <p>The sample works without an account or API key.</p>
        </div>
        <svg viewBox="0 0 540 370" aria-hidden="true" className="flight">
          <path
            d="M-12 335C85 349 179 284 155 227C132 170 37 255 139 284C192 299 255 273 322 208"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeDasharray="6 10"
            strokeLinecap="round"
          />
          <g className="paperPlane">
            <path d="M158 119L514 24L289 184Z" fill="#fff" />
            <path d="M289 184L514 24L306 266Z" fill="#a63600" />
            <path d="M306 266L329 192L514 24Z" fill="#181818" />
            <path d="M329 192L514 24L382 316Z" fill="#ffdfc6" />
            <path d="M329 192L514 24L366 234Z" fill="#fff3e8" />
          </g>
        </svg>
      </section>
    </>
  );
}
