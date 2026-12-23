# 23 December 2026 · GitHub ingestion and guided analysis

14:24 IST start. The builder requested GitHub ingestion and AI analysis with failing tests first. The previous close published strict TDD and verified both runners on 876f774. Codex used PowerShell, Git and Python. Parent model, effort and usage totals were unavailable.

## Red 1 · GitHub intake

Before adding routes, ran python -m pytest -q tests/test_ingestion.py --tb=short. Corrected four unrelated Starlette test teardown errors by isolating the test state. The clean rerun had six failures. The missing endpoint returned 404 instead of importing approved code, checking operator access and scope, or rejecting tampered and failed downloads. No product changes yet.
Green 1 · Initial rerun still showed 404. Registered the missing router on the lifespan-enabled FastAPI app. The same six tests passed. The verified cache is local and separate from reviewed claims.
Live intake check · A clean cache retrieved only the two allowlisted files from GitHub at 876f774. Verified hashes, eight Orders findings including the disabled flag at line 4 and three Reports findings including writerows at line 7.

## Red 2 · Question validation

14:28 IST. Installed OpenAI SDK 3.76.1 in the local test environment. Before implementing question generation the same focused pytest command returned ten new failures on the missing question route and six passing intake cases. Cases cover authorization, provenance, private model input, malformed output and stale replay. Live API credentials unavailable.
Green 2 · Sixteen focused tests passed. SDK transport was mocked. Verified drafts only, with no write to approved knowledge.
## Red 3 · Local Codex and offline CLI

14:30 IST. Focused run with -k "live_cli or offline_command" failed twice before implementation. The Codex provider fell through to missing SDK configuration (503) and the offline entrypoint was absent. Acceptance requires a temporary read-only session with only source input, scrubbed environment, validated replay and an offline command.
Green 3 · Both command tests passed, then all 18 ingestion and analysis tests passed.
14:31 IST · Verified two live, ephemeral, read-only Codex calls from the CLI using only the synthetic code facts. No SDK key configured. The CLI default model identifier and effort were not exposed. Orders used 11989 input and 143 output tokens. Reports used 11817 input and 54 output tokens. Both reported zero cached, cache-write and reasoning tokens. These figures cover only the respective CLI turns. Orders asked three questions about feature activation and rounding. Reports asked one about CSV compatibility without specifically asking about headers. This is a coverage gap, not proof of completeness.

## Red 4 · Reproducible demonstration

Before bundling live outputs, ran the focused suite with -k "example or bundled or unverified_import". Four unsafe-download checks passed. Two requests for example mode failed with 422 and the CLI rejected the missing example option. Require an offline replay with actual source checks on a fresh checkout.
Green 4 · Automatic approval review initially hit a usage limit before writing files. After resuming at 19:44 IST, added reviewed synthetic replays and validated the original source hashes. All seven focused cases passed. Ruff and mypy passed.

## Verification after resume

19:46 IST · Windows regression completed 33 pytest tests with 13 subtests. Dependency, lint, 16-file mypy, CLI (1 then 0), disposable PostgreSQL and MCP parity checks passed. Combined local coverage was 70%. A separate HTTP run started FastAPI with a disposable database and an empty cache. The two live GitHub downloads yielded 8 and 3 findings, one fixture prompt each and 3 and 1 example questions. Both database clusters stopped. No hosted claims were changed.

See [runbook](../INGESTION.md), [Orders result](../fixtures/orders/analysis.json), [Reports result](../fixtures/reports/analysis.json) and [tests](../tests/test_ingestion.py). The OpenAI API provider was tested with a stub, not a live key. The local Codex sessions were real. Analysis is limited to the two synthetic sources. Question validation checks evidence and formatting, not full semantic correctness.
