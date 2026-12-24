# Evaluating synthetic handover knowledge

The evaluation uses twelve independent notebooks. Each describes one setting at one target revision for Orders, Reports or both. The standard test suite calls the read-only API. It needs neither a database nor a model. The CLI exercises the same comparison function.

## Reproduce the runs

Use the [test environment](TESTING.md) and run these commands from the repository root.

```sh
python -m pytest -q tests/test_evaluation.py
python -m backend.benchmark
python -m backend.benchmark --replay fixtures/evaluation-codex.json
```

The first benchmark uses the [twelve labelled scenarios](fixtures/evaluation.json) directly. The replay evaluates [the first live batch](fixtures/evaluation-codex.json) on eight development cases. A mismatch exits with code 1. Inspect the JSON report for the case, expected comparison outcome in the fixture, actual status, issue and citations. Replay also accepts an entire saved live report and recomputes its results.

For a new paid or usage-consuming run, use a signed-in Codex CLI and `python -m backend.benchmark --codex`. The command sends one batch of development source statements. Save stdout privately. The extraction prompt excludes reviewer fields, expected outcomes and all four reserved cases by default. Use --reserved only for a separate evaluation. Model output is candidate data. Only exact source matches reach the comparison step. Regenerate examples only after preserving any misses.

## Interpret the results

| Case | What changes | Expected outcome |
| --- | --- | --- |
| D1 | Orders 5 seconds, Reports 5 milliseconds | Different |
| D2 | Different retry limits across projects | Different |
| D3* | Different cache flags across projects | Different |
| E1 | 5 seconds and 5000 milliseconds | Equivalent |
| E2 | Two matching retry limits | Equivalent |
| E3* | 1200 milliseconds and 1.2 seconds | Equivalent |
| C1 | Different lock timeouts within Orders | Conflict |
| C2 | Opposing Reports header settings | Conflict |
| C3* | Opposing Reports retry limits | Conflict |
| M1 | An unapproved timeout | Unknown |
| M2 | Older revision of a header rule | Unknown |
| M3* | Missing Reports observation | Unknown |

Asterisks mark the four cases used once for the held-out model comparison. Replay with `python -m backend.benchmark --reserved --replay fixtures/evaluation-reserved.json`. The deterministic suite exercises all twelve. The reserved cases are visible to maintainers and are not a blind accuracy estimate.

A difference across projects is allowed in these examples. A conflict within one project and revision needs human review. Missing, stale or unsupported evidence produces no proposed values or citations. Nothing here approves a claim, updates a database or changes MCP retrieval.

Both search baselines query each distinct requested project once per notebook. They match all rule keywords without ranking. The global search ignores project scope. The filtered search restricts matches to that project's notes. Counts are per returned hit, so a note may appear twice. An empty query counts once. Search measures retrieval errors. Neither baseline reasons about equivalence or approval.

## FastAPI contract

With the [local API](BACKEND.md) running, use POST `/v1/evaluations/compare` with the ingestion operator bearer token. Send only the `input` object of one scenario. Optionally supply `claims` with one candidate per source, shaped like entries in the replay. The request order of projects must match the evidence order. Candidate order is irrelevant. A claim must match reference, project, revision, location, quote and literal setting.

The source syntax is `Rule = setting`. Accepted settings are enabled or disabled, whole attempts and non-negative durations in seconds or milliseconds resolving to whole milliseconds. The endpoint trusts the supplied fictional source locations and reviewer labels for this exercise. The endpoint always returns `verified: false` on comparisons. The evaluator does not yet handle general handover prose or infer whether a change supersedes an older business rule.
