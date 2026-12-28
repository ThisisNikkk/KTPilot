# 27 December 2026 · Phase 9

Request summary: Reverse KT scenarios and repository revision checks with stale warnings. Shared Groq, per-user limits and no Codex. Reconciled Phase 8 final response with local evidence.

Red before implementation: web npm test failed in github.test.ts and knowledge.test.ts. Public checks returned the picker instead of a matched or missing branch, the private check used client input, and practice returned 400 instead of quota and validated scenario responses. Require a read-only comparison against the owned saved branch, a persistent warning across workspace/export/Ask/practice, and authorized, quota-limited hypothetical prompts using only current publications. npm run e2e -- knowledge.spec.ts -g Reverse timed out waiting for Start Reverse KT. Require three local exercises with pinned review and a reversible sample warning.

Green: npm test 27 passed. TypeScript noEmit passed. npm run e2e -- knowledge.spec.ts passed both mobile and rehearsal checks. Ports released during test teardown.

Further red: npm run e2e -- -c verify.local.ts knowledge.spec.ts -g signed-in first timed out loading the isolated fixture. Rerun reached the mocked Groq scenario but failed waiting for Proposed next step. Require targeted feedback using approved exceptions when the learner proposes an exception and verify response privacy through a simulated signed-in branch check.
