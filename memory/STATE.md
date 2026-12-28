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

26 Dec · Phase 1 pushed to main at 9d4ea84 with green CI. Phase 2 is local. [GitHub picker checks](../evidence/2026-12-26-github.md) cover mocked authorization and offline Chrome. Live setup and Phase 3 file selection remain pending.

26 Dec · Preview now supports public GitHub lookup and offline samples. Verified a public branch in an isolated browser. Private installation remains unverified.

27 Dec · [Account forms](../evidence/2026-12-27-account.md) render directly with failure handling and no custom loader.

27 Dec · Configured homepage initializes Clerk and uses Next links for both account routes. [Local timing](../evidence/2026-12-27-account.md).

## Phase 3 local handoff · 27 December 2026

Transfer Phase 1 is on main. Phases 2 and 3 plus account refinements are local. Open /projects, View connection, Review files, then Save inputs. [Checks](../evidence/2026-12-27-inputs.md). Phase 4 is analysis and editable understanding. Revalidate access, content, secrets and revision before processing. GitHub App live verification remains open.

27 Dec · Signed-in drafts support public URL selection without GitHub App setup. Server verifies the revision before saving. Private access still requires installation.

27 Dec · [Phase 4](../evidence/2026-12-27-analysis.md) available locally. GitHub installation and listing verified. Actual public analysis verified, private file reads mocked. Next is approval-gated question generation.

27 Dec · [Phase 4 AI review](../evidence/2026-12-27-ai.md) live-tested locally. New draft awaits human review. No question generation.

27 Dec · Groq replaces the web Codex analysis adapter. GROQ_API_KEY missing. No live Groq test yet.

27 Dec · Groq configured and live-tested. [Evidence](../evidence/2026-12-27-ai.md). Portfolio Groq draft awaiting review.

27 Dec · Signed-in GitHub draft owners share server Groq credentials. Next finish Connect and analyze with private consent, per-user limits and multi-user tests before Phase 5. No Codex analysis.

27 Dec 2026 · Phase 4 complete locally. Signed-in Connect and analyze uses Groq with per-account limits and private consent. Next is Phase 5 question generation gated by approved overview. Live multi-account verification remains open. [Checks](../evidence/2026-12-27-connect.md).

27 Dec 2026 · Phase 5 implemented locally. Approve an overview to generate prioritized, source-linked Groq questions. Phase 6 is the guided interview with autosaved answers and scoped invitations. Live question quality remains unverified. [Phase 5 checks](../evidence/2026-12-27-questions.md)

27 Dec 2026 · Phase 6 implemented locally. Start from approved KT questions or try the offline interview. Resume shared answers from Your projects. Next is Phase 7 answer review and explicit publication approval. Live Clerk invitation validation remains open. [Phase 6 checks](../evidence/2026-12-27-interviews.md).

27 Dec 2026 · Phase 7 implemented locally for connected projects. Review Groq drafts, approve exact fields, publish to the project and inspect history in the interview. Phase 8 covers the published workspace, Markdown and Ask KTPilot. Live translation quality and two-account verification remain open. [Phase 7 checks](../evidence/2026-12-27-publication.md).

27 Dec 2026 · Phase 8 implemented locally. Project owners and invited interview participants can inspect authorized publications, export Markdown and ask for source-linked answers. Phase 9 covers Reverse KT and revision checks. Live Groq relevance and live account verification remain open. [Phase 8 checks](../evidence/2026-12-27-knowledge.md).

28 Dec 2026 · Phase 9 implemented locally. Reverse KT and manual GitHub checks are in Published knowledge. Phase 10 is end-to-end verification and demo preparation. Live provider and multi-account verification remain open. [Phase 9 verification](../evidence/2026-12-28-rehearsal.md).
28 Dec 2026 · Phase 10 local demo verified. All ten transfer phases implemented locally. [Presenter guide](../DEMO.md) and [verification](../evidence/2026-12-28-demo.md). Live provider, multi-account and deployment checks remain outside this rehearsal.
28 Dec 2026 · Local live routes passed with two temporary Clerk users. Hosted migration and rollout pending. [Connected checks](../evidence/2026-12-28-connected.md).
28 Dec 2026 · [Hosted demo](https://ktpilot.vercel.app) running with private PostgreSQL storage and development Clerk. [Checks and limits](../evidence/2026-12-28-hosting.md).
