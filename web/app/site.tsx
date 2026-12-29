import { ClerkProvider } from "@clerk/nextjs";
import type { ReactElement } from "react";
import { AccountLinks, SiteSession } from "./account-links";
import { Brand, SkipLink } from "./brand";
import "@fontsource-variable/host-grotesk";
import "@fontsource-variable/geist-mono";
import "./site.css";

export function Navigation() {
  return (
    <nav aria-label="Main">
      <SkipLink />
      <Brand className="wordmark" />
      <div className="pages">
        <a href="/#product">Product</a>
        <a href="/#how">How it works</a>
        <a href="/demo">Demo</a>
        <a href="/security">Security</a>
      </div>
      <AccountLinks />
    </nav>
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
