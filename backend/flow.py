"""Static call maps for the verified, bundled Python samples."""
import ast

from fastapi import APIRouter, Depends, HTTPException

from .analysis import ROOT
from .ingestion import MANIFEST, REVISION, Project, checked_source, findings, operator

router = APIRouter(prefix="/v1/projects", dependencies=[Depends(operator)])


@router.get("/{project}/revisions/{revision}/flow")
def flow(project: Project, revision: str):
    if revision != REVISION:
        raise HTTPException(409, "Unrecognized revision")
    path = MANIFEST[project][0]
    try:
        data = (ROOT / path).read_bytes().replace(b"\r\n", b"\n")
        source = checked_source(project, data)
    except (OSError, ValueError):
        raise HTTPException(409, "Source verification failed") from None

    facts = findings(source, path)
    nodes = {f["symbol"]: f for f in facts if f["kind"] != "call"}
    disabled = {name for name, f in nodes.items() if f["kind"] == "disabled_flag"}
    calls = {(f["line"], f["symbol"]): f for f in facts if f["kind"] == "call"}
    edges = []
    lines = []
    for fn in ast.parse(source).body:
        if not isinstance(fn, ast.FunctionDef):
            continue
        # Both pinned samples have only simple calls and direct ternary guards.
        guards = {child: branch.test.id for branch in ast.walk(fn)
                  if isinstance(branch, ast.IfExp) and isinstance(branch.test, ast.Name)
                  for child in ast.walk(branch.body)}
        for call in ast.walk(fn):
            if not isinstance(call, ast.Call):
                continue
            if isinstance(call.func, ast.Name):
                name = call.func.id
            elif isinstance(call.func, ast.Attribute):
                name = call.func.attr
            else:
                continue
            evidence = calls[call.lineno, name]
            nodes.setdefault(name, evidence)
            guard = guards.get(call)
            blocked = guard in disabled
            edges.append(dict(source=fn.name, target=name, confidence="inferred",
                              disabled=blocked, guard=guard, **evidence))
            state = f" (disabled by {guard})" if blocked else ""
            lines.append(f"Line {call.lineno}: {fn.name} calls {name}{state}")
    return dict(project=project, revision=revision, path=path, nodes=list(nodes.values()),
                edges=edges, text="Inferred calls\n" + "\n".join(lines),
                unknown=["UI caller", "API caller"])
