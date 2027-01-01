import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Navigation, SiteFooter, withSiteAccount } from "../site";
import { Vault } from "./vault";
import { Access, Grant } from "./examples";
import "./security.css";

export const metadata = {
  title: "Security · KTPilot",
  description:
    "See how KTPilot checks project membership, limits coding agents to published context and handles access changes.",
};

export default function Security() {
  return withSiteAccount(
    <div className="site securityPage">
      <div className="frame">
        <Navigation current="security" />
        <main id="content" tabIndex={-1}>
          <section className="securityHero">
            <div>
              <small className="accessLabel">Security</small>
              <h1>
                Who can read <span>your project?</span>
              </h1>
              <p>
                You choose who joins your project. Give coding agents temporary,
                read-only access to published decisions for one revision.
              </p>
              <div className="actions">
                <a className="action signal" href="#access">
                  Compare access <ArrowDown size={17} aria-hidden />
                </a>
                <a className="quiet" href="#grant">
                  Try the simulator <ArrowUpRight size={17} aria-hidden />
                </a>
              </div>
            </div>
            <Vault />
          </section>
          <Access />
          <Grant />
          <section className="securityNotes">
            <div>
              <small className="accessLabel">Access and evidence</small>
              <h2>What happens to the data?</h2>
            </div>
            <div>
              <details open>
                <summary>What does KTPilot check before a read?</summary>
                <p>
                  Clerk verifies your identity. The server checks membership for
                  the selected private project and keeps service credentials on
                  the server. The private explorer checks the project, revision
                  and approval before showing a decision. If verification fails,
                  it withholds the workspace.
                </p>
              </details>
              <details>
                <summary>What does an agent receive?</summary>
                <p>
                  The MCP server checks the grant against the project and
                  revision. It returns relevant, current published decisions
                  with their sources. Drafts stay private. The agent may retain
                  results it already received, even after you revoke access.
                </p>
              </details>
              <details>
                <summary>Can an open tab still show private notes?</summary>
                <p>
                  Yes. Your browser receives the notes you’re allowed to read. A
                  page that’s already open can keep showing that snapshot after
                  access changes. Refresh to recheck access and approvals. Sign
                  out before leaving a shared device.
                </p>
              </details>
              <details>
                <summary>What data do public demos use?</summary>
                <p>
                  Orders and Reports use bundled fictional code and handover
                  notes. The reference map has its own sample revision.
                  Exploring these demos doesn’t run the sample code or call an
                  AI model.
                </p>
              </details>
            </div>
          </section>
          <section className="securityEnd">
            <h2>Explore without a repository.</h2>
            <Link className="action signal" href="/demo">
              Explore the sample <ArrowUpRight size={17} aria-hidden />
            </Link>
          </section>
        </main>
        <SiteFooter />
      </div>
    </div>,
  );
}
