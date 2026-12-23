# GitHub sample import and guided KT questions

This release reads two **synthetic Python files** from the public KTPilot repository. It never clones an arbitrary URL, checks out an entire repository, imports a Python module from GitHub or executes the source. The commit and expected SHA-256 values are pinned in [backend/ingestion.py](backend/ingestion.py).

| Project | Pinned source | Example question focus |
|---|---|---|
| orders | [pricing.py](https://github.com/ThisisNikkk/KTPilot/blob/876f77489d48bc233b1a3fd59536b7feae63fc87/fixtures/orders/pricing.py#L4) | Why are coupons disabled and when can the flag change? |
| reports | [export.py](https://github.com/ThisisNikkk/KTPilot/blob/876f77489d48bc233b1a3fd59536b7feae63fc87/fixtures/reports/export.py#L6) | Which default CSV settings are required downstream? |

## Try it

From the repository root install `requirements-api.txt` in a virtual environment and activate it. No database or model account is needed for these CLI replays. Each replays a checked-in live Codex result, checking the local sample against its GitHub digest.

```sh
python -m backend.analyze orders --offline --mode example
python -m backend.analyze reports --offline --mode example
```

To fetch or reuse a pinned GitHub sample and see a labelled hand-authored question, run `python -m backend.analyze orders`. For a **new** analysis choose a provider explicitly. These live modes consume usage.

- `python -m backend.analyze orders --mode codex` uses the signed-in Codex CLI in a temporary read-only session. This mode is limited to the local command.
- `python -m backend.analyze orders --mode openai` uses the OpenAI Python SDK and [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs). Set OPENAI_API_KEY and KTPILOT_MODEL server-side for a compatible model.
- `python -m backend.analyze orders --offline --mode replay` verifies and replays the last locally accepted response for the pinned project. It never silently uses the checked-in example.

## FastAPI

Follow the [backend setup](BACKEND.md) for the existing API startup and database configuration. Set a separate high-entropy KTPILOT_INGEST_TOKEN for the local operator. Missing configuration disables these endpoints. Send it in the Authorization header with the Bearer scheme. A context reader grant is not an operator token. Do not expose the local API or copy tokens into requests in public examples.

1. POST `/v1/projects/orders/snapshots` with an empty JSON object. The result contains project, repository, revision, path, digest and code findings. Replace orders with reports for the second sample. No user-specified URL or ref is accepted.
2. POST `/v1/projects/orders/revisions/{revision}/questions` using the revision returned above. Use `{"mode":"fixture"}` for a hand-authored prompt, `{"mode":"openai"}` for a paid SDK call, `{"mode":"replay"}` for a validated local result, or `{"mode":"example"}` for a checked-in replay. The last mode works with the bundled source even before import.

The cache defaults to `private/imports/<revision>/<project>` relative to the launch directory. KTPILOT_IMPORT_DIR overrides the root. Only verified source and validated output are stored. Clean imports reject redirects, oversized or changed files. Repeated imports verify cached bytes. A different revision, modified cache or mismatched replay fails closed. A failed model run leaves the source accessible.

## Interpretation

Static analysis uses the Python AST to locate function definitions, call sites and disabled boolean flags. These are syntactic observations, not proof of execution. The model receives only the selected line, symbol and quote records. It gets no answer key. Every question must match an observed reference, and each citation is rebuilt from the trusted manifest. Questions stay unanswered. Neither insights nor inferred reasons enter approved knowledge, Supabase or MCP automatically.

The wording checks are heuristics for the synthetic examples. They cannot establish factual accuracy or question completeness. The Reports run asked about CSV compatibility and missed the specific header question. A developer still needs to review the questions and supply the missing context. To change samples, review the files, commit, hashes and tests together and regenerate any stale examples. Keep live requests outside CI.
