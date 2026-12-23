"""Read-only checks against prepared synthetic snapshots, optionally with Codex."""
import argparse
import asyncio
from pathlib import Path

import httpx

from codex_smoke import CASES
from mcp_server import verify

from .integration import check_codex, check_mcp, check_reader, serve


def run(live):
    cases = {}
    for project in CASES:
        folder, revision = Path(f"private/{project}.checkout").read_text("utf8").splitlines()
        checkout = Path(folder)
        verify(checkout, project, revision)
        grant = Path(f"private/{project}.grant").read_text("ascii").strip()
        cases[project] = (checkout, revision, grant)
    check_reader(cases)
    with serve() as port, httpx.Client(base_url=f"http://127.0.0.1:{port}",
                                       timeout=20, trust_env=False) as client:
        for project, (checkout, revision, grant) in cases.items():
            _, _, expected = CASES[project]
            alias = "voucher" if project == "orders" else "spreadsheet"
            body = dict(project=project, revision=revision, task=alias)
            headers = {"Authorization": "Bearer " + grant}
            wrong = cases["reports" if project == "orders" else "orders"][2]
            denied = client.post("/v1/context", json=body,
                                 headers={"Authorization": "Bearer " + wrong})
            assert denied.status_code == 403
            result = client.post("/v1/context", json=body, headers=headers).raise_for_status().json()
            assert result["match"] == "vector" and expected in result["constraints"][0]["evidence"]
            asyncio.run(check_mcp(port, checkout, body, grant, result))
            print(project, "API == MCP, vector-only hit", alias, expected,
                  result["similarity"], "wrong grant denied", flush=True)
            if live and project == "orders":
                check_codex(port, checkout, project, revision, grant)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without -O to enable assertions.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--codex", action="store_true", help="Use one signed-in CLI turn")
    run(parser.parse_args().codex)
