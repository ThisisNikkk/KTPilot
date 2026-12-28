# Run the KTPilot knowledge API

The first database-backed path is working with two fictional projects. Codex launches the stdio tool. With `--api-port` the tool checks the demo Git snapshot and posts to loopback FastAPI. Only the API connects to PostgreSQL. There is no fixture fallback on an API error. Without that flag the original in-process rehearsal remains available.

## Local integration test

From the repository root in PowerShell, use Python 3.10+ and Git. First create the virtual environment if needed.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-api.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe -m backend.integration --pg-bin <trusted-postgres-bin-directory>
```

Supply a PostgreSQL installation with pgvector, initdb and pg_ctl. The development machine used the native Windows binaries packaged with [pgserver](https://pypi.org/project/pgserver/), under ignored path `private/tools/pg/pgserver/pginstall/bin`. The runner starts a new password-protected loopback cluster, migrates twice, seeds both snapshots, tests through HTTP and stdio and shuts the database down. It overrides database URLs only in its own process. Do not run its mutation tests against an existing project. Add `--codex` for one live read-only Orders session with a signed-in Codex CLI. This consumes Codex usage.

## Persistent development setup

Use a **dedicated** PostgreSQL database. Never paste connection strings, passwords or grants into Git or chat. Set environment variables through a local secret manager. For Supabase use the direct or session-mode connection with `sslmode=verify-full` and an absolute, URL-encoded path in `sslrootcert`. See [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres) and [TLS verification](https://supabase.com/docs/guides/platform/ssl-enforcement).

1. Set `KTPILOT_MIGRATION_URL` for the trusted operator. Check for existing roles, schemas and extension locations. The initial migration expects a new ktpilot schema, a new ktpilot_reader role and pgvector installed or installable in extensions. The migration is forward-only. Run `.venv\Scripts\python.exe -m alembic upgrade head` once. To review offline SQL use `upgrade head --sql` instead. Do not reapply the offline script on a migrated database.
2. Create a separate unprivileged login with membership in ktpilot_reader and a secret managed outside the repo. It must have no table ownership, elevated privileges or write grants. Never use the migration account as the API login.
3. For each of orders and reports run `python demo_checkout.py orders` or its reports equivalent. Preserve each output directory. Put the two output lines (absolute path and revision) in `private/orders.checkout` or `private/reports.checkout` as UTF-8 without BOM. Use the same project, path and SHA as positional inputs to `.venv\Scripts\python.exe -m backend.seed <project> <path> <sha>`. This verifies the synthetic checkout, inserts its first snapshot and writes a 30-minute context grant in the ignored private folder. Re-seeding the same snapshot issues another grant without replacing the evidence.
4. Remove the migration URL from the runtime environment. Set `KTPILOT_DATABASE_URL` to the restricted login. Run `.venv\Scripts\python.exe -m backend.hosted` to check both snapshots without modifying the database. This starts and stops a temporary local API. Add `--codex` to test Orders with Codex. Use separate private permissions on the temporary grant files.
5. To keep the API open run `.venv\Scripts\python.exe -m uvicorn backend.api:app --host 127.0.0.1 --port 8000`. Health is at GET /health. For a separate MCP process pass only `KTPILOT_CONTEXT_GRANT` from the selected grant file, plus the existing project, checkout and revision flags and `--api-port 8000`. Do not pass database credentials into Codex.

### Renew synthetic grants without an operator password on the workstation

With the two trusted checkout manifests in place run `.venv\Scripts\python.exe -m backend.prepare_grants`. Review the generated `private/grants.sql` and apply it to the intended KTPilot database via the SQL editor. Only grant digests are sent. After a successful transaction replace each corresponding local grant with the new file.

```powershell
Move-Item -LiteralPath private/orders.grant.next -Destination private/orders.grant -Force
Move-Item -LiteralPath private/reports.grant.next -Destination private/reports.grant -Force
```

Old grants remain usable until expiry unless explicitly revoked by setting revoked_at. A 403 can indicate an expired grant, other project or mismatched revision. The reader cannot issue or renew grants.

## Contract and limits

POST /v1/context takes a Bearer grant and exactly project, revision (40 lowercase hex characters) and task (1–2,000 characters). Missing authentication gives 401. An invalid scope gives 403. Invalid request shapes give 422. Unexpected database failures give 503. The synthetic response reports its backend, status, evidence, restrictions, gaps and tests. Review failures return needs_review with no actionable advice. Unknown tasks receive no evidence.

This slice uses snapshots, sources, claims, search_entries and context_grants in the private ktpilot schema. Keys are the project slug, Git SHA and evidence reference. One feature per snapshot keeps all its constraints together. The eleven-table [target model](DATABASE.md) remains a longer-term design. Approval fields on the fixture represent a scripted review. The answer API below uses project tokens. Clerk authentication remains pending.

Retrieval combines exact token overlap with pgvector cosine distance on four hand-defined topic flags. An exact match wins. Otherwise require similarity above 0.65. Zero vectors skip cosine. This tests the database path deterministically without a paid embeddings API. It does not establish general semantic retrieval quality. Add a separate model version and migration before indexing learned embeddings.

Only run locally on synthetic content. The private schema and row policies isolate grants for the API login. A trusted operator seeds the initial sources. Real internal data would require a reviewed ingestion path, app identities and a secure grant issuance flow.

## Developer answer API

Run on loopback with fictional content only. This path uses the checked-in question replays and matching single-feature checkout manifests. It is independent of the manual CLI drafts. Use a single API host and protect the local review directory. The local SQLite database contains original answers.

### One-time setup

1. Complete the persistent setup above. Use Alembic `upgrade head` as the operator. For an existing 001_context database, inspect `python -m alembic upgrade 001_context:head --sql` before deployment. Revision 002_publisher adds a NOLOGIN role and scoped policies on the three evidence tables. It leaves the reader unchanged.
2. Provision a separate unprivileged NOINHERIT login with membership only in `ktpilot_publisher` and permission to assume that role. The API checks the login before activating the role inside each publication transaction. Use a secret manager for its password. Set `KTPILOT_PUBLISH_URL` to its verified TLS connection string using the same database as the reader. Keep `KTPILOT_DATABASE_URL` read-only. Never give either login or developer tokens to MCP. The trusted server sets the project and revision for each writer transaction. These settings alone cannot protect against a compromised writer login.
3. Generate independent random bearer tokens of at least 32 characters. Set `KTPILOT_ORDERS_REVIEW_TOKEN` and/or `KTPILOT_REPORTS_REVIEW_TOKEN` for the desired projects. The project token identifies a single demo reviewer. Clerk identities remain future work. Missing tokens disable review. Missing publisher configuration still permits local capture and rejection.
4. Sign in to Codex CLI for live translation. A capture uses one model call and sends the bundled question and supplied answer. The credential filter is heuristic. Keep the default `private` directory or set `KTPILOT_REVIEW_DIR` to a private folder containing the checkout manifests. Start FastAPI as above.

### Request sequence

Use the local FastAPI docs at `/docs`. Send `Authorization: Bearer <project-review-token>` on each request. Paths below are relative to `/v1/projects/orders/answers`. Substitute reports for the other project.

| Method and suffix | Request and outcome |
| --- | --- |
| POST to base path | Send `{"number":1,"answer":"QA se written approval lena hai."}`. A 201 returns a pending draft and fingerprint. Number is one-based within the bundled replay. |
| GET /{id} | Compare the quote, linked question, original answer, translated decision, reason and restrictions. Check the revision before deciding. |
| POST /{id}/reject | Send `{"fingerprint":"<reviewed fingerprint>"}`. Rejection is final. Recapture to correct a draft. |
| POST /{id}/approve | Send the same fingerprint body only after explicit developer approval. The server verifies the checkout and writes source, claim and search entry in one transaction. A successful response includes the evidence ref. |

A 409 signals a stale review or checkout. A 422 indicates invalid input and a 502 indicates failed translation. On a 503 inspect the draft. Approval is durable before the remote commit. Approved with a null ref means publication is unconfirmed. Restore connectivity or configuration and repeat the identical approval request. A previously committed matching reference is reused. Approval cannot be reversed by rejection. Use the original project's context grant with POST /v1/context or MCP to check retrieval. This demo reuses the seeded feature vector and requires a matching search entry.

## Private web explorer

Run the restricted FastAPI reader as described above. The browser talks to Next.js. The server resolves the Clerk session, checks membership and calls `POST /v1/context` with a project-specific, expiring read grant. Supabase policies enforce the project and snapshot. No changes to the schema or the publisher are needed.

Install the web dependencies with `npm ci` in web/. Configure these values in the web process or the ignored `web/.env.local` file. Use actual values from your development app and access list. Keep secrets and grant files outside Git.

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY | Clerk publishable key, set before building |
| CLERK_SECRET_KEY | Clerk server secret |
| KTPILOT_WEB_ACCESS | JSON map such as `{"user_example":["orders","reports"]}` with each authorized Clerk user ID |
| KTPILOT_API_URL | FastAPI origin, defaults to http://127.0.0.1:8000. Use HTTPS outside loopback. |
| KTPILOT_ORDERS_REVISION and KTPILOT_ORDERS_GRANT | Orders knowledge checkout SHA and matching reader grant |
| KTPILOT_REPORTS_REVISION and KTPILOT_REPORTS_GRANT | Reports knowledge checkout SHA and matching reader grant |

Only the publishable key belongs in a public variable. Use the verified checkout revision from the grant procedure, which can differ from the map revision. Restart the web process after changing memberships or rotating grants. Rebuild if the publishable key changes. Keep the default localhost hostname for the Next server and use the same origin in the browser. A server bound to 127.0.0.1 can cause a Clerk rewrite loop on Windows.

Run `npm run dev` or `npm run build` then `npm start`. Visit http://localhost:3000/workspace. New users have no project access by default. Approve their exact Clerk user IDs in the access list. Switching projects triggers a new authorized request. A failed or expired grant, missing membership or unverified response withholds the private workspace. Refresh an open page to read newly approved notes. Already delivered snapshots are not continuously revalidated.

The original synthetic Orders and Reports scope is read-only. The Orders code graph must match the pinned revision. Reports notes apply to the CSV feature. The flow map, code excerpts and analysis questions are bundled reference material. Only approved guidance, source metadata, warnings, suggested tests and Orders note mappings are read from the context service.

For an optional hosted check with both demo grants in the process environment run `npx vitest run hosted.smoke.spec.ts` from web/. It substitutes a Clerk identity and makes real context requests, including one with the wrong grant. It expects the three published Orders decisions and the headerless CSV rule. Keep it outside CI. Verify real sign-in and sign-out separately.

## Local project drafts

Use Node 26 from web/. Clerk-authenticated project metadata is saved in web/private/projects.sqlite by default. KTPILOT_DRAFT_DB can specify a private writable absolute file path. Use persistent storage on a single host. Keep the database outside Git. This local draft store is separate from project grants, approval records and published Supabase knowledge. Preview drafts use browser storage and never migrate automatically.

## Connected interview publication

The web interview API uses the local Clerk-scoped draft database for `kt_reviews`, `kt_approvals` and `kt_publications`. Keep the entire file private. The Next.js server uses `GROQ_API_KEY` and the existing per-account quota for confirmed answer drafting. The isolated synthetic FastAPI publisher above is a separate path. See the [review and recovery guide](TRANSFER.md#phase-7-answer-review-and-publication).

## Published knowledge API

The signed-in Next.js route `POST /projects/knowledge/api` accepts a project or interview ID and one action, `read`, `export`, `ask` or `practice`. Calls require the same origin and a Clerk session. The browser includes the read version when exporting or asking. Asking also requires explicit confirmation and a question of at most 800 characters. Access is checked against the local draft and interview membership. The API reads Phase 7 approval and publication records. It has no hosted publisher or MCP access. See [workspace behavior](TRANSFER.md#phase-8-published-knowledge).

The `practice` action requires the current snapshot version and explicit confirmation. The project owner can submit `checkRevision: true` and the project ID as `id` to `POST /projects/github`. The server uses the saved connection. The local SQLite table `revision_checks` retains the latest successful observation per project, scoped to its pin. See [Phase 9](TRANSFER.md#phase-9-reverse-kt-and-revision-checks).

## Vercel web backend

The hosted Next.js routes use the private Supabase schema described in [hosting](HOSTING.md). Local SQLite remains available. The hosted web login is separate from the Python reader and publisher.
