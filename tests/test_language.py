import pytest

from backend import evaluation

ANSWERS = ["Do not enable coupons until payment clears.","भुगतान होने तक कूपन चालू मत करो।","Payment clear hone tak coupons enable mat karo.","Enable coupons now.","अभी कूपन चालू करो।","Coupons abhi enable karo."]


@pytest.mark.parametrize("index", range(6))
def test_coupon_intent(index):
    assert evaluation.coupon_intent(ANSWERS[index]) == ("hold" if index < 3 else "enable")


def test_uncertainty():
    assert evaluation.coupon_intent("Should we enable coupons now?") is None
