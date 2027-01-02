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

26 Dec 2026 · Transfer Phase 2 uses GitHub App user authorization tied to the signed-in session. Keep temporary credentials in one server process, persist only verified repository, branch and revision on a draft, and isolate fictional preview data.

26 Dec · Public preview lookup requires an explicit action and uses unauthenticated browser requests. Signed-in repository selection retains GitHub App checks.

27 Dec · [Account forms](../evidence/2026-12-27-account.md) render directly with failure handling and no custom loader.

27 Dec · Configured homepage initializes Clerk and uses Next links for both account routes. [Local timing](../evidence/2026-12-27-account.md).

27 Dec · Store selected paths, notes and optional files in IndexedDB per draft and revision for this demo. Data persists on this device across sign-out. Use non-sensitive examples only. File names and sizes support initial recommendations only.

27 Dec · Signed-in drafts support public URL selection without GitHub App setup. Server verifies the revision before saving. Private access still requires installation.

27 Dec · Phase 4 uses local static extraction and browser storage with explicit revision-specific overview approval. No live AI or automatic sign-off.

27 Dec · Local owner-only Codex overview with per-run consent, private source opt-in, bounded excerpts and explicit new approval. Preserve static fallback and previous overview.

27 Dec · No Codex usage for repository analysis. Separate Groq API with explicit confirmation and static fallback.

27 Dec · Signed-in GitHub draft owners share server Groq credentials. Next finish Connect and analyze with private consent, per-user limits and multi-user tests before Phase 5. No Codex analysis.

27 Dec 2026 · Use a single explicit connection action for Groq and retain manual selection. Enforce one active request and five starts per rolling hour by authenticated owner in draft SQLite. Reject live Codex repository analysis while retaining historical replay. [Checks](../evidence/2026-12-27-connect.md).

27 Dec 2026 · Share the account quota between reviews and question generation. Send approved text plus verified repository lines only. Require separate consent for private or locally supplemented reviews. Accept fewer than five questions when justified and keep all questions outside approved knowledge. [Phase 5 checks](../evidence/2026-12-27-questions.md)

27 Dec 2026 · Use a shared draft and resume position per pinned interview, with version checks. One invited verified Clerk account at a time, seven days from creation, revocable by the owner. Share links manually. Preserve original multilingual answers without AI, publication or MCP writes. [Phase 6 checks](../evidence/2026-12-27-interviews.md).

27 Dec 2026 · One confirmed server Groq call covers up to four answered questions under the existing per-account quota. Separate developer approval and owner publication. Store immutable approval content and project-scoped, duplicate-safe publication records in the private SQLite database. Keep synthetic hosted demos separate. [Phase 7 checks](../evidence/2026-12-27-publication.md).

27 Dec 2026 · Use one approval-verified publication reader for workspace, Markdown and Ask. Keep owners project-scoped and guests interview-scoped. Use shared limited Groq only to select published fields. Resolve wording and pinned links on the server. Exclude historical, stale and conflicting records from inference. [Phase 8 checks](../evidence/2026-12-27-knowledge.md).

28 Dec 2026 · Keep rehearsal responses in page memory. Use approved evidence for local review and optional shared Groq for scenario generation. Only owners check GitHub. Compare the saved branch head conservatively and retain the previous observation on failure. [Phase 9 verification](../evidence/2026-12-28-rehearsal.md).
28 Dec 2026 · Use fictional Orders for the public rehearsal. Distinguish private dispatch practice from prepared pricing publications. Use the scripted comparison and historical local replay to respect the no-Codex requirement. [Demo](../DEMO.md).
28 Dec 2026 · Builder chose Vercel and separate Supabase storage for the full app. Keep workstation data local. [Connected checks](../evidence/2026-12-28-connected.md).
28 Dec 2026 · Use restricted Supabase pooler credentials, encrypted session grants and database-backed account reservations across instances. Retain SQLite locally. Manual Vercel deployments from clean web trees. [Hosting](../HOSTING.md).
28 Dec 2026 · Keep both exact callback URLs. Validate private GitHub access through metadata only. [Evidence](../evidence/2026-12-28-hosting.md).
28 Dec 2026 · Use Clerk account controls and My Projects across Home and Security, retaining guest and keyless navigation. Verified locally, deployment deferred. [Checks](../evidence/2026-12-28-navigation.md).
28 Dec 2026 · Connected drafts lead to a revision-pinned static file map. Keep publication tools inside the workspace. Keep review and graph storage owner-scoped, avoid syncing uploads or added context, and require opt-in for expiring read-only context grants. Reuse unchanged blob evidence only for identical file selections.
28 Dec 2026 · Size desktop draft actions to their contents and preserve the mobile stack.
28 Dec 2026 · Show the dashboard Onboarding shortcut only to guests.
28 Dec 2026 · Hide the empty KT interviews heading for signed-in users until an interview is available.
28 Dec 2026 · Keep demo projects separate from signed-in project assignments.
28 Dec 2026 · Keep private workspace test grants independent of the project dashboard.
28 Dec 2026 · Give the map visual priority for connected owners and group editing with the project name.
28 Dec 2026 · Share the saved graph across map designs and preserve the selected file on version switches.

