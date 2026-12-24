"""Export only reviewed synthetic fixtures. No credentials, database or network."""
import json
from pathlib import Path

from .analysis import ROOT, analyze
from .flow import checkout_flow, flow
from .impact import attach, impact
from .ingestion import REVISION


def sample(project):
    folder = ROOT / "fixtures" / project
    pack = json.loads((folder / "handover.json").read_text("utf8"))
    note = pack["decision"]
    if note["review"] != "approved" or note["conflict"] or note["freshness"] != "current":
        raise ValueError("Review fixture evidence first")
    questions = analyze(project, REVISION, "example")["questions"]
    if project == "orders":
        graph = checkout_flow()
        attach(graph, [note])
    else:
        graph = flow("reports", REVISION)
        for node in graph["nodes"]:
            node.update(id=node["symbol"], path=graph["path"], knowledge=[note["id"]])
        for edge in graph["edges"]:
            edge["path"] = graph["path"]
    nodes = []
    for node in graph["nodes"]:
        path, line = node["path"], node["line"]
        code = (ROOT / path).read_text("utf8").splitlines()
        assert code[line - 1] == node["quote"]
        length = 3 if node["symbol"] in ("calculate_total", "export_rows", "checkout") else 2
        nodes.append(dict(id=node["id"], symbol=node["symbol"], url=node["url"],
                          path=path, line=line, code=code[line-1:line-1+length],
                          impact=impact(graph, [node["id"]]), knowledge=node["knowledge"]))
    return dict(nodes=nodes, edges=graph["edges"], revision=graph["revision"],
                questions=questions, decision=note, gaps=pack["gaps"], tests=pack["suggested_tests"])


if __name__ == "__main__":
    output = {name: sample(name) for name in ("orders", "reports")}
    (Path(ROOT) / "web/sample.json").write_text(
        json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
