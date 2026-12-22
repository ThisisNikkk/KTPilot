# KTPilot AI · Four-week build plan

**Goal for 17 January 2027:** a judge can open the demo, compare two handovers, solve a ticket, examine the proof, flag a missing answer and replay a changed project in 90 seconds.

Dates are in India time. Work starts 22 December 2026. The [challenge](https://www.geeksforgeeks.org/build-with-codex-access-code) allows one month from the 20 December workshop. Treat 20 January as an estimate until the organiser confirms the cutoff. Aim to finish on 17 January and keep 18–19 January available for recovery. Dates below are targets. Actual results belong in the [log](memory/LOG.md).

## Product boundary

**User:** a developer who inherits several similar services in quick succession. **Primary question:** can they use the correct project-specific instruction on an unfamiliar support ticket after switching contexts?

Keep two fictional services, a few timestamped handovers, source snapshots and a small set of reproducible tasks. Follow the [approved stack](memory/DECISIONS.md#technology-stack) as each feature lands. Use Python for checks, FastAPI for the API and Next.js with TypeScript for the interface. Keep the command-line exercise working independently. An optional server-side AI call extracts candidate claims. A checked-in replay of an actual model response, labelled with its origin and revision, keeps judging possible without credentials. A hand-authored fixture must always be labelled as such.

**Out of scope:** employer recordings, arbitrary GitHub imports, shell access, automatic production changes, video transcription, team permissions, employee rankings, broad chat, badges and enterprise integrations. Add no third service before the core flow passes.

## Week 1 · 22–27 December | Prove the problem

| Date | Deliverable | Check and evidence |
|---|---|---|
| 22 Dec | New repository, fixed scope, first SQLite rehearsal and tests | Record the mismatch, correction and actual environment. |
| 23 Dec | Add Orders and Reports v1 handover packs. Include notes, code excerpts, timestamps and support tickets. | Validate unique project and source IDs. Write expected answers by hand before implementing retrieval. |
| 24 Dec | Label 12 cases, three each for legitimate differences, equivalent settings, contradictory evidence and missing information. Reserve one per category. | Run a searchable-notes baseline and a project-filtered keyword baseline. Keep the four reserved cases out of model examples and tuning. |
| 25 Dec | Define claim and evidence records with project, revision, source, location, quotation, value and unit. | Reject fabricated quotes, mismatched projects, wrong revisions and missing locations. |
| 26 Dec | Add a second task family using CSV files with and without headers. | Show the lost first row, the correction and an unchanged control. Use only fixed local functions. |
| 27 Dec | Rehearse both tasks from a fresh checkout. Set up automated tests on changes. | Save a terminal walkthrough, baseline table, known gaps and CI run link when available. |

**Exit check:** the 12 cases have explicit expectations, both checks run offline, and an unverified claim cannot become a verified result. If delayed, keep the second task as a test fixture and cut interface polish first.

## Week 2 · 28 December–3 January | Connect AI to evidence

| Date | Deliverable | Check and evidence |
|---|---|---|
| 28 Dec | Implement a model-independent extraction interface and typed responses. | Feed it a malformed record, an empty response and an unknown unit. Fail closed. |
| 29 Dec | Run a bounded extraction on approved fictional notes. Save a redacted response for offline replay. | Record the exact model, prompt version, tokens, latency, cost basis and source revision. Mark unavailable fields explicitly. |
| 30 Dec | Compare candidate claims within and across services. | A legitimate unit difference gets an explanation. Conflicts within one revision trigger review. Missing approval stays unknown. |
| 31 Dec | Validate citations and draft questions for the departing engineer. | A plausible quotation from the wrong project fails. No outbound messages. |
| 1 Jan | Connect named exercises to fixed checks and record independent, assisted or unresolved attempts. | A model cannot select arbitrary commands or declare success. Reject invalid inputs and rerun safely. |
| 2 Jan | Expose local API endpoints for project selection, evidence, exercises, attempts and reset. | Validate requests and test failures, missing credentials, timeouts and cross-project isolation. |
| 3 Jan | Compare extraction against both Week 1 baselines on reserved cases. | Publish per-case outcomes including abstentions. Preserve the first result before correcting failures. |

**Exit check:** at least one actual AI extraction is traceable to its source and reproducible from saved data. No known false verification or unsupported citations. Report misses even if the model loses to simple search. If model access is unavailable, proceed with a clearly labelled fixture and keep the live AI gate open.

## Week 3 · 4–10 January | Make the rehearsal usable

| Date | Deliverable | Check and evidence |
|---|---|---|
| 4 Jan | Project switcher and ticket list with clear project and revision labels. | Repeated switches preserve the correct source and never expose the other project's answer. |
| 5 Jan | Side-by-side handover notes, source excerpts and evidence locations. | Each quotation opens at its exact source. Convey uncertainty in text. |
| 6 Jan | Ticket lab with prediction, optional hint, run, explanation and retry. | Wrong values produce an observed mismatch. Hints change the recorded attempt type. |
| 7 Jan | Unanswered questions and targeted follow-up practice. | A missed concept returns with different values. No unsupported employee proficiency score. |
| 8 Jan | Switch one fixture to revision 2, invalidate affected evidence and reset. | Unchanged evidence survives. A stale result cannot satisfy the updated ticket. |
| 9 Jan | End-to-end tests for keyboard access, focus, narrow screens, offline replay, malformed data and recovery. | Save failures and retest each fix. Check the whole flow without a mouse. |
| 10 Jan | Time the demo and freeze features. | Test the 90-second story. If volunteers are available, run the comparison below. Otherwise label the builder-only walkthrough. |

**Exit check:** one browser session completes the full workflow without an account or secret. A fresh reset returns the original two projects and clears attempts. Cut charts, secondary views and animation before cutting evidence, revision checks or keyboard support.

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

**Release blockers:** broken clean start, invented or stale verified evidence, cross-project leakage, secret exposure, unlabelled replay, failed core checks, inaccessible main flow or untested release. Defer cosmetic issues with a note. Never silently move the target or treat an incomplete check as a pass.

## How to evaluate the claim

Use comparable fictional ticket pairs. Compare searchable notes against KTPilot with equal preparation time. Alternate order across willing participants. After an unrelated 30-minute task, give a fresh ticket without hints first. Track correct unaided attempts, wrong-project errors, time, assistance and abstentions. Use a different example for a next-day retest if feasible. Record the sample size and limitations. A passing program test alone cannot establish human retention.

Measure extraction separately with exact project, revision, quote and unit checks. Report correct answers, incorrect answers and unresolved cases by category. If any output crosses projects or invents evidence, block verification and add the case to regression tests.

## Judge walkthrough

| Time | Action |
|---|---|
| 0–12 s | Introduce the jump from three projects to eight and open the two-service handover. |
| 12–28 s | Show both references to “five” and ask which setting belongs to Reports. |
| 28–45 s | Run the check and reveal 5 ms versus 5,000 ms. |
| 45–60 s | Correct Reports and verify both settings. |
| 60–75 s | Ask who approved the policy. Show the missing evidence and a draft follow-up. |
| 75–90 s | Switch revision, show the stale result, then reset. |

## Daily close

Run the affected checks, inspect the diff, record failures and decisions in the [evidence index](evidence/README.md), update memory, review privacy, then commit focused changes. Verify any published commit against the intended remote. Reconcile the previous turn's telemetry only when recorded.
