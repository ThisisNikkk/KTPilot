"""First read model for reviewed synthetic handovers."""
from alembic import op

revision = "001_context"
down_revision = None


def upgrade():
    op.execute("CREATE SCHEMA IF NOT EXISTS extensions")
    op.execute("CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions")
    op.execute("REVOKE ALL ON SCHEMA ktpilot FROM PUBLIC")
    op.execute("""
        CREATE TABLE ktpilot.snapshots (
            project text NOT NULL CHECK (project IN ('orders', 'reports')),
            revision text NOT NULL CHECK (revision ~ '^[0-9a-f]{40}$'),
            feature text NOT NULL,
            PRIMARY KEY (project, revision)
        )
    """)
    op.execute("""
        CREATE TABLE ktpilot.sources (
            project text NOT NULL, revision text NOT NULL,
            ref text NOT NULL, payload jsonb NOT NULL,
            PRIMARY KEY (project, revision, ref),
            CHECK (payload ? 'id' AND payload->>'id' = ref),
            FOREIGN KEY (project, revision) REFERENCES ktpilot.snapshots
        )
    """)
    op.execute("""
        CREATE TABLE ktpilot.claims (
            project text NOT NULL, revision text NOT NULL,
            ref text NOT NULL, summary text NOT NULL, reviewer text NOT NULL,
            review text NOT NULL CHECK (review IN ('pending','approved','rejected')),
            freshness text NOT NULL CHECK (freshness IN ('current','stale')),
            conflict boolean NOT NULL,
            PRIMARY KEY (project, revision, ref),
            FOREIGN KEY (project, revision, ref) REFERENCES ktpilot.sources
        )
    """)
    op.execute("""
        CREATE TABLE ktpilot.search_entries (
            project text NOT NULL, revision text NOT NULL, ref text NOT NULL,
            embedding extensions.vector(4) NOT NULL,
            model_id text NOT NULL CHECK (model_id = 'fixture-topics-v1'),
            terms text[] NOT NULL, guidance jsonb NOT NULL,
            PRIMARY KEY (project, revision, ref),
            FOREIGN KEY (project, revision, ref) REFERENCES ktpilot.claims
        )
    """)
    op.execute("""
        CREATE TABLE ktpilot.context_grants (
            digest text PRIMARY KEY,
            project text NOT NULL, revision text NOT NULL,
            expires_at timestamptz NOT NULL, revoked_at timestamptz,
            FOREIGN KEY (project, revision) REFERENCES ktpilot.snapshots
        )
    """)
    op.execute("CREATE ROLE ktpilot_reader NOLOGIN")
    op.execute("GRANT USAGE ON SCHEMA ktpilot, extensions TO ktpilot_reader")
    for table in ("context_grants", "snapshots", "sources", "claims", "search_entries"):
        op.execute(f"ALTER TABLE ktpilot.{table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"GRANT SELECT ON ktpilot.{table} TO ktpilot_reader")
        if table == "context_grants":
            condition = """digest = current_setting('ktpilot.grant_digest', true)
                           AND expires_at > now() AND revoked_at IS NULL"""
        else:
            condition = f"""EXISTS (SELECT 1 FROM ktpilot.context_grants g
                            WHERE g.project = {table}.project AND g.revision = {table}.revision)"""
        op.execute(f"CREATE POLICY read_scope ON ktpilot.{table} "
                   f"FOR SELECT TO ktpilot_reader USING ({condition})")


def downgrade():
    raise RuntimeError("Forward-only. Preserve handover data and shared vector extension.")
