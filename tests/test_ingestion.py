"""No GitHub, model or database credentials are used here."""
import asyncio
from pathlib import Path

import httpx
import pytest
from starlette.datastructures import State

from backend.api import app

REV = "876f77489d48bc233b1a3fd59536b7feae63fc87"
ROOT = Path(__file__).resolve().parents[1]
REPO = "ThisisNikkk/KTPilot"
AUTH = {"Authorization": "Bearer test-only-import-permission"}
IMPORT = "/v1/projects/orders/snapshots"


def post(path=IMPORT, *, headers=AUTH, body=None):
    async def request():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                     base_url="http://test") as client:
            return await client.post(path, headers=headers, json=body or {})
    return asyncio.run(request())


@pytest.fixture
def github(monkeypatch, tmp_path):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "test-only-import-permission")
    monkeypatch.setenv("KTPILOT_IMPORT_DIR", str(tmp_path))
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    calls = []

    def respond(request):
        calls.append(str(request.url))
        assert "authorization" not in request.headers
        for path in ("fixtures/orders/pricing.py", "fixtures/reports/export.py"):
            if str(request.url) == f"https://raw.githubusercontent.com/{REPO}/{REV}/{path}":
                return httpx.Response(200, content=(ROOT / path).read_bytes().replace(b"\r\n", b"\n"))
        pytest.fail("Unexpected outbound request")

    monkeypatch.setattr(app, "state", State({"github_transport": httpx.MockTransport(respond)}))
    return calls


def test_import_pins_source_and_links_static_findings(github):
    result = post()
    assert result.status_code == 200
    data = result.json()
    assert (data["repository"], data["revision"]) == (REPO, REV)
    assert data["path"] == "fixtures/orders/pricing.py"
    assert data["origin"] == "github"
    assert data["sha256"] == "f88da0f4f07756595a4cb94324f26b740097a913b2be8875a3b062cf8377e26d"
    flag = next(f for f in data["findings"] if f["symbol"] == "COUPONS_ENABLED")
    assert flag["kind"] == "disabled_flag" and flag["line"] == 4
    assert flag["quote"] == "COUPONS_ENABLED = False"
    assert flag["url"] == f"https://github.com/{REPO}/blob/{REV}/fixtures/orders/pricing.py#L4"
    assert any(f["symbol"] == "calculate_total" and f["line"] == 11 for f in data["findings"])
    assert any(f["kind"] == "call" and f["symbol"] == "coupon_discount" and f["line"] == 12
               for f in data["findings"])
    assert post().json() == data
    assert len(github) == 1
    reports = post("/v1/projects/reports/snapshots").json()
    assert any(f["symbol"] == "writerows" for f in reports["findings"])
    assert "coupon" not in str(reports).lower()
    assert len(github) == 2


def test_ingestion_requires_operator_and_fixed_scope(github, monkeypatch):
    assert post(headers={}).status_code == 401
    assert post(headers={"Authorization": "Bearer context-only"}).status_code == 403
    assert post(body={"url": "https://example.org/.env"}).status_code == 422
    assert post(body={"revision": "main"}).status_code == 422
    assert post("/v1/projects/other/snapshots").status_code == 422
    monkeypatch.delenv("KTPILOT_INGEST_TOKEN")
    assert post().status_code == 503
    assert not github


@pytest.mark.parametrize("status,content", [
    (200, b"unexpected content"), (200, b"x" * 65537), (404, b"private message"),
    (302, b"redirect"),
])
def test_unverified_import_never_persists(github, tmp_path, status, content):
    def respond(request):
        return httpx.Response(status, content=content, headers={"Location": "https://example.org"})
    app.state.github_transport = httpx.MockTransport(respond)
    response = post()
    assert response.status_code == 502
    assert "private message" not in response.text
    assert not any(p.is_file() for p in tmp_path.rglob("*"))


QUESTIONS = f"/v1/projects/orders/revisions/{REV}/questions"
FLAG = {"line": 4, "symbol": "COUPONS_ENABLED", "quote": "COUPONS_ENABLED = False",
        "question": "Why is COUPONS_ENABLED disabled and what changes are allowed?"}


def test_questions_need_matching_verified_source(github, tmp_path):
    assert post(QUESTIONS, headers={}).status_code == 401
    assert post(QUESTIONS).status_code == 409
    post()
    assert post(QUESTIONS.replace(REV, "0" * 40)).status_code == 409
    assert post(QUESTIONS, body={"mode": "codex"}).status_code == 422
    assert post(QUESTIONS, body={"mode": "openai"}).status_code == 503
    assert post(QUESTIONS, body={"mode": "replay"}).status_code == 409
    result = post(QUESTIONS).json()
    assert result["mode"] == "fixture"
    assert result["questions"][0]["line"] == 4
    assert result["questions"][0]["status"] == "unanswered"
    assert "payment" not in str(result).lower()
    (tmp_path / REV / "orders" / "source.txt").write_text("modified", encoding="utf8")
    assert post(QUESTIONS).status_code == 409
    assert len(github) == 1


def sdk_stub(monkeypatch, questions):
    from types import SimpleNamespace

    import openai

    seen = []

    def parse(**kwargs):
        seen.append(kwargs["input"])
        assert kwargs["store"] is False
        return SimpleNamespace(model="test-model", usage=None,
                               output_parsed=kwargs["text_format"].model_validate(
                                   {"questions": questions}))

    monkeypatch.setenv("OPENAI_API_KEY", "fake-test-key")
    monkeypatch.setenv("KTPILOT_MODEL", "test-model")
    monkeypatch.setattr(openai, "OpenAI", lambda **_: SimpleNamespace(
        responses=SimpleNamespace(parse=parse)))
    return seen


