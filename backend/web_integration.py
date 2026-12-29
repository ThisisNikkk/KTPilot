"""Exercise the Next.js storage contract on a fresh disposable cluster."""
import argparse
import os
import secrets
import subprocess
from pathlib import Path

import psycopg

from .local_db import database


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pg-bin", type=Path, required=True)
    args = parser.parse_args()
    with database(args.pg_bin.resolve()):
        url = os.environ["KTPILOT_MIGRATION_URL"]
        with psycopg.connect(url) as conn:
            conn.execute(Path("web/hosted.sql").read_text(encoding="utf-8"))
            conn.execute(Path("web/map.sql").read_text(encoding="utf-8"))
        # The integrity test deliberately tampers with a disposable publication.
        # Never use the production login or database for this test.
        subprocess.run(
            ["node", "node_modules/vitest/vitest.mjs", "run", "postgres.spec.ts",
             "interview.test.ts", "knowledge.test.ts", "--no-file-parallelism"],
            cwd="web", check=True,
            env={**os.environ, "KTPILOT_WEB_DATABASE_URL": url,
                 "KTPILOT_GRANT_KEY": secrets.token_hex(32)},
        )


if __name__ == "__main__":
    main()
