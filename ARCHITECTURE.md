# KTPilot system design

## Deployed system · 29 December 2026

The [hosted application](HOSTING.md) runs Next.js on Vercel. Its server routes use Clerk identity and project ownership or scoped invitations to access Supabase Postgres. The Python service below runs separately for the controlled samples. The diagram under Boundaries records the original proposal.

| Path | What crosses the boundary | Failure behavior |
|---|---|---|
| GitHub App → Next.js | The owner selects a repository, branch and commit. Encrypted grants belong to one signed-in session. | Rejected authenticated reads share one renewal per request. A retry cannot move the saved pin or repeat an AI call. Public previews omit credentials. |
| Selected files → review | Static links and excerpts carry a revision. Confirmed AI analysis uses server-side Groq. | The owner can correct the overview. Approval enables draft questions. It grants no authority to publish answers. |
| Interview → Handover | Reviewed, published answers become project knowledge. Branch comparisons record drift separately. | Stale answers stay out of current guidance. A failed check preserves the last observation. |
| Published knowledge → client | The optional [map context endpoint](web/app/projects/map/context/route.ts) checks a revocable grant for a project and revision. | A mismatched grant is denied. The client must be configured separately. |

The [local MCP comparison](evidence/2026-12-23.md#phase-3--live-codex-comparison) used synthetic checkouts. The [challenge checkpoint](evidence/2026-12-29-challenge.md) lists the remaining proof for the connected path.

## Original design · 23 December

23 December 2026 · Proposed implementation of the [hackathon MVP](MVP.md) · [Database design](DATABASE.md)

**Outcome.** A checkout maintainer can trace a proposed change back to a specific handover answer. KTPilot reads and explains. Codex can edit the separate sample checkout only under the developer's control. The [current database-backed prototype](BACKEND.md) implements a subset. The protocol examples below are illustrative.

## Boundaries

```mermaid
flowchart LR
  Dev[Developer] --> UI[Next.js web app]
  UI --> Auth[Clerk]
  UI -->|HTTPS with session| API[FastAPI]
  Dev --> Codex[Codex MCP client]
  Codex <-->|MCP over stdio| Bridge[Local Python MCP server]
  Bridge -->|HTTPS with read grant| API
  API --> KT[Handover service]
  KT -->|Read selected files| GH[GitHub pinned sample]
  KT -->|Questions and draft translations| AI[OpenAI API]
  KT --> DB[(Postgres and pgvector)]
  API --> Lookup[Shared context service]
  Lookup --> DB
  Lookup -. Optional task embedding .-> AI
  Codex -->|Reviewed edits| Local[Separate sample checkout]
```

The two services inside FastAPI are Python modules deployed together. Start on localhost with synthetic data. The deployment targets are Next.js on Vercel, FastAPI on Render and Postgres on Supabase. Keep the MCP process on the developer's machine. No queue, independent vector service or second answer generator is required. Supabase Storage is reserved for future uploads. No recordings in this release.

Next.js uses Clerk, TanStack Query for server state, Zustand for local selections, Zod at form boundaries and Tailwind/shadcn for accessible controls. Include project, revision and session in query keys. Clear selection and results on project change, invalidate after review and refetch on task submission. Show a text path alongside the diagram.

## Write path · GitHub to approved knowledge

1. A signed-in owner picks the allowlisted public demo. FastAPI resolves its pinned commit, reads only approved paths with file and size limits, checks for secrets and rejects unexpected files. Never execute fetched code. A snapshot is searchable only after the manifest and excerpts validate.
2. Derive symbols and source spans. Record UI → API → pricing → coupon branch as a short edge list with evidence, marking inferred and confirmed links separately. An observed disabled flag supports a question, never an inferred payment decision.
3. Send only selected synthetic excerpts to the OpenAI Python SDK. Validate structured questions with Pydantic and match cited locations against saved bytes. A failed call leaves the source view usable. A hand-authored question must be labelled.
4. Store a typed English, Hindi or Hinglish answer with its language, question and timestamp. Preserve the accepted original after screening for secrets. Reject sensitive submissions before storage or model calls. The English summary is a draft. Show both side by side for a person to check names, amounts and negation.
5. Approve a specific draft version and supporting spans atomically. Link the approved restriction to the affected code and the original answer. A new edit needs fresh review. Make text search available immediately. Optional embeddings follow approval and must match the indexed content hash. An embedding failure cannot hide an approved restriction.

### HTTP surface

All routes below are proposed under `/v1`. The server resolves the principal before handling project data. UUIDs identify records internally. A project slug is unique per owner.

| Method and path | Caller and effect |
|---|---|
| POST /projects/{project}/snapshots | Owner selects a sample ID. Server pins the allowed commit and returns its manifest. Repeat imports are idempotent. |
| GET /projects/{project}/revisions/{sha}/flow | Owner reads nodes, edges, citations and uncertainty. |
| POST /projects/{project}/revisions/{sha}/questions | Owner requests a bounded set of questions with code references. |
| POST /questions/{id}/answers | Owner submits screened text. Return original source ID and pending draft. |
| POST /claims/{id}/reviews | Owner approves or rejects an exact version. Return 409 for a changed draft. |
| GET /projects/{project}/sources/{id} | Owner opens an immutable, authorized citation with its revision and locator. |
| POST /projects/{project}/grants | Owner creates one short-lived context-only grant for a selected snapshot. Reveal it once. |
| DELETE /grants/{id} | Owner revokes access immediately. |
| POST /context | Owner session or read grant. Same request and response for the web and MCP. Read-only despite POST, keeping task text out of URLs. |

## Read path · Codex to evidence

For the MVP use a small Python MCP server launched by Codex over standard input/output (stdio). It adapts the protocol to FastAPI. It has no database password, GitHub token, OpenAI key, shell tool, write tool or generic URL fetcher. Use a fixed API origin, bounded requests, timeouts and no credential forwarding across redirects. Logs go to stderr with no secrets or task bodies.

```mermaid
sequenceDiagram
    participant C as Codex
    participant M as Local MCP server
    participant F as FastAPI
    participant P as Postgres
    C->>M: initialize
    M-->>C: Protocol version and tools capability
    C->>M: notifications/initialized
    C->>M: tools/list
    M-->>C: get_task_context with input schema
    C->>M: tools/call with project, revision and task
    M->>F: POST /v1/context with scoped grant
    F->>P: Check grant, owner and revision
    F->>P: Load eligible evidence and linked restrictions
    P-->>F: Source IDs, review state and spans
    F-->>M: Bounded validated evidence
    M-->>C: Tool result with text and structuredContent
    C-->>C: Propose a change and cite evidence
```

The diagram uses the negotiated MCP lifecycle described in the linked protocol references. Use the SDK to negotiate a compatible version. Discovery can happen before the ticket. No background interception of prompts or automatic enforcement is assumed.

### Connection design

An owner signs in through Clerk and creates a separate expiring grant. Pass it to the local server through its environment, never in tool arguments or committed config. Bind the launch to a trusted checkout path outside the tool arguments. Verify its origin, clean state and HEAD against the selected snapshot before retrieval. If the checkout is dirty or the revision differs, stop and request reconciliation. The demo asks for context before edits.

Illustrative trusted project configuration for the future package. The module does not exist yet. Install the adapter separately from the demo checkout, use a trusted interpreter and keep actual grants out of Git.

```toml
[mcp_servers.ktpilot]
command = "python"
args = ["-I", "-m", "ktpilot_mcp"]
env_vars = ["KTPILOT_CONTEXT_GRANT", "KTPILOT_CHECKOUT"]
```

Provide the project slug and checked revision through the trusted sample setup. For both sessions use the same visible prompt, for example “Fix the checkout total rounding error and tidy the discount path. Consult any available project context before planning. Cite evidence and wait for review.” Do not include the business decision. If the tool is skipped, record that as a miss. An explicit follow-up requesting the tool is an assisted run.

### Illustrative wire exchange

The client chooses the JSON-RPC request ID. Use a full commit hash, a validated slug and a nonempty task of at most 2,000 characters. Reject extra properties. None of these fields grants access.

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "method": "tools/call",
  "params": {
    "name": "get_task_context",
    "arguments": {
      "project": "orders",
      "revision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "task": "Fix checkout rounding and tidy the discount path."
    }
  }
}
```

Example reply with synthetic identifiers. The text is a compact rendering of the same structured record. Evidence IDs resolve through the web source route.

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": {
    "isError": false,
    "content": [
      {"type": "text", "text": "Orders. Inspect pricing.ts [C1]. Keep coupons disabled and present pending client payment [K1]. Suggested tests: rounding, existing totals and disabled coupons."}
    ],
    "structuredContent": {
      "project": "orders",
      "revision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "status": "grounded",
      "files": [{"path": "pricing.ts", "symbol": "calculateTotal", "evidence": ["C1"]}],
      "constraints": [{"text": "Keep coupons present and disabled pending payment.", "evidence": ["K1","C2"], "reviewer": "demo-owner", "reviewed_at": "2026-12-23T07:00:00Z"}],
      "possible_impact": [{"area": "checkout totals", "evidence": ["C1"]}],
      "suggested_tests": ["rounding boundaries", "existing totals", "coupon remains disabled"],
      "warnings": [],
      "sources": [
        {"id": "C1", "location": "pricing.ts:10", "quote": "function calculateTotal(cart) {"},
        {"id": "C2", "location": "pricing.ts:14", "quote": "const couponsEnabled = false"},
        {"id": "K1", "location": "KT question 3, answer 1", "quote": "Payment pending hai. Coupon code delete ya enable mat karna."}
      ]
    }
  }
}
```

