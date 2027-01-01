# Priority 2 verification · 30 December 2026

The builder requested hosted verification after the [paired Orders run](2026-12-30-hosted-orders.md) and limited live access checks to the owner and anonymous requests. That run established paired changes and grant denial. This pass checked persistence and the remaining user-facing paths. No edits to production code, grants, repository pins or published wording.

## Live owner and anonymous results

- Reloaded the private Orders checkout demo. GitHub Check matched main at 8fa029969245ecd62f846059faba9bdc9ba53bd2. A successful read does not establish token expiry or rotation.
- Asked whether COUPONS_ENABLED could be enabled now and what remained unknown. Hosted Ask showed ORD-K17, pending client payment and no activation date or permission. The publication and answer both linked [pricing.py line 7](https://github.com/ThisisNikkk/KTPilot/blob/8fa029969245ecd62f846059faba9bdc9ba53bd2/fixtures/orders/pricing.py#L7). One fictional Ask request through the Groq-enabled UI. No new extraction or publication.
- Started local Reverse KT in the hosted workspace. Compared a hold-and-consult response against the decision, reached all three scenarios, ended practice and reloaded. Question and practice state cleared. One current publication survived.
- Keyboard only from Skip to content through original evidence, impact link, List, file questions and Project options → Project progress → Interview. Reopened one published answer and four open questions. Continue interview in the question panel was plain text. The progress link was operable. Keyboard checks also covered Ask and practice comparison. No formal accessibility audit.
- At a 360 × 800 browser viewport, measured equal document and client widths (345 CSS pixels with scrollbar) on Handover, Ask results, practice, map, list, question panel, public home, sample interview, stale knowledge and both sample flows. Restored viewport. No physical device test. A control index changed on refresh and a map wait timed out. Fresh observations confirmed navigation and the keyboard pass reached the destination.
- Anonymous POST requests to /projects/knowledge/api for read and export returned 401, private no-store and no decision, pricing path or payment markers. Initial sandbox DNS failure resolved with approved network access. No second signed-in identity used.

## Hosted public sample and limits

Replay disconnected the scripted ORD-K17 link. A temporary fictional Hinglish dispatch hold survived reload. Restored the initially empty answer and verified 0 answered, 0 skipped and 3 open after reload. This measures storage only. The sample uses separate prepared evidence and no provider calls for this flow.

Simulate branch change marked both publications stale, blocked Reverse KT and answered the coupon query with “Only older evidence is available”. Reset simulation restored both current records and removed the prior answer but kept the typed question. Repeating it showed the sample QA rule at line 4, distinct from the private project. Switching to Reports showed headerless CSV guidance and switching back restored checkout. These are separate recovery controls. A single clean reset of every session field was not established.

[Branch checks](../web/app/projects/knowledge/server.ts) apply to the entire branch. No live branch mutation. The sample cannot prove selective survival of unaffected records. Actual OAuth expiry and renewal remain unobserved. See [mocked renewal coverage](2026-12-29-shared-refresh.md). A second authenticated account remains outside the selected scope.

## Local supporting evidence

- Project venv python -m pytest -q tests/test_evaluation.py tests/test_language.py passed 33. Both python -m backend.benchmark and python -m backend.benchmark --replay fixtures/evaluation-codex.json exited 0. The first covers 12 labelled cases, the second eight saved development cases. Preserved [first held-out results](2026-12-23-language.md) for four reserved cases. No new live reserved run. English, Hindi and Hinglish checks cover six specific hold/enable statements and one English uncertainty case. They do not verify arbitrary translation or identifier retention.
- python -m backend.web_integration --pg-bin with the bundled absolute path passed three checks and shut down disposable PostgreSQL. Node 26.5.0 npm test in web passed 57 tests in 15 files, including mocked rejected GitHub reads. No hosted tamper tests.
- PowerShell, Git, Python, Vitest and in-app browser. GPT-6 Codex, effort, parent totals and hosted inference usage unavailable. Verification and documentation only. No change to product behavior, deployment or CI run.
