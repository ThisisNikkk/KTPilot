# Current state · 24 December 2026

**Active project: KTPilot AI.** The builder selected [guided KT through Codex MCP](../MVP.md) for the solo Build with Codex challenge. [Day 1](../evidence/2026-12-22.md) has a runnable Python exercise with seven passing tests. Week 1 is in progress. Live Codex retrieved synthetic context. A read-only sample explorer is available. No user study, release or submission yet.

**Mandatory from now on** — Follow [strict TDD](../TESTING.md). Capture a meaningful failing test before every behaviour change, then green, refactor and verify CI. See [automation evidence](../evidence/2026-12-23-ci.md).

**Next session:** review the authenticated explorer and plan a developer approval UI. Keep the working synthetic MCP adapter as the baseline for the shared service. Preserve CLI checks.

**Dates:** workshop 20 December 2026, feature freeze 10 January, internal submission target 17 January 2027. Reconfirm the organiser cutoff and accepted upload type before release.
The [approved stack](DECISIONS.md#technology-stack) includes pgvector and Supabase Storage. The first new fixture is the fictional checkout case. Pinned synthetic GitHub intake is working. General imports remain pending.
Phase 2 design is documented in [architecture](../ARCHITECTURE.md) and [database design](../DATABASE.md). Phase 3 verified Orders and Reports through live Codex calls. See [comparison results](../evidence/2026-12-23.md#phase-3--live-codex-comparison).
The [FastAPI context endpoint](../BACKEND.md) is working locally against hosted Supabase and disposable PostgreSQL. Five scoped tables, synthetic topic vectors and expiring grants are implemented. Learned embeddings and review UI remain pending.
Python CI is active on pushes and pull requests. Both [first-run jobs](https://github.com/ThisisNikkk/KTPilot/actions/runs/51288285020) passed. A separate frontend job checks the sample, production build and browser interactions.
Two [live Codex analyses](../INGESTION.md) generated four draft questions. The SDK path has mock coverage only. The Reports question missed the header-specific gap. Include this in evaluation before assuming full coverage.

The [answer CLI](../README.md#review-a-synthetic-handover) translated a synthetic Hinglish answer. The builder approved it and hosted MCP returned the new QA restriction alongside the payment hold. The [FastAPI workflow](../BACKEND.md#developer-answer-api) supports automatic publication. Hosted Supabase is on 002_publisher with a dedicated login. The approved Orders Q3 answer was published through FastAPI and live Codex MCP cited all three constraints. The half-cent tie rule remains unknown. [Live verification](../evidence/2026-12-23-live-publisher.md).

Option B on codex/knowledge-evaluation compares twelve synthetic cases, with four reserved from model calls. The eight development results replay offline. The endpoint evaluates supplied evidence only and has no publication rights.
24 Dec · Four held-out outcomes matched. The Orders reader blocks recognized coupon conflicts and explicit stale source revisions. Legacy entries rely on snapshot and freshness checks.
24 Dec · Pinned call maps available on the Option C branch. Orders revision 38311ce maps HTML through FastAPI, service and storage to SQLite.

24 Dec · Database-backed Orders context includes inferred flow, caller impact and node-level KT references. Live Codex verified the disabled path. General repository analysis remains pending.

24 Dec · The [web explorer](../README.md#explore-a-handover) shows two pinned sample projects, KT notes, review questions and caller impact. It has no live login or approval UI.

24 Dec · [Private explorer](../BACKEND.md#private-web-explorer) on codex/clerk-workspace connects Next.js to the scoped reader. Clerk development sign-in renders. Production membership management and browser editing are pending.

24 Dec · [Public website phase 1](../DESIGN.md) runs locally at /. The guided Orders simulation links to the existing sandbox at /demo. /security explains the boundary. Both account links still use /workspace. Dedicated onboarding and the wider workspace redesign remain pending.

24 Dec · [Phase 2](../DESIGN.md) adds /sign-in, /sign-up and /onboarding. Try either direction with sample data. The workspace remains read-only. The wider Phase 3 workspace redesign is pending.

24 Dec · The Phase 3 workspace redesign is available locally in /demo and the shared private workspace component. [Design checks](../evidence/2026-12-24-workspace-design.md). Phase 4 cross-browser and accessibility refinements remain pending.

25 Dec · The four local website design phases are implemented. [Phase 4 checks](../evidence/2026-12-24-refinements.md) cover four browser targets and emulated phone layouts. Hardware and live signed-in verification remain separate.

25 Dec · Transfer Phase 1 adds [Your projects](http://localhost:3218/projects), the two-step wizard and isolated local drafts. Next is read-only GitHub App integration. [Plan](../TRANSFER.md) · [Checks](../evidence/2026-12-25-projects.md).
