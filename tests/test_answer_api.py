import asyncio
import subprocess

import httpx
import pytest

from backend import answers
from backend.api import app
from demo_checkout import create_checkout

PATH = "/v1/projects/orders/answers"
BODY = {"number": 1, "answer": "QA se approval lena hai."}
HEAD = {"Authorization": "Bearer " + "a" * 40}


def call(path=PATH, body=BODY, headers=HEAD):
    async def send():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                     base_url="http://test") as client:
            if body is None:
                return await client.get(path, headers=headers)
            return await client.post(path, json=body, headers=headers)

    return asyncio.run(send())


@pytest.fixture
def demo(tmp_path, monkeypatch):
    checkout, rev = create_checkout("orders", parent=tmp_path)
    manifest = tmp_path / "orders.checkout"
    manifest.write_text(f"{checkout}\n{rev}", "utf8")
    monkeypatch.setenv("KTPILOT_REVIEW_DIR", str(tmp_path))
    monkeypatch.setenv("KTPILOT_ORDERS_REVIEW_TOKEN", "a" * 40)
    monkeypatch.setenv("KTPILOT_REPORTS_REVIEW_TOKEN", "b" * 40)
    monkeypatch.delenv("KTPILOT_PUBLISH_URL", raising=False)
    seen = []

    def model(prompt, schema):
        seen.append(prompt)
        return answers.English(decision="Require QA approval.", reason=None, restrictions=[])

    monkeypatch.setattr(answers, "structured", model)
    return seen, manifest, rev


def test_private_capture_and_rejection(demo):
    seen, _, rev = demo
    assert call(headers={}).status_code == 401
    assert call(headers={"Authorization": "Bearer read-only"}).status_code == 403
    assert call(PATH.replace("orders", "reports")).status_code == 403
    assert not seen
    result = call()
    assert result.status_code == 201
    assert result.headers["cache-control"] == "no-store"
    data = result.json()
    assert data["revision"] == rev and data["status"] == "pending"
    assert data["answer"] == BODY["answer"] and data["english"]["reason"] is None
    assert data["question"] and data["url"] and BODY["answer"] in seen[0]
    url = PATH + "/" + data["id"]
    assert call(url, None).json() == data
    assert call(url.replace("orders", "reports"), None,
                {"Authorization": "Bearer " + "b" * 40}).status_code == 404
    review = {"fingerprint": data["fingerprint"]}
    for op in ("approve", "reject"):
        assert call(url + "/" + op, {"fingerprint": "0" * 64}).status_code == 409
    assert call(url + "/reject", review).json()["status"] == "rejected"
    assert call(url + "/approve", review).status_code == 409
    assert len(seen) == 1


def test_capture_fails_closed(demo, monkeypatch):
    seen, _, _ = demo
    for change in [{"answer": "password=hidden"}, {"number": 90}, {"answer": " "},
                   {"reviewer": "admin"}, {"answer": "hidden" * 400}]:
        result = call(body=BODY | change)
        assert result.status_code == 422
        assert "hidden" not in result.text
    assert not seen

    def timeout(*args):
        raise subprocess.TimeoutExpired("hidden", 1)

    monkeypatch.setattr(answers, "structured", timeout)
    failed = call()
    assert failed.status_code == 502 and "hidden" not in failed.text
    monkeypatch.delenv("KTPILOT_ORDERS_REVIEW_TOKEN")
    assert call().status_code == 503


def test_changed_checkout_cannot_be_approved(demo, monkeypatch):
    _, manifest, rev = demo
    draft = call().json()
    monkeypatch.setenv("KTPILOT_PUBLISH_URL", "invalid")
    manifest.write_text(manifest.read_text("utf8").replace(rev, "0" * 40), "utf8")
    url = PATH + "/" + draft["id"]
    assert call(url + "/approve", {"fingerprint": draft["fingerprint"]}).status_code == 409
    assert call(url, None).json() == draft


def test_retry_after_failure_and_edited_approval(demo, monkeypatch):
    import json
    import sqlite3
    from contextlib import closing

    from backend import review

    _, manifest, _ = demo
    monkeypatch.setenv("KTPILOT_PUBLISH_URL", "test")
    draft = call().json()
    url = PATH + "/" + draft["id"]
    decision = {"fingerprint": draft["fingerprint"]}
    calls = []

    def unavailable(*args):
        calls.append(1)
        raise review.Unavailable

    monkeypatch.setattr(review, "publish", unavailable)
    assert call(url + "/approve", decision).status_code == 503
    recovery = call(url, None).json()
    assert recovery["fingerprint"] == draft["fingerprint"]
    assert recovery["status"] == "approved" and recovery["ref"] is None
    assert call(url + "/reject", decision).status_code == 409
    with closing(sqlite3.connect(manifest.parent / "reviews.sqlite3")) as db:
        data = json.loads(db.execute("SELECT draft FROM reviews").fetchone()[0])
        data["english"]["decision"] = "Altered"
        db.execute("UPDATE reviews SET draft=?", (json.dumps(data),))
        db.commit()
    assert call(url, None).status_code == 503
    assert call(url + "/approve", decision).status_code == 503
    assert calls == [1]
