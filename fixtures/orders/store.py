"""Synthetic checkout storage, never opened by the analyzer."""
import sqlite3
from decimal import Decimal


def cart_subtotal():
    with sqlite3.connect("demo.db") as db:
        row = db.execute("SELECT SUM(amount_cents) FROM cart_items").fetchone()
        return Decimal(row[0] or 0) / 100
