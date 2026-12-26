# Decisions · 22 December 2026

1. The builder selected KTPilot AI after comparing developer handovers and personalised education. The first-hand problem is losing track of project-specific details after inheriting several services. Keep the public demo synthetic.
2. Start with reverse KT. A successor performs a task, inspects the outcome and can ask a focused question. Summaries alone cannot show whether a setting works.
3. Use separate in-memory SQLite connections for Orders and Reports. This makes a unit error observable without executing uploaded code or storing data.
4. Plan a local Python API, React and TypeScript web client, and server-side AI extraction. Keep verification deterministic. Preserve the command-line exercise as a baseline. Defer unbounded integrations to protect the release date.
5. Start a separate Git history and evidence trail. The earlier comparison and SQLite feasibility probe are prior exploration. No unrelated project work or test results count towards this build.

## Technology stack

Confirmed 22 December 2026. This refines decision 4. The current CLI still runs with Python and SQLite alone.

| Area | Approved choices |
| --- | --- |
| Web | Next.js (latest stable at setup, then lock the version) and TypeScript |
| Design | Tailwind CSS, shadcn/ui, Lucide React icons and Motion for React |
| Client data | Zustand for UI state, TanStack Query for server data and Zod for schema validation |
| API | Python, FastAPI and Pydantic for request and response validation |
| Persistence | SQLAlchemy ORM and Alembic for database schema migrations |
| Data | Supabase PostgreSQL with pgvector for embeddings, Supabase Storage for files and SQLite for isolated exercises |
| Identity | Clerk authentication with [Supabase integration](https://supabase.com/docs/guides/auth/third-party/clerk) |
| AI | OpenAI models via the server-side Python SDK, Speech-to-Text, embeddings, retrieval-augmented generation (RAG) and Structured Outputs |
| Tests | pytest for Python, Vitest for web units and Playwright for browser flows. Retain the offline unittest suite. |
| Delivery | GitHub, GitHub Actions, Docker and Codex-assisted development |

Use pgvector to keep project records and vectors together without a second database service. FastAPI lets us reuse the Python checks. Keep the offline demo independent of cloud accounts.

Plan frontend deployment on Vercel and backend deployment on Render. Choose exact model IDs during implementation. The builder may supply an additional UI component library later.

## Hackathon scope · 23 December 2026

The [end-to-end demo](../MVP.md) supersedes decision 2 as the primary story. A code reader may see an unfinished feature without knowing why it must remain untouched. Capture the reason once and show Codex retrieving it through read-only MCP. Keep reverse KT as the original CLI baseline. Limit integration to a pinned GitHub sample to protect the demo deadline.

## Phase 2 design · 23 December 2026

Propose a local stdio MCP adapter and one shared FastAPI context endpoint. This keeps browser and Codex citations consistent without giving the adapter database or code-write privileges. Bind retrieval to reviewed sources at the selected project and revision. See [architecture](../ARCHITECTURE.md) and [schema](../DATABASE.md). Revisit transport for a hosted multi-user rollout.

## Phase 3 · 23 December 2026

Prove the read-only MCP path first with synthetic data and exact term matching. Use isolated single-file demo commits, one process per project and per-run Codex configuration. The current launcher validates local HEAD and sample content instead of checking a GitHub origin. Production grants and the shared API remain future work.

## API and database · 23 December 2026

Implement the read path first. Keep one feature per project snapshot, five private tables, deterministic four-dimensional fixture vectors and a dedicated database reader. This isolates pgvector and grant behaviour from embedding costs. The MCP adapter uses the loopback API only when explicitly configured and never falls back on errors. Keep the full eleven-table design as the target. The builder selected an existing dedicated KTPilot Supabase project.

## Strict TDD and CI · 23 December 2026

By builder decision, require an observed failing test before implementation, minimal green change, refactor and regression verification. Record both outcomes because CI cannot prove test order. Use pytest to collect existing unittest cases and new tests together. Separate Linux disposable PostgreSQL checks from paid live sessions and hosted Supabase. Report coverage and inspect gaps. See [test policy](../TESTING.md).

## Pinned intake and guided questions · 23 December 2026

Limit intake to two reviewed GitHub files at commit 876f774. Verify content before parsing and on replay. Keep immutable source copies and candidate questions in a separate local cache, away from approved database knowledge. A dedicated operator token protects the demo routes. Only an explicit local command can launch Codex. Live SDK calls require server configuration. This permits repeatable source-grounded analysis without changing database privileges.

## 23 Dec 2026 · Answer publication

Keep drafts local and review the original alongside structured English. Preserve unknown reasons. Export one atomic insert after approval so the API retains its read-only role and earlier restrictions survive. Use a local reviewer label for this solo demo. Authenticated review and multi-feature indexing remain open.

## 23 Dec 2026 · Automatic publication

Use separate per-project developer tokens for this single-host demo. Authorized capture invokes the existing isolated Codex translator. Keep drafts and explicit decisions in private SQLite. Use an independent PostgreSQL writer for approved evidence. Durable approval and a deterministic reference let the developer safely retry after an uncertain commit. Keep the CLI export independent and defer Clerk identity and multi-host coordination.

## 23 Dec 2026 · Hosted publisher activation

Use a separate NOINHERIT login with explicit role selection. Keep the credential in Windows encrypted storage. Require approval for the exact synthetic answer before the live API writes any knowledge. Keep main unchanged until live readback and regressions pass.

## 23 Dec 2026 · Knowledge evaluation

Keep the evaluator read-only and synthetic. Score source copying separately from deterministic unit conversion and conflict checks. Accept no invented citation or self-verification. Use eight development cases for the first model call. Keep the remaining four outside prompt examples and tuning.
24 Dec · Use bounded coupon rules for read-time blocking. Keep live inference out of retrieval and require human review on conflicts.
24 Dec · Use static syntax trees with checked hashes and source links. Mark callers outside the fixture unknown.

24 Dec · Use a separate immutable Orders revision to preserve the earlier flow and avoid attributing invented callers to it. Resolve routes by method and path and keep incomplete chains out of complete paths.

24 Dec · Keep the static graph separate from the KT snapshot. Link only approved pricing evidence through pinned code anchors after scope and review checks. Separate guarded impact from active callers.

24 Dec · Open the explorer directly on the checkout decision so a developer can compare code with the original handover. Ship two deterministic fixtures for a no-key demo. Keep live grants and approval writes outside the browser bundle.

24 Dec · Keep the keyless sample at / and mount Clerk at /workspace. Authorize each Clerk user by an explicit server-side project list. Reuse the FastAPI reader and expiring Supabase grants to keep the existing approval and scope checks. Keep reference code and live handover revisions distinct.

24 Dec · [Public website design](../DESIGN.md) supersedes the decision to open the explorer at /. Use /demo for both fictional projects and keep Clerk at /workspace. Share the paper plane across both experiences. Defer onboarding and workspace styling to later phases.

24 Dec · Use the requested direction only to select a starting view. Public onboarding has no project data. Read private snapshots only through the existing server-side session, membership and grant checks. Preserve direct embedded workspace login.

24 Dec · [Workspace design](../DESIGN.md#phase-3-workspace) pairs a dark feature map with a light evidence panel and indexed reading views. Keep existing routing, source links, two revision scopes and authorization logic.

25 Dec · Keep the desktop inspector beside the map. For a stacked inspector move keyboard focus to its heading and offer a return to the active step. Use a separate compact revision row, page scrolling in short landscape and static reduced-motion feedback.

25 Dec · [Transfer Knowledge decisions 1–21](../TRANSFER.md). Keep owner-scoped project metadata distinct from permission grants. Browser previews are fictional and separate from authenticated drafts.