29 Dec 2026 · Builder selected V2. Only version=1 opts into the original layout.

29 Dec 2026 · Format mapped evidence locally without a model call. Keep suggested checks separate from observed code and approved decisions. Do not infer business purpose from a component name.

29 Dec 2026 · Default graph zoom 80%. Remove V1 from the toolbar. Keep explicit legacy links compatible. Use project knowledge for Handover and project review for Questions.

29 Dec 2026 · Direct GitHub authorization failures to the existing project connection dialog. Keep a loaded graph visible during rebuild failures.

29 Dec 2026 · Renew GitHub credentials on demand for the same Clerk session. Preserve saved revision. Local encrypted persistence requires a private grant key.

29 Dec 2026 · Preserve explicit repository change intent through GitHub authorization. Do not reuse grants from other sessions or silently change the pin.

29 Dec 2026 · Share one renewal across rejected map reads, isolate OAuth attempts by session and state, and resume the map once. Keep authorization failures distinct from permission or network failures. Never change the pin to recover access.

29 Dec 2026 · Handover checks share one renewal across repository and branch reads. Resume once on the same project after GitHub authorization. Leave the saved revision unchanged and stop on cancellation or repeated rejection.

29 Dec 2026 · Centralize recovery at authenticated GitHub reads. Share one renewal across concurrent reads in a request. Keep anonymous requests separate. Never retry writes, approvals or AI calls as part of credential recovery.

29 Dec 2026 · Preserve the original architecture and targets alongside actual deployment and evidence. Distinguish sample Codex retrieval, hosted access and a verified code change. Human review caught an incorrect generated filename before approval.

30 Dec 2026 · Builder approved explicit ROUND_HALF_EVEN once at final cents for both isolated Orders copies. Preserve all discount code. Keep the original handover and pinned source unchanged.

30 Dec 2026 · Builder approved and separately authorized publication of question one only in the private fictional Orders project. Carry ORD-K17 in the decision text and verify it against project, full SHA and line.

30 Dec 2026 · Builder limited hosted access verification to the current owner and anonymous sessions. Keep signed-in cross-account verification separate from anonymous denial.

30 Dec 2026 · Use matching Git blobs and file modes at the same cited path for branch drift. Keep the original publication pin and approval gates. Separate reset of a simulated check from explicit removal of the sample draft.

31 Dec 2026 · Use Handover questions in the workspace. Preserve existing interview links and storage. Show map load stages from real requests. Give MCP setup its own visible action and keep the private token separate from the copyable agent prompt.

31 Dec 2026 · Keep the interactive ticket on home. Public setup shows a safe configuration before the private grant step. Only the project owner creates grants from the map.

31 Dec 2026 · Collapse page links and account actions at 950px. Use a disclosure with 44px controls, keyboard dismissal and reduced motion.

31 Dec 2026 · Use a fixed mobile overlay with independent scrolling and inert page content while open.

31 Dec 2026 · Keep mobile navigation open until the destination replaces it. Animate incoming content for 220ms only when motion is enabled. Keep same-page anchors native.

31 Dec 2026 · Use Lenis autoRaf on public pages with native touch and keyboard. Release scrolling to the overlay and reduced motion. Keep workspace scrolling native.

31 Dec 2026 · Default to the motion preference. Allow a per-tab scroll override and use Lenis swipe inertia when enabled.

31 Dec 2026 · Use one fictional Orders revision across the homepage. Let visitors compare the diagram without answering the ticket. Show sample responses locally and keep the rounding policy open.

31 Dec 2026 · Keep the homepage hero. Put the video slot directly below it, followed by the handover problem and solution. Link to /walkthrough while the recording is absent.

31 Dec 2026 · Keep pricing.py fixed while context drifts away. Restore the solid connection only after approval. Show still illustrations for reduced motion and short windows.

31 Dec 2026 · Show what survives in Git and where the evidence ends. Use project notes and approved answers to explain how KTPilot supplies missing context to Codex through MCP.

31 Dec 2026 · Lead the second scene with the incoming developer. In the third scene show the GitHub feature map prompting a question during handover.

