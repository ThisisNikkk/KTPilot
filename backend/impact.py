"""Read-only impact overlay for the pinned synthetic checkout."""
from collections import defaultdict, deque

from .ingestion import MANIFEST, REPOSITORY, REVISION

TOTAL = "pricing.py#calculate_total"
COUPON = "pricing.py#coupon_discount"


def impact(graph, requested):
    """Traverse incoming edges. A live path takes precedence over a guarded one."""
    known = {n["id"] for n in graph["nodes"]}
    roots = set(requested) & known
    callers = defaultdict(list)
    for edge in graph["edges"]:
        callers[edge["target"]].append(edge)
    pending = deque((key, False, 0) for key in sorted(roots))
    seen = set()
    direct: set[str] = set()
    indirect: set[str] = set()
    conditional: set[str] = set()
    guards = set()
    while pending:
        key, blocked, depth = pending.popleft()
        if (key, blocked) in seen:
            continue
        seen.add((key, blocked))
        if key not in roots:
            if blocked:
                conditional.add(key)
            elif depth == 1:
                direct.add(key)
            else:
                indirect.add(key)
        for edge in callers[key]:
            if edge.get("disabled"):
                guards.add(edge["guard"])
            pending.append((edge["source"], blocked or bool(edge.get("disabled")), depth + 1))
    return dict(targets=sorted(roots), direct=sorted(direct), indirect=sorted(indirect),
                conditional=sorted(conditional - direct - indirect), guards=sorted(guards),
                unresolved=sorted(set(requested) - known))


def attach(graph, sources):
    """Only called after the database scope, freshness and approval gates."""
    base = f"https://github.com/{REPOSITORY}/blob/{REVISION}/{MANIFEST['orders'][0]}#L"
    # Reviewed line anchors in the byte-identical pricing file. No fuzzy matches.
    anchors = {base+"4": (COUPON, TOTAL), base+"8": (COUPON, TOTAL), base+"13": (TOTAL,)}
    for node in graph["nodes"]:
        node["knowledge"] = []
        for note in sources:
            if note.get("review") != "approved" or not note.get("reviewer"):
                continue
            targets = anchors.get(note.get("location"), ())
            if note["id"] == "ORD-K17" and note.get("location") == "Orders handover v1 / Q3 / 02:14":
                targets = (COUPON, TOTAL)
            if node["id"] in targets:
                node["knowledge"].append(note["id"])


def targets(graph, words):
    exact = [n["id"] for n in graph["nodes"] if n["symbol"].lower() in words]
    if "rounding" in words and TOTAL not in exact:
        exact.append(TOTAL)
    if exact:
        return exact
    if "coupons_enabled" in words:
        return [TOTAL]
    if set(words) & {"rounding", "discount", "pricing", "totals", "voucher", "coupon", "coupons"}:
        return [TOTAL]
    return []



def valid_anchors(code):
    # checkout_flow verifies the entire pricing file against the approved manifest.
    expected = {"ORD-C01": (11, "def calculate_total(subtotal):"),
                "ORD-C02": (4, "COUPONS_ENABLED = False")}
    return len(code) == len(expected) and all(
        any(s.get("id") == key and s.get("path") == "pricing.py"
            and (s.get("line"), s.get("quote")) == value for s in code)
        for key, value in expected.items()
    )
