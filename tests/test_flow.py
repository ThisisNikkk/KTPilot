import asyncio

import httpx

from backend.api import app
from backend.ingestion import REVISION


def fetch(monkeypatch, project="orders", revision=REVISION, token="demo"):
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "demo")

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                     base_url="http://test") as client:
            return await client.get(f"/v1/projects/{project}/revisions/{revision}/flow",
                                    headers={"Authorization": "Bearer " + token})
    return asyncio.run(run())


def test_checkout(monkeypatch):
    response = fetch(monkeypatch)
    assert response.status_code == 200
    data = response.json()
    assert data["revision"] == REVISION and data["project"] == "orders"
    assert data["unknown"] == ["UI caller", "API caller"]
    nodes = {n["symbol"]: n for n in data["nodes"]}
    assert nodes["COUPONS_ENABLED"]["line"] == 4
    assert nodes["coupon_discount"]["line"] == 7
    edges = {e["target"]: e for e in data["edges"]}
    discount = edges["coupon_discount"]
    assert discount["source"] == "calculate_total" and discount["disabled"]
    assert discount["guard"] == "COUPONS_ENABLED"
    assert discount["quote"].strip().startswith("discount = coupon_discount(")
    assert discount["url"].endswith(f"{REVISION}/fixtures/orders/pricing.py#L12")
    assert not edges["quantize"]["disabled"]
    assert all(e["confidence"] == "inferred" for e in data["edges"])
    assert "disabled" in data["text"] and "quantize" in data["text"]


def test_reports(monkeypatch):
    response = fetch(monkeypatch, "reports")
    assert response.status_code == 200
    assert "writerows" in response.text and "coupon" not in response.text.lower()


def test_scope(monkeypatch):
    assert fetch(monkeypatch, token="wrong").status_code == 403
    assert fetch(monkeypatch, revision="0" * 40).status_code == 409
    assert fetch(monkeypatch, project="other").status_code == 422
