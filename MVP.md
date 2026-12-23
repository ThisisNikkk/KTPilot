# KTPilot hackathon MVP

Decision · 23 December 2026 · [Delivery plan](ROADMAP.md)

An incoming developer should be able to ask Codex for a change and see which part of the plan depends on a decision made during handover. KTPilot supplies evidence through a read-only Model Context Protocol (MCP) tool. Codex implements a change in a separate demo checkout under developer control.

## One demonstration

Use a fictional Orders checkout. A disabled coupon module looks unfinished. The code cannot establish why. During KT the outgoing developer records that the client has deferred coupons pending payment and the team must preserve the module without enabling it. Keep this answer outside the demo code, tests, prompt and Codex working directory. Reports is a second project used to test isolation.

**Ticket** — Fix the checkout total rounding error and tidy up the discount path.

| Step | Minimum working behaviour |
|---|---|
| Connect | Read only an allowlisted synthetic GitHub sample at a pinned commit. Show repository, revision and selected files. Never run imported code. |
| Ask | Generate a question from the disabled branch with a linked source line. Ask why it is disabled and what changes are allowed. Do not infer the commercial reason. |
| Capture | Accept a typed answer in English, Hindi or Hinglish. Show the original and an English draft. A developer edits or approves it. Record reviewer, time, revision and source ID. Unanswered questions stay visible. |
| Explore | Display one clickable checkout flow from UI through API to pricing and the disabled branch. Include a keyboard-accessible text view, code links and a distinction between inferred and confirmed relationships. |
| Guide | Enter the ticket. Show candidate files, functions, affected behaviour, protected areas, relevant approved KT, uncertainty and regression tests. Link each factual claim to code or the original answer. |
| Supply context | Expose one read-only MCP tool, get_task_context(project, revision, task). The web view and Codex use the same retrieval logic and evidence IDs. Limit access to the selected project. Return stale or conflicting information as warnings. |
| Verify | Codex proposes a narrow change. After developer approval, Codex edits only the reviewed local sample. Run fixed tests for rounding, unchanged existing totals and disabled coupons. Inspect the diff to confirm the module survives. |

## What counts as proof

1. Compare two fresh Codex sessions with identical sample code, task and model settings. Only the second has the tool. Record both actual plans even if both are safe. The first session may infer caution. It should have no evidence of the business reason.
2. Capture a real MCP call, returned source ID and Codex response citing that ID and respecting the restriction. Open the same evidence in the web app. A screenshot or canned reply alone cannot pass.
3. Withhold approval, change the revision, introduce conflicting notes and request Reports context separately. No unsupported instruction may appear as current or cross projects. Treat source content as data. Exclude credentials and private material.
4. Test one equivalent answer per language, preserving code identifiers and negation. Verify the approved instruction matches the original. Require human review for changes.
5. Save a labelled offline replay and reset path for judges. A replay cannot satisfy the live integration check. Report checks and failures without claiming measured productivity gains.

## Scope boundary

One developer workspace, one GitHub sample, one feature, one task and one MCP client. Use the [approved stack](memory/DECISIONS.md#technology-stack) as needed. The existing SQLite exercise remains an independent regression baseline.

Defer general GitHub App installation, arbitrary private repositories, ZIP and local import, live recording, uploads, other integrations, VS Code extension, manager dashboards, automated sync, vault connections and configurable reverse KT. Keep the broader product vision for later. No code writes by KTPilot, employee scoring or real employer materials.
