# Hosting KTPilot

[Hosted demo](https://ktpilot.vercel.app) · [Validation record](evidence/2026-12-28-hosting.md)

Use fictional data. The demo uses development Clerk accounts and the shared Groq key. The web application runs on Vercel Hobby with Next.js route handlers in Frankfurt. Supabase stores connected projects, quota reservations, interviews, approvals, publications and encrypted GitHub authorization state. Local drafts stay on the workstation. The separate Python evaluation API and MCP server are outside this deployment.

## Database

For a **new database only**, run [hosted.sql](web/hosted.sql) once inside a transaction as the operator. For an existing database, apply [the draft deletion grant](web/delete-draft.sql) as the operator before deploying project deletion. Only the drafts table gains DELETE permission. Removing the draft breaks the joins used for shared access. Map snapshots, revision checks, interview and review history remain stored. Leave kt_web outside the Data API exposed schemas. Use a separate unprivileged login inheriting kt_web_runtime. The application checks Clerk identities and project scope server-side. The runtime has no update or delete permission on approvals and publications. Never use the database owner URL in Vercel.

Use the [Supabase transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) with TLS, the project CA and prepared statements disabled. Set these production variables in the KTPilot project only.

- KTPILOT_WEB_DATABASE_URL — restricted pooler URI, port 6543, without query options
- KTPILOT_WEB_CA — PEM certificate, with real newlines or literal backslash-n separators
- KTPILOT_GRANT_KEY — random 32-byte key encoded as 64 hex characters. Rotating requires clearing expired or obsolete GitHub grants and reconnecting.
- NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY — matching instance. Move to production Clerk on an approved domain before onboarding real users.
- GROQ_API_KEY — shared server key. One active request and five starts per user per rolling hour across features.
- GITHUB_APP_ORIGIN — https://ktpilot.vercel.app without trailing slash. Configure the [GitHub App](INGESTION.md#github-app-picker) with the corresponding client ID, client secret and slug. Register https://ktpilot.vercel.app/projects/github as an additional callback before using private repositories.

Keep secrets sensitive and server-side. Never import a developer's entire environment. The hosted app requires PostgreSQL. A transaction-scoped advisory lock serializes short database operations, with provider calls outside the lock. This favors consistency at demo scale. Reassess contention and quotas before opening high-volume access. [Supabase Free](https://supabase.com/pricing) can pause inactive projects. Check the site and database before presenting.

## Verify and release

Run [local checks](TESTING.md) plus the web suite in [AGENTS.md](AGENTS.md). With web dependencies installed, run `python -m backend.web_integration --pg-bin <absolute-bin-directory>` from the root. It provisions a fresh disposable local PostgreSQL cluster, runs the schema and exercises cross-worker state, access, review and publication integrity. Never run tamper tests against hosted data.

Release manually from a clean copy of the committed web directory on Node 26 with an authenticated CLI. Check the team and project, then run `vercel deploy --project ktpilot --prod`. Confirm the production alias, open the public walkthrough and sign-in screen, then check access with synthetic users. A GitHub push runs CI. It does not trigger this CLI deployment. If a deployment fails, restore the last known working deployment from the Vercel dashboard and check schema compatibility before changing data.
