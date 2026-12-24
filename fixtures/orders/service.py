"""Synthetic service."""
from . import store
from .pricing import calculate_total


def checkout():
    subtotal = store.cart_subtotal()
    return calculate_total(subtotal)
