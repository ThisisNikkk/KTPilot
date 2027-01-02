# KTPilot AI

[Challenge progress](evidence/2026-12-29-challenge.md) · [Deployed system](ARCHITECTURE.md) · [Remaining milestones](ROADMAP.md)

**KTPilot is a codebase context platform that preserves engineering decisions for developers and AI coding agents.**

KTPilot maps the files in a GitHub repository and helps teams document why the code works the way it does. Developers can trace an approved decision to its source and code revision. Coding agents can retrieve that same context through the MCP server.

The [hackathon MVP](MVP.md) follows one change from a GitHub checkout through guided KT and a feature map to a cited MCP response. The MCP demo uses real Codex sessions and synthetic evidence. The original SQLite CLI remains an independent rehearsal.

[Architecture and Codex MCP](ARCHITECTURE.md) · [Database](DATABASE.md) · [Four-week plan](ROADMAP.md) · [Current progress](memory/STATE.md) · [Development log](memory/LOG.md) · [Codex Evidence Pack](evidence/README.md)

[Open the hosted demo](https://ktpilot.vercel.app) · [Hosting and checks](HOSTING.md). Use fictional data with the development sign-in.

## Explore a handover

For a no-key presentation, follow the [90-second Orders walkthrough](DEMO.md). It covers interview recovery, approved evidence, export, Reverse KT and revision drift.

Use Node.js 26. From the repository root run `cd web`, `npm ci` and `npm run dev`. Open [the homepage](http://localhost:3000) and choose [the interactive walkthrough](http://localhost:3000/walkthrough) to try the fictional checkout simulation. Choose either response, compare the revised plan with the original note, then open [the explorer](http://localhost:3000/demo). Neither demo requires an API key. See [design decisions](DESIGN.md) and the [security overview](http://localhost:3000/security).

The demo area below the homepage hero links to the walkthrough until a public recording is available. Place a reviewed fictional demo at `web/public/ktpilot-demo.mp4` and optional English captions at `web/public/ktpilot-demo.vtt`, then rebuild. The video uses native controls and does not autoplay. Everything in `public` is downloadable. Keep credentials and real handover recordings out of this directory.

Start with **Calculate total**. Toggle **Original** to read the Hinglish note. Select **Coupon discount** and open **Impact** to see why its callers are conditional. Use **Questions** to find the rounding issue or **Ctrl/Cmd + K** to search for a function. Switch to Reports for a separate CSV example. The [workspace](DESIGN.md#phase-3-workspace) also has a list view. In Handover, select a decision ID to jump to its original record. In Questions, select a symbol and line to reach the corresponding question.

This read-only sample bundles pinned code excerpts, synthetic approvals and questions from saved analysis. It does not fetch the latest Supabase decisions. The Orders sample includes the payment hold only. Source links open GitHub. **Copy context** writes a sample excerpt to your clipboard.

See [frontend checks](AGENTS.md#frontend-checks) and [verification](evidence/2026-12-24-web.md).

## Create a KT project

See the [21 decisions and implementation phases](TRANSFER.md). In [Your projects](http://localhost:3000/projects), choose **New project** and enter a name and description. Review and save the draft before connecting a repository. Reopen it with **Edit draft**. Signed-out previews store fictional drafts in this browser only. Signed-in drafts are stored separately on the server.

For a signed-in project, choose **Connect and analyze**, review the pinned overview and choose **Approve overview** to start [KT question generation](TRANSFER.md#phase-5-kt-questions). Grant separate permission for private excerpts. The shared server Groq account allows five combined review and question starts per user per rolling hour.

Choose **Start or resume interview** under the approved overview’s questions. Return via **KT interviews** in Your projects. Try the [fictional interview](http://localhost:3000/projects/interview?sample=orders) without signing in. See [invitations and draft access](TRANSFER.md#phase-6-guided-interviews).

Use **Answer review** in a signed-in interview to [generate, review and publish structured answers](TRANSFER.md#phase-7-answer-review-and-publication). The interview workflow uses the shared server Groq key. Its local project publications are separate from the synthetic Python demo below.

Choose **Published knowledge** on a pinned project, or open the interview’s publication history. [Phase 8](TRANSFER.md#phase-8-published-knowledge) adds search, source-linked Ask KTPilot and a Markdown handover. [Explore the fictional Orders sample](http://localhost:3000/projects/knowledge?sample=orders) without signing in or using a model.

In Published knowledge, choose **Start Reverse KT** to rehearse three situations. Project owners can also choose **Check GitHub revision**. See the [Phase 9 guide](TRANSFER.md#phase-9-reverse-kt-and-revision-checks) for optional Groq generation and stale warnings.

## Sign in to a private workspace

[Sign in](http://localhost:3000/sign-in) to open [Your projects](http://localhost:3000/projects), even if you haven’t created a project yet. When you [create an account](http://localhost:3000/sign-up), select **Get started** in the [tour](http://localhost:3000/onboarding) and use **Next** to learn about feature maps, reviewed decisions and coding agents. **Go to my projects** opens the dashboard. The tour creates no drafts and grants no access.

You can preview the tour without signing in. To explore fictional data, open the [feature map](http://localhost:3000/demo), [questions](http://localhost:3000/demo?intent=transfer) or [approved notes](http://localhost:3000/demo?intent=receive).

Open [the private explorer](http://localhost:3000/workspace) after [setting up Clerk and FastAPI](BACKEND.md#private-web-explorer). A Clerk session identifies the user. A server-side access list selects the projects they can read. The inspector and Handover tab display approved Supabase notes, with original quotes, reviewers and outstanding questions. The graph and recorded analysis questions still use the pinned example code. The homepage and /demo remain public.

## Try guided KT

[Import pinned GitHub sources and generate review questions](INGESTION.md). With requirements-api.txt installed, run `python -m backend.analyze orders --offline --mode example` to replay three source-linked questions from a real Codex session. This uses no API key. Drafts stay separate from approved knowledge.

[Capture and approve developer answers through FastAPI](BACKEND.md#developer-answer-api). An approved answer publishes automatically with a separate writer. The CLI export below remains available for manual review.

## Evaluate handover knowledge

[Run the synthetic evaluation](EVALUATION.md) with `python -m backend.benchmark`. Compare twelve scenarios and two keyword search baselines offline. A saved Codex batch is available for the eight development cases.

## Database-backed MCP

[Set up FastAPI and PostgreSQL](BACKEND.md) or see the [hosted test evidence](evidence/2026-12-23.md#fastapi-and-pgvector). The database path uses a restricted reader, scoped grants and deterministic pgvector search. FastAPI runs locally. The following demo remains independent of the database.

## Try the read-only MCP demo

Run from this repository on Windows with Python 3.10+ and Git. Tested with Python 3.15.3 and Codex CLI 0.179.0.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-mcp.txt
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

These ten checks include real stdio client/server exchanges. After installation they need no network or API key. Without the SDK, the original seven CLI checks run and three MCP tests skip.

For live comparisons sign into the Codex CLI. Each command runs two ephemeral read-only sessions and consumes Codex usage. Only use these synthetic examples. Keep user configuration unchanged.

```powershell
.\.venv\Scripts\python.exe codex_smoke.py orders
.\.venv\Scripts\python.exe codex_smoke.py reports
```

The runner creates a temporary single-file Git checkout. Both sessions get the same code, revision and task. Only the second has the local stdio tool configured. Inspect the explanation as well as the IDs. The script checks a completed MCP call, scope, returned source and citation. It cannot grade the reasoning. [Observed comparisons](evidence/2026-12-23.md#phase-3--live-codex-comparison).

| Project | Ticket | Evidence expected only with MCP |
|---|---|---|
| Orders | Fix checkout rounding and tidy discounts | ORD-K17 explains why to keep the coupon module disabled and present. The rounding policy remains unknown. |
| Reports | Review CSV export headers | RPT-K42 explains why to keep exports headerless. Encoding remains unknown. |

For manual testing, `python demo_checkout.py orders` prints a disposable path and its Git SHA. Configure an MCP stdio client to launch the virtual environment's Python with arguments `-I /absolute/path/to/mcp_server.py --project orders --checkout <path> --revision <sha>`. Use only trusted demo checkouts. The only tool is `get_task_context(project, revision, task)`. It checks Git HEAD, cleanliness and exact file contents. A new commit or dirty tree requires a new checkout or reconciliation.

This is a synthetic prototype. Exact feature terms select one hand-authored knowledge record per project. No external data, accounts or embeddings are used by the server. Never use these local checks as production access controls.


## Try the first ticket

Python 3.10+ with SQLite support. No packages, API key or external services required. Run from the repository root.

```sh
python ktpilot.py
```

**Expected first result: RETRY (exit 1).** Both fictional handovers say “five”. Orders matches the five-second target. Reports reads back 5 ms. Pick new numbers and try again.

<details>
<summary>Show the correction</summary>

```sh
python ktpilot.py --orders 5 --reports 5000
```

Each service now reports 5,000 ms (exit 0). [Python's connection timeout](https://docs.python.org/3/library/sqlite3.html#sqlite3.connect) uses seconds. [SQLite's busy timeout](https://www.sqlite.org/pragma.html#pragma_busy_timeout) uses milliseconds. Invalid input exits 2. Each attempt starts fresh in memory.

</details>

## Run tests

See [strict TDD and CI](TESTING.md) for the full pytest, lint, type and integration suite. The following command runs only the lightweight unittest subset.

```sh
python -m unittest discover -s tests -v
```

## What works today

The terminal exercise reads effective settings from real in-memory SQLite connections. It measures configuration only. The transcript snippets and the unanswered policy question are scripted. The code question generator is available. The web explorer is available locally. Live revision tracking and release are planned. No employer data, uploaded repositories or employee assessments are involved.

## Review a synthetic handover

Use the project venv, a signed-in Codex CLI and the [demo checkout and database setup](BACKEND.md). Start with the bundled Orders questions. Capture reads one line from standard input and sends the question and answer to Codex. Use fictional data only. Credential screening is heuristic.

```text
python -m backend.analyze orders --offline --mode example
python -m backend.answers capture orders 1
python -m backend.answers show <id>
python -m backend.answers approve <id> <pending-fingerprint>
python -m backend.answers export <id> <approved-fingerprint>
```

Compare the original answer with the English decision, reason and restrictions. Use `reject` in place of `approve` if anything is wrong, then capture a new draft. Each command prints the current fingerprint until export. Pending and rejected answers stay in local files.

Export needs the clean seeded checkout identified by the path and revision in `private/orders.checkout` on separate lines. A trusted operator reviews `private/drafts/<id>.sql` and runs it once in the KTPilot Supabase SQL editor. Expect one returned reference. Zero rows means the matching search entry is missing. Verify retrieval through [hosted MCP checks](BACKEND.md) with active grants.

This single-developer demo uses local trust. Fingerprints catch accidental edits. They do not authenticate reviewers. New answers reuse the seeded feature's search terms and vector. The MCP reader retains read-only access.

## Static feature flow

With the [local API](BACKEND.md) and ingestion bearer token, GET /v1/projects/orders/revisions/876f77489d48bc233b1a3fd59536b7feae63fc87/flow returns linked nodes, inferred calls, disabled flags and plain text. Substitute reports for the second sample. This is a static map of one pinned Python file per project. Call order and upstream layers are unverified.

### Multi-file checkout

Use the same operator token with `GET /v1/projects/orders/revisions/38311ce47e245bb1718887b0494f3e942f9ff14a/flow`. This second revision maps five hash-checked files without executing the demo. The older Orders and Reports responses stay unchanged.

```mermaid
flowchart LR
  form[Checkout form] -->|POST /checkout/total| api[quote_total]
  api --> svc[checkout]
  svc --> store[cart_subtotal]
  store -->|SELECT| db[(cart_items)]
  svc --> price[calculate_total]
  price -. disabled .-> discount[coupon_discount]
```

1. The [form](https://github.com/ThisisNikkk/KTPilot/blob/38311ce47e245bb1718887b0494f3e942f9ff14a/fixtures/orders/checkout.html#L4) posts to the [FastAPI handler](https://github.com/ThisisNikkk/KTPilot/blob/38311ce47e245bb1718887b0494f3e942f9ff14a/fixtures/orders/api.py#L9). The handler calls an imported service under an alias.
2. The [checkout service](https://github.com/ThisisNikkk/KTPilot/blob/38311ce47e245bb1718887b0494f3e942f9ff14a/fixtures/orders/service.py#L7) reads the subtotal through [SQLite storage](https://github.com/ThisisNikkk/KTPilot/blob/38311ce47e245bb1718887b0494f3e942f9ff14a/fixtures/orders/store.py#L8) and passes the result to pricing.
3. [Pricing](https://github.com/ThisisNikkk/KTPilot/blob/38311ce47e245bb1718887b0494f3e942f9ff14a/fixtures/orders/pricing.py#L12) skips the coupon discount while its flag is false.

The response includes file dependencies, file-qualified nodes, inferred edges, complete paths, unresolved calls and plain text. Citations include the source line and exact quote. The graph describes static relationships, not observed execution order.

This version supports the pinned flat Python bundle, direct or aliased imports, literal HTML form routes, GET and POST decorators, direct ternary flags and a simple literal SELECT. Missing or ambiguous routes and dynamic SQL break the corresponding path. Third-party calls can remain unresolved. Arbitrary repositories, JavaScript requests, ORM queries and runtime tracing remain outside this demo.

### Impact through MCP

Use the [database-backed MCP setup](BACKEND.md) and ask get_task_context for `Change coupon_discount` or `Change cart_items`. A grounded Orders reply includes `feature_flow`. Its revision identifies the static five-file demo. The separate knowledge_revision identifies the granted single-file checkout. Both use the same pinned pricing content. Treat the wider graph as inferred.

The impact object traces incoming calls and separates direct, indirect and conditional callers. A live route takes precedence over a guarded one. Exact symbols drive selection, with pricing-topic fallbacks. Node knowledge lists reference approved source IDs in the parent result. Links use reviewed pricing line anchors and the original synthetic hold. Unmapped evidence stays at feature level. Reports, blocked requests and the offline MCP rehearsal have no overlay.

## Connected feature maps

From My Projects, open **Feature map** on a pinned draft. **Map** centers on one file with arrows pointing to its dependencies. **Network** shows all mapped files and highlights the selected file’s direct links. Each directed pair counts once even if several source lines support it. Use **List** or search to jump to a file. **Impact** follows static links in either direction. **Evidence** separates AI observations and inferences from the source lines supporting each link at the pinned commit.

For an existing map, choose **Project options → Rebuild map** to refresh static links. This does not rerun the model. To refresh a saved, unapproved AI overview, open **Review files** from the connection and choose **Reanalyze with AI**. Private excerpts require consent for each run. For JavaScript and TypeScript the overview prioritizes short branches, including nearby awaited assignments and the actions that follow. Citations link to up to eight consecutive lines at the pinned commit. Excerpts stay within the existing limit of 11,500 characters. KTPilot may omit findings with missing lines or unsupported wording. Verify each remaining interpretation against the code before approval.

**Code observation** identifies a finding derived from JavaScript or TypeScript syntax. KTPilot recognizes selected patterns such as conditional calls, error handlers that return a lookup result and default values. These observations take precedence over overlapping model claims. A review can contain only code observations even when Groq ran. **Evidence** shows the source behind each finding. Static analysis cannot establish what actually happened at runtime.

The map covers up to 120 eligible files. JavaScript and TypeScript use syntax trees. Python and Java import hints are approximate. SQL and documentation excerpts do not establish runtime behavior. Rebuilding the same selection can reuse identical Git blobs. Files removed from the selection can also appear in the change list. KT priorities use the number of potential dependents. This measure alone cannot establish business importance.

The owner can create or revoke a 30-minute read-only bearer token in Progress. The JSON-RPC endpoint at /projects/map/context supports initialize, notifications/initialized, tools/list and tools/call. Its get_task_context tool accepts project, revision and task. It returns up to five current published records with sources and potential dependent paths. Keep the token private. Creating a new token invalidates the old one. No client is connected automatically.

SQLite creates local tables on demand. Hosted installations require [the additional tables](web/map.sql) after the base schema and before deploying the routes. No hosted change is needed for local review.

Feature Map opens at 80% zoom. Handover opens the published knowledge page for the project. Questions opens saved project questions without fetching repository files. Review and interview setup are separate actions. File-specific questions remain in the inspector.

**Copy context** copies a local Markdown brief for the selected file. It includes pinned excerpts, static usage, simple defaults visible in function parameters, up to 20 paths in each direction, linked questions, and suggested checks. Only current approved notes for that file and repository revision are eligible. A changed or missing branch suppresses those notes. Review code and decisions before sharing the clipboard with any external tool.

If a map needs GitHub access, KTPilot tries to restore it and returns to the same project and file. GitHub may ask you to sign in or approve access. A failed rebuild leaves the saved graph available. See [GitHub access](INGESTION.md).
