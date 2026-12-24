from backend.flow import checkout_flow
from backend.ingestion import REVISION

TOTAL = "pricing.py#calculate_total"
COUPON = "pricing.py#coupon_discount"
SERVICE = "service.py#checkout"
UI = "checkout.html#form:4"


def test_active_and_conditional_callers():
    from backend.impact import impact

    graph = checkout_flow()
    active = impact(graph, [TOTAL])
    assert active["direct"] == [SERVICE]
    assert set(active["indirect"]) == {UI, "api.py#quote_total"}
    assert not active["conditional"]
    held = impact(graph, [COUPON])
    assert not held["direct"] and not held["indirect"]
    assert set(held["conditional"]) == {TOTAL, SERVICE, UI, "api.py#quote_total"}
    assert held["guards"] == ["COUPONS_ENABLED"]
    assert impact(graph, ["table:cart_items"])["direct"] == ["store.py#cart_subtotal"]


def test_cycle_and_unknown():
    from backend.impact import impact

    graph = checkout_flow()
    graph["edges"].append(dict(source=TOTAL, target=SERVICE))
    assert TOTAL not in impact(graph, [TOTAL])["indirect"]
    assert impact(graph, ["missing"])["unresolved"] == ["missing"]


def test_mapping_requires_supported_approved_source():
    from backend.impact import attach

    graph = checkout_flow()
    base = f"https://github.com/ThisisNikkk/KTPilot/blob/{REVISION}/fixtures/orders/pricing.py#L"
    notes = [dict(id="qa", review="approved", reviewer="demo", location=base+"4"),
             dict(id="round", review="approved", reviewer="demo", location=base+"8"),
             dict(id="bad", review="approved", reviewer="demo", location="wrong#L4"),
             dict(id="draft", review="pending", reviewer="demo", location=base+"4")]
    attach(graph, notes)
    mapped = {n["id"]: n["knowledge"] for n in graph["nodes"]}
    assert mapped[COUPON] == ["qa", "round"]
    assert mapped[TOTAL] == ["qa", "round"]
    assert all(not refs for key, refs in mapped.items() if key not in (TOTAL, COUPON))



def test_mixed_ticket_targets_and_mismatched_anchor():
    from backend.impact import targets, valid_anchors

    graph = checkout_flow()
    assert TOTAL in targets(graph, ["checkout", "rounding"])
    code = [dict(id="ORD-C01", path="pricing.py", line=11,
                 quote="def calculate_total(subtotal):"),
            dict(id="ORD-C02", path="pricing.py", line=4, quote="COUPONS_ENABLED = False")]
    assert valid_anchors(code)
    assert not valid_anchors(code[:1])
    assert not valid_anchors([code[0], dict(code[1], quote="COUPONS_ENABLED = True")])
    assert not valid_anchors([code[0], dict(code[1], path="other.py")])
