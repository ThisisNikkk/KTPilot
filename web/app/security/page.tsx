import { Navigation, withSiteAccount } from "../site";

export const metadata = {
  title: "Security · KTPilot",
  description: "How KTPilot separates samples from authorized project reads.",
};

export default function Security() {
  return withSiteAccount(
    <div className="site">
      <div className="frame">
        <Navigation />
        <main className="privacy" id="content" tabIndex={-1}>
          <h1>Who can see your handover?</h1>
          <section>
            <h2>Public demos</h2>
            <p>
              Anyone can explore Orders and Reports. The code and handover notes
              are fictional. Both demos run from bundled examples. Your choices
              stay in the page and never run code or call an AI model.
            </p>
          </section>
          <section>
            <h2>Private projects</h2>
            <p>
              Clerk verifies your identity. A project owner must approve
              membership before you can read private notes. The server checks
              access for the selected project and keeps API credentials and
              expiring grants out of the browser.
            </p>
          </section>
          <section>
            <h2>Evidence checks</h2>
            <p>
              The private explorer checks the project, revision and approval
              before showing a decision. If verification fails, it withholds the
              workspace. The reference map uses sample code and has its own
              revision.
            </p>
          </section>
          <section>
            <h2>After a page opens</h2>
            <p>
              Authorized notes reach your browser. An open page can still show a
              snapshot after access changes. Refresh to recheck access and see
              the latest approvals. Sign out before leaving a shared device.
            </p>
          </section>
          <a className="action signal" href="/demo">
            Explore the sample
          </a>
        </main>
      </div>
    </div>,
  );
}
