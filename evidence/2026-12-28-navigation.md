# Local account navigation · 28 December 2026

Acceptance — signed-in visitors see My Projects and the Clerk account menu on Home and Security, with no sign-up calls to action. Signed-out and keyless visitors retain sign-in and registration. Red — in web, vitest run navigation.test.ts failed at line 22. The signed-in homepage lacked the /projects link.
Green — vitest run navigation.test.ts passed with mocked Clerk for both pages and both session states.
Full suite found an existing access.test.ts regression at line 315. The landing component returned an outer wrapper where the configured root must remain ClerkProvider.
Changed the wrapper to a server helper preserving the provider root. npm test passed 32, npm run build passed including TypeScript and npm run e2e passed 33. Existing Node 26 dependencies. PowerShell and browser verified localhost:3218 signed out, signed in via GitHub and opened the user menu with Manage account and Sign out. Kept session active. Prior static navigation diagnosis confirmed. Request and response summary — local projects button and profile menu delivered, deployment deferred. GPT-6 per session, effort and token counts unavailable.
Signed-in dashboard should hide Onboarding while guests retain it. Red — vitest run navigation.test.ts failed at line 68 because the signed-in header still contained the link.
Green — npm test passed 41 including both dashboard states. Local build passed and port 3218 restarted. Account menu retained. PowerShell and Vitest, no AI calls.
Hide both sample shortcuts and empty interview heading for signed-in accounts while keeping actual interviews. Red — vitest run navigation.test.ts failed at line 85 with the sample still visible.
Green — npm test passed 42 including guest, empty owner and active interview states. Build passed and local server restarted. PowerShell and Vitest. No model calls.
Guest-only Sample projects with both demo links and unchanged assignments. Red — vitest run navigation.test.ts failed at line 107 because signed-in markup included Sample projects.
Green — npm test passed 43 including guest demos and retained assigned projects. Build passed. Restarted localhost only. PowerShell and Vitest, no AI calls.
Exclude legacy private demo assignments from My Projects without changing permissions. Red — vitest run navigation.test.ts line 126 still rendered Assigned projects for both fixtures.
Green — npm test passed 44 and build passed. Local server restarted. PowerShell and Vitest, no AI calls.
Draft card acceptance — visible edit label, distinct primary and secondary actions with descriptions. Red — vitest run navigation.test.ts failed at missing map description line 57.
Green — 6 navigation tests then all 44 web tests passed. Playwright projects.spec.ts draft repository case passed in Chrome at 1440 and 320px. Local build passed, server refreshed. Requested clearer actions, delivered explanatory cards and visible edit control. PowerShell, Vitest and Chrome. No model calls.
Alternative connected map with selection-preserving navigation, handover and phone layout. Red — npm run e2e -- map.spec.ts failed at line 76 waiting for Try version 2.
Green — map.spec.ts passed including both layouts on mobile and selection across version links. TypeScript, 44 unit tests and build passed. Signed-in local browser displayed 29 files and 93 links in version 2. PowerShell, Playwright and browser inspection. No AI calls. Requested local alternative retained alongside the original.
