"""Trusted operator CLI for synthetic snapshots only. Never print grants."""
import argparse
import json
import os
import secrets
from pathlib import Path

from sqlalchemy import text

from mcp_server import FILES, ROOT, verify

from .db import digest, engine_for
from .topics import vector


def seed(conn, project, checkout, revision):
    verify(checkout, project, revision)
    pack = json.loads((ROOT / project / "handover.json").read_text("utf8"))
    if pack["project"] != project or pack["path"] != FILES[project]:
        raise ValueError("Fixture scope mismatch")
    lines = (checkout / FILES[project]).read_text("utf8").splitlines()
    key = {"p": project, "r": revision}
    created = conn.execute(text("""
        INSERT INTO ktpilot.snapshots VALUES (:p,:r,:feature)
        ON CONFLICT DO NOTHING RETURNING project
    """), {**key, "feature": pack["feature"]}).scalar()
    if created:
        for ref in pack["code"]:
            if ref["line"] < 1 or lines[ref["line"]-1] != ref["quote"]:
                raise ValueError("Evidence mismatch")
        rule = pack["decision"]
        note = {k: rule[k] for k in ("id", "location", "language", "quote")}
        for source in [note, *[{**c, "path": pack["path"]} for c in pack["code"]]]:
            conn.execute(text("""
                INSERT INTO ktpilot.sources VALUES (:p,:r,:id,CAST(:payload AS jsonb))
            """), {**key, "id": source["id"], "payload": json.dumps(source)})
        conn.execute(text("""
            INSERT INTO ktpilot.claims VALUES
            (:p,:r,:id,:summary,:reviewer,:review,:freshness,:conflict)
        """), {**key, **rule})
        guidance = {k: pack[k] for k in ("gaps", "possible_impact", "suggested_tests")}
        conn.execute(text("""
            INSERT INTO ktpilot.search_entries VALUES
            (:p,:r,:id,CAST(:embedding AS extensions.vector),'fixture-topics-v1',
             :terms,CAST(:guidance AS jsonb))
        """), {**key, "id": rule["id"], "terms": pack["terms"],
               "embedding": json.dumps(vector(pack["terms"])), "guidance": json.dumps(guidance)})
    grant = secrets.token_urlsafe(32)
    conn.execute(text("""
        INSERT INTO ktpilot.context_grants (digest,project,revision,expires_at)
        VALUES (:digest,:p,:r,now() + interval '30 minutes')
    """), {**key, "digest": digest(grant)})
    return grant


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=FILES)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("revision")
    args = parser.parse_args()
    target = Path("private") / (args.project + ".grant")
    target.parent.mkdir(exist_ok=True)
    with engine_for("KTPILOT_MIGRATION_URL").begin() as db:
        value = seed(db, args.project, args.checkout, args.revision)
    with os.fdopen(os.open(target, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as out:
        out.write(value)
    print("Synthetic checkout seeded. Temporary read grant saved in", target)
