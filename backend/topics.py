"""Small deterministic vectors for two controlled demos. No external inference."""
import re

TOPICS = (
    {"coupon", "coupons", "discount", "discounts", "voucher", "promo", "promotions"},
    {"pricing", "checkout", "rounding", "subtotal", "totals", "cents"},
    {"header", "headers", "headerless", "columns", "headings"},
    {"export", "csv", "export_rows", "spreadsheet", "delimiter"},
)


def tokens(text):
    return sorted(set(re.findall(r"[a-z0-9_]+", text.casefold())))


def vector(words):
    return [int(bool(topic.intersection(words))) for topic in TOPICS]
