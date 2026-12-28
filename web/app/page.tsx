import { ClerkProvider } from "@clerk/nextjs";
import Link from "next/link";
import { Navigation } from "./site";
import { Story } from "./story";
import { orders } from "../sample.json";

export const metadata = {
  title: "KTPilot · Project handovers",
  description: "Bring approved handover decisions into your next code change.",
};

export default function Home() {
  const pricing = orders.nodes.find((n) => n.symbol === "calculate_total")!;
  const story = (
    <Story
      decision={orders.decision}
      pricing={pricing}
      navigation={<Navigation />}
    >
      <section id="how" className="pair">
        <h2>How it works</h2>
        <div className="steps">
          {[
            [
              "Connect",
              "Start with a specific revision of the Orders repository. The map follows checkout from the form to the pricing function.",
            ],
            [
              "Discover",
              "KTPilot finds the disabled coupon branch and asks the outgoing developer why it’s off.",
            ],
            [
              "Capture",
              "The developer explains the payment hold in Hinglish. KTPilot keeps the original words alongside an English draft.",
            ],
            [
              "Verify",
              "A developer reviews the draft against the original before approving it. Questions without answers stay open.",
            ],
            [
              "Retrieve",
              "When you work on pricing, Codex can request the approved decision through a read-only MCP tool. You choose what to change.",
            ],
          ].map(([name, detail], i) => (
            <details key={name} name="workflow" open={i === 0}>
              <summary>{name}</summary>
              <p>{detail}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="pair">
        <div>
          <h2>What the code can tell you</h2>
          <p>
            The flag skips the discount. To find out who asked for that and why,
            follow the handover attached to this function.
          </p>
        </div>
        <div className="source">
          <a href={pricing.url}>
            Orders · pricing.py:{pricing.line} · {orders.revision.slice(0, 7)} ↗
          </a>
          <pre>{pricing.code.join("\n")}</pre>
        </div>
      </section>
      <section className="pair">
        <h2>Walk through a handover</h2>
        <div>
          <p>
            Save a fictional dispatch answer, then explore approved pricing
            decisions and try Reverse KT. No account or API key needed.
          </p>
          <a className="action" href="/projects/interview?sample=orders">
            Try the Orders interview
          </a>
        </div>
      </section>
      <section className="pair">
        <h2>Try another handover</h2>
        <div>
          <p>
            Open the sample workspace and switch from Orders to Reports. Can you
            find out why its CSV export has no header row?
          </p>
          <a className="action" href="/demo">
            Explore sandbox
          </a>
        </div>
      </section>
      <section className="pair">
        <h2>Who can read a decision?</h2>
        <div>
          <p>
            The samples are public. Private notes require sign-in and explicit
            project access. Each approved answer keeps its source and reviewer.
          </p>
          <a className="inlineLink" href="/security">
            Read about security
          </a>
        </div>
      </section>
      <section className="pair">
        <h2>Keep the next developer in the loop.</h2>
        <div>
          <Link prefetch={true} className="action signal" href="/sign-up">
            Get started
          </Link>
        </div>
      </section>
    </Story>
  );

  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY ? (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up">
      {story}
    </ClerkProvider>
  ) : (
    story
  );
}
