# KTPilot · Orders in 90 seconds

**Can we turn coupons back on?** The code shows a disabled flag. The handover explains who must approve the change.

## Before presenting

Use Node 26 and a clean local copy without provider configuration. In `web`, run `npm ci` while online, then `npm run build` and `npm start`. Keep that terminal open. Use a fresh private browser window at [localhost:3000](http://localhost:3000). On an already configured Windows machine, clear these settings for the current PowerShell session before building and starting the offline version.

```powershell
$env:NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = ''
$env:CLERK_SECRET_KEY = ''
$env:GROQ_API_KEY = ''
```

Use only fictional text. The walkthrough runs against local fixtures. GitHub links require network access, so show the displayed quote and pinned link offline. Close all private windows between presentations and remove any downloaded Markdown you no longer need.

## Presenter script

| Time | Action and point to make |
| --- | --- |
| 0–15 s | Choose **Try interactive demo** and **Accept suggestion**. Compare the proposed removal with the revised plan to keep coupons disabled. This is a scripted comparison. |
| 15–30 s | Scroll to **Try the Orders interview**. Enter “Wait for payment confirmation.” Wait for **Saved on this device**, then reload to show recovery. |
| 30–50 s | Choose **Explore approved pricing decisions**. Explain that these are separately prepared publications. Ask “Can I enable coupons?” Show the written QA requirement and the link to pricing.py line 4. **Download Markdown** includes the approved handover. The dispatch draft stays local. |
| 50–70 s | **Start Reverse KT**. Enter “Check for written approval from QA.” Choose **Compare with evidence**. The learner checks their reasoning against sources. There is no score. |
| 70–90 s | **Simulate branch change**. Show the warning and loss of practice eligibility. **Reset simulation**, then **Inspect the checkout flow**. Open **Coupon discount** and **Impact** to show the conditional call. |

## Recovery and scope

On the sample knowledge page, **Simulate unrelated change** keeps both pricing publications available. **Simulate branch change** marks both stale because they cite the same affected file. Use **Reset simulation** between cases. It clears the question, answer, search, feature filter and practice while keeping the interview draft.

For a fresh rehearsal choose **Reset demo** and then **Clear sample draft and reset**. This also removes the Orders sample interview saved in this browser. Cancel keeps your work. The reset leaves connected projects and their publications alone.

If the interview cannot save, check browser storage or go directly to [published knowledge](http://localhost:3000/projects/knowledge?sample=orders). Refresh to clear practice and simulated drift. The [checkout explorer](http://localhost:3000/demo) also works independently. Switch to Reports for a second project.

The sample Ask feature matches preset questions. The sample skips real connections, model generation, invitations and approval. In the [connected workflow](TRANSFER.md), developers must approve exact text before owner publication. Shared Groq calls allow one active request and five starts per rolling hour per user across features. No Codex call is needed. Keep real accounts and private repositories out of the public presentation.

For the browser rehearsal, stop any server using port 3214 and run `npm run e2e -- tour.spec.ts` in `web`. See [verification](evidence/2026-12-28-demo.md) for coverage and limitations.