def test_structured_call_sees_only_source_and_replay_is_scoped(github, monkeypatch, tmp_path):
    post()
    seen = sdk_stub(monkeypatch, [FLAG])
    res = post(QUESTIONS, body={"mode": "openai"})
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "openai" and data["model"] == "test-model"
    item = data["questions"][0]
    assert item["url"].endswith("pricing.py#L4") and item["question"] == FLAG["question"]
    assert item["status"] == "unanswered" and item["quote"] == FLAG["quote"]
    assert len(seen) == 1 and FLAG["quote"] in str(seen)
    for secret in ("payment", "ORD-K17", "fake-test-key", "export_rows", "handover.json"):
        assert secret not in str(seen)
    replay = post(QUESTIONS, body={"mode": "replay"}).json()
    assert replay["mode"] == "replay" and replay["provider"] == "openai"
    assert replay["questions"] == data["questions"] and len(seen) == 1
    record = tmp_path / REV / "orders" / "analysis.json"
    record.write_text(record.read_text("utf8").replace(REV, "f" * 40), encoding="utf8")
    assert post(QUESTIONS, body={"mode": "replay"}).status_code == 409


@pytest.mark.parametrize("batch", [
    [], [FLAG] * 4, [FLAG, FLAG], [{**FLAG, "quote": "COUPONS_ENABLED = True"}],
    [{**FLAG, "symbol": "export_rows"}], [{**FLAG, "line": 12}],
    [{**FLAG, "question": "Why is this disabled because the client has not paid?"}],
    [{**FLAG, "answer": "invented policy"}],
])
def test_invalid_analysis_rejected_without_caching(github, monkeypatch, batch):
    post()
    sdk_stub(monkeypatch, batch)
    assert post(QUESTIONS, body={"mode": "openai"}).status_code == 502
    assert post(QUESTIONS, body={"mode": "replay"}).status_code == 409
    assert post(QUESTIONS).status_code == 200


def test_repo_analysis_rejects_codex(github, monkeypatch):
    from fastapi import HTTPException

    from backend.analysis import analyze

    post()
    monkeypatch.setattr("shutil.which", lambda _: None)
    with pytest.raises(HTTPException) as error:
        analyze("orders", REV, "codex")
    assert error.value.status_code == 400


def test_live_cli_is_isolated_and_replayable(github, monkeypatch):
    import json
    import shutil
    import subprocess

    post()
    monkeypatch.setenv("OPENAI_API_KEY", "not-for-cli")
    monkeypatch.setenv("KTPILOT_DATABASE_URL", "not-for-cli")
    monkeypatch.setattr(shutil, "which", lambda _: "codex")

    def runner(cmd, **kwargs):
        assert "--ephemeral" in cmd and "--ignore-user-config" in cmd
        assert cmd[cmd.index("--sandbox") + 1] == "read-only"
        assert set(p.name for p in Path(kwargs["cwd"]).iterdir()) == {"schema.json"}
        assert "payment" not in kwargs["input"] and FLAG["quote"] in kwargs["input"]
        assert "OPENAI_API_KEY" not in kwargs["env"]
        assert not any(key.startswith("KTPILOT_") for key in kwargs["env"])
        Path(cmd[cmd.index("--output-last-message") + 1]).write_text(
            json.dumps({"questions": [FLAG]}), encoding="utf8")
        return subprocess.CompletedProcess(cmd, 0, stdout="", stderr="")

    monkeypatch.setattr(subprocess, "run", runner)
    # Exercise the shared isolated runner and historic replay without a live repo mode.
    from backend.analysis import Batch, accept, prompt, source_facts, structured
    facts = source_facts("orders", REV)
    result = accept("orders", facts, "codex", "cli-default", structured(prompt(facts), Batch))
    assert result["mode"] == "codex"
    assert post(QUESTIONS, body={"mode": "replay"}).json()["questions"] == result["questions"]


def test_offline_command_uses_existing_snapshot(github):
    import json
    import subprocess
    import sys

    post()
    run = subprocess.run([sys.executable, "-m", "backend.analyze", "orders", "--offline"],
                         capture_output=True, text=True, timeout=30)
    assert run.returncode == 0, run.stderr
    data = json.loads(run.stdout)
    assert data["mode"] == "fixture" and data["revision"] == REV


@pytest.mark.parametrize("project,symbol", [("orders", "COUPONS_ENABLED"), ("reports", "writer")])
def test_bundled_question_replays_need_no_cache_or_network(github, tmp_path, project, symbol):
    route = QUESTIONS.replace("orders", project)
    response = post(route, body={"mode": "example"})
    assert response.status_code == 200
    result = response.json()
    assert result["mode"] == "replay" and result["provider"] == "codex"
    assert result["project"] == project and result["revision"] == REV
    assert any(q["symbol"] == symbol for q in result["questions"])
    assert all(q["status"] == "unanswered" for q in result["questions"])
    assert not github and not list(tmp_path.iterdir())
    assert post(route.replace(REV, "a"*40), body={"mode": "example"}).status_code == 409


def test_cli_example_offline_from_clean_checkout(github):
    import json
    import subprocess
    import sys

    run = subprocess.run([sys.executable, "-m", "backend.analyze", "orders",
                          "--offline", "--mode", "example"],
                         capture_output=True, text=True, timeout=30)
    assert run.returncode == 0, run.stderr
    assert json.loads(run.stdout)["mode"] == "replay"