31 Dec 2026 · Use the Orders service imports for the scroll graph. Clear the graph and prompt before showing review to keep paused frames legible.

31 Dec 2026 · Use native FAQ disclosures and a sample path beside the account CTA. Share the footer across public marketing pages. Keep the smooth scrolling preference available.

31 Dec 2026 · Supersede the footer switch. Default to Lenis on public pages unless reduced motion is requested or the menu is open. Ignore old tab preferences.

31 Dec 2026 · Repeat both hero views using CSS, keeping reduced motion static. Leave the standalone walkthrough controls intact.

31 Dec 2026 · Keep the hero generic and the coupon scenario in the detailed story. Reduced motion shows the connected view.

## Product identity · 31 December 2026

**KTPilot is a codebase context platform that preserves engineering decisions for developers and AI coding agents.**

The builder chose this wording for the product definition. Use it across product work and documentation. GitHub, handovers, feature maps and MCP describe how the platform works.

31 Dec 2026 · Introduce codebase context broadly on How It Works. Use one fictional decision to show GitHub, feature mapping, developer input, publication and read-only retrieval. Keep the source and revision visible in both reader views.

31 Dec 2026 · Play each How It Works diagram once per visit to avoid viewport-edge restarts.

31 Dec 2026 · Use a local Orders preview to show both a cited decision and a missing rule on the MCP page. Keep grant creation in the private feature map.

31 Dec 2026 · Keep Demo out of the main navigation and retain the existing footer and walkthrough entry points.

31 Dec 2026 · Product lets visitors explore fictional evidence directly. How It Works explains the sequence. Both share a one-time viewport animation hook.

31 Dec 2026 · Keep the public Security examples local. Distinguish expiry and revocation from erasure of earlier responses. Only the selected role shows an arrow.

1 Jan 2027 · Public navigation supplies Next Link to Brand. Standalone workspaces keep a native anchor and avoid importing the router.

1 Jan 2027 · [Account navigation](../evidence/2027-01-01-account.md) uses a direct home link outside Clerk so direct visits and form switches always have an exit. Keep workspace styling and onboarding redirects intact.

1 Jan 2027 · [Guided onboarding](../evidence/2027-01-01-onboarding.md) replaces the role picker. Keep the tour in page memory, leave role selection to project creation and preserve existing project redirects.

1 Jan 2027 · [Account redirects](../evidence/2027-01-01-sign-in.md) follow the completed account action. Only registration automatically opens the tour. Existing sessions and sign-ins go to projects.

1 Jan 2027 · [Project details](../evidence/2027-01-01-project-fields.md) supersede intent selection at project creation. Require name and description only. Ignore legacy draft roles on read and omit them on save. Preserve authorization and ownership.

1 Jan 2027 · Collect only name and description. Preserve legacy domain and notes behind the scenes when editing existing drafts.

1 Jan 2027 · [Access screens](../evidence/2027-01-01-project-access.md) separate sign-in from project denial and preserve GitHub recovery. The owner's unconnected map returns 409.

1 Jan 2027 · [Project dashboard](../evidence/2027-01-01-project-dashboard.md) prioritizes creation when empty and search when drafts exist. Keep browser-only storage and sample links specific to guest previews. Filter drafts locally by name, repository and branch.

1 Jan 2027 · [Repository and deletion](../evidence/2027-01-01-repository.md). Separate authorization, revision selection and analysis consent. Owner-confirmed deletion removes the draft and invalidates project links. Retain history and leave GitHub untouched.

1 Jan 2027 · [One connection action](../evidence/2027-01-01-connect-progress.md) supersedes the separate save option. Offline and public previews analyze in the browser. Signed-in users retain private excerpt consent and approval before question generation.

1 Jan 2027 · [Map and overview](../evidence/2027-01-01-map-graph.md). Count each directed file pair once and retain all supporting observations in Evidence. Use static analysis for links. Prioritize implementation lines across files within the existing Groq limits. Keep model inferences separate from static evidence and require fresh private consent for reanalysis.

2 Jan 2027 · [Conditional overview evidence](../evidence/2027-01-01-overview-accuracy.md). Keep GPT-OSS 120B. Send short JS and TS branches as complete units within the existing budget. Keep at most eight consecutive lines and 300 characters per citation. Validate the exact quote again before question generation. Filters are conservative and human approval is still required.

2 Jan 2027 · [Source attribution](../evidence/2027-01-02-conditional-results.md). Prefer a bounded syntax-derived observation when a model finding overlaps its exact lines. Label the source explicitly in the review and map. Preserve space for independent model findings. No automatic approval.
