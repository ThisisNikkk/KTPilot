"""Write reviewed evidence through a login separate from the MCP reader."""
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .db import engine_for


class Unavailable(Exception):
    pass


def publish(draft, revision, command):
    try:
        engine = engine_for("KTPILOT_PUBLISH_URL")
        try:
            with engine.begin() as db:
                return insert(db, draft, revision, command)
        finally:
            engine.dispose()
    except (SQLAlchemyError, ValueError, KeyError):
        raise Unavailable from None


def insert(db, draft, revision, command):
    # NOINHERIT logins cannot resolve ktpilot.claims by name before SET ROLE.
    # Look up its OID in the catalog while checking the original login.
    allowed = db.scalar(text("""
        SELECT NOT (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)
           AND pg_has_role(current_user, 'ktpilot_publisher', 'MEMBER')
           AND NOT pg_has_role(current_user, 'ktpilot_reader', 'MEMBER')
           AND NOT has_table_privilege(current_user, c.oid, 'UPDATE')
        FROM pg_catalog.pg_roles AS r
        JOIN pg_catalog.pg_namespace AS n ON n.nspname = 'ktpilot'
        JOIN pg_catalog.pg_class AS c ON c.relnamespace = n.oid AND c.relname = 'claims'
        WHERE r.rolname = current_user
    """))
    if not allowed:
        raise Unavailable
    ref = draft.project.upper() + "-" + draft.id
    scope = {"p": draft.project, "r": revision, "ref": ref}
    db.execute(text("SET LOCAL ROLE ktpilot_publisher"))
    db.execute(text("SET LOCAL statement_timeout = '5s'"))
    db.execute(text("""SELECT set_config('ktpilot.project', :p, true),
                              set_config('ktpilot.revision', :r, true)"""), scope)
    # A previous request could have committed before the client lost the response.
    existing = db.scalar(text("""
        SELECT payload->>'review_digest' FROM ktpilot.sources
        JOIN ktpilot.claims USING (project, revision, ref)
        JOIN ktpilot.search_entries USING (project, revision, ref)
        WHERE project=:p AND revision=:r AND ref=:ref
    """), scope)
    if existing == draft.fingerprint():
        return ref
    result = db.exec_driver_sql(command, execution_options={"no_parameters": True})
    if result.scalar_one_or_none() != ref:
        raise Unavailable
    return ref
