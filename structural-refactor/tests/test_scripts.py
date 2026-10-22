"""Portable smoke and edge-case tests for the bundled triage scripts."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parents[1]
INVENTORY = SKILL_ROOT / "scripts" / "repo_inventory.py"
COUPLING = SKILL_ROOT / "scripts" / "git_coupling.py"


def run_script(script: Path, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(script), *map(str, args)],
        text=True,
        capture_output=True,
        check=check,
    )


class RepoInventoryTests(unittest.TestCase):
    def test_json_inventory_handles_spaces_unicode_and_generated_files(self) -> None:
        with tempfile.TemporaryDirectory(prefix="refactor audit ") as tmp:
            root = Path(tmp) / "répertoire source"
            root.mkdir()
            (root / "module one.ts").write_text("export const value = 1;\n", encoding="utf-8")
            (root / "api.generated.ts").write_text("// generated file\n", encoding="utf-8")
            ignored = root / "node_modules"
            ignored.mkdir()
            (ignored / "dependency.ts").write_text("const vendor = true;\n", encoding="utf-8")
            before = {p.relative_to(root).as_posix() for p in root.rglob("*")}

            result = run_script(INVENTORY, root, "--json")
            payload = json.loads(result.stdout)
            self.assertEqual([row["path"] for row in payload["files"]], ["module one.ts"])

            with_generated = run_script(INVENTORY, root, "--json", "--include-generated")
            rows = json.loads(with_generated.stdout)["files"]
            self.assertEqual({row["path"] for row in rows}, {"module one.ts", "api.generated.ts"})
            self.assertTrue(next(row for row in rows if row["path"] == "api.generated.ts")["probably_generated"])
            self.assertEqual(before, {p.relative_to(root).as_posix() for p in root.rglob("*")})

    def test_inventory_skips_symlink_outside_repository(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            root = base / "repo"
            root.mkdir()
            outside = base / "outside.ts"
            outside.write_text("const secret = true;\n", encoding="utf-8")
            link = root / "linked.ts"
            try:
                link.symlink_to(outside)
            except (OSError, NotImplementedError):
                self.skipTest("symlink creation is not available")
            payload = json.loads(run_script(INVENTORY, root, "--json").stdout)
            self.assertEqual(payload["files"], [])

    def test_empty_repository_returns_empty_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            payload = json.loads(run_script(INVENTORY, tmp, "--json").stdout)
            self.assertEqual(payload["files"], [])


class GitCouplingTests(unittest.TestCase):
    def test_repository_without_git_history_reports_unavailable_signal(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["git", "init", "-q", tmp], check=True, capture_output=True, text=True)
            result = run_script(COUPLING, tmp)
            self.assertIn("No commit history available", result.stdout)
            self.assertNotIn("| 0.", result.stdout)

    def test_non_repository_fails_with_diagnostic_without_traceback(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            result = run_script(COUPLING, tmp, check=False)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("not a git repository", result.stderr.lower())
            self.assertNotIn("Traceback", result.stderr)

    def test_cochange_output_uses_unicode_paths_and_is_stable(self) -> None:
        with tempfile.TemporaryDirectory(prefix="git coupling ") as tmp:
            root = Path(tmp)
            subprocess.run(["git", "init", "-q", str(root)], check=True, capture_output=True, text=True)
            env = {**os.environ, "GIT_AUTHOR_NAME": "Skill Test", "GIT_AUTHOR_EMAIL": "skill@example.invalid",
                   "GIT_COMMITTER_NAME": "Skill Test", "GIT_COMMITTER_EMAIL": "skill@example.invalid"}
            for index in range(3):
                (root / "módulo one.ts").write_text(f"export const one = {index};\n", encoding="utf-8")
                (root / "module two.ts").write_text(f"export const two = {index};\n", encoding="utf-8")
                subprocess.run(["git", "-C", str(root), "add", "."], check=True, env=env, capture_output=True)
                subprocess.run(["git", "-C", str(root), "commit", "-qm", f"change {index}"], check=True,
                               env=env, capture_output=True)

            args = (str(root), "--min-cochanges", "1", "--min-coefficient", "0")
            first = run_script(COUPLING, *args).stdout
            second = run_script(COUPLING, *args).stdout
            self.assertEqual(first, second)
            self.assertIn("módulo one.ts", first)
            self.assertIn("module two.ts", first)
            self.assertIn("Commits inspected: 3", first)


if __name__ == "__main__":
    unittest.main()
