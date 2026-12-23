"""Disposable PostgreSQL for integration checks. Requires trusted native pgvector binaries."""
import os
import secrets
import socket
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path

import psycopg
from alembic import command
from alembic.config import Config
from psycopg import sql


def port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


@contextmanager
def database(bin_dir):
    with tempfile.TemporaryDirectory(prefix="ktpilot-db-") as folder:
        root = Path(folder)
        pgdata = root / "data"
        pw = root / "initial-password"
        password = secrets.token_urlsafe(32)
        reader = secrets.token_urlsafe(32)
        pw.write_text(password, encoding="ascii")
        number = port()

        def run(tool, *args):
            exe = tool + (".exe" if os.name == "nt" else "")
            subprocess.run([str(bin_dir / exe), "-D", str(pgdata), *args], check=True,
                           stdin=subprocess.DEVNULL, timeout=60)

        run("initdb", "-U", "postgres", "--pwfile=" + str(pw), "-A", "scram-sha-256",
            "--no-locale", "-E", "UTF8", "--no-sync")
        pw.unlink()
        run("pg_ctl", "-o", f"-h 127.0.0.1 -p {number}", "-l", str(root / "log"), "-w", "start")
        try:
            admin = f"postgresql://postgres:{password}@127.0.0.1:{number}/postgres"
            app = f"postgresql://demo_reader:{reader}@127.0.0.1:{number}/postgres"
            os.environ["KTPILOT_MIGRATION_URL"] = admin
            os.environ["KTPILOT_DATABASE_URL"] = app
            command.upgrade(Config("alembic.ini"), "head")
            command.upgrade(Config("alembic.ini"), "head")
            with psycopg.connect(admin) as db:
                db.execute(sql.SQL("CREATE ROLE demo_reader LOGIN PASSWORD {} IN ROLE ktpilot_reader")
                           .format(sql.Literal(reader)))
                print("PostgreSQL and pgvector:", db.execute(
                    "SELECT current_setting('server_version'), extversion FROM pg_extension "
                    "WHERE extname='vector'").fetchone(), flush=True)
            yield
        finally:
            os.environ.pop("KTPILOT_MIGRATION_URL", None)
            os.environ.pop("KTPILOT_DATABASE_URL", None)
            run("pg_ctl", "-m", "fast", "-w", "stop")
