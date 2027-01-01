# Repository connection and deletion · 1 January 2027

Previous reply confirmed the dashboard release. Builder requested a local repository flow redesign using Taste and Apple Design and a project deletion option. Solo Codex GPT-6, current turn, effort and token totals unavailable. PowerShell, Git, Next, Vitest, Playwright and disposable PostgreSQL.

Acceptance — separate GitHub authorization from access management, identify the project and revision, preserve consent and the preview path on phones. Require explicit confirmation from Edit draft. Cancel preserves edits. Only an authenticated owner may remove a saved draft, breaking project access without touching GitHub or immutable records.

Red before implementation. In web, vitest run projects.test.ts -t 'delete project' and backend.web_integration with the local PostgreSQL bin both failed on missing deleteDraft. In the isolated no-key copy npm run e2e -- projects.spec.ts -g 'repository steps' failed because the project name was not presented separately.

Green. Same focused runs passed. Disposable PostgreSQL passed four tests. In web, TypeScript produced no diagnostics and npm test passed 63 tests. The isolated mobile test covered preview creation from a fixture, repository choice, saving a branch and deleting after cancel. A separate ignored fixture used mocked authorization and private repository data. Chrome showed the read-only notice, authorization link and separate management action at 1152 and 360 pixels. Private analysis remained disabled until consent. A second Next startup found port 3000 already occupied. The existing local dashboard returned 200.

Implementation removes the selected draft and clears its indexed inputs from the current browser. Project lookups and grants require a matching draft. Secondary data such as map snapshots, interviews and reviews is retained. Existing hosted databases need web/delete-draft.sql. No live GitHub authorization, hosted database mutation or deployment.

Isolated web copy passed npm run e2e -- projects.spec.ts github.spec.ts (8 tests) and npm run build. Response summary — local preview opened, delete available from Edit draft, hosted grant pending.

## Release

Previous reply reported the local redesign and pending database grant. Builder authorized the grant, main push and Vercel production. Same model, effort and token visibility as above. Used Supabase skill, changelog and docs, Supabase connector, PowerShell, Git, Chrome, GitHub Actions and Vercel CLI.

Checked production privileges before and after migration grant_kt_web_runtime_draft_delete. Only the runtime gained DELETE on kt_web.drafts. The anonymous and authenticated roles had no draft DELETE, and none of these roles had DELETE on approvals or publications. Verified migration history. No hosted records were deleted. Existing advisor warnings for public.rls_auto_enable() were outside the permission change.

Verified remote base and Vercel project. Staged web archive passed npm ci, 63 unit tests and production build. Python venv passed pip check, Ruff, mypy, 96 pytest tests with 13 subtests, 10 unittest tests, CLI exit checks 1 and 0, and both disposable PostgreSQL suites including runtime deletion.

All 68 isolated Playwright tests passed. Remote verification follows publication.

Verified 2f6beb8 on origin/main and Vercel production https://ktpilot.vercel.app. All three [GitHub Actions jobs](https://github.com/ThisisNikkk/KTPilot/actions/runs/53127851345) passed. Live Chrome checked walkthrough, sign-in and projects, then connected an offline sample and canceled and confirmed deletion in a fresh browser-only preview. No signed-in production data was changed. Response summary — grant verified, main pushed and Vercel live.
