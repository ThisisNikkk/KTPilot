"""Read-only context lookup. Use a dedicated non-owner database login."""
import json
from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import FastAPI, Header, HTTPException, Response
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .analysis import router as analysis_router
from .db import digest, engine_for
from .evaluation import coupon_intent
from .evaluation import router as evaluation_router
from .flow import checkout_flow
from .flow import router as flow_router
from .impact import attach, impact, targets, valid_anchors
from .ingestion import router as ingestion_router
from .review import router as review_router
from .topics import tokens, vector


class Task(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    project: Literal["orders", "reports"]
    revision: str = Field(pattern="^[0-9a-f]{40}$")
    task: str = Field(min_length=1, max_length=2000)


@asynccontextmanager
async def lifespan(app):
    engine = engine_for()
    try:
        with engine.connect() as db:
            if db.scalar(text("""SELECT rolsuper OR rolbypassrls OR
                has_table_privilege(current_user, 'ktpilot.claims', 'UPDATE')
                FROM pg_roles WHERE rolname=current_user""")) is not False:
                raise RuntimeError("Use a dedicated context reader login")
            db.execute(text("SET LOCAL ROLE ktpilot_reader"))
        app.state.engine = engine
        yield
    finally:
        engine.dispose()


app = FastAPI(title="KTPilot synthetic knowledge", lifespan=lifespan)
app.include_router(ingestion_router)
app.include_router(analysis_router)
app.include_router(review_router)
app.include_router(evaluation_router)
app.include_router(flow_router)


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    if "/answers" in request.url.path:
        return JSONResponse({"detail": "Invalid answer request"}, status_code=422)
    return await request_validation_exception_handler(request, exc)


@app.get("/health")
def health():
    return {"status": "up"}


def lookup(conn, request, grant):
    conn.execute(text("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"))
    conn.execute(text("SET LOCAL ROLE ktpilot_reader"))
    conn.execute(text("SELECT set_config('ktpilot.grant_digest', :digest, true)"),
                 {"digest": digest(grant)})
    key = {"p": request.project, "r": request.revision}
    feature = conn.scalar(text("""
        SELECT feature FROM ktpilot.snapshots WHERE project=:p AND revision=:r
    """), key)
    if not feature:
        raise HTTPException(403, "Context unavailable")
    words = tokens(request.task)
    graph = None
    selected = []
    if request.project == "orders" and feature == "checkout":
        try:
            graph = checkout_flow()
        except (ValueError, OSError):
            raise HTTPException(409, "Checkout evidence unavailable") from None
        selected = targets(graph, words)
        if selected and any(n["symbol"].lower() in words for n in graph["nodes"]):
            words.append("checkout")
    vec = vector(words)
    # Avoid cosine distance on an all-zero vector. Exact symbols can still match.
    result = dict(project=request.project, revision=request.revision, mode="synthetic",
                  backend="postgres-pgvector", sources=[], constraints=[], warnings=[])
    row = conn.execute(text("""
        WITH candidates AS (
            SELECT ref, terms && CAST(:words AS text[]) AS exact,
                CASE WHEN :nonzero THEN 1 - (embedding OPERATOR(extensions.<=>)
                  CAST(:vec AS extensions.vector)) ELSE 0 END AS score
            FROM ktpilot.search_entries
            WHERE project=:p AND revision=:r AND model_id='fixture-topics-v1'
        )
        SELECT * FROM candidates WHERE exact OR score > 0.65
        ORDER BY exact DESC, score DESC, ref LIMIT 1
    """), {**key, "words": words, "nonzero": any(vec), "vec": json.dumps(vec)}).mappings().first()
    if not row:
        return {**result, "status": "unknown", "warnings": ["No matching feature."]}
    result.update(feature=feature, match="term" if row.exact else "vector",
                  similarity=round(row.score, 5))
    # Every rule in this single-feature scope must be current and approved.
    rules = conn.execute(text("""
        SELECT c.*, s.payload, e.guidance FROM ktpilot.claims c
        JOIN ktpilot.sources s USING (project,revision,ref)
        LEFT JOIN ktpilot.search_entries e USING (project,revision,ref)
        WHERE c.project=:p AND c.revision=:r ORDER BY c.ref
    """), key).mappings().all()
    if not rules or any(r.review != "approved" or r.freshness != "current"
                        or r.conflict or not r.guidance for r in rules):
        return {**result, "status": "needs_review", "warnings": ["Check handover approval."]}
    if any(r.payload.get("revision", request.revision) != request.revision for r in rules):
        return {**result, "status": "needs_review", "warnings": ["Stale source revision."]}
    if request.project == "orders":
        intents = {coupon_intent(value) for rule in rules
                   for value in (rule.payload.get("quote"), rule.summary,
                                 (rule.payload.get("english") or {}).get("decision"))
                   if isinstance(value, str)}
        if {"enable", "hold"} <= intents:
            return {**result, "status": "needs_review",
                    "warnings": ["Coupon activation conflict. Request developer review."]}
    code = conn.scalars(text("""
        SELECT payload FROM ktpilot.sources
        WHERE project=:p AND revision=:r AND payload ? 'path' ORDER BY ref
    """), key).all()
    if not code or (graph is not None and not valid_anchors(code)):
        return {**result, "status": "needs_review", "warnings": ["Missing code evidence."]}
    result.update(status="grounded", sources=list(code), possible_impact=[], suggested_tests=[])
    for rule in rules:
        result["sources"].append({**rule.payload, "reviewer": rule.reviewer, "review": rule.review})
        result["constraints"].append({"text": rule.summary,
                                      "evidence": [rule.ref, *[c["id"] for c in code]]})
        result["warnings"].extend(rule.guidance["gaps"])
        for field in ("possible_impact", "suggested_tests"):
            result[field].extend(rule.guidance[field])
    if graph is not None:
        graph["knowledge_revision"] = request.revision
        graph["scope"] = "Inferred companion graph. Only pricing.py is shared with the KT checkout."
        graph["impact"] = impact(graph, selected)
        attach(graph, result["sources"])
        result["feature_flow"] = graph
    return result


@app.post("/v1/context")
def context(request: Task, response: Response,
            authorization: Annotated[str | None, Header()] = None):
    response.headers["Cache-Control"] = "no-store"
    if not authorization or not authorization.startswith("Bearer ") or not authorization[7:]:
        raise HTTPException(401, "Bearer grant required")
    try:
        with app.state.engine.begin() as conn:
            return lookup(conn, request, authorization[7:])
    except SQLAlchemyError:
        raise HTTPException(503, "Context database unavailable") from None
