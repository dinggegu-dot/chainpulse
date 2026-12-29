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

    def test_page_fingerprints_and_policy_fail_closed(self):
        import re
        import shutil
        from scripts.contracts import ROOT
        shutil.copytree(ROOT / "docs", self.docs, dirs_exist_ok=True)
        html = self.docs / "index.html"
        original = html.read_text(encoding="utf-8")
        self.assertFalse(frontend(self.public))
        first = re.search(r'<script defer [^>]+></script>', original).group(0)
        for changed in [
            original.replace("connect-src 'none'", "connect-src 'self'"),
            original.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
            original.replace("default-src 'none'", "default-src *; default-src 'none'"),
            original.replace(first, first * 2),
            original.replace("</script>", "alert(1)</script>", 1),
            original.replace("defer src=", "async src=", 1),
            original.replace("?v=", "?unexpected=", 1),
            original.replace("<body>", "<body onclick='x()'>"),
            original.replace("<body>", "<body><iframe></iframe>"),
        ]:
            self.assertNotEqual(changed, original)
            html.write_text(changed, encoding="utf-8")
            self.assertTrue(frontend(self.public))
        html.write_text(original, encoding="utf-8")
        with (self.docs / "showcase/model.js").open("a", encoding="utf-8") as handle:
            handle.write("\n// changed since build")
        self.assertTrue(frontend(self.public))

    def test_sensitive_filename_and_cache_directory_are_scanned(self):
        canary = "nonpublic" + "_file"
        extra = self.root / "rules.txt"
        extra.write_text(canary)
        cache = self.public / "__pycache__"
        cache.mkdir()
        (cache / (canary + ".md")).write_text("dummy")
        errors = scan(self.public, patterns(self.public, extra))
        self.assertEqual(len(errors), 1)
        self.assertNotIn(canary, str(errors))

    def test_all_ui_modules_are_versioned_and_loaded_in_order(self):
        import re
        from scripts.build_showcase import versioned_index
        from scripts.contracts import ROOT
        html = ROOT / "docs/index.html"
        self.assertEqual(html.read_bytes(), versioned_index())
        names = re.findall(r'<script defer src="[.]/showcase/(\w+)[.]js[?]v=[a-f0-9]{12}"></script>',
                           html.read_text(encoding="utf-8"))
        self.assertEqual(names, ["fixtures", "data", "model", "route", "ui", "chart", "market",
                                 "intraday", "research", "lab", "app"])
        self.assertEqual(set(names), {p.stem for p in (html.parent / "showcase").glob("*.js")})

    def test_resolved_paths_and_external_tab_boundaries(self):
        import shutil
        import re
        from scripts.contracts import ROOT
        from scripts.hygiene import repository_link
        base = "https://github.com/dinggegu-dot/chainpulse"
        self.assertTrue(repository_link(base + "/tree/main/examples"))
        for tail in ["-other", "/../another", "/%2e%2e/another", ".example.com", "/main;alt"]:
            self.assertFalse(repository_link(base + tail))
        shutil.copytree(ROOT / "docs", self.docs, dirs_exist_ok=True)
        page = self.docs / "index.html"
        html = page.read_text(encoding="utf-8")
        first = re.search(r'<script defer [^>]+></script>',html).group(0)
        page.write_text(html.replace(first, first + first.replace("./showcase", "showcase")), encoding="utf-8")
        self.assertIn("index.html: script loaded more than once", frontend(self.public))
        for target in ["_BLANK", "newWindow"]:
            page.write_text(html.replace('target="_blank" rel="noopener noreferrer"', f'target="{target}"'),
                            encoding="utf-8")
            self.assertIn("index.html: external tab retains page access", frontend(self.public))
        page.write_text(html, encoding="utf-8")
        (self.docs / "module.cjs").write_text('fetch("example")')
        self.assertTrue(frontend(self.public))
