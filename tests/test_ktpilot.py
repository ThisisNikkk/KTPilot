import subprocess
import sys
import unittest
from pathlib import Path

from ktpilot import check


class RehearsalTests(unittest.TestCase):
    def test_same_instruction_different_units(self):
        self.assertEqual(check("orders", 5).measured_ms, 5000)
        self.assertEqual(check("reports", 5).measured_ms, 5)
        self.assertFalse(check("reports", 5).matches)

    def test_corrected_pair(self):
        self.assertTrue(check("orders", 5).matches)
        self.assertTrue(check("reports", 5000).matches)

    def test_wrong_project_and_retry(self):
        self.assertFalse(check("orders", 5000).matches)
        self.assertTrue(check("reports", 5000).matches)
        self.assertFalse(check("reports", 5).matches)

    def test_other_values(self):
        for n in (0, 1, 17, 60):
            with self.subTest(n=n):
                self.assertEqual(check("orders", n).measured_ms, n * 1000)
                self.assertEqual(check("reports", n).measured_ms, n)

    def test_reject_unknown_project(self):
        with self.assertRaises(ValueError):
            check("other", 5)

    def test_reject_invalid_settings(self):
        for value in (True, "5", 5.0, None, -1, 60001):
            with self.subTest(value=value), self.assertRaises(ValueError):
                check("reports", value)

    def test_cli_contract(self):
        script = Path(__file__).resolve().parents[1] / "ktpilot.py"
        for args, code, message in [
            ([], 1, "RETRY"),
            (["--reports", "5000"], 0, "Unknown from these notes"),
            (["--orders", "-1"], 2, "whole number"),
        ]:
            with self.subTest(args=args):
                proc = subprocess.run([sys.executable, str(script), *args],
                                      capture_output=True, text=True, timeout=10)
                self.assertEqual(proc.returncode, code)
                self.assertIn(message, proc.stdout + proc.stderr)


if __name__ == "__main__":
    unittest.main()
