# Guided onboarding · 1 January 2027

The previous reply confirmed the account release and local verification notes. Builder requested a single Get started action after login, a Next tour and an empty projects destination for a new account. Solo Codex GPT-6, current turn only. Effort and token counts unavailable. PowerShell, Git, Next.js, Vitest and Playwright.

Acceptance — no role selection, keyboard and phone progression through feature mapping, decisions and coding agents, Back, then /projects with no draft created. Preserve direct sample views, assigned projects and returning-user redirects.

Red in web before implementation. `npm run e2e -- start.spec.ts -g "guided onboarding"` failed because Get started was missing on /onboarding.

Green on the same command, one pass. Adapted the superseded radio tests to cover direct sample directions and keyboard progression. Red in `npm run e2e -- start.spec.ts projects.spec.ts polish.spec.ts` with 12 passes and one failure. Chrome lost focus when the final link replaced Next. The user must be able to finish by pressing Enter.

Green after focusing the newly mounted projects link. All 13 tests in the same three browser specs passed, including keyboard-only completion and preview draft creation. npm test passed all 60 unit tests, including signed-in sample separation and returning-member redirects. Keyless npm run build passed with TypeScript. Checked the local tour in Chrome at 1280 and 360 pixels. git diff --check passed with line ending warnings. No live Google sign-in, push or deployment.

Response summary — replaced role selection with a reversible three-step tour ending at the existing dashboard. No changes to project storage or authentication.

## Release verification

The previous reply confirmed the local preview. After reviewing it the builder authorized main and Vercel production. Solo Codex GPT-6, release turn only. Effort and token counts unavailable. PowerShell, Git, Chrome, Playwright and Vercel CLI. Remote main matched the local base. The staged web archive matched all 139 files after Windows line ending normalization. Node 26 npm ci, 60 unit tests, production build and 64 browser tests passed in isolation. The project venv passed pip check, Ruff, mypy, 96 pytest tests with 13 subtests and 10 unittest tests. CLI exits were 1 and 0 as expected. Both disposable PostgreSQL suites passed including three web storage tests. Confirmed the KTPilot Vercel team and project. Remote verification follows the push.

Verified db5adb4 on origin/main and deployed its clean web archive to https://ktpilot.vercel.app. [GitHub Actions](https://github.com/ThisisNikkk/KTPilot/actions/runs/53107655549) passed all three jobs. Signed-out Chrome opened the walkthrough and Clerk sign-in. An immediate click at DOMContentLoaded left the welcome screen unchanged once. After network idle the complete tour reached /projects at 1280 and 360 pixels. Two additional runs per width at the normal load event passed. No authenticated production login or data creation.
