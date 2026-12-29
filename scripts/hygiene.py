"""Repository checks. Reports contain rule numbers, never the matched content."""
from __future__ import annotations

from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlparse

TEXT = {".md", ".json", ".py", ".js", ".css", ".svg", ".txt", ".html", ".yml", ".yaml", ".cjs", ".mjs"}
SPECIAL = {".nojekyll", "LICENSE", ".gitignore", "Makefile"}
PATTERNS = (
    r"/(?:Users|home)/[A-Za-z0-9._-]+",
    r"[A-Za-z]:\\Users\\[A-Za-z0-9._-]+",
    r"\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b",
    r"\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}",
    r"\b(?:00|30|60|68|83|87|92|43)\d{4}[.](?:SZ|SH|BJ)\b",
    r"(?:127[.]0[.]0[.]1|localhost|\[::1\]):(?!8088\b)\d{1,5}",
    r"[.](?:sqlite3?|db|parquet|npz)\b",
    r"\bTUSHARE[_]TOKEN\b",
    r"-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----",
    r"(?i)\b(?:api[_-]?key|token|password|secret)\b[\"']?\s*[:=]\s*[\"'][^\"'\s]{10,}",
    r"https?://[^/\s@]+:[^/\s@]+@",
)


def paths(root):
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root)
        if ".git" in rel.parts:
            continue
        if path.is_symlink() or (path.is_file() and "__pycache__" not in rel.parts):
            yield path


def patterns(root, extra=None):
    rules = list(PATTERNS)
    if extra is not None:
        where = extra.resolve()
        if where.is_relative_to(root.resolve()) or not where.is_file():
            raise ValueError("extra rules must be a separate file outside the repository")
        rules.extend(line.strip() for line in where.read_text(encoding="utf-8").splitlines()
                     if line.strip() and not line.lstrip().startswith("#"))
    return [re.compile(s, re.IGNORECASE) for s in rules]


def scan(root, rules):
    errors = []
    for path in paths(root):
        rel = path.relative_to(root)
        if path.is_symlink() or (path.name not in SPECIAL and path.suffix.lower() not in TEXT):
            errors.append(f"{rel}: unreviewed file type or symbolic link")
            continue
        try:
            body = path.read_text(encoding="utf-8")
        except UnicodeError:
            errors.append(f"{rel}: invalid text encoding")
            continue
        if "\x00" in body:
            errors.append(f"{rel}: binary content")
        if path.name == ".gitignore":
            body = re.sub(r"(?m)^\*\.(?:sqlite3?(?:-wal|-shm)?|npz|parquet|db)$", "", body)
        for number, rx in enumerate(rules, 1):
            if rx.search(str(rel)) or rx.search(body):
                errors.append(f"{rel}: pattern #{number}")
    return errors


def inside(base, source, raw):
    parsed = urlparse(raw)
    if parsed.scheme or parsed.netloc or not parsed.path:
        return False
    target = (source.parent / unquote(parsed.path)).resolve()
    return target.is_relative_to(base.resolve()) and target.exists()


def links(root):
    errors = []
    for md in sorted(root.rglob("*.md")):
        if ".git" in md.relative_to(root).parts:
            continue
        text = md.read_text(encoding="utf-8")
        for hit in re.finditer(r"!?\[[^\]]*\]\(([^)]+)\)", text):
            target = hit.group(1).strip()
            if target.startswith(("#", "https://", "http://", "mailto:")):
                continue
            if not inside(root, md, target):
                errors.append(f"{md.relative_to(root)}:{1+text[:hit.start()].count(chr(10))}: broken local link")
    return errors


class Page(HTMLParser):
    def __init__(self, base, html):
        super().__init__()
        self.base, self.html = base, html
        self.errors = []
        self.csp = False
        self.loaded = set()

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag in {"style", "iframe", "object", "embed", "base"} or any(
                a == "style" or a.startswith("on") for a in fields):
            self.errors.append("inline style, handler or embedded content")
        if tag == "meta" and fields.get("http-equiv", "").lower() == "content-security-policy":
            policy = set(s.strip() for s in fields.get("content", "").split(";"))
            self.csp = {"default-src 'none'", "script-src 'self'", "style-src 'self'",
                        "connect-src 'none'", "base-uri 'none'", "form-action 'none'"}.issubset(policy)
        if tag in {"script", "link", "img"}:
            target = fields.get("href" if tag == "link" else "src") or ""
            if not self.csp or not inside(self.base, self.html, target):
                self.errors.append("asset is not local or precedes the policy")
            if tag == "script":
                if target in self.loaded:
                    self.errors.append("script loaded more than once")
                self.loaded.add(target)
        if tag == "a":
            href = fields.get("href") or ""
            if not href.startswith(("#", "https://")) and not inside(self.base, self.html, href):
                self.errors.append("invalid link")


def frontend(root):
    base = root / "docs"
    errors = []
    for path in sorted(base.rglob("*")):
        if not path.is_file():
            continue
        ext = path.suffix.lower()
        if ext not in {".html", ".js", ".mjs", ".css", ".svg"}:
            continue
        text = path.read_text(encoding="utf-8")
        if ext == ".html":
            doc = Page(base, path)
            doc.feed(text)
            doc.close()
            if not doc.csp:
                doc.errors.append("strict CSP required")
            errors.extend(f"{path.name}: {msg}" for msg in doc.errors)
        if ext in {".js", ".mjs"} and re.search(
            r"\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval|document\.write|fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage)\b"
            r"|\.style\s*[.=]|setAttribute\(\s*['\"](?:style|on\w+)|new\s+Function\b", text):
            errors.append(f"{path.name}: unsafe DOM, persistence or network call")
        if ext == ".css" and re.search(r"(?:@import|url\(\s*['\"]?(?:https?:|//))", text, re.I):
            errors.append(f"{path.name}: external CSS dependency")
        if ext == ".svg" and re.search(r"<(?:script|foreignObject)\b|\son\w+\s*=|(?:href|src)=[\"'](?!#)", text, re.I):
            errors.append(f"{path.name}: active SVG content")
    return errors
