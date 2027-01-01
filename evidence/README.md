# KTPilot AI · Codex Evidence Pack

[29 December challenge checkpoint and release history](2026-12-29-challenge.md)

[MVP decision](2026-12-23.md) · [Day 1 record](2026-12-22.md) · [Decisions](../memory/DECISIONS.md) · [Commit history](https://github.com/ThisisNikkk/ktpilot/commits/main/)

The [challenge](https://www.geeksforgeeks.org/build-with-codex-access-code) and [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) guide the eight stages. The form check on 22 December indicated a single file up to 10 MB. Recheck before packaging. Keep account details and raw sessions private.

| Stage | Status | Evidence or next requirement |
|---|---|---|
| Understand | Started | [Problem and prior exploration](2026-12-22.md) |
| Plan | Started | [Daily milestones, risks and release checks](../ROADMAP.md) |
| Build | Started | [Answer API](2026-12-23-answer-api.md) · [Developer approval](2026-12-23-answers.md) · [GitHub and AI analysis](2026-12-23-ingestion.md) · [Hosted API checks](2026-12-23.md#fastapi-and-pgvector), [live MCP comparison](2026-12-23.md#phase-3--live-codex-comparison) and [two-project exercise](../ktpilot.py) |
| Test | Started | [Evaluation scenarios](2026-12-23-evaluation.md) · [Hosted publisher](2026-12-23-live-publisher.md) · [Three MCP checks](../tests/test_mcp_server.py), [seven baseline tests](../tests/test_ktpilot.py) and [run results](2026-12-22.md) |
| Review | Pending | Named diff, reproduced findings, decisions and retest |
| Document | Started | [Quick start](../README.md) and [contributor guide](../AGENTS.md) |
| Ship | Web app deployed | [Hosted demo](https://ktpilot.vercel.app/demo) · [Setup](../HOSTING.md) · Final candidate pending |
| Automate | Python and web CI verified at 86f50bd | [Hosted release checks](2026-12-28-hosting.md) · [First passing run](https://github.com/ThisisNikkk/KTPilot/actions/runs/51288285020) · [CI test-first record and verification](2026-12-23-ci.md) |

Record every material change with its date, short prompt excerpt, response summary, observed model and usage, decision, source change, expected and actual results, limitations and next action. Preserve actual failures. A deliberately wrong answer in a rehearsal is a test case, not a development bug.
[Multilingual and hosted evaluation](2026-12-23-language.md)
[Option B merge and first flow tests](2026-12-24-flow.md)

[Multi-file checkout tests](2026-12-24-checkout.md)

[Impact and live MCP](2026-12-24-impact.md)

[Feature explorer and browser tests](2026-12-24-web.md)

[Clerk and private workspace reads](2026-12-24-workspace.md)

[Public story and design checks](2026-12-24-design.md)

[Account entry and onboarding](2026-12-24-onboarding.md)

[Workspace redesign and regression checks](2026-12-24-workspace-design.md)

[Responsive, keyboard and cross-browser checks](2026-12-24-refinements.md)

[Project dashboard and creation wizard](2026-12-25-projects.md)

[26 Dec · GitHub picker and Phase 1 publication](2026-12-26-github.md)

27 Dec · [Account forms](../evidence/2026-12-27-account.md) render directly with failure handling and no custom loader.

[27 Dec · Transfer inputs](2026-12-27-inputs.md)

[27 Dec · Phase 4 local analysis](2026-12-27-analysis.md)

[27 Dec · AI overview](2026-12-27-ai.md)

[27 Dec · Connect and analyze with account limits](2026-12-27-connect.md)

[27 Dec · Phase 5 KT questions](2026-12-27-questions.md)

[27 Dec · Guided interviews and invitations](2026-12-27-interviews.md)

[27 Dec · Phase 7 answer review and publication](2026-12-27-publication.md)

[27 Dec · Phase 8 published knowledge and Ask](2026-12-27-knowledge.md)

[27 Dec · Reverse KT red and green checks](2026-12-27-rehearsal.md) · [28 Dec · Phase 9 verification](2026-12-28-rehearsal.md)
[28 Dec · Phase 10 demo and validation](2026-12-28-demo.md)
[28 Dec · Connected validation](2026-12-28-connected.md)
[28 Dec · Vercel and Supabase](2026-12-28-hosting.md)
[28 Dec · Local account navigation](2026-12-28-navigation.md)
[28 Dec · Connected feature maps and project navigation](2026-12-28-map.md)

[29 Dec · Feature Map default](2026-12-29-map.md)

[29 Dec · Feature Map clipboard brief](2026-12-29-context.md)

[29 Dec · Feature Map release](2026-12-29-release.md)

[29 Dec · Local map recovery](2026-12-29-recovery.md)

[29 Dec · Questions and GitHub renewal](2026-12-29-renew.md)

[29 Dec · Repository picker](2026-12-29-picker.md)

[29 Dec · Vercel picker release](2026-12-29-picker-release.md)

[29 Dec · Automatic Feature Map access](2026-12-29-map-renewal.md)

[29 Dec · Handover GitHub refresh](2026-12-29-handover-refresh.md)

[29 Dec · Shared GitHub refresh](2026-12-29-shared-refresh.md)

[29 Dec · Hosted Codex MCP empty result](2026-12-29-live-mcp.md)

[30 Dec · Paired Orders changes](2026-12-30-orders.md)

[30 Dec · Live hosted Orders comparison](2026-12-30-hosted-orders.md)

[30 Dec · Priority 2 hosted verification](2026-12-30-product-verification.md)

[30 Dec · Reset, interview navigation and revision checks](2026-12-30-fixes.md)

[31 Dec · Workspace clarity and MCP setup](2026-12-31-workspace.md)

[31 Dec · Public guides and MCP setup](2026-12-31-guides.md)

[31 Dec · Mobile navigation](2026-12-31-menu.md)

[31 Dec · Public transitions](2026-12-31-transitions.md)

[31 Dec · Public scrolling](2026-12-31-scroll.md)

[31 Dec · Interactive homepage](2026-12-31-home.md)

[31 Dec · Homepage sequence](2026-12-31-sequence.md)

[31 Dec · Scroll narrative](2026-12-31-motion.md)

[31 Dec · Git and Codex story](2026-12-31-git-story.md)

[31 Dec · FAQ, CTA and footer](2026-12-31-footer.md)

[31 Dec · Product identity](2026-12-31-identity.md)

[31 Dec · How It Works](2026-12-31-workflow.md)

[31 Dec · MCP server page](2026-12-31-mcp-page.md)

[31 Dec · Product tour](2026-12-31-product.md)

[31 Dec · Security page](2026-12-31-security.md)

[1 Jan · Public site release](2027-01-01-release.md)
