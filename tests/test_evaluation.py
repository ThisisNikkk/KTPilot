"""Synthetic acceptance cases. Expected answers never go to the evaluator."""
import asyncio
import json
from pathlib import Path

import httpx
import pytest

from backend.api import app

CASES = json.loads((Path(__file__).parents[1] / "fixtures/evaluation.json").read_text("utf8"))


def compare(data, token="offline-test"):
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                     base_url="http://test") as client:
            return await client.post("/v1/evaluations/compare", json=data,
                                     headers={"Authorization": f"Bearer {token}"})
    return asyncio.run(run())


@pytest.mark.parametrize("case", CASES, ids=[c["id"] for c in CASES])
def test_scenario(case, monkeypatch):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "offline-test")
    response = compare(case["input"])
    assert response.status_code == 200, response.text
    result = response.json()
    expected = case["expected"]
    for key, value in expected.items():
        assert result[key] == value
    assert result["mode"] == "synthetic"
    assert result["explanation"].strip()
    assert result["needs_review"] is (expected["status"] in {"unknown", "conflict"})
    assert result["verified"] is False
    if expected["status"] == "unknown":
        assert result["citations"] == []
    else:
        assert result["citations"] == case["input"]["sources"]
        for project in case["input"]["projects"]:
            assert project in result["explanation"]
    if case["id"] == "D1":
        assert "5000 ms" in result["explanation"] and "5 ms" in result["explanation"]


def claims_for(data):
    return [dict(ref=s["ref"], project=s["project"], revision=s["revision"],
                 location=s["location"], quote=s["text"], setting=s["text"].split(" = ")[1])
            for s in data["sources"]]


@pytest.mark.parametrize("change", [
    {"quote": "Invented quote"}, {"setting": "5 milliseconds"}, {"location": ""},
    {"project": "reports"}, {"revision": "v0"}, {"ref": "not-in-source"},
])
def test_unsupported_candidate_is_not_usable(change, monkeypatch):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "offline-test")
    data = CASES[0]["input"]
    claims = claims_for(data)
    claims[0].update(change)
    response = compare(data | {"claims": claims})
    assert response.status_code == 200
    result = response.json()
    assert result["status"] == "unknown" and result["issue"] == "unsupported"
    assert not result["verified"] and not result["citations"] and not result["values"]


def test_candidate_order_omission_and_duplicates(monkeypatch):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "offline-test")
    data = CASES[0]["input"]
    a, b = claims_for(data)
    assert compare(data | {"claims": [b, a]}).json() == compare(data).json()
    for claims in ([], [a], [a, a]):
        assert compare(data | {"claims": claims}).json()["status"] == "unknown"


def test_operator_only_and_no_self_verification(monkeypatch):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "offline-test")
    data = CASES[0]["input"]
    assert compare(data, "reader").status_code == 403
    assert compare(data | {"verified": True}).status_code == 422
    monkeypatch.delenv("KTPILOT_INGEST_TOKEN")
    assert compare(data).status_code == 503


def test_split_is_frozen():
    assert len(CASES) == len({c["id"] for c in CASES}) == 12
    for verdict in ("different", "equivalent", "conflict", "unknown"):
        rows = [c["split"] for c in CASES if c["expected"]["status"] == verdict]
        assert sorted(rows) == ["development", "development", "reserved"]


def test_benchmark_reports_all_cases_and_scope_errors():
    from backend import benchmark

    report = benchmark.run()
    assert [row["id"] for row in report] == [case["id"] for case in CASES]
    assert all(row["match"] and row["mode"] == "rules" for row in report)
    assert report[0]["notes"]["wrong_project"] == 2
    assert report[0]["project"]["wrong_project"] == 0
    assert report[9]["project"]["unapproved"] == 1
    assert report[10]["notes"]["stale"] == 1
    assert report[11]["project"]["empty"] == 1
    assert report[11]["status"] == "unknown"


def test_live_extraction_has_no_labels_or_reserved_sources():
    from backend import benchmark

    def fake(message, schema):
        assert "expected" not in message and "reviewer" not in message
        for case in CASES:
            for s in case["input"]["sources"]:
                assert (s["location"] in message) == (case["split"] == "development")
        return schema(claims=claims_for(CASES[0]["input"]))

    batch = benchmark.extract(fake)
    report = benchmark.run(batch)
    assert len(report) == 8 and all(row["split"] == "development" for row in report)
    assert report[0]["match"] and report[0]["mode"] == "claims"
    assert not report[1]["match"] and report[1]["status"] == "unknown"


def test_batch_cannot_silently_drop_invented_or_duplicate_references():
    from backend import benchmark

    valid = claims_for(CASES[0]["input"])
    for extra in [valid[0], valid[0] | {"ref": "fake"}]:
        with pytest.raises(ValueError, match="reference"):
            benchmark.run(benchmark.Batch(claims=valid + [extra]))


def test_replay_recomputes_the_saved_report(tmp_path, monkeypatch, capsys):
    from backend import benchmark

    fixture = Path(__file__).parents[1] / "fixtures/evaluation-codex.json"
    batch = json.loads(fixture.read_text("utf8"))
    saved = tmp_path / "output.json"
    saved.write_text(json.dumps({"batch": batch, "results": [{"match": False}]}), "utf8")
    monkeypatch.setattr("sys.argv", ["benchmark", "--replay", str(saved)])
    benchmark.main()
    report = json.loads(capsys.readouterr().out)
    assert len(report["results"]) == 8 and all(row["match"] for row in report["results"])
    assert report["batch"] == batch


def test_reserved_only():
    from backend import benchmark

    def model(message, schema):
        assert "expected" not in message
        for case in CASES:
            assert (case["input"]["sources"][0]["location"] in message) == (
                case["split"] == "reserved")
        return schema(claims=[])

    batch = benchmark.extract(model, reserved=True)
    rows = benchmark.run(batch, reserved=True)
    assert [r["id"] for r in rows] == ["D3", "E3", "C3", "M3"]
    assert rows[0]["status"] == "unknown" and not rows[0]["match"]
