# KTPilot AI design

Approved 24 December 2026. This is the design brief. Check [current progress](memory/STATE.md) for delivery status.

## Product identity · 31 December 2026

**KTPilot is a codebase context platform that preserves engineering decisions for developers and AI coding agents.**

Lead with the decision behind a piece of code. Show how a developer can find the relevant files, check the source of a decision and give a coding agent the same approved context through MCP. When the evidence is missing, show the open question.

Keep the homepage hero general. Compare the connections between people, decisions and code with and without KTPilot. Use the fictional checkout in the detailed story and walkthrough. A handover is one way to capture a decision. A recording is optional.

## Original first-visit brief · 24 December 2026

An incoming developer needs the reasoning behind unfamiliar code. An outgoing developer needs to leave decisions where the next person can find them. Show both sides through one checkout task from the [MVP](MVP.md). Speak plainly, confidently and briefly. Save the developer humour for the demo. No unsupported comparisons, testimonials, customer logos, performance numbers or pricing.

1. Open with “Your code remembers what. KTPilot remembers why.” Use the left side of a split grid for the headline and one sentence about handovers. On the right, animate a knowledge network losing its developer and decision links. Offer “Try interactive demo” and “Get started”.
2. Follow immediately with “The developer left. The code stayed. The context disappeared.” Let the visitor scroll at their own pace.
3. Offer a roughly 30-second guided simulation. The visitor inherits Orders, gets a rounding ticket and sees an AI assistant propose removing a disabled coupon module. Let them accept the proposal or check first. Neither choice changes code.
4. Reveal the approved human answer with its original wording and source. Client payment is pending. Preserve coupons and keep them disabled. Revise the plan and explicitly leave the rounding rule open. Orange paths reconnect the grid as the page turns light.
5. Walk through Connect → Discover → Capture → Verify → Retrieve. Let visitors inspect examples, compare the code with the decision, then explore the actual sample UI. Explain sources, review, permissions and privacy before the final invitation to start.

## Visual system

Use [Quixta](https://quixta.com/) as a reference for a boxy asymmetric grid, fine dividers, large margins and deliberate line breaks. Pair that structure with Apple-style direct feedback. Use original diagrams and keep the product legible. Lead with black and white. Use signal orange (#FF5C00) sparingly for actions, connections and evidence. Choose dark text on orange. Retain the KTPilot wordmark and folded paper plane across marketing and app, with #FFAA73 highlight and #C43F00 shadow.

Host Grotesk sets the headlines (500–600), navigation and buttons (500), and body (400). Use tighter tracking and leading at display sizes. Reserve Geist Mono for code, sources and technical labels. Stack the grid on small screens, retaining readable labels and keyboard alternatives.

Reserve cinematic movement for lost connections and their return. A press responds immediately. Release settles without bounce. Keep actions available during transitions, preserve focus, and let people reverse or replay. No scroll traps, countdowns or forced waits. Reduced motion goes directly to each readable state. Never use colour alone to indicate a decision.

## Delivery order

| Phase | Scope |
| --- | --- |
| 1 | Public story at /, Product and How it works anchors, Demo at /demo, Security at /security and shared brand elements. Both demos use versioned fictional data without accounts, keys or live AI. Reuse the existing Orders and Reports explorer for self-paced investigation. Sign in and Get started use the existing combined Clerk entry at /workspace. |
| 2 | Dedicated /sign-in and /sign-up journeys and a guided introduction to KTPilot. Account creation never confers membership. |
| 3 | Unify workspace navigation, typography, colours, knowledge explorer, feature maps and evidence panels. Preserve access checks and source fidelity. |
| 4 | Cross-browser, responsive, accessibility and motion refinements. Recheck the complete journey and existing behaviour. |

Use [test-first development](TESTING.md) throughout. Cover keyboard, narrow layouts and reduced motion in each phase.

## Phase 2 refinement · 24 December 2026

The dedicated account routes supersede the initial combined homepage link. Use a dark paper-plane illustration opposite a light form. Sign-in and active sessions go directly to /projects, even when the project list is empty. New registrations start at /onboarding. Direct private links retain embedded registration.

## Guided onboarding · 1 January 2027

Start with one action, **Get started**. Show how developers map a feature, capture a decision and share approved context with a coding agent. Keep the current step visible and let people go back. Finish with **Go to my projects**. A new account starts without any sample drafts. People with projects or drafts go directly to the dashboard unless they explicitly revisit the tour.

## Phase 3 workspace

Use a dark map and light inspector side by side. Signal orange identifies the selected step and active connections. Preserve the lock and dashed path for disabled branches and the separate approved evidence marker. Keep file and line locations, code, revisions and IDs legible in Geist Mono. Use the same layout for private and sample projects. Label the knowledge source in each view and keep live decision revisions separate from reference code.

The Handover index uses decision IDs. Questions uses symbol and line. Both jump to a focusable record. Keep source inspection, the original quote, caller impact and context copy within the existing read-only boundary. On phones stack the inspector below the map, retain zoom and help, and return focus to the corresponding inspector control. Keep the list view and keyboard search available.

## Phase 4 refinements · 25 December 2026

Keep a keyboard skip link before repeated navigation. On phones, move focus to the selected step’s inspector heading and provide a return to that step in either map or list view. Reserve a full row for revision details on compact maps. Use 44px touch targets for navigation, zoom and reading controls. Short landscape layouts scroll with the page so the first checkout step remains visible at entry. In reduced motion, keep presses still and show inspector updates immediately.

See the [refinement checks](evidence/2026-12-24-refinements.md) for tested environments and limits.
