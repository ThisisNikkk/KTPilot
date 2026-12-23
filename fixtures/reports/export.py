"""Synthetic reporting sample."""
import csv


def export_rows(stream, rows):
    writer = csv.writer(stream)
    writer.writerows(rows)
