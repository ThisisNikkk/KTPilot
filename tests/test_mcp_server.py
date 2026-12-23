"""Run with the MCP extra installed. The original CLI suite stays dependency-free."""
import json
import sys
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path

from demo_checkout import create_checkout

try:
    import mcp
except ModuleNotFoundError as exc:
    if exc.name != "mcp":
        raise
    mcp = None

if mcp is not None:
    from mcp.client.stdio import stdio_client
    from mcp_server import ROOT, TOOL, retrieve


@unittest.skipIf(mcp is None, "Install requirements-mcp.txt for MCP tests")
class HandoverTests(unittest.IsolatedAsyncioTestCase):
    def test_review_gates_and_citations(self):
        pack = json.loads((ROOT / "orders/handover.json").read_text("utf8"))
        lines = (ROOT / "orders/pricing.py").read_text("utf8").splitlines()
        for update in [{"review": "pending"}, {"review": "rejected"},
                       {"freshness": "stale"}, {"conflict": True}]:
            changed = {**pack, "decision": {**pack["decision"], **update}}
            answer = retrieve(changed, lines, "a" * 40, "discount")
            self.assertEqual(answer["status"], "needs_review")
            self.assertFalse(answer["constraints"])
            self.assertNotIn("payment", json.dumps(answer))
        with self.assertRaisesRegex(ValueError, "location"):
            retrieve(pack, ["bad"] * len(lines), "a" * 40, "pricing")

    async def exercise(self, project, task, expected, excluded):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        checkout, revision = create_checkout(project, parent=temp.name)
        params = mcp.StdioServerParameters(
            command=sys.executable,
            args=["-I", str(ROOT.parent / "mcp_server.py"), "--project", project,
                  "--revision", revision, "--checkout", str(checkout)]
        )
        async with (
            stdio_client(params) as pipes,
            mcp.ClientSession(*pipes, read_timeout_seconds=timedelta(seconds=12)) as client,
        ):
            await client.initialize()
            tools = (await client.list_tools()).tools
            self.assertEqual([tool.name for tool in tools], [TOOL])
            self.assertTrue(tools[0].annotations.readOnlyHint)
            request = dict(project=project, revision=revision, task=task)
            reply = await client.call_tool(TOOL, request)
            self.assertFalse(reply.isError)
            data = reply.structuredContent
            self.assertEqual(json.loads(reply.content[0].text), data)
            self.assertEqual(data["status"], "grounded")
            self.assertEqual((data["revision"], data["project"]), (revision, project))
            self.assertIn(expected, data["constraints"][0]["evidence"])
            self.assertNotIn(excluded, json.dumps(data))
            self.assertEqual(set(data["constraints"][0]["evidence"]),
                             {s["id"] for s in data["sources"]})
            miss = await client.call_tool(TOOL, {**request, "task": "update avatar"})
            self.assertEqual(miss.structuredContent["status"], "unknown")
            self.assertFalse(miss.structuredContent["sources"])
            for bad in [{"project": "reports" if project == "orders" else "orders"}, {"revision": "0"*40}, {"task": " "},
                        {"task": "x"*2001}, {"path": "elsewhere"}]:
                response = await client.call_tool(TOOL, {**request, **bad})
                self.assertTrue(response.isError)
            (checkout / "unexpected.txt").write_text("dirty", encoding="utf8")
            self.assertTrue((await client.call_tool(TOOL, request)).isError)

    async def test_orders(self):
        await self.exercise("orders", "Checkout rounding and discounts", "ORD-K17", "RPT-K42")

    async def test_reports(self):
        await self.exercise("reports", "CSV header", "RPT-K42", "ORD-K17")
