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

## 26 December 2026 · Repository selection

Published Phase 1 and verified CI. Built the local read-only GitHub picker with revision pinning and separate offline preview. [Evidence](../evidence/2026-12-26-github.md). Awaiting app registration for live verification.

26 Dec · Fixed the wrapped dashboard action and preview URL lookup. See [verification](../evidence/2026-12-26-github.md).

27 Dec · [Account forms](../evidence/2026-12-27-account.md) render directly with failure handling and no custom loader.

27 Dec · Configured homepage initializes Clerk and uses Next links for both account routes. [Local timing](../evidence/2026-12-27-account.md).

27 Dec · [Phase 3 local review](../evidence/2026-12-27-inputs.md) implemented and verified with Chrome.

27 Dec · Signed-in drafts support public URL selection without GitHub App setup. Server verifies the revision before saving. Private access still requires installation.

27 Dec · Implemented selected source analysis and editable review. [Results](../evidence/2026-12-27-analysis.md).

27 Dec · Verified one explicit public Codex overview and retained prior approval. [Evidence](../evidence/2026-12-27-ai.md).

27 Dec · Switched web repository reviews to Groq. [Tests](../evidence/2026-12-27-ai.md).

27 Dec · Live Groq review succeeded after refreshing GitHub authorization. No Codex analysis or auto-approval.

27 Dec · Signed-in GitHub draft owners share server Groq credentials. Next finish Connect and analyze with private consent, per-user limits and multi-user tests before Phase 5. No Codex analysis.

27 Dec 2026 · Completed the local Phase 4 connection flow, quota isolation and Groq token screening. Disabled the legacy Codex analysis mode. Mocked provider and browser checks only for this change. [Checks](../evidence/2026-12-27-connect.md).

27 Dec 2026 · Added automatic Groq questions on approval, private consent, source checks and browser persistence. Verified quota recovery with mocked responses. Previous Phase 4 final response matched local results. [Phase 5 checks](../evidence/2026-12-27-questions.md)

27 Dec 2026 · Implemented guided interviews, SQLite autosave, dashboard resume, gap tracking, invitation management and a no-key sample. Phase 5 final response reconciled with the local evidence. Tested identity and access with mocks. [Phase 6 checks](../evidence/2026-12-27-interviews.md).

27 Dec 2026 · Added English answer drafting, source-linked corrections, individual selection and group approval, publication history and recovery tests. Prior Phase 6 final response reconciled with local evidence. No live user content processed. [Phase 7 checks](../evidence/2026-12-27-publication.md).

27 Dec 2026 · Implemented published knowledge, Markdown and Ask KTPilot with access checks before and after inference. Added offline Orders sample and regression checks for filtered citations, changed exports and revoked invitations. Prior Phase 7 response reconciled with evidence. [Phase 8 checks](../evidence/2026-12-27-knowledge.md).

28 Dec 2026 · Resumed Phase 9 checks. Browser fixture verified exception guidance and private learner responses. Manual branch drift warns without repinning or changing approvals. See the dated verification record for results. [Phase 9 verification](../evidence/2026-12-28-rehearsal.md).
28 Dec 2026 · Reconciled Phase 9 results. Added a linked offline Orders tour and rehearsed it in Chrome against development and production servers. [Phase 10 results](../evidence/2026-12-28-demo.md).
28 Dec 2026 · Verified public GitHub, development Clerk sessions and limited live Groq with synthetic data. [Connected checks](../evidence/2026-12-28-connected.md).
28 Dec 2026 · Deployed the reviewed web tree and validated synthetic accounts, public GitHub, shared Groq and draft isolation on Vercel. [Release](../evidence/2026-12-28-hosting.md).
28 Dec 2026 · Reconciled previous authorization handoff. Verified the private GitHub callback and cleaned up the empty test draft. [Follow-up](../evidence/2026-12-28-hosting.md).
28 Dec 2026 · Use Clerk account controls and My Projects across Home and Security, retaining guest and keyless navigation. Verified locally, deployment deferred. [Checks](../evidence/2026-12-28-navigation.md).
28 Dec 2026 · Verified the prior local navigation work, mapped the existing connected draft, prepared an unapproved overview via the quota-limited Groq route logic, and removed the draft-row publication shortcut on request. [Local checks](../evidence/2026-12-28-map.md).
28 Dec 2026 · Rebalanced the local desktop draft row. Chrome layout check and build passed.
28 Dec 2026 · Hid dashboard Onboarding for signed-in accounts locally. All 41 web tests passed.
28 Dec 2026 · Guest-only interview samples verified with 42 web tests and local build.
28 Dec 2026 · Hid signed-in Sample projects locally. 43 web tests and build passed.
28 Dec 2026 · Removed demo assignments from My Projects locally. 44 tests and build passed.
28 Dec 2026 · Redesigned draft actions locally. 44 web tests, responsive Chrome check and build passed.
28 Dec 2026 · Built and verified alternate map navigation and inspector for comparison. Local only.

