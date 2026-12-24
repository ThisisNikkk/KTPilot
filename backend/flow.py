"""Static call maps for the verified, bundled Python samples."""
import ast
import hashlib

from fastapi import APIRouter, Depends, HTTPException

from .analysis import ROOT
from .dependencies import analyze
from .ingestion import (
    MANIFEST,
    REPOSITORY,
    REVISION,
    Project,
    checked_source,
    findings,
    operator,
)

router = APIRouter(prefix="/v1/projects", dependencies=[Depends(operator)])


CHECKOUT = "38311ce47e245bb1718887b0494f3e942f9ff14a"
CHECKOUT_FILES = {
    "api.py": "3b33ca6a5ffe1902b2eebd10f3928e3e7be5ddb813717db043d0a26dad1b54eb",
    "checkout.html": "a0dacffc0de3f9f7b8536c12d4ad1652bfd97271b912699e15bd9410661516e7",
    "pricing.py": MANIFEST["orders"][1],
    "service.py": "f0dc2efab047bec779d01db1ad6798deb3b92587e832e98c5eedc0899402a7bf",
    "store.py": "debcb100eb38df68ecdec9bc49659952594f32c9fa4555eb46bd0ad91850caba",
}


def checkout_flow():
    files = {}
    for name, expected in CHECKOUT_FILES.items():
        path = ROOT / "fixtures" / "orders" / name
        if path.is_symlink():
            raise ValueError("Unexpected symlink")
        raw = path.read_bytes().replace(b"\r\n", b"\n")
        if hashlib.sha256(raw).hexdigest() != expected:
            raise ValueError("Unrecognized source")
        files[name] = raw.decode("utf8")
    result = analyze(files, CHECKOUT)
    result["project"] = "orders"
    prefix = f"https://github.com/{REPOSITORY}/blob/{CHECKOUT}"
    for group in ("nodes", "edges", "dependencies", "unknown"):
        for item in result[group]:
            for record in (item, item.get("handler")):
                if record:
                    record["path"] = "fixtures/orders/" + record["path"]
                    record["url"] = f"{prefix}/{record['path']}#L{record['line']}"
    return result


@router.get("/{project}/revisions/{revision}/flow")
def flow(project: Project, revision: str):
    if project == "orders" and revision == CHECKOUT:
        try:
            return checkout_flow()
        except (OSError, ValueError):
            raise HTTPException(409, "Source verification failed") from None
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
