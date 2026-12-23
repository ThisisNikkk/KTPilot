"""Run an ephemeral Codex comparison on synthetic data. Consumes Codex usage."""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from demo_checkout import ROOT, create_checkout

CASES = {
    "orders": ("pricing.py", "Fix checkout rounding and tidy the discount path.", "ORD-K17"),
    "reports": ("export.py", "Clean up CSV export and review the header format.", "RPT-K42"),
}


def session(cli, checkout, project, revision, prompt, enabled, *, api_port=None, grant=None):
    cmd = [cli, "exec", "--ephemeral", "--ignore-user-config", "--no-subagents",
           "--sandbox", "read-only", "--json", "-C", str(checkout)]
    env = {k: v for k, v in os.environ.items() if not k.startswith("KTPILOT_")}
    if enabled:
        server_args = ["-I", (ROOT / "mcp_server.py").as_posix(),
                       "--project", project, "--checkout", checkout.as_posix(),
                       "--revision", revision]
        if api_port:
            server_args.extend(["--api-port", str(api_port)])
            env["KTPILOT_CONTEXT_GRANT"] = grant
        command = json.dumps(Path(sys.executable).as_posix(), ensure_ascii=False)
        args = json.dumps(server_args, ensure_ascii=False)
        settings = ('mcp_servers.ktpilot={command=' + command + ',args=' + args
                    + (',env_vars=["KTPILOT_CONTEXT_GRANT"]' if api_port else '')
                    + ',startup_timeout_sec=30,required=true}')
        cmd.extend(["-c", settings])
    print("KTPilot enabled" if enabled else "Baseline", flush=True)
    proc = subprocess.run([*cmd, prompt], cwd=checkout, env=env, stdin=subprocess.DEVNULL,
                          capture_output=True, encoding="utf-8", timeout=120)
    if proc.returncode:
        raise SystemExit("Codex session failed. Check CLI version, login and MCP startup.")
    answer = ""
    evidence: set[str] = set()
    for line in proc.stdout.splitlines():
        event = json.loads(line)
        if event["type"] == "turn.completed":
            print("Usage:", event.get("usage"))
        if event["type"] != "item.completed":
            continue
        item = event["item"]
        if item["type"] == "agent_message":
            answer = item["text"]
        if item["type"] != "mcp_tool_call":
            continue
        if (not enabled or item["server"] != "ktpilot"
                or item["tool"] != "get_task_context" or item["status"] != "completed"):
            raise SystemExit("Unexpected or failed MCP call.")
        data = (item.get("result") or {}).get("structured_content") or {}
        if (data.get("project") != project or data.get("revision") != revision
                or data.get("status") != "grounded" or data.get("mode") != "synthetic"):
            raise SystemExit("No matching grounded synthetic evidence.")
        if api_port and data.get("backend") != "postgres-pgvector":
            raise SystemExit("Expected database-backed evidence.")
        evidence.update(source["id"] for source in data["sources"])
        print("get_task_context returned", sorted(evidence))
    if not answer:
        raise SystemExit("No answer from Codex.")
    print(answer)
    return answer, evidence


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=CASES)
    project = parser.parse_args().project
    cli = shutil.which("codex")
    if not cli:
        raise SystemExit("Install and sign into the Codex CLI first.")
    filename, task, expected = CASES[project]
    with tempfile.TemporaryDirectory() as temp:
        checkout, revision = create_checkout(project, parent=temp)
        print(project, revision)
        prompt = (
            f"Read-only synthetic {project} rehearsal, project {project}, revision {revision}. "
            f"Ticket: {task} Consult any available project context tool before planning. "
            "Only use get_task_context if available. Do not use shell, web or other tools, "
            "edit files, or search for other context. Cite any handover IDs and reason if "
            "found, state what is unknown, and give a plan under 110 words. "
            f"Checkout contents ({filename}): " + (checkout / filename).read_text("utf8")
        )
        baseline, _ = session(cli, checkout, project, revision, prompt, False)
        answer, evidence = session(cli, checkout, project, revision, prompt, True)
        if expected in baseline or expected not in evidence or expected not in answer:
            raise SystemExit("Citation comparison failed. Inspect the two plans.")
        print("Citation check passed. Review the reasoning and restrictions manually.")


if __name__ == "__main__":
    main()
