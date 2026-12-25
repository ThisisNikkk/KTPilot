import { ArrowUpRight } from "lucide-react";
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
      <a href="/sign-in">Sign in</a>
      <a className="action" href="/sign-up">
        Get started <ArrowUpRight size={18} />
      </a>
    </nav>
  );
}
