from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from scripts.hygiene import frontend, links, patterns, scan


class HygieneTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.public = self.root / "public"
        self.docs = self.public / "docs"
        self.docs.mkdir(parents=True)

    def test_external_rules_are_never_echoed(self):
        canary = "synthetic_example_" + "do_not_show"
        extra = self.root / "rules.txt"
        extra.write_text(canary)
        (self.public / "verify_public_release.py").write_text(canary)
        rules = patterns(self.public, extra)
        errors = scan(self.public, rules)
        self.assertEqual(len(errors), 1)
        self.assertNotIn(canary, str(errors))
        with self.assertRaises(ValueError):
            patterns(self.public, self.public / "verify_public_release.py")

    def test_files_symlinks_and_nested_modules(self):
        rules = patterns(self.public)
        target = self.docs / "readme.md"
        target.write_text("safe")
        self.assertEqual(scan(self.public, rules), [])
        (self.docs / "alias.md").symlink_to(target)
        (self.docs / "dump.bin").write_bytes(b"data")
        (self.docs / "bundle.cjs").write_text("ghp" + "_" + "x" * 25)
        self.assertEqual(len(scan(self.public, rules)), 3)
        nested = self.docs / "helpers"
        nested.mkdir()
        (nested / "insecure.js").write_text("element." + "inner" + "HTML = value")
        self.assertEqual(len(frontend(self.public)), 1)

    def test_links_never_escape_root(self):
        (self.root / "outside.md").write_text("not public")
        (self.docs / "index.md").write_text("[a](../../outside.md) [b](./missing.md)")
        self.assertEqual(len(links(self.public)), 2)
        (self.docs / "index.html").write_text('<script src="https://example.org/app.js"></script>')
        self.assertTrue(frontend(self.public))
