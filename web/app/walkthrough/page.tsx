import { CodeTrail, AgentExample } from "../home-examples";
import { ArrowUpRight } from "lucide-react";
import "../home.css";
import Link from "next/link";
import { AccountLinks } from "../account-links";
import { Navigation, SiteFooter, withSiteAccount } from "../site";
import { Story } from "../story";
import { orders } from "../../sample.json";

export const metadata = {
  title: "Orders walkthrough · KTPilot",
  description: "Bring approved handover decisions into your next code change.",
};

export default function Walkthrough() {
  const pricing = orders.nodes.find((n) => n.symbol === "calculate_total")!;
  const story = (
    <Story
      decision={orders.decision}
      pricing={pricing}
      navigation={<Navigation />}
      footer={<SiteFooter />}
    >
      <CodeTrail nodes={orders.nodes} revision={orders.revision} />
      <AgentExample decision={orders.decision} gap={orders.gaps[0]} />
      <section className="homeFinish">
        <h2>What would the next developer ask you?</h2>
        <div className="actions">
          <AccountLinks variant="footer" />
          <Link className="quiet" href="/projects/interview?sample=orders">
            Try the Orders questions <ArrowUpRight size={17} />
          </Link>
        </div>
        <p>The fictional Orders sample works without an account or API key.</p>
      </section>
    </Story>
  );

  return withSiteAccount(story);
}
