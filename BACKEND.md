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

This slice uses snapshots, sources, claims, search_entries and context_grants in the private ktpilot schema. Keys are the project slug, Git SHA and evidence reference. One feature per snapshot keeps all its constraints together. The eleven-table [target model](DATABASE.md) remains a longer-term design. Approval fields on the fixture represent a scripted review. No real review workflow or Clerk authentication has been added.

Retrieval combines exact token overlap with pgvector cosine distance on four hand-defined topic flags. An exact match wins. Otherwise require similarity above 0.65. Zero vectors skip cosine. This tests the database path deterministically without a paid embeddings API. It does not establish general semantic retrieval quality. Add a separate model version and migration before indexing learned embeddings.

Only run locally on synthetic content. The private schema and row policies isolate grants for the API login. The current trusted operator seeds every approved source. Real internal data would require a reviewed ingestion path, app identities and a secure grant issuance flow.
