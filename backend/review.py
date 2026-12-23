"""Local, project-scoped review of the two pinned synthetic handovers."""
import os
import secrets
import sqlite3
import subprocess
from contextlib import closing, contextmanager
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from pydantic import Field

from mcp_server import verify

from . import answers
from .analysis import Strict
from .db import digest
from .ingestion import Project
from .publisher import Unavailable, publish


def developer(project: Project, response: Response,
              authorization: Annotated[str | None, Header()] = None):
    response.headers["Cache-Control"] = "no-store"
    token = os.getenv(f"KTPILOT_{project.upper()}_REVIEW_TOKEN", "")
    if len(token) < 32:
        raise HTTPException(503, "Review disabled")
    if not authorization:
        raise HTTPException(401, "Developer token required")
    if not secrets.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(403, "Invalid developer token")


router = APIRouter(prefix="/v1/projects/{project}/answers", dependencies=[Depends(developer)])


class Capture(Strict):
    number: int = Field(ge=1)
    answer: str = Field(min_length=1, max_length=2000)


class Review(Strict):
    fingerprint: str = Field(pattern="^[0-9a-f]{64}$")


def directory():
    return Path(os.getenv("KTPILOT_REVIEW_DIR", "private"))


def snapshot(project):
    try:
        path, revision = (directory() / f"{project}.checkout").read_text("utf8").splitlines()
        verify(Path(path), project, revision)
        return Path(path), revision
    except (OSError, ValueError, subprocess.SubprocessError):
        raise HTTPException(409, "Check the pinned checkout") from None


@contextmanager
def store():
    try:
        with closing(sqlite3.connect(directory() / "reviews.sqlite3")) as db, db:
            db.execute("""CREATE TABLE IF NOT EXISTS reviews (
                project TEXT, id TEXT PRIMARY KEY, revision TEXT, draft TEXT, ref TEXT)""")
            db.execute("BEGIN IMMEDIATE")
            yield db
    except (sqlite3.Error, ValueError):
        raise HTTPException(503, "Review storage unavailable") from None


def fingerprint(draft, revision):
    original = draft.model_copy(update={"status": "pending", "reviewer": None,
                                        "reviewed_at": None})
    return digest(revision + original.fingerprint())


def view(draft, revision, ref=None):
    return {**draft.model_dump(), "revision": revision, "ref": ref,
            "fingerprint": fingerprint(draft, revision)}


def read(db, project, key):
    row = db.execute("SELECT draft,revision,ref FROM reviews WHERE project=? AND id=?",
                     (project, key)).fetchone()
    if not row:
        raise HTTPException(404, "Unknown answer")
    draft = answers.Draft.model_validate_json(row[0])
    if draft.project != project or draft.id != key:
        raise ValueError("Mismatched draft")
    if draft.status != "pending" and draft.reviewed_digest != fingerprint(draft, row[1]):
        raise ValueError("Reviewed content changed")
    return draft, row[1], row[2]


@router.post("", status_code=201)
def capture(project: Project, body: Capture):
    _, revision = snapshot(project)
    try:
        draft = answers.prepare(project, body.number, body.answer)
    except answers.InvalidAnswer:
        raise HTTPException(422, "Invalid question or answer") from None
    except (ValueError, OSError, subprocess.SubprocessError):
        raise HTTPException(502, "Translation unavailable") from None
    with store() as db:
        db.execute("INSERT INTO reviews VALUES (?,?,?,?,NULL)",
                   (project, draft.id, revision, draft.model_dump_json()))
    return view(draft, revision)


@router.get("/{key}")
def show(project: Project, key: str):
    with store() as db:
        return view(*read(db, project, key))


@router.post("/{key}/reject")
def reject(project: Project, key: str, body: Review):
    with store() as db:
        draft, revision, _ = read(db, project, key)
        if draft.status != "pending" or fingerprint(draft, revision) != body.fingerprint:
            raise HTTPException(409, "Stale review")
        answers.decide(draft, "reject", draft.fingerprint())
        draft.reviewed_digest = body.fingerprint
        db.execute("UPDATE reviews SET draft=? WHERE id=?", (draft.model_dump_json(), key))
        return view(draft, revision)


@router.post("/{key}/approve")
def approve(project: Project, key: str, body: Review):
    with store() as db:
        draft, revision, ref = read(db, project, key)
        if draft.status == "rejected" or fingerprint(draft, revision) != body.fingerprint:
            raise HTTPException(409, "Stale review")
        if ref:
            return view(draft, revision, ref)
        checkout, current = snapshot(project)
        if current != revision:
            raise HTTPException(409, "Checkout changed")
        if not os.getenv("KTPILOT_PUBLISH_URL"):
            raise HTTPException(503, "Publication disabled")
        if draft.status == "pending":
            answers.decide(draft, "approve", draft.fingerprint())
            draft.reviewed_digest = body.fingerprint
            draft.reviewer = project + "-developer"
            # Persist the exact decision before attempting a remote commit.
            db.execute("UPDATE reviews SET draft=? WHERE id=?", (draft.model_dump_json(), key))

    with store() as db:
        draft, revision, ref = read(db, project, key)
        if ref:
            return view(draft, revision, ref)
        try:
            command = answers.statement(draft, draft.fingerprint(), checkout, revision)
        except (OSError, ValueError, subprocess.SubprocessError):
            raise HTTPException(409, "Check the reviewed evidence") from None
        try:
            ref = publish(draft, revision, command)
        except Unavailable:
            raise HTTPException(503, "Publication unconfirmed. Retry the same approval.") from None
        db.execute("UPDATE reviews SET ref=? WHERE id=?", (ref, key))
        return view(draft, revision, ref)
