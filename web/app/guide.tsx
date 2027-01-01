import { ArrowDown, FileCode2, MessagesSquare, GitBranch } from "lucide-react";
import type { ReactNode } from "react";
import { Navigation, SiteFooter, withSiteAccount } from "./site";
import { orders } from "../sample.json";

const paths = {
  product: [
    [GitBranch, "Checkout", "Orders"],
    [FileCode2, "pricing.py", "calculate_total"],
    [MessagesSquare, "Why are coupons off?", "Handover question"],
  ],
} as const;
export function Guide({
  slug,
  label,
  title,
  end,
  intro,
  action,
  children,
}: {
  slug: keyof typeof paths;
  label: string;
  title: string;
  end: string;
  intro: string;
  action: string;
  children: ReactNode;
}) {
  return withSiteAccount(
    <div className="site">
      <div className="frame">
        <Navigation current={slug} />
        <main id="content" tabIndex={-1}>
          <section className="guideHero">
            <div>
              <small>{label}</small>
              <h1>
                {title} <span>{end}</span>
              </h1>
              <p>{intro}</p>
              <a className="action signal" href="#guide">
                {action}
                <ArrowDown size={17} />
              </a>
            </div>
            <figure>
              <figcaption>Orders / Fictional example</figcaption>
              {paths[slug].map(([Icon, name, detail]) => (
                <div key={name}>
                  <Icon size={21} />
                  <strong>{name}</strong>
                  <code>{detail}</code>
                </div>
              ))}
              <blockquote>{orders.decision.summary}</blockquote>
            </figure>
          </section>
          <div className="more guideBody" id="guide">
            {children}
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
export function Step({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="guideStep">
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
