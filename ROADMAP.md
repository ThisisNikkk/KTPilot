# KTPilot AI · Four-week build plan

## Challenge checkpoint · 29 December 2026

The schedule below is the original target. See [current architecture](ARCHITECTURE.md) and the [evidence and gaps](evidence/2026-12-29-challenge.md). The team has reached parts of Week 3 early. The highest priority is closing the loop from one approved decision to a verified Codex change.

1. **Demonstrate evidence retrieval.** Use the fictional Orders checkout. Capture the same approved source ID in the web view and a fresh Codex tool call. Preserve both plans with identical task, revision and settings. Include a denied or stale case. Keep the earlier [comparison](evidence/2026-12-23.md) as the baseline.
2. **Prove the change.** Resolve the half-cent rule with the owner before implementing rounding. Review the proposed diff, get approval, and record the fixed checks for rounding, existing totals and disabled coupons. Keep Reports isolated.
3. **Rehearse by 10 January.** Time the 90-second story, verify clean reset and keyboard navigation, and distinguish live steps from the [offline tour](DEMO.md). Test hosted client access separately before claiming parity with the sample.
4. **Prepare the 17 January candidate.** Record a named code review, CI run, clean installation and versioned fallback. Assemble the eight-stage evidence file, confirm the organiser deadline and upload rules, then leave submission to the builder.

**Goal for 17 January 2027:** show a 90-second [handover-to-Codex demo](MVP.md) with a real MCP call and a verified change.

