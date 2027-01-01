# Project fields · 1 January 2027

The prior response explained that the draft role only recorded intent. Builder requested removing it everywhere in the project flow and previewing locally. Solo Codex GPT-6, this turn only, effort and token counts unavailable. PowerShell, Git, Vitest, Chrome and Playwright.

Acceptance — create and edit without a role, omit it from review and project cards, read old drafts and preserve repository pins. Keep permissions unchanged.

Red before implementation in web. `vitest run projects.test.ts` failed both tests because the schema required a role and retained the old value. Playwright could not start a second dev server in the preview directory. In an isolated copy with the same dashboard and schema, `npm run e2e -- projects.spec.ts -g "create, review|old project cards"` failed twice. The form still had a combobox and an existing card displayed Receive knowledge.

Green on both focused commands, two Vitest and two Playwright passes. Full npm test passed 61 tests. TypeScript passed. In the isolated copy, npm run e2e -- github.spec.ts projects.spec.ts passed all six checks. Localhost port 3000 returned 200. Chrome confirmed the four labels, no combobox and review with only name and description. No user project was saved. Opened the local dashboard for review. No publication.

## Two-field wizard

The previous reply reported four fields and a passing build. Builder then requested removing both optional fields. Same tools and model, current turn only, effort and tokens unavailable. Acceptance — only name and description for creation, review and edit. Retain old values on save without showing them. Red before implementation on the same focused commands above. Vitest rejected missing domain and notes, and both Playwright checks found four textboxes instead of two.

Green on both focused reruns. All 61 unit tests, TypeScript, six project and GitHub browser checks and isolated production build passed. Chrome verified both labels on the local form and review without saving. Opened the preview. Existing values remain stored. No push or deployment.