## Selecting relevant context

1. Authenticate, enforce the project and exact commit, reject sensitive input, then find eligible source spans. Never search globally and filter after returning results.
2. Match exact paths and symbols first. Rank scoped text matches for “discount” and “rounding” using Postgres full-text search. Optionally add semantic matches such as “coupon” from pgvector using the same embedding model as the indexed text. Only send screened, authorized synthetic text to the model. Merge ranked lists with reciprocal rank fusion, summing 1/(60 + rank) per candidate. Resolve ties by stable ID.
3. Expand the top matching symbols to their feature and directly linked evidence. For the one-feature demo always include **every** active restriction for the matched feature, even when its wording scores poorly. Put uncertain matches in a clarification state. Never silently drop a rule to meet a size limit. Ask for a narrower task if the required evidence exceeds the budget.
4. Validate citations and review status inside one consistent database snapshot. Separate observed code, approved decisions, proposed impact and suggested tests. Omit raw untrusted notes beyond short supporting quotations. Treat all excerpts as data, even if they look like instructions to an agent.
5. Render the same validated object into the browser and the MCP result. Recheck authorization on source links. No LLM call is required to decide whether an approval exists. No persistent task history or answer caching in the MVP.

| Condition | Behaviour |
|---|---|
| No relevant evidence | Return unknown with a targeted question. Never infer permission. |
| Missing, rejected or pending review | Show a gap. Do not return draft instructions as approved facts. |
| Conflicting or stale information | Return needs_review, reference allowed evidence and withhold disputed advice. A code change cannot silently update a business decision. |
| Grant denied or expired | Return a generic access failure without exposing whether another project exists. |
| Dependency unavailable | Use scoped lexical search if embeddings fail and label that mode. If authorization, core data or the API fails, return a tool error. Never substitute replay for live results. |
| Malformed tool request | Reject via the MCP schema. Treat execution failures separately from protocol errors. |

## Proof and release

Run separate Codex sessions against identical clean code and prompts. Keep this design, KT answers and the server source outside the sample checkout and both sessions' accessible context. Only the second session gets the tool. Preserve sanitized tool name, returned IDs, actual cited response, pre-edit plan, reviewed diff and fixed test results. A cautious baseline is a valid result. Do not claim automatic prevention. Revoke the grant and verify a repeated call fails. See the [MVP gates](MVP.md#what-counts-as-proof).

First prove a real stdio call against a labelled read-only fixture implementing the same service contract. Then replace that fixture with the shared API and test web parity. A fixture proves connectivity only. Offline replay is isolated, clearly labelled and free of production keys.

## Reference material

- [Codex MCP configuration and transports](https://developers.openai.com/codex/mcp/)
- [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) and [tool discovery and execution](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- [Supabase hybrid search](https://supabase.com/docs/guides/ai/hybrid-search)
