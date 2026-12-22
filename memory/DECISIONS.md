# Decisions · 22 December 2026

1. The builder selected KTPilot AI after comparing developer handovers and personalised education. The first-hand problem is losing track of project-specific details after inheriting several services. Keep the public demo synthetic.
2. Start with reverse KT. A successor performs a task, inspects the outcome and can ask a focused question. Summaries alone cannot show whether a setting works.
3. Use separate in-memory SQLite connections for Orders and Reports. This makes a unit error observable without executing uploaded code or storing data.
4. Plan a local Python API, React and TypeScript web client, and server-side AI extraction. Keep verification deterministic. Preserve the command-line exercise as a baseline. Defer unbounded integrations to protect the release date.
5. Start a separate Git history and evidence trail. The earlier comparison and SQLite feasibility probe are prior exploration. No unrelated project work or test results count towards this build.

## Technology stack

22 December 2026 · Refines decision 4. These are selections for future work. The CLI still uses only Python and SQLite.

- Next.js (latest stable at setup, lock the resolved version), TypeScript, Motion for React and Zustand. Interpret "ZodCN" as shadcn/ui with Tailwind CSS pending confirmation. Additional component library link pending.
- Python and FastAPI keep the existing verification code reusable. Use OpenAI models through the official Python SDK on the server. Model selection remains open.
- PostgreSQL on Supabase with Clerk authentication. Keep SQLite for isolated exercises. [Supabase supports Clerk](https://supabase.com/docs/guides/auth/third-party/clerk).
- Vector choice open. Prefer pgvector initially to keep project data and embeddings together. [Pinecone MCP](https://docs.pinecone.io/guides/get-started/overview) supports developer search and index management. Consider Pinecone if a dedicated service earns its extra setup in retrieval tests.
- Plan pytest for the API, Vitest for the frontend and Playwright for browser flows. Preserve the offline unittest suite.
