# Current state · 2 January 2027

**KTPilot is a codebase context platform that preserves engineering decisions for developers and AI coding agents.**

The [How It Works page](../evidence/2026-12-31-workflow.md) now demonstrates the [product identity](../AGENTS.md#product-identity) locally. It traces a published decision from a pinned Git revision to both a developer and a coding agent.

## Deployment checkpoint · 29 December 2026

The [hosted app](../HOSTING.md) is live at code revision d3ac834. The [challenge checkpoint](../evidence/2026-12-29-challenge.md) records current proof and gaps. Next verify an approved decision through Codex and a tested change. No final submission.

## Historical milestones · starting 24 December 2026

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
28 Dec 2026 · Live GitHub private branch picker verified through Vercel and Clerk development. Release 86f50bd CI succeeded. [Evidence](../evidence/2026-12-28-hosting.md).
28 Dec 2026 · Use Clerk account controls and My Projects across Home and Security, retaining guest and keyless navigation. Verified locally, deployment deferred. [Checks](../evidence/2026-12-28-navigation.md).
28 Dec 2026 · [Connected maps](../evidence/2026-12-28-map.md) and simplified draft controls are local only. The existing portfolio draft has a verified map and unapproved Groq overview. No project questions or publications yet. Hosted rollout awaits review and the additional web/map.sql tables.
28 Dec 2026 · Local desktop draft rows have more space for repository actions.
28 Dec 2026 · Signed-in local dashboard shows the account menu without Onboarding.
28 Dec 2026 · Local dashboard hides both interview sample shortcuts for signed-in users.
28 Dec 2026 · Sample projects are guest-only on the local dashboard.
28 Dec 2026 · Local My Projects excludes the private demo assignments.
28 Dec 2026 · Local draft cards explain map, repository and edit actions.
28 Dec 2026 · Connected feature map version 2 available locally via version=2. Original remains default.

29 Dec 2026 · V2 is now the local Feature Map default. Hosted rollout remains pending.

29 Dec 2026 · Feature Map copies a structured Markdown brief locally. The saved excerpt remains limited to eight lines. [Checks](../evidence/2026-12-29-context.md).

29 Dec 2026 · [Production](https://ktpilot.vercel.app/projects) now includes connected maps, Markdown briefs and 80% zoom. Supabase migration applied. Signed-out checks passed. Signed-in production map verification and GitHub CI outstanding.

29 Dec 2026 · Local unavailable map UI verified with synthetic browser responses. Production remains f2c1922.

29 Dec 2026 · Local 3218 now has direct Questions and encrypted grant renewal. Existing missing grants need reconnection. Live token rotation unverified.

29 Dec 2026 · Local 3218 includes repository picker resume and one renewal attempt on early 401. Live in-app session needs authorization.

29 Dec 2026 · GitHub returned automatically in the in-app session. Verified searchable repository list locally. No pin changed.

29 Dec 2026 · Production fbc8786 verified twice with the signed-in repository picker. GitHub push and Actions not run.

29 Dec 2026 · Production 2d52d50 recovers GitHub access for Feature Map. Signed-in rebuild and signed-out denial verified. [Release checks](../evidence/2026-12-29-map-renewal.md). No GitHub push or Actions run.

29 Dec 2026 · Handover renewal b6f2b12 is live and verified on Vercel. [Checks](../evidence/2026-12-29-handover-refresh.md).

29 Dec 2026 · Shared GitHub read recovery d3ac834 live on Vercel. [Checks](../evidence/2026-12-29-shared-refresh.md).

29 Dec 2026 · [Hosted MCP call](../evidence/2026-12-29-live-mcp.md) matched the pinned revision. No published entries. Next obtain an owner answer, review and explicit publication approval before testing positive retrieval.

29 Dec 2026 · Positive hosted retrieval and citation verified after explicit owner approval. Remaining proof includes a controlled code change and fixed regression checks.

30 Dec 2026 · [Local live comparison and verified edits](../evidence/2026-12-30-orders.md) complete. Web sample shows ORD-K17 on a separate pin. Keep hosted parity and timed rehearsal separate.

30 Dec 2026 · [Hosted Orders workflow](../evidence/2026-12-30-hosted-orders.md) verified on 8fa0299. One published decision, matching web and MCP citation, both isolated changes green, grant revoked. Timed rehearsal remains open.

30 Dec 2026 · [Priority 2 verification](../evidence/2026-12-30-product-verification.md) covered owner, anonymous, mobile viewport, keyboard and sample recovery. Live token expiry unobserved. Branch-wide staleness and partial reset remain. Second account excluded by builder.

30 Dec 2026 · [Product fixes](../evidence/2026-12-30-fixes.md) address demo reset, direct interview access and cited file comparison. Live verification and CI must follow the release. Priority 3 has not started.

30 Dec 2026 · Production and main at 8ce237e, CI 52710669002 green. [Release verification](../evidence/2026-12-30-fixes.md#release-verification) complete for the requested fixes. Orders stays pinned to 8fa0299. Priority 3 not started.

31 Dec 2026 · Local [workspace changes](../evidence/2026-12-31-workspace.md) expose Connect MCP on the map, explain handover questions and replace the opening card. Public site changes deferred.

31 Dec 2026 · Main and production at a0dcfa8. CI 52901655110 passed. Live workspace checked. Landing page deferred.

31 Dec 2026 · Local [public guides](../evidence/2026-12-31-guides.md) ready for review. Production remains a0dcfa8.

31 Dec 2026 · Local [mobile navigation](../evidence/2026-12-31-menu.md) ready on the public pages. Production unchanged.

31 Dec 2026 · Full-screen mobile navigation ready locally on port 3248.

31 Dec 2026 · Local public pages use client navigation. Preview 3248. No deployment.

31 Dec 2026 · Lenis enabled locally on the public site. Production unchanged.

31 Dec 2026 · Local smooth scrolling enabled in the reviewed preview tab through a footer switch.

31 Dec 2026 · [Interactive homepage](../evidence/2026-12-31-home.md) available on local preview 3248. Production unchanged.

31 Dec 2026 · [Homepage sequence](../evidence/2026-12-31-sequence.md) ready locally with /walkthrough. Recording pending.

31 Dec 2026 · [Animated problem and solution](../evidence/2026-12-31-motion.md) ready locally. Video pending.

31 Dec 2026 · [Git and Codex story](../evidence/2026-12-31-git-story.md) replaces the recording example locally.

31 Dec 2026 · Local homepage now shows the incoming developer exploring checkout and the outgoing developer answering KTPilot during handover.

31 Dec 2026 · Animated developer arrival, GitHub connection, checkout graph and KTPilot question ready locally.

31 Dec 2026 · [FAQ, CTA and shared footer](../evidence/2026-12-31-footer.md) ready locally. Demo recording still pending.

31 Dec 2026 · Public footer switch removed and final account CTA white locally.

31 Dec 2026 · Get started is black, Orders questions white. The homepage hero cycles automatically without buttons.

31 Dec 2026 · Hero compares Without KTPilot and With KTPilot locally.

31 Dec 2026 · How It Works illustrations stay drawn on scroll reversal locally.

31 Dec 2026 · [MCP server page](../evidence/2026-12-31-mcp-page.md) ready locally with a fictional request preview and client-specific setup.

31 Dec 2026 · Demo removed from both public menus locally. The sample workspace remains available.

31 Dec 2026 · [Product tour](../evidence/2026-12-31-product.md) ready locally with interactive file dependencies, decision record and agent comparison.

31 Dec 2026 · [Security page](../evidence/2026-12-31-security.md) available locally with a role comparison and simulated MCP access. No backend change.

1 Jan 2027 · [Public site release](../evidence/2027-01-01-release.md) passed local release checks.

1 Jan 2027 · Public site live at https://ktpilot.vercel.app from 6d63f14. Follow-up changes only browser test timing and release notes.

1 Jan 2027 · [Account redesign](../evidence/2027-01-01-account.md) verified locally on desktop and phone. Sign-in and sign-up include Back to home. Deployment pending.

1 Jan 2027 · Account redesign fb9479b live on https://ktpilot.vercel.app with both signed-out forms and home links verified. [Release checks](../evidence/2027-01-01-account.md#release-checks) passed.

1 Jan 2027 · [Guided onboarding](../evidence/2027-01-01-onboarding.md) verified locally. A single Get started action leads to three steps and then My Projects. Production still has the previous onboarding.

1 Jan 2027 · [Guided onboarding release](../evidence/2027-01-01-onboarding.md#release-verification) db5adb4 is live. All CI jobs passed.

1 Jan 2027 · [Local sign-in correction](../evidence/2027-01-01-sign-in.md) sends returning users directly to projects even with an empty dashboard. Deployment pending.

1 Jan 2027 · [Sign-in fix](../evidence/2027-01-01-sign-in.md#release-checks) live at 1d91753 with all CI jobs passing.

1 Jan 2027 · [Simplified project wizard](../evidence/2027-01-01-project-fields.md) available locally. New and existing drafts no longer display a handover role.

1 Jan 2027 · Local creation, editing and review show only project name and description. [Verification](../evidence/2027-01-01-project-fields.md#two-field-wizard).

1 Jan 2027 · [Project access preview](../evidence/2027-01-01-project-access.md) available locally at /projects/access-denied. Deployment pending.

1 Jan 2027 · [Redesigned projects dashboard](../evidence/2027-01-01-project-dashboard.md) available locally at /projects. No release.

1 Jan 2027 · [Connection and deletion](../evidence/2027-01-01-repository.md) available locally. Existing hosted databases need the [draft grant](../web/delete-draft.sql) before release. No hosted change.

1 Jan 2027 · [Production database grant](../evidence/2027-01-01-repository.md#release) applied and verified. The hosted permission prerequisite above is complete.

1 Jan 2027 · [Single connection action](../evidence/2027-01-01-connect-progress.md) available locally on /projects. No deployment.

1 Jan 2027 · The [single connection action was released](../evidence/2027-01-01-connect-progress.md#release) at e413225. The [interactive feature map and overview changes](../evidence/2027-01-01-map-graph.md) are local. No live model comparison or new deployment.

1 Jan 2027 · [Map release](../evidence/2027-01-01-map-graph.md#release) deployed at 3adacd6. Live review found a claim extending beyond its cited line. Draft unapproved.

2 Jan 2027 · [Local overview changes](../evidence/2027-01-01-overview-accuracy.md) preserve short conditional branches and link multi-line evidence. The same model recovered the registration destination on four local live calls. The production draft and deployment remain unchanged.

2 Jan 2027 · [Overview release](../evidence/2027-01-01-overview-accuracy.md#release--2-january-2027) deployed at 41f5514. The saved registration citation now covers the redirect. The review remains unapproved.

2 Jan 2027 · [Conditional results](../evidence/2027-01-02-conditional-results.md) corrected the conflict lookup and short-circuit conditions locally. Nine static observations survived the final public-revision comparison. Production remains at 41f5514.