Dates are in India time. Work starts 22 December 2026. The [challenge](https://www.geeksforgeeks.org/build-with-codex-access-code) allows one month from the 20 December workshop. Treat 20 January as an estimate until the organiser confirms the cutoff. Aim to finish on 17 January and keep 18–19 January available for recovery. Dates below are targets. Actual results belong in the [log](memory/LOG.md).

## Product boundary

**KTPilot is a codebase context platform that preserves engineering decisions for developers and AI coding agents.**

The milestones below focus on one application of the platform, a developer handover that a coding agent can consult during a code change.

The [MVP and acceptance checks](MVP.md) govern scope. Keep the CLI offline. Prioritize the live Codex integration over secondary exercises and visual polish.

## Week 1 · 22–27 December | Prove the problem

| Date | Deliverable | Check and evidence |
|---|---|---|
| 22 Dec | New repository, fixed scope, first SQLite rehearsal and tests | Record the mismatch, correction and actual environment. |
| 23 Dec | Finalize MVP and define Orders and Reports v1 packs. | Separate source snapshots from handover answers and define expected task outcomes. |
| 24 Dec | Label 12 cases, three each for legitimate differences, equivalent settings, contradictory evidence and missing information. Reserve one per category. | Run a searchable-notes baseline and a project-filtered keyword baseline. Keep the four reserved cases out of model examples and tuning. |
| 25 Dec | Define claim and evidence records with project, revision, source, location, quotation, value and unit. | Reject fabricated quotes, mismatched projects, wrong revisions and missing locations. |
| 26 Dec | Read pinned sample from GitHub and prototype local read-only MCP tool. | Verify revision, exclude private files and demonstrate tool discovery in Codex. |
| 27 Dec | Run first Codex tool call with synthetic evidence and set up CI. | Save redacted result and verify Reports isolation and offline SQLite baseline. |

**Exit check:** the 12 cases have explicit expectations, sample checks run offline and Codex can call the tool, and an unverified claim cannot become a verified result. Cut polish first.

## Week 2 · 28 December–3 January | Connect AI to evidence

| Date | Deliverable | Check and evidence |
|---|---|---|
| 28 Dec | Generate a source-linked question from the disabled branch. | Reject malformed responses and invented business reasons. |
| 29 Dec | Run a bounded extraction on approved fictional notes. Save a redacted response for offline replay. | Record the exact model, prompt version, tokens, latency, cost basis and source revision. Mark unavailable fields explicitly. |
| 30 Dec | Compare candidate claims within and across services. | A legitimate unit difference gets an explanation. Conflicts within one revision trigger review. Missing approval stays unknown. |
| 31 Dec | Validate citations, approval and language handling. | Check English, Hindi and Hinglish, including negation and identifiers. |
| 1 Jan | Build shared task retrieval for web and MCP. | Verify citations, risks, tests and refusal of wrong-project evidence. |
| 2 Jan | Expose FastAPI routes for GitHub sample, questions, approval, task context and reset. | Test timeouts, isolation and missing keys. |
| 3 Jan | Compare extraction against both Week 1 baselines on reserved cases. | Publish per-case outcomes including abstentions. Preserve the first result before correcting failures. |

**Exit check:** at least one actual AI extraction is traceable to its source and reproducible from saved data. No known false verification or unsupported citations. Report misses even if the model loses to simple search. If model access is unavailable, proceed with a clearly labelled fixture and keep the live AI gate open.

## Week 3 · 4–10 January | Make the rehearsal usable

| Date | Deliverable | Check and evidence |
|---|---|---|
| 4 Jan | Connect sample and display question in Next.js. | Verify pinned revision and linked file. |
| 5 Jan | Capture, edit and approve typed answers. | Show original, translation, reviewer and open gaps. |
| 6 Jan | Build clickable feature map and text alternative. | Check source links and keyboard navigation. |
| 7 Jan | Show ticket guidance and compare fresh Codex runs with and without MCP. | Match web citations, inspect the approved diff and run checkout tests. |
| 8 Jan | Switch one fixture to revision 2, invalidate affected evidence and reset. | Unchanged evidence survives. A stale result cannot satisfy the updated ticket. |
| 9 Jan | End-to-end tests for keyboard access, focus, narrow screens, offline replay, malformed data and recovery. | Save failures and retest each fix. Check the whole flow without a mouse. |
| 10 Jan | Time the demo and freeze features. | Test the 90-second story. If volunteers are available, run the comparison below. Otherwise label the builder-only walkthrough. |

**Exit check:** live Codex proof passes separately from the account-free browser replay. A fresh reset returns the original two projects and clears session state. Cut charts, secondary views and animation before cutting evidence, revision checks or keyboard support.

## Week 4 · 11–17 January | Review, ship and submit

| Date | Deliverable | Check and evidence |
|---|---|---|
| 11 Jan | Codex review of a named diff, concentrating on unsupported claims, project isolation and unsafe inputs. | Reproduce findings independently and record accepted, rejected and deferred items. |
| 12 Jan | Fix blocking defects and add regressions. | Rerun all retained examples. Report any unresolved issues and actual timing measurements. |
| 13 Jan | Complete CI for lint, type checks, Python tests, fixture replay, UI build and browser smoke test. | Run with no credentials. Save the run URL and any genuine failure or correction. |
| 14 Jan | Package a versioned release candidate and offline fallback. | Follow README from a clean checkout, launch, complete and reset. Record prerequisites and machine details. |
| 15 Jan | Assemble the eight-stage Evidence Pack. | Check each claim against a prompt excerpt, decision, commit and observed result. Review privacy and the one-file limit. |
| 16 Jan | Record demonstration, tag tested version and verify submission form. | Open public links without signing in. Confirm release download, upload type and deadline. |
| 17 Jan | Final submission review with the builder. | Submit only with explicit authorisation. Keep receipt and personal form details private. |

**Release blockers:** missing live MCP proof, broken clean start, invented or stale verified evidence, cross-project leakage, secret exposure, unlabelled replay, failed core checks, inaccessible main flow or untested release. Defer cosmetic issues with a note. Never silently move the target or treat an incomplete check as a pass.

## How to evaluate the claim

Follow the [controlled comparison](MVP.md#what-counts-as-proof). Record retrieval errors, unsupported claims, test outcomes and missing evidence. Keep reserved cases separate from prompt examples.

## Judge walkthrough

| Time | Action |
|---|---|
| 0–15 s | Open the pinned GitHub sample and show the disabled coupon path. |
| 15–35 s | Ask why it is disabled, capture a Hinglish answer and approve the English summary. |
| 35–50 s | Follow the feature map and open the rounding ticket. |
| 50–75 s | Show Codex calling MCP and citing the approved reason. Compare with the code-only plan. |
| 75–90 s | Inspect the Codex diff and regression results. Label any recorded segments. |

## Daily close

Run the affected checks, inspect the diff, record failures and decisions in the [evidence index](evidence/README.md), update memory, review privacy, then commit focused changes. Verify any published commit against the intended remote. Reconcile the previous turn's telemetry only when recorded.

## Transfer Knowledge delivery cycle

See [the ten implementation phases and product backlog](TRANSFER.md) for the new dashboard and handover work. The original schedule above remains the hackathon baseline.
