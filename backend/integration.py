"""Run only on an isolated cluster created by this program. No cloud credentials needed."""
import argparse
import asyncio
import os
import shutil
import socket
import sys
import tempfile
import threading
import time
from contextlib import contextmanager
from datetime import timedelta
from pathlib import Path

import httpx
import mcp
import uvicorn
from mcp.client.stdio import stdio_client
from sqlalchemy import text

from codex_smoke import CASES, session
from demo_checkout import ROOT, create_checkout

from .api import app
from .db import digest, engine_for
from .local_db import database
from .seed import seed


@contextmanager
def serve():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        number = sock.getsockname()[1]
        server = uvicorn.Server(uvicorn.Config(app, access_log=False, log_level="warning"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    yield number
                    return
                if not thread.is_alive():
                    break
                time.sleep(0.1)
            raise RuntimeError("API startup failed")
        finally:
            server.should_exit = True
            thread.join(timeout=10)


async def check_mcp(port, checkout, body, grant, expected):
    params = mcp.StdioServerParameters(
        command=sys.executable,
        args=["-I", str(ROOT / "mcp_server.py"), "--project", body["project"],
              "--revision", body["revision"], "--checkout", str(checkout),
              "--api-port", str(port)],
        env={"KTPILOT_CONTEXT_GRANT": grant},
    )
    async with (
        stdio_client(params) as pipes,
        mcp.ClientSession(pipes[0], pipes[1], read_timeout_seconds=timedelta(seconds=15)) as client,
    ):
        await client.initialize()
        reply = await client.call_tool("get_task_context", body)
        if expected is None:
            assert reply.isError and reply.structuredContent is None
        else:
            assert not reply.isError and reply.structuredContent == expected


def check_reader(cases):
    reader = engine_for()
    try:
        for project, (_, revision, grant) in cases.items():
            with reader.begin() as db:
                # No API predicates here. The policies themselves must isolate rows.
                assert not db.scalar(text("SELECT count(*) FROM ktpilot.sources"))
                assert not db.scalar(text(
                    "SELECT has_table_privilege(current_user, 'ktpilot.claims', 'UPDATE')"))
                db.execute(text("SELECT set_config('ktpilot.grant_digest', :d, true)"),
                           {"d": digest(grant)})
                scopes = db.execute(text(
                    "SELECT DISTINCT project,revision FROM ktpilot.sources")).all()
                assert scopes == [(project, revision)]
        print("Direct reader checks passed, including pooled scope reset.")
    finally:
        reader.dispose()


def check_codex(port, checkout, project, rev, grant):
    filename, task, ref = CASES[project]
    cli = shutil.which("codex")
    if not cli:
        raise RuntimeError("Codex CLI required")
    prompt = (
        f"Read-only synthetic {project}, revision {rev}. Ticket: {task} "
        "Call get_task_context for this ticket. Do not use any other tools. "
        "Cite the returned KT evidence ID, why it matters and any knowledge gap. "
        "Plan only, under 90 words. Code: " + (checkout / filename).read_text("utf8")
    )
    msg, refs = session(cli, checkout, project, rev, prompt, True,
                        api_port=port, grant=grant)
    assert ref in refs and ref in msg


@contextmanager
def test_settings(**updates):
    # Restoring all of os.environ loses empty Git config values on Windows.
    previous = {k: os.environ.get(k) for k in updates}
    os.environ.update(updates)
    try:
        yield os.environ
    finally:
        for k, value in previous.items():
            if value is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = value


def check_review_api(folder, admin, cases, client, query, port):
    """Exercise only the disposable cluster and a deterministic translator."""
    import secrets
    from unittest.mock import patch

    from . import answers

    checkout, revision, grant = cases["orders"]
    manifest = Path(folder) / "orders.checkout"
    manifest.write_text(f"{checkout}\n{revision}", "utf8")
    token = secrets.token_urlsafe(32)
    headers = {"Authorization": "Bearer " + token}
    path = "/v1/projects/orders/answers"
    task = dict(project="orders", revision=revision, task="coupon")
    phrase = "Check the QA ticket's 100% completion."
    english = answers.English(decision=phrase, reason=None, restrictions=[])
    body = {"number": 1, "answer": "QA ticket 100% check karo."}
    settings = {"KTPILOT_ORDERS_REVIEW_TOKEN": token, "KTPILOT_REVIEW_DIR": folder,
                "KTPILOT_PUBLISH_URL": ""}
    with test_settings(**settings) as env, patch.object(
            answers, "structured", return_value=english):
        result = client.post(path, headers=headers, json=body)
        assert result.status_code == 201, result.text
        draft = result.json()
        url = path + "/" + draft["id"]
        review = {"fingerprint": draft["fingerprint"]}

        def approve():
            return client.post(url + "/approve", headers=headers, json=review)

        assert approve().status_code == 503
        assert client.get(url, headers=headers).json() == draft
        assert phrase not in query(task, grant).text
        env["KTPILOT_PUBLISH_URL"] = admin.url.render_as_string(hide_password=False)
        assert approve().status_code == 503, "Owner credentials must fail closed"
        env["KTPILOT_PUBLISH_URL"] = env["KTPILOT_DATABASE_URL"]
        assert approve().status_code == 503, "Reader must never publish"
        with admin.begin() as db:
            assert db.scalar(text("SELECT count(*) FROM pg_roles "
                                  "WHERE rolname='ktpilot_publisher' AND NOT rolcanlogin")) == 1
            assert not db.scalar(text("SELECT has_table_privilege('demo_reader', "
                                      "'ktpilot.claims','INSERT')"))
            assert not db.scalar(text("SELECT has_table_privilege('ktpilot_publisher', "
                                      "'ktpilot.claims','UPDATE')"))
            assert not db.scalar(text("SELECT has_table_privilege('ktpilot_publisher', "
                                      "'ktpilot.context_grants','INSERT')"))
            password = secrets.token_hex(24)
            db.exec_driver_sql(f"CREATE ROLE demo_writer LOGIN PASSWORD '{password}' "
                               "IN ROLE ktpilot_publisher")
            db.exec_driver_sql(f"CREATE ROLE explicit_writer LOGIN NOINHERIT PASSWORD '{password}' "
                               "IN ROLE ktpilot_publisher")
            assert not db.scalar(text("SELECT has_schema_privilege('explicit_writer', "
                                      "'ktpilot','USAGE')"))
        env["KTPILOT_PUBLISH_URL"] = admin.url.set(
            username="demo_writer", password=password).render_as_string(hide_password=False)
        with admin.begin() as db:
            db.execute(text("ALTER TABLE ktpilot.claims ADD CONSTRAINT simulate_failure "
                            "CHECK (reviewer <> 'orders-developer')"))
        assert approve().status_code == 503
        with admin.begin() as db:
            assert not db.scalar(text("SELECT count(*) FROM ktpilot.sources WHERE ref=:r"),
                                 {"r": "ORDERS-" + draft["id"]})
            db.execute(text("ALTER TABLE ktpilot.claims DROP CONSTRAINT simulate_failure"))
        inherited = env["KTPILOT_PUBLISH_URL"]
        env["KTPILOT_PUBLISH_URL"] = admin.url.set(
            username="explicit_writer", password=password).render_as_string(hide_password=False)
        result = approve()
        assert result.status_code == 200, result.text
        published = result.json()
        assert published["status"] == "approved" and published["reviewer"] == "orders-developer"
        assert published["ref"] == "ORDERS-" + draft["id"]
        assert approve().json() == published == client.get(url, headers=headers).json()
        env["KTPILOT_PUBLISH_URL"] = inherited
        # Simulate losing the local acknowledgement after the remote commit.
        import sqlite3
        from contextlib import closing

        with closing(sqlite3.connect(Path(folder) / "reviews.sqlite3")) as cache, cache:
            cache.execute("UPDATE reviews SET ref=NULL WHERE id=?", (draft["id"],))
        assert approve().json() == published
        assert client.post(url + "/reject", headers=headers, json=review).status_code == 409
        answer = query(task, grant).json()
        assert phrase in str(answer) and "ORD-K17" in str(answer)
        assert sum(s["id"] == published["ref"] for s in answer["sources"]) == 1
        asyncio.run(check_mcp(port, checkout, task, grant, answer))
        print("Automatic review, rollback, retry, restricted writer and MCP verified.")


def exercise(folder, live):
    admin = engine_for("KTPILOT_MIGRATION_URL")
    cases = {}
    for project in CASES:
        checkout, rev = create_checkout(project, parent=folder)
        with admin.begin() as conn:
            grant = seed(conn, project, checkout, rev)
        cases[project] = (checkout, rev, grant)

    check_reader(cases)
    with serve() as port, httpx.Client(base_url=f"http://127.0.0.1:{port}",
                                       trust_env=False) as client:
        def query(body, token=None):
            headers = {"Authorization": "Bearer " + token} if token else {}
            return client.post("/v1/context", json=body, headers=headers)

        for project, (checkout, rev, grant) in cases.items():
            _, task, ref = CASES[project]
            body = dict(project=project, revision=rev, task=task)
            wrong = cases["reports" if project == "orders" else "orders"][2]
            assert query(body).status_code == 401
            assert query(body, wrong).status_code == 403
            assert query({**body, "revision": "f"*40}, grant).status_code == 403
            assert query({**body, "extra": 1}, grant).status_code == 422
            assert query({**body, "task": "avatars"}, grant).json()["status"] == "unknown"
            answer = query(body, grant).raise_for_status().json()
            assert answer["match"] == "term" and ref in answer["constraints"][0]["evidence"]
            alias = "voucher" if project == "orders" else "spreadsheet"
            body["task"] = alias
            vector_result = query(body, grant).raise_for_status().json()
            assert vector_result["match"] == "vector" and vector_result["similarity"] > 0.65
            assert vector_result["sources"] == answer["sources"]
            asyncio.run(check_mcp(port, checkout, body, grant, vector_result))
            print(project, "API == MCP, vector-only hit", alias, ref, vector_result["similarity"],
                  flush=True)
            if live and project == "orders":
                check_codex(port, checkout, project, rev, grant)

        # The handover stays scoped to the verified checkout. The larger graph is inferred.
        checkout, rev, grant = cases["orders"]
        ticket = dict(project="orders", revision=rev, task="Change coupon_discount")
        linked = query(ticket, grant).json()
        graph = linked["feature_flow"]
        assert graph["revision"] != rev and graph["knowledge_revision"] == rev
        assert "service.py#checkout" in graph["impact"]["conditional"]
        assert "ORD-K17" in next(n for n in graph["nodes"]
                                 if n["id"] == "pricing.py#coupon_discount")["knowledge"]
        asyncio.run(check_mcp(port, checkout, ticket, grant, linked))
        assert "feature_flow" not in query(dict(ticket, task="avatar"), grant).json()
        table = query(dict(ticket, task="change cart_items"), grant).json()
        assert table["feature_flow"]["impact"]["direct"] == ["store.py#cart_subtotal"]
        assert "feature_flow" not in query(dict(project="reports", revision=cases["reports"][1],
                                                task="CSV"), cases["reports"][2]).json()
        # A simulated developer decision in this disposable database only.
        from unittest.mock import patch

        from backend import answers

        checkout, rev, grant = cases["orders"]
        body = dict(project="orders", revision=rev, task="coupon")
        with test_settings(KTPILOT_DRAFT_DIR=folder), patch.object(
            answers, "structured", return_value=answers.English(
                decision="Require written QA approval before activation.", reason=None,
                restrictions=["Keep disabled until reviewed."])
        ):
            draft = answers.capture("orders", 1, "Enable karne se pehle written QA approval lo.")
            assert "written QA" not in query(body, grant).text
            try:
                answers.publication(draft.id, draft.fingerprint(), checkout, rev)
            except ValueError:
                pass
            else:
                raise AssertionError("Pending answer passed publication")
            approved = answers.review(draft.id, "approve", draft.fingerprint())
            command = answers.publication(draft.id, approved.fingerprint(), checkout, rev)
            with admin.begin() as db:
                db.exec_driver_sql(command, execution_options={"no_parameters": True})
            answer = query(body, grant).json()
            assert len(answer["constraints"]) == 2 and "written QA" in str(answer)
            assert draft.answer in str(answer) and "ORD-K17" in str(answer)
            assert "written QA" not in query(dict(project="reports", revision=cases["reports"][1],
                                                  task="CSV"), cases["reports"][2]).text
            asyncio.run(check_mcp(port, checkout, body, grant, answer))
            print("Approved developer answer reached MCP, with original rule preserved.")


        check_review_api(folder, admin, cases, client, query, port)

        # Simulate an incompatible new handover without changing hosted knowledge.
        checkout, rev, grant = cases["orders"]
        body = dict(project="orders", revision=rev, task="coupon")
        with admin.begin() as db:
            db.execute(text("""UPDATE ktpilot.sources SET payload=jsonb_set(
                payload, '{revision}', '"old"'::jsonb)
                WHERE project='orders' AND payload ? 'english'"""))
        stale = query(body, grant).json()
        assert stale["status"] == "needs_review" and not stale["constraints"]
        assert not stale["sources"] and "stale" in stale["warnings"][0].lower()
        asyncio.run(check_mcp(port, checkout, body, grant, stale))
        with admin.begin() as db:
            db.execute(text("""UPDATE ktpilot.sources SET payload=payload - 'revision'
                               WHERE project='orders' AND payload ? 'english'"""))
            db.execute(text("""UPDATE ktpilot.sources SET payload=jsonb_set(
                payload, '{quote}', to_jsonb(CAST(:answer AS text)))
                WHERE project='orders' AND payload ? 'english'"""),
                       {"answer": "Coupons abhi enable karo."})
        conflict = query(body, grant).json()
        assert conflict["status"] == "needs_review" and not conflict["constraints"]
        assert not conflict["sources"] and "conflict" in conflict["warnings"][0].lower()
        asyncio.run(check_mcp(port, checkout, body, grant, conflict))
        print("Implicit multilingual conflict withheld through MCP.")

        # Change database state without changing fixtures.
        checkout, rev, grant = cases["reports"]
        body = dict(project="reports", revision=rev, task="CSV header")
        for update in ("freshness='stale'", "review='pending'", "conflict=true"):
            with admin.begin() as db:
                db.execute(text(f"UPDATE ktpilot.claims SET {update} WHERE project='reports'"))
            blocked = query(body, grant).json()
            assert blocked["status"] == "needs_review" and not blocked["constraints"]
            assert not blocked["sources"]
            with admin.begin() as db:
                db.execute(text("UPDATE ktpilot.claims SET freshness='current', "
                                "review='approved', conflict=false WHERE project='reports'"))
        with admin.begin() as db:
            db.execute(text("UPDATE ktpilot.context_grants SET revoked_at=now() "
                            "WHERE digest=:d"), {"d": digest(grant)})
            db.execute(text("UPDATE ktpilot.context_grants SET expires_at=now() "
                            "WHERE project='orders'"))
        assert query(body, grant).status_code == 403
        asyncio.run(check_mcp(port, checkout, body, grant, None))
        _, orders_rev, orders_grant = cases["orders"]
        assert query(dict(project="orders", revision=orders_rev, task="pricing"),
                     orders_grant).status_code == 403
        print("Access, revision, review, conflict, expiry and MCP revocation checks passed.")
    admin.dispose()


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without -O to enable assertions.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pg-bin", required=True, type=Path)
    parser.add_argument("--codex", action="store_true", help="Use one live Codex CLI turn")
    args = parser.parse_args()
    with database(args.pg_bin.resolve()), tempfile.TemporaryDirectory() as work:
        exercise(work, args.codex)
