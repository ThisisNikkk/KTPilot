# 23 December 2026 · Knowledge evaluation

22:52 IST · The builder requested a separate Option B branch and twelve failing scenarios before implementation. Started codex/knowledge-evaluation at 5be4e70, the verified main revision after hosted publication. Codex used Python, PowerShell and Git. Parent model identifier, effort and token totals unavailable.

Acceptance · Compare two fictional observations within or across projects. Normalize units, distinguish equivalent settings, legitimate differences and same-scope conflicts. Abstain on missing, stale or unapproved support. Show exact sources for supported comparisons. Never mark a synthetic comparison verified. Freeze the third case in each category before implementation. Keep labels outside requests.

Red 1 · python -m pytest -q tests/test_evaluation.py --tb=short collected all twelve tests. Every case failed at HTTP 404 before any evaluator code was added. Expected HTTP 200 with the case-specific classification, values, citations and review state.

Green 1 · All 12 passed in 3.73s with the initial read-only synthetic comparison endpoint. This is a deterministic check on curated source text, not a measure of AI accuracy.

Acceptance 2 · Match proposed AI extractions by reference regardless of order. Withhold a conclusion for fabricated quotations, wrong values, missing locations, incorrect scope, stale revisions, duplicates or omissions.

Red 2 · python -m pytest -q tests/test_evaluation.py --tb=short reported 7 failed and 14 passed. The request schema rejected all candidate sets with 422, including correctly reordered evidence.

Green 2 · The same focused suite passed 21 tests. Operator authorization and split checks also passed.

Acceptance 3 · Report every case against both searchable notes and project-filtered keyword retrieval. Evaluate a batch of model extractions only on development examples. Keep labels, review fields and reserved examples out of the prompt. Never silently discard unexpected or duplicate references.

Red 3 · python -m pytest -q tests/test_evaluation.py -k "benchmark or extraction or batch" failed all three new cases because the benchmark module was absent.

Green 3 · All 24 focused tests passed. Ruff and mypy also passed. Offline run matched all 12 expected outcomes. The first live development-only Codex batch contained 16 of 16 exact synthetic statements and matched 8 of 8 outcomes after deterministic comparison. No retries. CLI reported 12,385 input, zero cached, 615 output and zero reasoning tokens. Exact CLI model, effort and cost unavailable. First reviewed extraction preserved in fixtures/evaluation-codex.json. No reserved sources submitted.

Acceptance 4 · An offline replay of saved CLI output must re-evaluate its claims without trusting its recorded scores.

Red 4 · python -m pytest -q tests/test_evaluation.py -k replay failed. The loader accepted a bare batch but rejected the CLI's own report with a validation error.

Green 4 · All 25 evaluation tests passed. Both the saved first report and the reviewed batch replayed offline. Full regression at 22:59 IST passed dependency checks, Ruff, mypy on 21 files, 70 tests and 13 subtests, both SQLite exits, disposable PostgreSQL, pgvector and MCP. Combined coverage 78%, comparison 90%, benchmark 92%.

## Retrieval observations

The two baselines ran on the same twelve synthetic notebooks. Across 18 project queries, unfiltered keyword search returned 34 hits including 11 wrong-project hits. Filtering by project returned 23 hits, no wrong-project hits, one stale and one unapproved hit and one empty query. Counts describe returned hits, not distinct statements. The evaluator withheld advice on M1, M2 and M3 and flagged all three conflicts for review.

The model copied structured settings. Deterministic rules classified them. Four cases are reserved for a later model comparison. Results do not measure free-form KT understanding or performance on real projects. See the [case table and commands](../EVALUATION.md).
