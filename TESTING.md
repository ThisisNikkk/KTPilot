# Testing KTPilot

## Red, green, refactor

Before adding behaviour or fixing a defect, write down one observable acceptance criterion. Add a focused test and run it against unchanged behaviour. Read the failure and record the command, expected behaviour and actual failure in dated evidence. If the test already passes, investigate whether the behaviour exists or the assertion misses the requirement. A broken environment is not a red test.

Make the smallest change that passes the test. Repeat the focused run. Refactor only while green and run the full checks below. Document failed attempts, fixes and any remaining uncertainty. Never skip a failure to obtain a green run. Preserve corrective tests. For documentation-only changes, review accuracy and links. For configuration changes, test the configuration or exercise its effect. When a live service is the only way to reproduce a problem, capture a sanitized example and write an offline regression first.

The developer can verify implementation order from dated red and green records. A passing workflow checks the submitted revision and cannot establish test order.

## Run locally

From the root, use a virtual environment and install the test requirements. Use its Python interpreter for every command. On Windows the existing interpreter is `.\.venv\Scripts\python.exe`.

```sh
python -m pip install -r requirements-dev.txt
python -m pip check
python -m ruff check .
python -m mypy
python -m pytest -q tests/test_ci.py
python -m pytest
```

For a specific test run `python -m pytest -q tests/test_ci.py::test_ci_runs_on_push_and_pr_with_read_only_access`. The original `python -m unittest discover -s tests -v` remains a lightweight check and does not collect pytest functions.

For a complete coverage run use a clean checkout or erase old coverage data first. Supply an absolute path to a trusted PostgreSQL bin directory with pgvector installed, as described in [backend setup](BACKEND.md). On the original workstation the relative path is `private/tools/pg/pgserver/pginstall/bin`.

```sh
python -m coverage erase
python -m coverage run -m pytest
python -m coverage run -m backend.integration --pg-bin <postgres-bin>
python -m coverage combine
python -m coverage report -m
```

Coverage includes branches. Isolated child processes and manually invoked live services can run outside instrumentation. Read the per-file results alongside behaviour checks. Coverage is reported without a minimum threshold.

## GitHub Actions

[CI](.github/workflows/ci.yml) runs on pushes, pull requests and manual dispatch. Jobs run on Linux with Python 3.12 and Windows with Python 3.15. Both check dependencies, Ruff, mypy, MCP import and pytest. Linux adds an isolated PostgreSQL cluster, Alembic migrations, FastAPI, vector lookup, grant checks and MCP parity. The Linux-only wheel supplies native PostgreSQL binaries. Its hash is pinned for that runner. Neither job needs database or AI credentials.

Never use hosted Supabase, paid inference, a signed-in Codex account or real handover data in routine CI. Keep live demonstrations separately authorized, labelled and documented. The web job runs npm ci, npm test, a production build and Playwright without account credentials. The hosted smoke spec runs only when requested separately. Check the exact remote commit and workflow conclusion before claiming CI passed. A workflow does not itself enable branch protection.
