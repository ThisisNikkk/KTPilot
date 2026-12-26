# Development log

## 22 December 2026 · Day 1

Selected KTPilot AI and created a standalone repository. Built [the first exercise](https://github.com/ThisisNikkk/ktpilot/commit/00335c1b6b11e8c072190814a622d21de1cc0922). The default run exposed a 1,000-fold difference, the correction matched both targets, and seven tests passed. Added a [four-week plan](../ROADMAP.md) and [evidence](../evidence/2026-12-22.md). Next step is versioned handover packs with source isolation.
22 Dec 2026 · Recorded stack choices and clarified pending selections. No runtime changes.
22 Dec 2026 · Finalized the stack including pgvector and Supabase Storage. Implementation resumes 23 December.
23 Dec 2026 · Finalized guided KT through Codex MCP as the demo. Revised the roadmap and specified a controlled comparison. Implementation and live proof pending.
23 Dec 2026 · Proposed MCP, API and database contracts with linked evidence, source isolation and explicit review. Design only.
23 Dec 2026 · Built and tested the read-only stdio tool. Both live Codex comparisons cited the correct project decisions. Ten checks passed. Recorded the failed Windows pipe and citation checks and fixes.
23 Dec 2026 · Verified FastAPI → pgvector on disposable and hosted PostgreSQL, including Codex → MCP → API, evidence parity and restricted reads. No API deployment.
23 Dec 2026 · Adopted mandatory red-green-refactor with evidence. CI tests failed before implementation and passed after fixing YAML. Windows local tests, lint, types and database checks passed.
23 Dec 2026 · [First CI run](https://github.com/ThisisNikkk/KTPilot/actions/runs/51288285020) passed 12 tests per OS. Linux also exercised a disposable PostgreSQL cluster and both MCP projects.
23 Dec 2026 · [Four red-green cycles](../evidence/2026-12-23-ingestion.md) delivered pinned GitHub intake, static findings, two live Codex analyses and checked-in replays. Local regression passed 33 tests, 13 subtests and database integration.

23 Dec 2026 · Captured and reviewed Orders Q1. Verified approved knowledge through Supabase, FastAPI, MCP and Codex. Fixed a local review integrity bug with a failing test. [Evidence](../evidence/2026-12-23-answers.md).

23 Dec 2026 · Built the [answer API](../BACKEND.md#developer-answer-api) on codex/answer-publication. Local PostgreSQL and MCP verified rollback and retry. Live capture remained pending. Supabase migration rehearsal rolled back. [TDD record](../evidence/2026-12-23-answer-api.md).

23 Dec 2026 · Activated the hosted publisher and checked the pending Orders Q3 draft remained outside MCP. Verified both hosted read scopes and reran local regression. [Acceptance record](../evidence/2026-12-23-live-publisher.md).

23 Dec 2026 · After explicit approval, reproduced and fixed the NOINHERIT writer failure. Retried the exact draft via FastAPI, verified one published reference and confirmed all three citations through live Codex MCP. [Results](../evidence/2026-12-23-live-publisher.md).

23 Dec 2026 · Wrote twelve failing evaluation tests before implementation. Measured both search baselines and replayed one live development batch. The full suite passed 70 tests and 13 subtests. [Evidence](../evidence/2026-12-23-evaluation.md).
24 Dec · Verified multilingual examples, first reserved batch and hosted MCP. See [results](../evidence/2026-12-23-language.md).
24 Dec · Option B merged and main CI passed. Started the Option C flow API with three red then green tests.

24 Dec · Added the five-file synthetic checkout and tested inferred calls, guarded pricing and SQL source links. [Evidence](../evidence/2026-12-24-checkout.md).

24 Dec · Verified conditional callers and three approved KT references through live Codex. [Evidence](../evidence/2026-12-24-impact.md).

24 Dec · Built the Next.js explorer on codex/feature-explorer. Verified keyboard focus and source navigation after two regression tests failed. [Web evidence](../evidence/2026-12-24-web.md).

24 Dec · Added a Clerk-protected read path to the frontend and verified the hosted synthetic notes using a simulated identity. Fixed a Windows localhost rewrite issue during the signed-out Clerk check. [Evidence](../evidence/2026-12-24-workspace.md).

24 Dec · Enabled combined Clerk sign-in and registration after a hosted registration stall. The keyboard search test now waits for hydration.
24 Dec · Set Clerk registration to return to the private workspace. Authorized demo membership remains local.

24 Dec · Recorded the approved visual system and implemented the public story, sample route, security page and shared orange plane. Checked the simulation and workspace regressions in Chrome. [Design evidence](../evidence/2026-12-24-design.md).

24 Dec · Built dedicated account routes and a three-way onboarding preview. Verified browser forms without submitting personal information. [Checks](../evidence/2026-12-24-onboarding.md).

24 Dec · Restyled the feature map, inspector, dialogs, list, Handover and Questions. Added decision and question indexes and restored mobile Fit map and Help controls. [Phase 3 evidence](../evidence/2026-12-24-workspace-design.md).

25 Dec · Finished compact layout, touch, focus and reduced-motion refinements. Rechecked the public and sample journeys on the production build. [Evidence](../evidence/2026-12-24-refinements.md).

25 Dec · Recorded the Transfer roadmap before building project creation, editing, sample links and returning-user routing. [Evidence](../evidence/2026-12-25-projects.md).
