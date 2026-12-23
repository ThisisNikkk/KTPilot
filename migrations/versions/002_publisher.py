"""Insert-only publisher for explicitly reviewed synthetic answers."""
from alembic import op

revision = "002_publisher"
down_revision = "001_context"


def upgrade():
    op.execute("CREATE ROLE ktpilot_publisher NOLOGIN")
    op.execute("GRANT USAGE ON SCHEMA ktpilot, extensions TO ktpilot_publisher")
    scope = """project = current_setting('ktpilot.project', true)
               AND revision = current_setting('ktpilot.revision', true)"""
    for table in ("sources", "claims", "search_entries"):
        check = scope + " AND ref ~ ('^' || upper(project) || '-[a-f0-9]{32}$')"
        if table == "claims":
            check += """ AND review = 'approved' AND reviewer = project || '-developer'
                        AND freshness = 'current' AND NOT conflict"""
        if table == "sources":
            check += """ AND payload ? 'review_digest' AND payload ? 'english'
                        AND NOT (payload ? 'path')"""
        op.execute(f"GRANT SELECT, INSERT ON ktpilot.{table} TO ktpilot_publisher")
        op.execute(f"CREATE POLICY publisher_scope ON ktpilot.{table} "
                   f"FOR SELECT TO ktpilot_publisher USING ({scope})")
        op.execute(f"CREATE POLICY publish ON ktpilot.{table} "
                   f"FOR INSERT TO ktpilot_publisher WITH CHECK ({check})")


def downgrade():
    raise RuntimeError("Forward-only. Preserve reviewed knowledge.")
