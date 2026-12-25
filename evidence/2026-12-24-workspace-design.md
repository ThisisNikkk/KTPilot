# Workspace redesign · 24 December 2026

Previous response reported the Phase 2 preview and its read-only boundary. The builder requested Phase 3 using Taste and Apple Design, retaining workspace functionality. Codex, GPT-6 base per session. Effort and token count unavailable. Scope is this turn. Solo work with the previously read design briefs, PowerShell, Git, local Chrome and Playwright.

## Red

In web, npm run e2e -- --reporter=line redesign.spec.ts --timeout=12000. Three failed as expected. The map was set in Geist instead of Host Grotesk, Help was hidden at 360px, and Handover lacked a direct ORD-K17 index link. Require an orange selected path and copy action, dark canvas, readable source and review index, reachable zoom controls and focus restoration. The existing clipboard contract already passed with an in-page clipboard substitute. Keep it as a preservation check.

Green · The same four Playwright checks passed. npm test passed 11 cases including signed-in session replacement, project isolation and intent routing. The source and copy payload stay tied to the selected step.

Red · npm run e2e -- --reporter=line -g "short screens" found the Coupon discount heading completely outside the visible inspector after scrolling down the prior step at 1200 × 550. A newly selected step should open at its heading.

Green · The same short-screen check passed after resetting the inspector on step changes. npm test passed 11, Prettier checked all five Phase 3 web files, and npm run e2e -- --reporter=line passed 16. A production build and Chrome inspection of the sample at widths 320, 360, 390, 480, 768, 820, 1024, 1280 and 1440 showed no horizontal page overflow. Reviewed desktop and phone map screenshots and both reading views. This is Windows Chrome coverage. Signed-in regression checks use mocked identity and snapshots. No hosted reads or external publication.

Root venv · python -m pip check, python -m ruff check . and python -m mypy passed. python -m pytest -q passed 95 tests plus 13 subtests. python -m unittest discover -s tests -v passed 10. python ktpilot.py exited 1 as designed. python ktpilot.py --reports 5000 exited 0. python -m backend.integration --pg-bin <local-bin> passed with disposable PostgreSQL and pgvector and stopped cleanly.

Result · Shared sample and private workspace components use the new visual system, source index and mobile focus handling. No server-side access, data fixture or publication changes in this phase. Remote CI remains unverified for the local changes.
