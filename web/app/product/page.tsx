import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Navigation, SiteFooter, withSiteAccount } from "../site";
import { AccountLinks } from "../account-links";
import { Circuit } from "./circuit";
import { Tour } from "./tour";
import "./product.css";

export const metadata = {
  title: "Product · KTPilot",
  description:
    "Explore code dependencies, inspect the evidence behind an engineering decision and see what a coding agent can learn through KTPilot.",
};

export default function Product() {
  return withSiteAccount(
    <div className="site productPage">
      <div className="frame">
        <Navigation current="product" />
        <main id="content" tabIndex={-1}>
          <section className="productHero">
            <div>
              <small className="toolLabel">Product</small>
              <h1>
                Your codebase, <span>in context.</span>
              </h1>
              <p>
                KTPilot connects code to the engineering decisions behind it.
                Developers and AI coding agents can trace a change back to the
                people and evidence that explain it.
              </p>
              <div className="actions">
                <a className="action signal" href="#guide">
                  Explore the product <ArrowDown aria-hidden size={17} />
                </a>
                <AccountLinks variant="hero" />
              </div>
            </div>
            <Circuit />
          </section>
          <Tour />
          <section className="productFinish">
            <h2>Bring your own codebase.</h2>
            <div className="actions">
              <AccountLinks variant="footer" />
              <Link href="/how-it-works" className="quiet">
                See how it works <ArrowUpRight size={17} aria-hidden />
              </Link>
            </div>
          </section>
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
