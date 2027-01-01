import Link from "next/link";
import { PublicMenu, PageLabel } from "./public-menu";
import { ClerkProvider } from "@clerk/nextjs";
import type { ReactElement } from "react";
import { AccountLinks, SiteSession } from "./account-links";
import { Brand, SkipLink } from "./brand";
import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/geist-mono";
import "./site.css";
import "./footer.css";
import { ArrowUp } from "lucide-react";

export function Navigation({ current }: { current?: string } = {}) {
  return (
    <header id="top" className="publicHeader" tabIndex={-1}>
      <nav aria-label="Main">
        <SkipLink />
        <Brand homeLink={Link} className="wordmark" />
        <PublicMenu>
          <div className="pages">
            {[
              ["product", "Product"],
              ["how-it-works", "How it works"],
              ["mcp", "MCP server"],
              ["security", "Security"],
            ].map(([slug, title]) => (
              <Link
                key={slug}
                href={"/" + slug}
                aria-current={slug === current ? "page" : undefined}
              >
                <PageLabel>{title}</PageLabel>
              </Link>
            ))}
          </div>
          <AccountLinks />
        </PublicMenu>
      </nav>
    </header>
  );
}

export function withSiteAccount(children: ReactElement) {
  if (
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    !process.env.CLERK_SECRET_KEY
  )
    return children;
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
    >
      <SiteSession>{children}</SiteSession>
    </ClerkProvider>
  );
}

const footerGroups = [
  [
    "Product",
    [
      ["Product overview", "/product"],
      ["Handover walkthrough", "/how-it-works"],
      ["Security and access", "/security"],
    ],
  ],
  [
    "Explore",
    [
      ["Interactive demo", "/walkthrough"],
      ["Sample workspace", "/demo"],
      ["FAQs", "/#faq"],
    ],
  ],
  [
    "Developers",
    [
      ["MCP setup guide", "/mcp"],
      ["Open projects", "/projects"],
    ],
  ],
] as const;

export function SiteFooter() {
  return (
    <footer className="siteEnd">
      <div className="footerLinks">
        <div>
          <Brand homeLink={Link} className="wordmark" />
          <p>Project knowledge for developers and their coding agents.</p>
        </div>
        {footerGroups.map(([title, links]) => (
          <div key={title}>
            <h2>{title}</h2>
            {links.map(([label, href]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <svg className="footerType" viewBox="0 0 1200 310" aria-hidden="true">
        <defs>
          <pattern id="ink" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="2.4" fill="#ff691c" />
          </pattern>
        </defs>
        <text
          x="-15"
          y="286"
          fill="url(#ink)"
          textLength="1230"
          lengthAdjust="spacingAndGlyphs"
        >
          KTPilot
        </text>
      </svg>
      <div className="footerBase">
        <small>© {new Date().getFullYear()} KTPilot</small>
        <a href="#top">
          Back to top <ArrowUp size={16} aria-hidden />
        </a>
      </div>
    </footer>
  );
}
