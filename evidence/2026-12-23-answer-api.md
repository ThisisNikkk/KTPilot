# 23 December 2026 · FastAPI developer review

20:09 IST · Builder requested strict test-first implementation on a separate branch. Previous CLI commit 6da37e6 passed both CI jobs and required manual publication. Codex used PowerShell, Python and Supabase documentation. Parent effort, exact model and usage unavailable.

Acceptance 1 · Require project-specific developer access. Capture a private draft, display its original, structured translation and verified revision, reject only an exact review, and keep sensitive inputs out of errors.

Red 1 · python -m pytest -q tests/test_answer_api.py --tb=short failed both tests. Missing routes returned 404 instead of 401 and 422.

Green 1 · Both API tests passed after adding stale approval checks. Running with tests/test_answers.py exposed the CLI's exact-type filter hiding the earlier blank-input message. Keep the existing CLI regression.

CLI correction verified · All ten focused tests passed.

Acceptance 2 · Recheck the snapshot, deny owner and reader writes, automatically publish with a limited role, roll back partial failures, support safe retry, and retrieve the exact evidence through MCP.

Red 2 · pytest tests/test_answer_api.py -k changed_checkout returned 503 instead of 409. The disposable backend.integration run initially failed early because restoring all environment variables dropped an empty Git config value on Windows. Limited the harness to its own settings. The next run reached the intended missing ktpilot_publisher assertion.

Green 2 · Eleven focused cases passed. Disposable integration passed automatic publication, rollback on a failing constraint, retry, reader and owner denial, read-only MCP parity, revocation and scope tests. Supabase connector checked existing tables and RLS. Rehearsed the generated 001_context to 002_publisher SQL with privilege assertions and ROLLBACK. Confirmed 001_context, no publisher role and three claims afterward. Two advisor warnings about executable security-definer functions did not identify the private schema. No live publication.

Acceptance 3 · Preserve the reviewed fingerprint during recovery, fail closed on edited approved data, and reconcile a lost acknowledgement without a duplicate.

Red 3 · pytest tests/test_answer_api.py -k retry returned a different fingerprint after a failed publish. A fresh GET could not drive a safe retry.

Green 3 · Four API cases passed. The disposable HTTP and MCP test also recovered after clearing the local acknowledgement of a committed write. By 20:19 IST dependency checks, Ruff, mypy on 19 files, 45 tests and 13 subtests, pgvector, MCP and both SQLite exit checks passed. Combined branch-aware coverage was 77%, review 95% and publisher 94%.

Live capture · An in-process FastAPI request with the synthetic QA example used the signed-in Codex CLI. HTTP 201 returned a pending answer requiring written QA approval, no invented reason and a null reference. Publication disabled. CLI-reported usage was 11,691 input, 52 output, zero cached and zero reasoning tokens. Default CLI model and effort unavailable.

Outcome · Branch-only implementation. Local project tokens represent demo developers. Hosted activation still requires migration, separate writer provisioning and a specifically approved draft. No main merge or live data write.
