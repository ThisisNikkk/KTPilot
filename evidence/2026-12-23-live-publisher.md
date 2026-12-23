# 23 December 2026 · Hosted publisher acceptance

22:31 IST · Builder requested activation of the restricted writer, explicit approval before publication, a live Codex MCP readback and a merge only after successful verification. Previous feature revision b70a19b passed [both CI jobs](https://github.com/ThisisNikkk/KTPilot/actions/runs/51360907295). Codex used PowerShell, Python, the Supabase connector, Git and GitHub. Parent model identifier, effort and usage unavailable.

## Activation

Checked the dedicated project's migration version, roles, RLS, initial three claims and expired grants. Generated a random writer credential and stored it in Windows encrypted storage outside Git. The first activation statement failed to parse because a string replacement changed a dollar-quoted SQL block. Corrected the assembly and applied the rehearsed Alembic SQL and separate login in a transaction. Verified 002_publisher, publisher membership, no reader INSERT on claims and no publisher UPDATE on claims. The writer saw zero source rows before scope was set. Renewed two 30-minute read grants. Two existing security advisor warnings for executable security-definer functions remained. Neither named the private schema.

## Live capture

Sent synthetic Orders question 3 through the loopback FastAPI server. A read grant was denied capture. Codex translated the developer answer into a rule to keep fractional cents until final rounding to avoid double rounding. The pending draft stayed local, GET reproduced the review, and both existing Orders constraints were unchanged. CLI-reported usage was 11,696 input tokens, 43 output, zero cached and zero reasoning. CLI model and effort unavailable. Requested approval for that exact draft before publishing.

## Pre-publication checks

By 22:37 IST the regression rerun passed dependency checks, Ruff, mypy, 45 tests, 13 subtests, disposable PostgreSQL with pgvector, simulated approval and rollback, lost acknowledgement recovery and both SQLite exit checks. Combined coverage was 77%. Hosted Orders and Reports API results matched real stdio MCP, the wrong grants were denied and pooled reader scope reset. The new answer was still awaiting approval. No merge at this point.

## Approved live publication

22:38 IST · Builder approved the exact synthetic rounding draft and requested FastAPI publication, live Codex verification and a merge after testing. The API stored approval but returned 503. Supabase showed zero rows for the reference in all three tables. An always-rollback diagnostic reported SQLSTATE 42501 on the private schema. The NOINHERIT writer cannot resolve a qualified table name before SET ROLE.

Acceptance · A login with explicit role selection and no schema access of its own must publish an approved answer. Preserve owner and reader denial and retry safety for both login configurations.

Red · python -m backend.integration --pg-bin <disposable-pg-bin> failed at the new explicit writer approval. Expected HTTP 200, got the same unconfirmed publication response as the live API.

Green · The identical isolated run passed after resolving the table by catalog OID for the initial privilege check. Explicit role selection succeeded. The original login and reader checks remain in place. No new grants were required.

The original approval fingerprint was retried through FastAPI. HTTP 200 returned the approved evidence reference. An independent Supabase count found one source, one claim and one search entry for that reference, bringing Orders to three claims. Verified the original quote, structured translation and reviewer through the API. The live MCP result matched the API. A Reports grant failed on Orders and Reports retrieval excluded the new reference.

A read-only Codex CLI session called get_task_context and cited all three decisions. It preserved the payment hold and written QA requirement, applied the new rule to retain fractional cents until final rounding and left the half-cent tie policy unknown. The session reported 36,921 input tokens including 32,378 cached, 364 output and zero reasoning tokens. CLI model and effort unavailable. No code edits in the synthetic checkout.

22:42 IST · Local merge candidate passed dependency checks, Ruff, mypy on 19 files, 45 tests and 13 subtests, isolated PostgreSQL and pgvector integration, MCP, and the two expected CLI exit codes. Coverage including branches was 77%.
