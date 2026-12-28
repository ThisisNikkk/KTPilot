# 27 December 2026 · Phase 8

Request summary: published knowledge workspace, Markdown handover and source-linked Ask KTPilot using limited shared Groq with no Codex calls. Reconciled previous Phase 7 response with local publication evidence.

Red before implementation: web npm test failed on missing knowledge/api/route. Require scoped, approval-verified records across read, export and Ask, pinned source links, unknowns, stale and conflicting records, shared quotas and revocation. npm run e2e -- knowledge.spec.ts timed out on missing Explore published sample. Require offline mobile filtering, citations, unknown response and downloaded Markdown.

Initial green: npm test 27 passed. TypeScript noEmit passed. npm run e2e -- knowledge.spec.ts passed on mobile Chrome using synthetic data. Test server released during teardown.

Additional red: npm test returned 200 instead of 409 when exporting a previous version after a new publication. npm run e2e -- knowledge.spec.ts could not see the linked coupon entry when the Pricing filter hid it. Require snapshot consistency and accessible navigation from filtered results.

Green: npm test 27 passed including changed export version and mid-request revocation. npm run e2e -- knowledge.spec.ts passed after clearing hidden filters and focusing the selected record. The API test uses isolated SQLite, mocked Clerk and Groq, project and guest identities, stale and altered publications and explicit unknowns. Offline sample uses two fictional questions and pinned sample lines.

Implementation summary: dashboard and interview entry points, published knowledge reader, Markdown download and Groq reference selection. Current status compares the saved project pin only. Conflict detection uses matching questions and differing decision or exception text. No live Groq relevance evaluation, hosted writes, external messages, push or CI run.

Development used Codex GPT-6. Effort and session tokens unavailable. Tools included PowerShell, Git, Python, Node, Vitest, Next, Playwright and disposable PostgreSQL. Groq configuration uses GPT-OSS 120B, low effort and up to 1,800 completion tokens, with no live model requests in verification. Offline npm ci dry run reported up to date. Venv pip check, Ruff, mypy, pytest (96 passed with 13 subtests), unittest (10 passed), CLI default (1) and --reports 5000 (0) passed.
Final verification passed. npm run build including TypeScript and npm run e2e (30/30). Released local test server during teardown. Disposable backend.integration passed including MCP parity and stopped PostgreSQL. Git diff --check passed. No files staged.