29 Dec 2026 · Made V2 the default in both map rendering paths and checked file selection across layout switches. [Evidence](../evidence/2026-12-29-map.md).

29 Dec 2026 · Replaced raw clipboard text with a per-file Markdown brief, checked the portfolio example and refreshed the read-only preview. [Evidence](../evidence/2026-12-29-context.md).

29 Dec 2026 · Deployed f2c1922 to Vercel, confirmed alias and signed-out map protection. [Release checks](../evidence/2026-12-29-release.md).

29 Dec 2026 · [Local map recovery](../evidence/2026-12-29-recovery.md) distinguishes GitHub access from empty selections and load failures.

29 Dec 2026 · [Local Questions and GitHub renewal](../evidence/2026-12-29-renew.md) tested with fixtures. Signed-in empty state verified.

29 Dec 2026 · [Repository picker](../evidence/2026-12-29-picker.md) retry and authorization return tested locally.

29 Dec 2026 · Verified live local GitHub callback to Choose repository with the existing repository listed.

29 Dec 2026 · [Vercel release](../evidence/2026-12-29-picker-release.md) includes recovery, questions and GitHub renewal. Live picker verified twice.

29 Dec 2026 · [Feature Map automatic access recovery](../evidence/2026-12-29-map-renewal.md) deployed to Vercel. Rebuilt the signed-in map at the saved commit without a reconnect prompt. Simulated invalid tokens and cancellation in regression tests.

29 Dec 2026 · [Handover renewal](../evidence/2026-12-29-handover-refresh.md) passed isolated checks and live comparison. No live grant revoked.

29 Dec 2026 · [Shared refresh](../evidence/2026-12-29-shared-refresh.md) deployed. Verified live file list, picker, branches, map and Handover. No production AI calls.

29 Dec 2026 · Builder authorized the filename correction and overview approval. Six draft questions verified on the separate page. [Challenge checkpoint](../evidence/2026-12-29-challenge.md) reconciles earlier release notes and outstanding proof.

29 Dec 2026 · [Live read-only Codex check](../evidence/2026-12-29-live-mcp.md) completed with zero records. Temporary grant revoked.

29 Dec 2026 · [Hosted MCP positive test](../evidence/2026-12-29-live-mcp.md) retrieved the single authorized publication with the correct revision and source. Temporary access revoked.

30 Dec 2026 · Previous hosted citation result confirmed in local notes. [Orders comparison](../evidence/2026-12-30-orders.md) preserved both first plans and applied reviewed second proposals to separate demo copies. Both passed. Only MCP cited ORD-K17.

30 Dec 2026 · Prior local comparison correctly left hosted parity open. [Hosted follow-up](../evidence/2026-12-30-hosted-orders.md) verified the same source and revision, rejection cases and supervised paired changes. Only the assisted answer cited the payment hold.

30 Dec 2026 · [Hosted verification](../evidence/2026-12-30-product-verification.md) confirmed persistence after the paired run, grounded Ask, practice, GitHub match, two anonymous 401s and sample stale refusal. Local 33 evaluation/language, 57 web and 3 database checks passed. No code release.

30 Dec 2026 · Builder requested fixes and a production release with a main push. [Regression record](../evidence/2026-12-30-fixes.md) covers browser reset, direct interview access and per-file freshness. Confirm deployment and CI independently.

