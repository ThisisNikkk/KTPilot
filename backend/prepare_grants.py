"""Prepare replacement synthetic grants for operator review in the SQL editor."""
import secrets
from pathlib import Path

from mcp_server import FILES, verify

from .db import digest


def prepare():
    statements = ["BEGIN"]
    for project in FILES:
        folder, revision = Path(f"private/{project}.checkout").read_text("utf8").splitlines()
        verify(Path(folder), project, revision)
        value = secrets.token_urlsafe(32)
        target = Path(f"private/{project}.grant.next")
        target.write_text(value, encoding="ascii")
        # Only fixed project names, verified 40-character Git IDs and hex digests.
        statements.append(
            "INSERT INTO ktpilot.context_grants (project,revision,digest,expires_at) "
            f"VALUES ('{project}','{revision}','{digest(value)}',now()+interval '30 minutes')"
        )
    statements.append("COMMIT")
    Path("private/grants.sql").write_text(";\n".join(statements) + ";\n", encoding="ascii")
    print("Review and apply private/grants.sql, then activate both .grant.next files.")


if __name__ == "__main__":
    prepare()
