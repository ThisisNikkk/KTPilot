"""A synthetic multi-file snapshot, never imported or executed."""

import pytest


def graph(files):
    from backend.dependencies import analyze

    return analyze(files, "a" * 40)


def test_aliases_same_names_and_cycles():
    data = graph(
        {
            "api.py": "from .store import load as read\nimport other as second\n"
            "def start():\n    return read(), second.load()\n",
            "store.py": "from .api import start\ndef load():\n    return start()\n",
            "other.py": "raise RuntimeError('never execute')\ndef load():\n    return 0\n",
        }
    )
    assert {(e["source"], e["target"]) for e in data["edges"]} == {
        ("api.py#start", "store.py#load"),
        ("api.py#start", "other.py#load"),
        ("store.py#load", "api.py#start"),
    }
    assert len(data["dependencies"]) == 3
    assert data["paths"] == []


@pytest.mark.parametrize(
    "source",
    [
        "from .missing import load\ndef read():\n    return load()",
        "from .store import load\ndef read(load):\n    return load()",
        "def read():\n    return client.load()",
    ],
)
def test_no_guessing_by_symbol(source):
    data = graph({"api.py": source, "store.py": "def load():\n    return 1"})
    assert data["unknown"]
    assert not data["edges"]


def bundle():
    from pathlib import Path

    root = Path(__file__).parents[1] / "fixtures/orders"
    return {
        name: (root / name).read_text("utf8")
        for name in ("checkout.html", "api.py", "service.py", "pricing.py", "store.py")
    }


def test_checkout_route_to_table():
    data = graph(bundle())
    route = [
        "checkout.html#form:4",
        "api.py#quote_total",
        "service.py#checkout",
        "store.py#cart_subtotal",
        "table:cart_items",
    ]
    assert data["paths"] == [route]
    nodes = {node["id"]: node for node in data["nodes"]}
    assert [nodes[key]["layer"] for key in route] == [
        "ui",
        "api",
        "service",
        "repository",
        "database",
    ]
    edges = {(e["source"], e["target"]): e for e in data["edges"]}
    http, service, repository, sql = [
        edges[pair] for pair in zip(route[:-1], route[1:], strict=True)
    ]
    assert http["method"] == "POST" and http["route"] == "/checkout/total"
    assert http["handler"]["quote"] == '@app.post("/checkout/total")'
    assert service["line"] == 11 and repository["line"] == 7
    assert sql["operation"] == "SELECT" and "FROM cart_items" in sql["quote"]
    assert ("service.py#checkout", "pricing.py#calculate_total") in edges
    discount = edges["pricing.py#calculate_total", "pricing.py#coupon_discount"]
    assert discount["disabled"] and discount["guard"] == "COUPONS_ENABLED"
    assert all(e["confidence"] == "inferred" for e in data["edges"])
    assert "cart_items" in data["text"] and "disabled" in data["text"]


@pytest.mark.parametrize("change", ["wrong_method", "duplicate", "dynamic_sql"])
def test_incomplete_chain(change):
    files = bundle()
    if change == "wrong_method":
        files["checkout.html"] = files["checkout.html"].replace("post", "get")
    elif change == "duplicate":
        files["other.py"] = files["api.py"]
    else:
        files["store.py"] = files["store.py"].replace(
            '"SELECT SUM(amount_cents) FROM cart_items"', "query"
        )
    data = graph(files)
    assert not data["paths"]
    assert any("route" in u["reason"] or "SQL" in u["reason"] for u in data["unknown"])


def test_pinned_bundle(monkeypatch, tmp_path):
    import asyncio

    import httpx

    from backend import flow
    from backend.api import app

    revision = "38311ce47e245bb1718887b0494f3e942f9ff14a"
    monkeypatch.setenv("KTPILOT_INGEST_TOKEN", "demo")

    async def get(project="orders", token="demo"):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            return await client.get(
                f"/v1/projects/{project}/revisions/{revision}/flow",
                headers={"Authorization": "Bearer " + token},
            )

    result = asyncio.run(get())
    assert result.status_code == 200
    data = result.json()
    assert data["paths"] == graph(bundle())["paths"]
    assert data["project"] == "orders" and data["revision"] == revision
    for item in [
        *data["nodes"],
        *data["edges"],
        *data["dependencies"],
        *data["unknown"],
        data["edges"][0]["handler"],
    ]:
        path, line = item["path"], item["line"]
        assert item["url"].endswith(f"/blob/{revision}/{path}#L{line}")
        assert (
            item["quote"] == (flow.ROOT / path).read_text("utf8").splitlines()[line - 1]
        )
    assert asyncio.run(get("reports")).status_code == 409
    assert asyncio.run(get(token="wrong")).status_code == 403
    folder = tmp_path / "fixtures/orders"
    folder.mkdir(parents=True)
    for name, text in bundle().items():
        (folder / name).write_text(text, "utf8")
    monkeypatch.setattr(flow, "ROOT", tmp_path)
    assert asyncio.run(get()).status_code == 200
    (folder / "store.py").write_text("raise RuntimeError()", "utf8")
    assert asyncio.run(get()).status_code == 409
    (folder / "store.py").unlink()
    assert asyncio.run(get()).status_code == 409
