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

- Live Codex repository analysis is disabled. Historical examples remain available for offline replay. Signed-in connected repositories use [Groq](TRANSFER.md#phase-4-ai-review).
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

## GitHub App picker

For signed-in local testing, configure Clerk as described in BACKEND.md and register a GitHub App with read-only Contents and the required read-only Metadata. Disable webhooks. Set the user authorization callback to http://localhost:3218/projects/github. Install on selected repositories only. Keep the following settings in ignored web/.env.local and restart Next on the same port.

- GITHUB_APP_ORIGIN set to http://localhost:3218 without a trailing slash
- GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET from the app's OAuth settings
- GITHUB_APP_SLUG from the public app URL

Use HTTPS away from localhost. Never expose a secret through NEXT_PUBLIC_ or paste it into chat. Open /projects, create a draft, choose Connect repository and authorize the app. Refresh after changing installation access. A URL filters the authorized list locally. Select a branch and verify the commit before saving. If it moves, retry and review again.

The local demo uses a single server process. OAuth state and PKCE expire after ten minutes. With a private 64-hex-character KTPILOT_GRANT_KEY, local grants are encrypted in SQLite. Otherwise they stay in memory until restart. A GitHub refresh token allows renewal on demand within the same signed-in session until refresh expiry. Nonrenewable tokens retain the thirty-minute cap. SQLite retains the project selection. Recheck permissions before any future content retrieval. Lists exceeding twenty pages fail closed. Signed-out preview offers offline samples and public GitHub lookup. Paste a repository URL and choose Find repository. The browser requests metadata and branches directly from GitHub without credentials and checks the revision again on save. Preview selections stay in browser storage. No code is fetched or executed by this picker.

The [hosted app](HOSTING.md) stores expiring session grants encrypted in the private database across Vercel instances. The public URL path needs no GitHub App authorization.

Feature Map uses the saved graph when one exists. During a build, GitHub 401 responses on authenticated repository, tree and file requests share one renewal attempt for the request. The server retries the rejected read with the new token. If access is still unavailable, the browser can make one GitHub authorization round trip and resume the map with the selected file. The server stores pending state separately from the existing session grant. Cancellation or another authorization failure stops automatic redirects. GitHub can still require a sign-in or restored permissions. Public URL connections never use the GitHub App token.

All authenticated repository, branch, tree and file reads now share the same retry rule, including source checks before overview and question generation. Handover can resume its revision check after authorization. Writes and model requests stay outside the retry.
