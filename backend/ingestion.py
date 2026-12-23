"""Read only the reviewed code sample at one immutable GitHub revision."""
import ast
import hashlib
import os
import secrets
import tempfile
from pathlib import Path
from typing import Annotated, Literal

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, ConfigDict

REVISION = "876f77489d48bc233b1a3fd59536b7feae63fc87"
REPOSITORY = "ThisisNikkk/KTPilot"
Project = Literal["orders", "reports"]
MANIFEST = {
    "orders": ("fixtures/orders/pricing.py",
               "f88da0f4f07756595a4cb94324f26b740097a913b2be8875a3b062cf8377e26d"),
    "reports": ("fixtures/reports/export.py",
                "9cf97013080f4ea39ff23e69098d644433fbe9119cb6d09eb3c580acfedb1aec"),
}
LIMIT = 65536


def operator(authorization: Annotated[str | None, Header()] = None):
    token = os.getenv("KTPILOT_INGEST_TOKEN")
    if not token:
        raise HTTPException(503, "Operator imports disabled")
    if not authorization:
        raise HTTPException(401, "Operator grant required")
    if not secrets.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(403, "Invalid operator grant")


router = APIRouter(prefix="/v1/projects", dependencies=[Depends(operator)])


class ImportOptions(BaseModel):
    model_config = ConfigDict(extra="forbid")


def cache_dir(project: Project) -> Path:
    return Path(os.getenv("KTPILOT_IMPORT_DIR", "private/imports")) / REVISION / project


def save_file(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        temp = Path(f.name)
        f.write(data)
    try:
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def checked_source(project: Project, data: bytes) -> str:
    if hashlib.sha256(data).hexdigest() != MANIFEST[project][1]:
        raise ValueError("Unrecognized source")
    return data.decode("utf8")


def download(project: Project, transport=None) -> bytes:
    path = MANIFEST[project][0]
    url = f"https://raw.githubusercontent.com/{REPOSITORY}/{REVISION}/{path}"
    with httpx.Client(transport=transport, follow_redirects=False, trust_env=False,
                      timeout=12) as client, client.stream("GET", url) as response:
        response.raise_for_status()
        buf = bytearray()
        for chunk in response.iter_bytes(chunk_size=4096):
            if len(buf) + len(chunk) > LIMIT:
                raise ValueError("Unexpected file size")
            buf.extend(chunk)
    return bytes(buf)


def findings(source: str, path: str) -> list[dict]:
    lines = source.splitlines()
    result = []
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, ast.FunctionDef):
            kind, symbol = "function", node.name
        elif isinstance(node, ast.Call) and isinstance(node.func, (ast.Name, ast.Attribute)):
            kind = "call"
            symbol = node.func.id if isinstance(node.func, ast.Name) else node.func.attr
        elif (isinstance(node, ast.Assign) and isinstance(node.value, ast.Constant)
              and node.value.value is False and isinstance(node.targets[0], ast.Name)):
            kind, symbol = "disabled_flag", node.targets[0].id
        else:
            continue
        result.append({"kind": kind, "symbol": symbol, "line": node.lineno,
                       "quote": lines[node.lineno - 1],
                       "url": f"https://github.com/{REPOSITORY}/blob/{REVISION}/{path}#L{node.lineno}"})
    return sorted(result, key=lambda ref: ref["line"])


def ingest(project: Project, transport=None) -> dict:
    path, expected = MANIFEST[project]
    target = cache_dir(project) / "source.txt"
    cached = target.is_file()
    data = target.read_bytes() if cached else download(project, transport)
    source = checked_source(project, data)
    result = {"project": project, "repository": REPOSITORY, "revision": REVISION,
              "path": path, "sha256": expected, "origin": "github",
              "findings": findings(source, path)}
    if not cached:
        save_file(target, data)
    return result


@router.post("/{project}/snapshots")
def snapshot(project: Project, request: Request, options: ImportOptions):
    try:
        return ingest(project, getattr(request.app.state, "github_transport", None))
    except (ValueError, httpx.HTTPError, OSError) as exc:
        raise HTTPException(502, "Cannot verify approved GitHub source") from exc
