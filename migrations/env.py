from alembic import context

from backend.db import engine_for


def migrate():
    if context.is_offline_mode():
        context.configure(url="postgresql://", version_table_schema="ktpilot", as_sql=True)
        with context.begin_transaction():
            context.execute("CREATE SCHEMA IF NOT EXISTS ktpilot")
            context.run_migrations()
        return
    engine = engine_for("KTPILOT_MIGRATION_URL")
    try:
        with engine.begin() as connection:
            connection.exec_driver_sql("CREATE SCHEMA IF NOT EXISTS ktpilot")
            context.configure(connection=connection, version_table_schema="ktpilot")
            context.run_migrations()
    finally:
        engine.dispose()


migrate()
