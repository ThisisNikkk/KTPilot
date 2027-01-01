# Transfer Knowledge · Product decisions and delivery plan

Agreed 25 December 2026. This is a plan, not a release record. See [current status](memory/STATE.md), [design](DESIGN.md) and the [original demo contract](MVP.md). The phase numbers below start a new cycle after the website redesign.

## The 21 decisions

1. Either developer can initiate a project. Start with project details, connect source, add optional documents, review the analysis, then interview the knowledge owner.
2. Require a project name and description. Discover the stack from evidence and allow corrections. [Updated 1 January 2027](evidence/2027-01-01-project-fields.md).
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
13. Returning users see accessible projects, real progress and next actions. Cover draft, analysis, project review, interview, waiting for answers, approval, published and needs review as those stages ship.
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

## Phase 2 verification

See [GitHub App setup](INGESTION.md#github-app-picker) and [offline checks](evidence/2026-12-26-github.md). Verify real authorization and repository permissions separately before the hackathon. File selection follows in Phase 3.

Phase 3 local preview uses browser storage per draft and revision. Attach up to five non-sensitive PDF, Markdown or UTF-8 text files, each up to 5 MB. Clearing site data removes inputs. Phase 4 must validate file contents and screen for secrets before analysis.

## Phase 4 local review

Choose View connection, Review files and Analyze project. The demo reads up to 120 selected files at the pinned revision, plus attached documents and notes. It uses local heuristics for code structure and short documentation excerpts. It does not execute code or send content to a model. Secret detection is heuristic. Only use approved non-sensitive material. Browser storage retains excerpts and review state on this device across sign-out. Save review draft or explicitly approve the overview. Saving changed inputs clears the prior review. Question generation uses the approved text and repository citations for this revision.

## Phase 4 AI review

Set `GROQ_API_KEY` in ignored `web/.env.local` and restart Next. Sign in and select a branch through the [GitHub picker](INGESTION.md#github-app-picker). Public URL connections also work without a configured GitHub App. Private repositories require the app and explicit consent for each run.

Choose **Connect and analyze** to verify the commit, prepare a local overview and request one Groq GPT-OSS 120B review. Keep the page open. New selections use up to 120 suggested files. The browser reuses saved inputs and opens an existing review without spending another request. Progress follows the connection, file reads and overview. In preview, analysis runs in the browser without Groq. For an existing connection choose **Review files**, run **Analyze project** if needed, then **Analyze with AI** and **Run Groq once**.

The server rechecks ownership, access, revision and paths before sharing numbered excerpts and paths. Notes and uploads stay local. Secret detection is heuristic. Use only approved material. Verify each finding against its cited line before approving. Missing credentials, quota errors and rejected output leave the local draft available. No automatic approval or Codex fallback.

Each signed-in account gets one active Groq request and five starts per rolling hour across its projects. Failed provider requests count. The draft SQLite database stores reservation IDs, owner IDs, timestamps and active flags. A two-minute lease releases abandoned reservations after the 60-second provider timeout. Separate databases have separate limits. Groq may also throttle the shared key.

## Phase 5 KT questions

After reviewing the cited evidence, correct the overview and choose **Approve overview**. In a signed-in project with repository evidence this saves the approval in your browser and starts one Groq request. For private repositories or reviews with local notes or documents, check the sharing box first. Leaving it unchecked saves approval locally. Public reviews without those inputs offer **Approve without Groq**. Signed-out previews stay local.

Open an existing approval through **View connection** and **Review files**. Use **Generate KT questions** if a request failed or the overview was approved earlier. Reopening a saved result costs nothing. Changing inputs or editing the overview clears approval and questions from the working draft. Save changes to replace the browser copy.

The authenticated draft owner confirms the approved text in the request. Approval history lives in browser storage. The server independently checks access, the saved commit and matching repository excerpts. It sends up to 16,000 characters of approved text and up to 24 numbered excerpts, with a 48,000-byte payload limit. Raw notes and uploads are excluded. Check the approved text for any sensitive details it summarizes.

Reviews and question batches use the same server Groq key, one active request and five starts per account per rolling hour. A new AI overview followed by questions costs two starts. No Codex calls or automatic retries. Questions are grouped by feature with priority, rationale and a pinned source link. The target is five to ten questions, with fewer or none for sparse evidence. Citations establish the quoted source location. Developers still need to assess relevance. Questions remain drafts outside approved knowledge and MCP.

## Phase 6 guided interviews

Start from an approved review with at least one KT question. Choose **Start or resume interview** to save the question set and its quoted repository lines on the local server. The project owner confirms the question set from the browser. The server verifies ownership and the project’s saved repository, branch and commit. An identical approval and question set reopens the same interview. Different overviews or question sets create separate snapshots. Changing the saved pin hides older interviews and blocks access while the pin differs.

Answer one question at a time in English, Hindi or Hinglish. Review the rationale and pinned source before answering. Skip unanswered items or use the navigator to revisit gaps. Text is saved as entered, up to 12,000 characters per answer. Wait for **Saved to project** before closing. Return to Your projects and choose **Resume interview**. The offline Orders sample stores fictional answers and position only in this browser.

The owner may enter one developer email, choose **Create invitation**, and share the link manually. No email is sent. The recipient signs in, reopens the link and selects **Accept invitation**. Clerk must verify the matching email. Acceptance binds access to that account. The server stores the normalized email digest, account ID after acceptance and expiry. The link alone grants no access. Both people must be able to reach the same KTPilot server. A localhost link works only on that machine.

Access lasts seven days from creation unless revoked earlier. The guest can read the project name, pinned repository reference, interview questions, source excerpts and existing answers. Both participants can edit the shared draft and move the shared resume position. A new invitee can see prior answers. Invite only authorized recipients. No repository credential, other project, publication permission or invitation management is shared. Revocation prevents subsequent reads and writes. It cannot retract already viewed content.

Refresh to see another participant’s changes. A stale save is rejected. Copy unsaved text before reloading to reconcile a conflict. For a temporary failure, retry the save. The draft SQLite database contains the original answers and excerpts. Keep it private. Autosave makes no model calls. Answers remain unpublished until the separate Phase 7 workflow. Interview content is excluded from MCP.

## Phase 7 answer review and publication

1. Open a signed-in interview and wait for **Saved to project**. Under **Answer review**, the owner checks the numbered batch, confirms permission to share the saved questions and answers and chooses **Generate answer drafts**. Repeat for remaining batches. Skipped, blank and already drafted answers are excluded. The offline sample stays local.
2. Each request sends up to four question texts, original answers and indices to Groq GPT-OSS 120B. No separate source excerpts, private project notes, email or account IDs are added. Check supplied text for sensitive material. Screening is heuristic and the payload is limited to 48,000 bytes. Each attempt reaching the provider uses one of the owner’s five starts per rolling hour shared with overviews and questions. One request can run at a time per user. No Codex fallback.
3. Review the original wording and cited revision beside each English decision, rationale, exception and open question. Both participants can correct drafts. Choose **Save correction** to persist an edit. The previous version cannot be approved. Review any time or work through the final batch together. Omit uncertain drafts from approval.
4. With an accepted active invitation, the invited developer checks each exact draft and chooses **Approve selected drafts**. In a self-interview, the owner can approve their own drafts. Answers saved by an invited developer in this version still require developer review after expiry or revocation. Invite an authorized developer again to complete that review. Older Phase 6 answers have no author marker. Refresh to see another participant’s changes.
5. The owner checks the approved entries and chooses **Publish approved answers**. This writes the approved group to the private project database. Both authorized participants can inspect the interview’s published history, including original answers and source excerpts. Invite only people allowed to see that history. Nothing is sent to hosted Supabase, MCP or an external recipient.

The server records the exact approval separately before publication, including the original, structured fields, question, pinned evidence and approval identity. A stale entry aborts the entire requested group. If a publication response is interrupted, reload and inspect history. Retry the same approved group if needed. The draft key prevents duplicate publication. Changing an interview answer invalidates its current review and approval eligibility. Earlier publications remain visible as historical records. Open the published workspace from the project or interview.

## Phase 8 published knowledge

Open **Your projects** and choose **Published knowledge** on a connected project. The owner sees publications across its interviews. **Open interview knowledge and export** under Published answers limits the view to a single interview. An accepted developer can use that view while the grant and saved pin remain valid. The project-wide view stays owner-only.

Search questions, structured fields, original wording, paths and quoted lines, or filter by feature. Expand an entry to compare the original answer with the source excerpt. Follow its GitHub link to the exact revision and line. Private GitHub access remains separate. **Refresh** reloads the local publication records and saved project pin. It does not query the current GitHub branch.

**Download Markdown** includes all publications in this view, even when search narrows the list. The handover contains original answers, approved fields, unresolved questions, source quotes, commit links, dates and publication references. Treat the downloaded file as private. A changed snapshot requires a refresh. Revoking access cannot retract downloads.

Only publications that match their separate approval records can be displayed or exported. A changed project pin marks prior publications stale. An edited interview answer makes its earlier publication historical. Matching question text with different current decisions or exceptions flags a possible conflict. This comparison ignores case and whitespace in questions and cannot detect all semantic contradictions. Older records and flagged conflicts remain visible for developer review and are excluded from model selection.

**Ask KTPilot** sends the question and a selection of current published features, questions and structured fields to Groq GPT-OSS 120B. The server ranks records by question terms, screens for likely secrets and limits the selection to 20 records and 32,000 bytes of record data. It excludes raw interview answers, source excerpts, draft notes and membership data from the prompt. Check the question and published fields before sharing. Provider calls count against the caller’s shared allowance of five starts per rolling hour and one active request across all AI features. No Codex calls or fallback.

Groq selects approved fields by reference. The server validates the references and returns their exact wording and source links. Check relevance against the publication. Missing support, conflicts and older evidence are labeled. The API checks scope again after inference. Search and export work without a Groq key. The offline Orders example matches two fixture questions locally without any model call.

## Phase 9 Reverse KT and revision checks

Open **Published knowledge** from a connected project or the published interview view. **Start Reverse KT** creates three local situations from current publications. Choose a proposed step, describe your approach, then select **Compare with evidence**. The suggested review focuses on the scenario or your selected step, including the approved rule, exceptions or open questions, and links to the pinned line. Compare your own reasoning with the evidence. KTPilot does not score the written response or sign anyone off.

Responses stay in page memory. Ending practice, leaving, refreshing or reloading knowledge after a revision check clears them. For a no-key walkthrough, open the [fictional sample](http://localhost:3000/projects/knowledge?sample=orders), rehearse a situation, then choose **Simulate branch change** and **Reset simulation**. This example does not contact GitHub or Groq.

For signed-in practice, **Optional Groq scenarios** offers three to five hypothetical prompts in one request. The server selects current published questions, features and structured fields using the same scope and size limits as Ask. Original answers, raw source and learner responses stay out of that request. The model must reference supplied publications. The server validates the references and supplies the approved review text. Check whether each situation is relevant. The shared limit remains one active request and five starts per account per rolling hour across AI features. Local scenarios remain available without a key. No Codex calls.

**Check GitHub revision** is a manual owner action. The server looks up the saved repository and branch, rechecks GitHub App access for installed repositories or uses anonymous access for public URL connections. It saves the observed head and check time against that exact pin. Guests can see the last result within their authorized interview. **Refresh** reloads stored state without contacting GitHub.

A matching head is an observation at check time. If the branch moves, KTPilot compares complete Git trees at the saved commit and the observed head. A publication can stay current only when its cited path is a regular file with the same Git blob and mode at both commits. Changed, renamed, missing or unverified files are stale. A missing branch or incomplete tree comparison leaves no confirmed paths. A failed branch lookup preserves the last successful observation. Earlier branch-wide warnings need another check to establish file matches.

Ask, Reverse KT and MCP use only current publications. A file match cannot establish whether dependencies or business policy changed. Review those separately. Citations remain pinned to the original commit. Checking never moves the pin, edits an approval or executes repository code.

In the feature map, **Continue interview** opens the latest unfinished interview shown for this pin when it has unanswered questions and no pending reviews. **Project progress** lists the interviews for the saved pin.

## Phase 10 local demonstration

Follow the [Orders presenter guide](DEMO.md). The comparison uses the scripted simulation and offline replay. See [verification and remaining live checks](evidence/2026-12-28-demo.md).
