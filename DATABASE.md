# KTPilot database design

23 December 2026 · Logical schema for the [system design](ARCHITECTURE.md). The [first migration](migrations/versions/001_context.py) implements a five-table synthetic subset. See [current setup](BACKEND.md) for actual keys and limits. Use SQLAlchemy with Alembic on Supabase Postgres. The SQLite rehearsal remains independent.

## Relationships

```mermaid
erDiagram
    projects ||--o{ snapshots : pins
    snapshots ||--o{ sources : contains
    snapshots ||--o{ features : defines
    features ||--o{ flow_edges : connects
    sources ||--o{ flow_edges : supports
    features ||--o{ questions : prompts
    sources ||--o{ questions : motivates
    questions o|--o{ sources : answers
    features ||--o{ claims : constrains
    claims ||--o{ claim_sources : cites
    sources ||--o{ claim_sources : supports
    claims ||--o{ reviews : receives
    sources ||--o{ search_entries : indexes
    claims o|--o{ search_entries : enriches
    snapshots ||--o{ context_grants : scopes
```

Each source is one addressable excerpt. Code sources exist before questions. Later answer sources point back to the question they answer. Each flow node is a code source with a symbol. No graph database or separate user directory is needed for a single-owner demo.

## Tables and keys

Use UUID primary keys named id, UTC timestamptz creation times and required fields unless noted. Serve a stable project-scoped public source reference for citations. Use short labels such as C1 only in examples. Keep Clerk's subject as opaque text. Column names below show logical fields.

| Table | Key fields and rules |
|---|---|
| projects | owner_sub, slug, repo_ref. Unique (owner_sub, slug). Repo must be in the synthetic allowlist. |
| snapshots | project_id, commit_sha, manifest_hash, state. Unique (project_id, commit_sha). Only ready snapshots are visible. Keep old revisions immutable. |
| sources | project_id, snapshot_id, ref, kind, excerpt, content_hash, optional path, start_line, end_line, symbol, language, question_id, author_sub. Unique (project_id, ref). Code requires a path and valid line range. An answer requires a question, language and author. |
| features | project_id, snapshot_id, name. Unique per snapshot. Checkout is the first feature. |
| flow_edges | scope, feature_id, from_source_id, to_source_id, relation, confidence_state, supporting_source_id. Both endpoints must be code. Use inferred or confirmed. |
| questions | scope, feature_id, code_source_id, prompt, origin. The context for a question is a specific code location. An unanswered question has no linked answer source. |
| claims | scope, feature_id, rule_key, version, statement_en, optional supersedes_id, review_state, is_active, freshness, conflict_state. Unique (snapshot_id, feature_id, rule_key, version). Versioned text is immutable. A changed draft is a new version. |
| claim_sources | scope, claim_id, source_id, role, quote, start_offset, end_offset. Composite key (claim_id, source_id, start_offset, end_offset) replaces id. Roles distinguish rationale from affected code. |
| reviews | scope, claim_id, reviewer_sub, decision, reviewed_at, optional reason. Append-only. A final decision is unique per immutable claim version. |
| search_entries | scope, source_id, optional claim_id, indexed_text, tsv, optional embedding, model_id, indexed_hash. Rebuildable derivative. Never index draft answers as knowledge. |
| context_grants | scope, owner_sub, token_digest, permission, expires_at, optional revoked_at. Unique digest. Only context:read. Never store the original token. |

**Scope** expands to project_id and snapshot_id. Add unique (project_id, id) on snapshots and reference that pair on every scoped row. On scoped parent tables add unique (project_id, snapshot_id, id). All joins between scoped records use matching composite foreign keys including those two scope columns. For example, claim_sources references both claims and sources by the full triple. This prevents an Orders decision from citing a Reports answer even when a caller knows both UUIDs. Supersession is within a snapshot. Revalidation against a new commit creates a separate record and preserves the old history.

## Decisions and transactions

- **Intake.** Resolve project, write immutable source spans, validate locations, then publish a ready snapshot in a transaction. Failed imports never enter retrieval. Preserve UTF-8 text after screening. For evidence use zero-based Unicode code point offsets with exclusive end and one-based inclusive code line numbers. Verify that slicing yields the exact quote.
- **Review.** Lock the feature and rule key, check the expected version and reviewer, verify evidence, insert a review, then update active state and text index in the same transaction. Require an answer citation for a business reason and code evidence for file advice. Approval supersedes an explicitly replaced version only. A rejected edit leaves the prior approved version intact. Incompatible claims block the disputed rule until human resolution. Store freshness and conflict separately from review history.
- **Retrieval.** Require approved, current, clear and active status for advice, along with an approval event and valid citations. Apply this in the query even if an old index row remains. A linked answer cannot surface through an independent raw-text match. Return code evidence separately. A similarity score never approves a claim.
- **New revision.** Compare affected paths and hashes. Mark changed evidence for review. Reuse identical code bytes where safe, issue revision-specific references and keep previous business decisions historical until explicitly revalidated. Do not borrow old advice if the requested revision is unavailable.
- **Revocation.** Resolve and verify the owner and unique token digest, expiry, revocation, permission and exact snapshot on every context request. Only the application can change review state, never the read-only grant. Do not log bearer credentials or raw tasks.

## Access and indexing

Verify Clerk signatures, expected issuer, authorized origins, token lifetime and subject before resolving the owner. Enforce resource ownership even for nested IDs. Keep tables in a private schema with no browser database grants. Use a non-owner role without BYPASSRLS, enforce row-level security and bind the verified principal transaction-locally on every pooled transaction. Missing context must deny access. Use a separate restricted reader for scoped context operations. Resolve opaque grants via a narrowly privileged server-side lookup before binding the reader. Keep schema migrations on a separate privileged connection. Never use a Supabase service-role key on the request path.

Use B-tree indexes for scope, source paths, rule keys and foreign keys, a partial unique index for one active approved version per rule and a GIN index on the search vector. Start with exact pgvector distance over the small authorized set. Pin the embedding model and dimension before creating the vector column. Keep lexical search available during model changes and never mix vector spaces. Store no passwords, API keys, private recordings or production data.

## Minimum integration tests

1. A cross-project or cross-revision evidence insert fails at the database boundary.
2. Two simultaneous approvals yield one committed result. A stale writer receives a conflict.
3. Pending text, fabricated quotes and stale embeddings cannot bypass the review filter.
4. Owner A, owner B and anonymous requests reuse one connection without inheriting access.
5. An expired or revoked grant cannot read, mutate, enumerate or follow unauthorized citations.
6. A new revision with a changed coupon path yields a warning. The prior review remains auditable.
7. Exact symbol lookup and a paraphrased task both return the same protected rule. Disabling embeddings leaves linked restrictions intact for matched features.

References · [Clerk token verification](https://clerk.com/docs/guides/sessions/manual-jwt-verification) · [Supabase row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Hybrid retrieval](https://supabase.com/docs/guides/ai/hybrid-search)
