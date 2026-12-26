# Transfer Knowledge · Product decisions and delivery plan

Agreed 25 December 2026. This is a plan, not a release record. See [current status](memory/STATE.md), [design](DESIGN.md) and the [original demo contract](MVP.md). The phase numbers below start a new cycle after the website redesign.

## The 21 decisions

1. Either developer can initiate a project. Start with project details, connect source, add optional documents, review the analysis, then interview the knowledge owner.
2. Require name, description and role (transfer, receive or manage). Domain and notes are optional. Discover the stack from evidence and allow corrections. Role describes intent and never grants permissions.
3. One repository per project. Keep questions, permissions, evidence and Codex retrieval separate. Identify external calls without inferring another service’s business rules.
4. Browse authorized repositories or paste a URL to locate one. Default to the provider’s default branch, allow a different branch and pin the exact commit. GitHub first, Bitbucket if time permits.
5. Accept optional PDF, Markdown, plain text and directly entered context. Keep source locations. Defer richer formats and transcription.
6. Start only on Analyze project. Animate real progress through structure, dependencies, documents, evidence, gaps and overview. Skip irrelevant steps, allow retries and require review or correction of findings before questions.
7. Target 5–10 evidence-linked questions grouped by feature. Prioritize high-impact gaps and contradictions. Explain each question and avoid padding with facts already documented.
8. Allow self-answering or an authenticated, expiring invitation scoped to one project. Record unanswered gaps when the owner is unavailable.
9. Guide one question at a time with a navigator, source, reason, skip, autosave and resume. Support English, Hindi and Hinglish.
10. Keep original wording alongside structured drafts. Allow review anytime and a final batch review. Require explicit approval of the exact text before publication.
11. Deliver an interactive workspace, Markdown handover and read-only Codex MCP context from approved evidence.
12. Manual revision checks warn about possibly stale knowledge. Preserve prior approvals. A code change alone cannot revise a business decision.
13. Returning users see accessible projects, role, real progress and next actions. Cover draft, analysis, project review, interview, waiting for answers, approval, published and needs review as those stages ship.
14. Ask KTPilot uses the same project-scoped evidence as Codex, with clickable citations, unknowns, conflicts and stale warnings.
15. Offer 3–5 Reverse KT situations with evidence-backed feedback and suggested review. No employee grades or automatic sign-off.
16. Prioritize a complete core workflow for the hackathon. Keep the fictional no-key fallback usable throughout.
17. Use a read-only GitHub App with explicit repository authorization separate from Clerk sign-in. Support authorized private repositories and a permissions management link.
18. Recommend relevant files with reasons, counts and exclusions. Allow review and changes before analysis. Exclude secrets, generated files and unsupported binaries. Never execute imported code.
19. Target Python, JavaScript, TypeScript and Java. Disclose actual coverage by language and distinguish inferred relationships from verified ones.
20. Manage AI credentials server-side, limit usage, estimate cost where possible and require confirmation before live processing. Label fixtures, cached and live results separately.
21. Use the builder’s personal repository for the primary demonstration once supplied and authorized. Keep Orders and Reports for offline demonstrations and regression tests. Keep private source outside Git and public assets.

## Hackathon implementation roadmap

The [schedule](ROADMAP.md) targets a 10 January feature freeze and 17 January submission. P0 is the critical path. P1 work follows a stable core. P2 is conditional.

| Phase | Deliverable | Demonstration check |
| --- | --- | --- |
| 1 | Project dashboard and creation wizard | Create, review, reopen and edit a draft without repository permissions. |
| 2 | GitHub App and branch picker | Select an authorized repository and record a pinned revision. |
| 3 | File selection and optional documents (P1) | Review safe inputs and their origins. |
| 4 | Analysis and project understanding | Show actual progress, recover from failure and confirm a corrected overview. |
| 5 | Prioritized KT questions | Trace unanswered questions to reviewed inputs. |
| 6 | Guided interview, drafts and invitations (P1) | Resume responses and test scoped collaboration. |
| 7 | Answer review and publication | Approve an exact draft and verify recovery without duplicate publication. |
| 8 | Published workspace, Markdown and Ask KTPilot (both P1) | Verify consistent evidence and unknowns. |
| 9 | Reverse KT and revision checks (P1) | Rehearse a scenario and warn on changed revisions. |
| 10 | End-to-end verification, Codex and demo preparation | Compare Codex with approved context, check isolation and rehearse offline fallback. |

P2 adds Bitbucket only if time permits. Follow [test-first development](TESTING.md) at every milestone.

## Commercial roadmap

Expand provider support and specialized language analysis. Add Word, spreadsheets, diagrams, recordings, multilingual speech-to-text and voice interviews. Plan PDF export, conversation history, adaptive learning, intelligent follow-ups, webhooks, selective reanalysis, history UI, team administration and advanced analytics. Evaluate subscription limits, enterprise model configuration and optional customer-managed keys separately.