30 Dec 2026 · 8ce237e pushed and deployed. [Live results](../evidence/2026-12-30-fixes.md#release-verification) verified the two resets, interview deep link, real branch drift and anonymous denial. All three CI jobs passed.

31 Dec 2026 · [Workspace clarity](../evidence/2026-12-31-workspace.md) covers handover terminology, loading feedback and MCP discovery. Local only.

31 Dec 2026 · Pushed and deployed a0dcfa8. [Verification](../evidence/2026-12-31-workspace.md) covers signed-in Orders and successful CI.

31 Dec 2026 · Added /product, /how-it-works and /mcp. [Local checks](../evidence/2026-12-31-guides.md) passed on the serial rerun.

31 Dec 2026 · [Mobile menu](../evidence/2026-12-31-menu.md) passed two rounds of focused Chrome checks after early interaction fixes.

31 Dec 2026 · [Full-screen mobile navigation](../evidence/2026-12-31-menu.md#full-screen-overlay) supersedes inline disclosure. 14 browser passes.

31 Dec 2026 · [Public transitions](../evidence/2026-12-31-transitions.md) verified with delayed routing and reduced motion. Production build passed.

31 Dec 2026 · [Lenis and Chrome measurements](../evidence/2026-12-31-scroll.md) verified on the public preview.

31 Dec 2026 · [Preview correction](../evidence/2026-12-31-scroll.md#preview-correction) accounts for reduced motion and touch.

31 Dec 2026 · [Homepage](../evidence/2026-12-31-home.md) adds diagram comparison, sample call path and two agent questions. Build and focused checks passed.

31 Dec 2026 · Moved the checkout exercise to [its own walkthrough](../evidence/2026-12-31-sequence.md). Homepage introduces the product demo, problem and solution.

31 Dec 2026 · [Scroll narrative](../evidence/2026-12-31-motion.md) verified locally on phone and desktop. 60 unit and 22 browser tests passed along with the build.

31 Dec 2026 · [Reframed the scrolling story](../evidence/2026-12-31-git-story.md) around repository context and a documented decision. 60 unit tests, 23 browser tests and build passed.

31 Dec 2026 · [Day one revision](../evidence/2026-12-31-git-story.md#day-one-revision) passed 16 public browser tests.

31 Dec 2026 · [Visual handover sequence](../evidence/2026-12-31-git-story.md#visual-handover-sequence) passed 60 unit tests, 25 browser tests and build.

31 Dec 2026 · [Landing page close](../evidence/2026-12-31-footer.md) passed 60 unit and 26 browser checks plus local production build.

31 Dec 2026 · [Automatic scrolling and white CTA](../evidence/2026-12-31-footer.md#automatic-scrolling-and-white-cta) passed all 18 public browser tests.

31 Dec 2026 · [Corrected CTA and automatic hero](../evidence/2026-12-31-footer.md#cta-correction-and-repeating-hero) passed 18 public checks.

31 Dec 2026 · [Hero comparison](../evidence/2026-12-31-footer.md#hero-comparison) passed 18 public checks.

31 Dec 2026 · Recorded the builder’s [product identity](../evidence/2026-12-31-identity.md) in the contributor guide, project docs and memory. How It Works is next.

31 Dec 2026 · [How It Works](../evidence/2026-12-31-workflow.md) explains the five steps with illustrated code paths and a developer and agent preview. 60 unit and 28 browser checks plus build passed.

31 Dec 2026 · [Scroll flicker fix](../evidence/2026-12-31-workflow.md#scroll-flicker) passed 21 public checks.

31 Dec 2026 · [MCP page redesign](../evidence/2026-12-31-mcp-page.md) passed 60 unit and 30 browser tests plus build.

31 Dec 2026 · [Removed Demo from public navigation](../evidence/2026-12-31-menu.md#remove-demo-from-main-navigation). Three browser tests passed.

31 Dec 2026 · [Interactive Product page](../evidence/2026-12-31-product.md) checked with 32 browser and 60 unit tests, focused regressions and local build.

1 Jan 2027 · [Security page](../evidence/2026-12-31-security.md) verified with 60 unit tests, 33 browser tests and local production build after retry.

1 Jan 2027 · [Release checks](../evidence/2027-01-01-release.md) passed after fixing the standalone workspace and logo type. Builder authorized main and production.

1 Jan 2027 · Production verified signed out on eight routes. [Release evidence](../evidence/2027-01-01-release.md) records the CI timing regression and three passing local repetitions.

1 Jan 2027 · [Account pages](../evidence/2027-01-01-account.md) passed 60 frontend unit tests, 63 browser tests and the production build. Checked both signed-out Clerk forms locally without submission.

1 Jan 2027 · Builder authorized main and production for the account redesign. [Local release checks](../evidence/2027-01-01-account.md#release-checks) passed.

1 Jan 2027 · [Account release](../evidence/2027-01-01-account.md#release-checks) fb9479b verified on main and Vercel. All three CI jobs passed.

1 Jan 2027 · [Tour and keyboard checks](../evidence/2027-01-01-onboarding.md) passed locally with 13 targeted browser tests, 60 unit tests and a production build.

1 Jan 2027 · Builder approved the local tour and authorized main and Vercel. [Release checks](../evidence/2027-01-01-onboarding.md#release-verification) passed including all 64 browser tests.

1 Jan 2027 · Verified [db5adb4 on main and Vercel](../evidence/2027-01-01-onboarding.md#release-verification). Desktop and mobile tour checks passed after load. One early click missed before load.

1 Jan 2027 · [Sign-in redirects](../evidence/2027-01-01-sign-in.md) verified on both local account routes with 60 unit tests and TypeScript.

1 Jan 2027 · Builder authorized main and Vercel for the sign-in fix. [Local release checks](../evidence/2027-01-01-sign-in.md#release-checks) passed.

1 Jan 2027 · Verified 1d91753 on main and Vercel, including both [production redirect configurations](../evidence/2027-01-01-sign-in.md#release-checks).

1 Jan 2027 · [Project field removal](../evidence/2027-01-01-project-fields.md) passed 61 unit tests and six focused browser checks. Local preview opened for the builder.

1 Jan 2027 · [Two-field wizard](../evidence/2027-01-01-project-fields.md#two-field-wizard) verified locally including legacy preview saves and GitHub connection checks.

1 Jan 2027 · [Project access screen](../evidence/2027-01-01-project-access.md) passed 62 unit and 11 browser checks plus build locally.

1 Jan 2027 · [Projects dashboard](../evidence/2027-01-01-project-dashboard.md). Applied the supplied Taste and Apple Design guides to the empty state, project rows and creation dialog. Added keyboard-accessible search and checked desktop and narrow mobile layouts with fictional data.

1 Jan 2027 · [Connection flow and owner deletion](../evidence/2027-01-01-repository.md) exercised locally with mocked GitHub, SQLite and disposable PostgreSQL.

1 Jan 2027 · [Repository release](../evidence/2027-01-01-repository.md#release). Verified the scoped production draft grant without touching project records.

1 Jan 2027 · [Connect and analyze](../evidence/2027-01-01-connect-progress.md) now shows progress through revision verification, file reads and overview. Tested consent, recovery, saved review reuse and keyboard focus.

1 Jan 2027 · [Combined action release checks](../evidence/2027-01-01-connect-progress.md#release) passed in a clean archive.

1 Jan 2027 · [Feature map and AI overview](../evidence/2027-01-01-map-graph.md) tested locally with fictional sources. Added directed navigation, a full network, loading feedback, pinned evidence and an opt-in rerun for unapproved AI drafts.

1 Jan 2027 · [Production graph check](../evidence/2027-01-01-map-graph.md#release) traced a public repository through Network and Evidence. Follow up on post-registration behavior and multi-line citations.

2 Jan 2027 · [Public revision comparison](../evidence/2027-01-01-overview-accuracy.md) reproduced the missing guard offline. Checked final live findings against the same pinned code. Kept the existing model and added tests for context selection, conditional claims, citation integrity and question generation.

2 Jan 2027 · [Production reanalysis](../evidence/2027-01-01-overview-accuracy.md#release--2-january-2027) verified a saved range after reload. Follow up on existing-user fallback and short-circuit conditions.

2 Jan 2027 · [Conditional overview corrections](../evidence/2027-01-02-conditional-results.md) reproduced both overclaims and caught two more issues in default values and an optional callback during live local testing. Checked the final excerpts against the pinned revision.
