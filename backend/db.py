import os
from hashlib import sha256

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url


def engine_for(name="KTPILOT_DATABASE_URL"):
    url = make_url(os.environ[name]).set(drivername="postgresql+psycopg")
    if url.host not in {"localhost", "127.0.0.1", "::1"}:
        if not url.host or url.query.get("sslmode") not in {"verify-full", "verify-ca"}:
            raise ValueError("Use a verified TLS connection for hosted Postgres.")
    return create_engine(url, hide_parameters=True, pool_pre_ping=True,
                         connect_args={"connect_timeout": 5})


def digest(token):
    return sha256(token.encode()).hexdigest()
