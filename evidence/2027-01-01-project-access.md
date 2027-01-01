# Project access screen · 1 January 2027

Previous reply confirmed the two-field local wizard. Builder requested a branded denial page with Back to My Projects and a local preview. Solo Codex GPT-6, current turn only, effort and tokens unavailable. PowerShell, Git, Vitest, Next.js and Chrome via Playwright.

Acceptance — denied project links show a generic screen with keyboard navigation home to projects and no private details. Keep sign-in for guests, normal recovery for GitHub failures and a distinct response for an owner's unconnected draft.

Red before implementation in web. `vitest run access.test.ts map.test.ts -t "signed-out project links|map API denies|private onboarding intent"` failed three checks. Two pages lacked the return link and an unconnected owner draft got 403 instead of 409. Isolated `npm run e2e -- map.spec.ts interview.spec.ts knowledge.spec.ts -g "denied project links|signed-in workspace|signed-in editor"` failed all three checks on missing denial heading or return link.

Green on both focused runs, three unit and three browser passes. Full npm test passed 62 tests and TypeScript passed. All 11 affected map, knowledge and interview browser checks and the isolated production build passed. Verified the preview and return link in Chrome at 1280 and 360 pixels. Access failures were simulated, with no live cross-account login or deployment. Response summary — branded denial screen and local preview ready.
