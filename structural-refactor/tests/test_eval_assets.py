"""Validate the shape of the human-run model evaluation assets."""
from __future__ import annotations

import csv
import unittest
from pathlib import Path

EVAL_ROOT = Path(__file__).resolve().parents[1] / "evals"


class EvaluationAssetTests(unittest.TestCase):
    def test_trigger_matrix_has_valid_labels_and_both_classes(self) -> None:
        with (EVAL_ROOT / "triggers.csv").open(encoding="utf-8", newline="") as handle:
            rows = list(csv.DictReader(handle))
        self.assertGreaterEqual(len(rows), 10)
        self.assertEqual({"id", "should_trigger", "prompt"}, set(rows[0]))
        self.assertTrue(all(row["id"] and row["prompt"] for row in rows))
        self.assertTrue({row["should_trigger"] for row in rows} <= {"true", "false"})
        self.assertEqual({"true", "false"}, {row["should_trigger"] for row in rows})

    def test_behavior_eval_has_numbered_cases_with_expected_and_failure_criteria(self) -> None:
        content = (EVAL_ROOT / "behavior.md").read_text(encoding="utf-8")
        for case in range(1, 13):
            self.assertIn(f"## Case {case} —", content)
        self.assertEqual(12, content.count("**Expected:**"))
        self.assertEqual(12, content.count("**Failure:**"))

    def test_standalone_fixtures_have_prompts_and_acceptance_checks(self) -> None:
        fixtures = sorted((EVAL_ROOT / "fixtures").glob("*.md"))
        self.assertGreaterEqual(len(fixtures), 4)
        for fixture in fixtures:
            content = fixture.read_text(encoding="utf-8")
            with self.subTest(fixture=fixture.name):
                self.assertIn("Prompt:", content)
                self.assertIn("Expected checks:", content)


if __name__ == "__main__":
    unittest.main()
