# Build with Codex · 29 December 2026 checkpoint

The challenge question is whether a maintainer can discover an approved business constraint that the repository alone cannot explain, then preserve it while changing code. In Orders the disabled coupon path must survive a rounding fix. The [MVP](../MVP.md) defines the proof.

## What the evidence supports

- **Understand and plan.** The [first rehearsal](2026-12-22.md) and [decisions](../memory/DECISIONS.md) led to project and revision boundaries, human approval and an offline fallback.
- **Build.** The [deployed design](../ARCHITECTURE.md) distinguishes the hosted web application from the Python sample integration. [Transfer decisions](../TRANSFER.md) explain the product flow.
- **Test.** The [Orders and Reports comparison](2026-12-23.md#phase-3--live-codex-comparison) demonstrated live retrieval and citation. The [evaluation](../EVALUATION.md) preserves the reserved replay. [Language checks](2026-12-23-language.md) cover specific wording. Neither result measures developer productivity.
- **Review.** The live overview used an incorrect file extension despite a correct source link. The builder approved a specific correction before question generation. Retain this example of why a citation still requires review. A formal review of the release diff remains open.
- **Document and ship.** The [demo](../DEMO.md) and [hosting guide](../HOSTING.md) cover separate demonstration modes. The [offline walkthrough](2026-12-28-demo.md) exercises a fictional handover. The production web release is available. The final submission package is pending.
- **Automate.** [CI](../.github/workflows/ci.yml) runs isolated tests. Check [push runs](https://github.com/ThisisNikkk/ktpilot/actions) against the published SHA. Vercel deployment is separate.

## Release decisions

| Commit | Why it changed | Evidence |
|---|---|---|
| f2c1922 | The builder selected the second map at 80% zoom. Separate pages keep knowledge and questions accessible. | [Release](2026-12-29-release.md) · [Context brief](2026-12-29-context.md) |
| fbc8786 | A saved connection should reopen repository choice directly. Saved questions remain accessible independently. | [Picker](2026-12-29-picker-release.md) |
| 2d52d50 | Rejected parallel map reads should share a renewal and resume the selected file. | [Map recovery](2026-12-29-map-renewal.md) |
| b6f2b12 | Handover should retry branch comparison without changing the saved revision. | [Handover](2026-12-29-handover-refresh.md) |
| d3ac834 | Apply the same recovery to branch selection, review and generation. Retry only authenticated reads. | [Shared recovery](2026-12-29-shared-refresh.md) |

## Live follow-up and limits

After the original release checks, the builder requested live overview and KT generation on an authorized repository. The in-app browser showed 32 selected files, 31 analyzed and eight citations. After the correction and explicit approval, six draft questions appeared on the separate Questions page. Neither operation prompted for GitHub reconnection. Forced expiry was simulated in tests. These drafts do not establish publication or a successful hosted Codex handover. No private source, account details, tokens or generated answers are included.

Builder request summary — check system design and roadmap, publish the outstanding code and retain challenge decisions. Response summary — reconciled the deployed and proposed paths, linked the five releases and recorded [remaining milestones](../ROADMAP.md). GPT-6 Codex. Effort and token totals unavailable. Tools included PowerShell, Git, GitHub and the in-app browser. Live AI calls occurred in the preceding verification only. No challenge submission.
