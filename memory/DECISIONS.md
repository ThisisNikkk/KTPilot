# Decisions · 22 December 2026

1. The builder selected KTPilot AI after comparing developer handovers and personalised education. The first-hand problem is losing track of project-specific details after inheriting several services. Keep the public demo synthetic.
2. Start with reverse KT. A successor performs a task, inspects the outcome and can ask a focused question. Summaries alone cannot show whether a setting works.
3. Use separate in-memory SQLite connections for Orders and Reports. This makes a unit error observable without executing uploaded code or storing data.
4. Plan a local Python API, React and TypeScript web client, and server-side AI extraction. Keep verification deterministic. Preserve the command-line exercise as a baseline. Defer unbounded integrations to protect the release date.
5. Start a separate Git history and evidence trail. The earlier comparison and SQLite feasibility probe are prior exploration. No unrelated project work or test results count towards this build.
