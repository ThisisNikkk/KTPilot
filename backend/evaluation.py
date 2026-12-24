"""Read-only comparison of two synthetic, source-linked observations."""
import re
from decimal import Decimal

from fastapi import APIRouter, Depends
from pydantic import Field

from .analysis import Strict
from .ingestion import Project, operator

router = APIRouter(prefix="/v1/evaluations", dependencies=[Depends(operator)])


class Source(Strict):
    ref: str = Field(min_length=1, max_length=80)
    project: Project
    revision: str = Field(min_length=1, max_length=64)
    location: str = Field(min_length=1, max_length=250)
    text: str = Field(min_length=1, max_length=500)
    reviewer: str | None = Field(default=None, max_length=100)


class Claim(Strict):
    ref: str
    project: Project
    revision: str
    location: str
    quote: str
    setting: str

    def matches(self, source: Source, rule: str) -> bool:
        return (self.project == source.project and self.revision == source.revision
                and self.location == source.location and self.ref == source.ref
                and self.quote == source.text == f"{rule} = {self.setting}")


class Comparison(Strict):
    rule: str = Field(min_length=1, max_length=80)
    projects: list[Project] = Field(min_length=2, max_length=2)
    revision: str = Field(min_length=1, max_length=64)
    sources: list[Source] = Field(max_length=2)
    claims: list[Claim] | None = Field(default=None, max_length=2)


def normalize(raw: str):
    if raw in {"enabled", "disabled"}:
        return raw == "enabled", "flag"
    number = re.fullmatch(r"([0-9]{1,12}(?:\.[0-9]{1,3})?) (seconds|milliseconds|attempts)", raw)
    if not number:
        return None
    value = Decimal(number[1])
    if number[2] == "seconds":
        value *= 1000
    if value != int(value):
        return None
    return int(value), "attempts" if number[2] == "attempts" else "ms"


def unknown(issue):
    return dict(mode="synthetic", status="unknown", needs_review=True, verified=False,
                issue=issue, values=[], unit=None, citations=[],
                explanation=f"Cannot compare evidence ({issue}). Request developer review.")


@router.post("/compare")
def compare(request: Comparison):
    sources = request.sources
    if len(sources) != 2 or len({s.ref for s in sources}) != 2:
        return unknown("missing")
    if [s.project for s in sources] != request.projects:
        return unknown("scope")
    if request.claims is not None:
        candidates = {claim.ref: claim for claim in request.claims}
        if any(s.ref not in candidates or not candidates[s.ref].matches(s, request.rule)
               for s in sources):
            return unknown("unsupported")
    observations = []
    for source in sources:
        if source.revision != request.revision:
            return unknown("stale")
        if not (source.reviewer or "").strip():
            return unknown("unapproved")
        key, _, raw = source.text.partition(" = ")
        observation = normalize(raw)
        if key != request.rule or observation is None or not source.location.strip():
            return unknown("unsupported")
        observations.append(observation)
    (left, unit), (right, other) = observations
    if unit != other:
        return unknown("incompatible")
    a, b = request.projects
    if left == right:
        status, reason = "equivalent", "The settings agree after normalization."
    elif a != b:
        status, reason = "different", "Different projects may use different settings."
    else:
        status, reason = "conflict", "The same project and revision disagree. Request review."
    return dict(mode="synthetic", status=status, needs_review=status == "conflict",
                issue=None, verified=False, values=[left, right], unit=unit, citations=sources,
                explanation=f"{a} uses {left} {unit}, {b} uses {right} {unit}. {reason}")


def coupon_intent(answer: str) -> str | None:
    """Conservative recognition of direct coupon instructions in the demo."""
    line = " ".join(answer.casefold().split()).rstrip(".।!")
    if re.fullmatch(
        r"(?:do not|never) enable coupons?(?: until payment clears)?"
        r"|(?:भुगतान होने तक )?कूपन चालू मत करो"
        r"|(?:client ka payment pending hai\. )?coupon module delete ya enable mat karna"
        r"|(?:payment clear hone tak )?coupons? enable mat karo", line
    ):
        return "hold"
    if re.fullmatch(
        r"enable coupons?(?: now| immediately)?|(?:अभी )?कूपन चालू करो"
        r"|coupons? (?:abhi )?enable karo", line
    ):
        return "enable"
    return None
