import json
import subprocess
import sys

import pytest

ANSWER = "Coupon module ko enable karne se pehle QA team se written approval lena zaroori hai."


def test_capture_cli_requires_input():
    p = subprocess.run([sys.executable, "-m", "backend.answers", "capture", "orders", "1"],
                       input="", text=True, capture_output=True, timeout=20)
    assert p.returncode != 0 and "answer required" in p.stderr


def test_capture_review(monkeypatch, tmp_path):
    from backend import answers

    monkeypatch.setenv("KTPILOT_DRAFT_DIR", str(tmp_path))
    seen = []

    def model(prompt, schema):
        seen.append(prompt)
        return schema.model_validate({"decision": "Keep coupons disabled until written QA approval.",
                                      "reason": None, "restrictions": ["Obtain written QA approval."]})

    monkeypatch.setattr(answers, "structured", model)
    draft = answers.capture("orders", 1, ANSWER)
    assert draft.answer == ANSWER and draft.line == 4
    assert draft.english.reason is None and draft.status == "pending"
    assert ANSWER in seen[0] and "ORD-K17" not in seen[0]
    assert answers.load(draft.id) == draft
    assert not list(tmp_path.glob("*.sql"))
    with pytest.raises(ValueError):
        answers.review(draft.id, "approve", "wrong")
    edited = draft.model_copy(update={"answer": "changed"})
    answers.save(edited)
    with pytest.raises(ValueError):
        answers.review(draft.id, "approve", draft.fingerprint())
    answers.save(draft)
    answers.review(draft.id, "reject", draft.fingerprint())
    assert answers.load(draft.id).status == "rejected"
    with pytest.raises(ValueError):
        answers.review(draft.id, "approve", draft.fingerprint())


@pytest.mark.parametrize("value", [" ", "x" * 2001, "password=private", "API key: example"])
def test_reject_before_model(value, monkeypatch):
    from backend import answers

    monkeypatch.setattr(answers, "structured", lambda *_: pytest.fail("sent sensitive text"))
    with pytest.raises(ValueError):
        answers.capture("orders", 1, value)


def test_no_implicit_approval():
    from backend import answers

    with pytest.raises(ValueError):
        answers.English.model_validate(json.loads(
            '{"decision":"Approve","reason":null,"restrictions":[],"approved":true}'))

def test_approved_text_cannot_change_without_review(tmp_path, monkeypatch):
    from backend import answers

    monkeypatch.setenv("KTPILOT_DRAFT_DIR", str(tmp_path))
    monkeypatch.setattr(answers, "structured", lambda *_: answers.English(
        decision="Request QA approval.", restrictions=[], reason=None))
    draft = answers.capture("orders", 1, ANSWER)
    approved = answers.review(draft.id, "approve", draft.fingerprint())
    assert answers.load(draft.id) == approved
    approved.english.decision = "No approval required."
    answers.save(approved)
    with pytest.raises(ValueError, match="changed"):
        answers.load(draft.id)
