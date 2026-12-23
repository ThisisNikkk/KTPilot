"""Synthetic checkout used only for the handover exercise."""
from decimal import Decimal

COUPONS_ENABLED = False


def coupon_discount(subtotal):
    return subtotal * Decimal("0.10")


def calculate_total(subtotal):
    discount = coupon_discount(subtotal) if COUPONS_ENABLED else Decimal("0")
    return (subtotal - discount).quantize(Decimal("0.01"))
