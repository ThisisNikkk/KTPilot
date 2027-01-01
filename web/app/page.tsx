import fs from "node:fs";
import path from "node:path";
import { Network } from "./network";
import { HandoverStory, DemoFilm } from "./handover-story";
import { ArrowUpRight } from "lucide-react";
import "./home.css";
import { Closing } from "./closing";
import Link from "next/link";
import { AccountLinks } from "./account-links";
import { Navigation, SiteFooter, withSiteAccount } from "./site";
export const metadata = {
  title: "KTPilot · Project handovers",
  description: "Bring approved handover decisions into your next code change.",
};

export default function Home() {
  const available = (name: string) =>
    fs.existsSync(path.join(process.cwd(), "public", name));
  return withSiteAccount(
    <div className="site landing">
      <div className="frame">
        <Navigation />
        <main id="content" tabIndex={-1}>
          <section className="intro">
            <div className="pitch">
              <h1>
                Your code
                <br /> remembers what. <br />
                KTPilot
                <br /> remembers <span>why.</span>
              </h1>
              <p>
                Link code to the decisions behind it. Share the handover with
                your team and give coding agents the same answers through the{" "}
                <Link className="mcpMention" href="/mcp">
                  MCP server
                </Link>
                .
              </p>
              <div className="actions">
                <Link className="action signal" href="/walkthrough">
                  Try interactive demo <ArrowUpRight size={18} />
                </Link>
                <AccountLinks variant="hero" />
              </div>
            </div>
            <Network />
          </section>

          <DemoFilm
            recorded={available("ktpilot-demo.mp4")}
            captions={available("ktpilot-demo.vtt")}
          />
          <HandoverStory />
          <Closing />
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
