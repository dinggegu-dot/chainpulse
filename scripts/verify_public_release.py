#!/usr/bin/env python3
"""
Clean-Room Public Release Gatekeeper for ChainPulse (chainpulse).

Uses strictly generic hygiene rules inside the public repository (zero private terms
hardcoded in public source) and optionally loads maintainer-only private redline
patterns from an external file outside this repository via --extra-rules.

Verifies before any GitHub push that:
  1. Zero local absolute paths, local loopback endpoints, SQLite files, API keys,
     raw exchange ticker symbols, or external maintainer redline terms appear anywhere
     in the repo (including this script itself).
  2. All JSON schemas, example chains, and observation dictionaries parse cleanly,
     with strict parent-child foreign-key and node_depth continuity checks.
  3. The BYOS SignalPlugin protocol executes deterministically for clean and blocked inputs.
  4. All local Markdown relative links resolve to real files in the clean-room repo.
  5. Showcase HTML/JS maintains strict zero inline styles and safe DOM construction.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Strictly generic public-hygiene patterns (never embed private names/tickers/params here).
GENERIC_FORBIDDEN_PATTERNS = [
    r"/Users/[A-Za-z0-9._-]+",
    r"/home/[A-Za-z0-9._-]+",
    r"C:\\Users\\[A-Za-z0-9._-]+",
    r"\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b",
    r"\bghp_[A-Za-z0-9]{20,}\b",
    r"\b(?:00|30|60|68)\d{4}\.(?:SZ|SH|BJ)\b",
    r"127\.0\.0\.1:(?!8088\b)\d{4,5}",
    r"\.sqlite3\b",
    r"TUSHARE_TOKEN",
]

TEXT_EXTENSIONS = {".md", ".json", ".py", ".html", ".css", ".js", ".svg", ".txt", ".yml", ".yaml"}


def load_patterns(extra_rules_path: Path | None) -> list[tuple[str, re.Pattern[str]]]:
    patterns = list(GENERIC_FORBIDDEN_PATTERNS)
    if extra_rules_path is not None:
        if not extra_rules_path.exists():
            raise FileNotFoundError(f"Extra rules file not found: {extra_rules_path}")
        for raw_line in extra_rules_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            patterns.append(line)
    return [(pat, re.compile(pat, re.IGNORECASE)) for pat in patterns]


def check_forbidden_terms(compiled: list[tuple[str, re.Pattern[str]]], scan_self_for_extra: bool) -> list[str]:
    violations: list[str] = []
    this_script = Path(__file__).resolve()

    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        if ".git" in path.parts or "__pycache__" in path.parts:
            continue
        if path.suffix.lower() not in TEXT_EXTENSIONS:
            continue

        content = path.read_text(encoding="utf-8", errors="replace")
        rel = path.relative_to(ROOT)
        for idx, (pat, rx) in enumerate(compiled):
            # For this script itself, skip only the built-in generic pattern definitions;
            # ALWAYS scan this script against external maintainer private redlines!
            if path.resolve() == this_script and idx < len(GENERIC_FORBIDDEN_PATTERNS):
                continue
            if not scan_self_for_extra and path.resolve() == this_script:
                continue
            match = rx.search(content)
            if match:
                violations.append(f"[SENSITIVE] {rel} matched /{pat}/ -> {match.group(0)!r}")
    return violations


def check_json_files() -> list[str]:
    errors: list[str] = []
    json_files = sorted(ROOT.rglob("*.json"))
    if len(json_files) < 7:
        errors.append(f"Expected >= 7 JSON files, found {len(json_files)}")

    for path in json_files:
        if ".git" in path.parts:
            continue
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            errors.append(f"[JSON] Invalid JSON in {path.relative_to(ROOT)}: {exc}")
            continue

        rel = str(path.relative_to(ROOT))
        if "examples/chains" in rel:
            for key in ("sector_id", "sector_name", "asof", "main_contradictions", "chain_nodes", "companies"):
                if key not in data:
                    errors.append(f"[CHAIN] Missing required key {key!r} in {rel}")
            nodes = data.get("chain_nodes") or []
            if not nodes:
                errors.append(f"[CHAIN] Empty chain_nodes in {rel}")
                continue
            by_id = {n["node_id"]: n for n in nodes if "node_id" in n}
            for n in nodes:
                pid = n.get("parent_node_id")
                depth = n.get("node_depth")
                if pid is None:
                    if depth != 1:
                        errors.append(f"[CHAIN] Root node {n.get('node_id')} in {rel} has depth={depth}, expected 1")
                else:
                    if pid not in by_id:
                        errors.append(f"[CHAIN] Node {n.get('node_id')} in {rel} references missing parent {pid}")
                    else:
                        parent_depth = by_id[pid].get("node_depth")
                        if depth != parent_depth + 1:
                            errors.append(
                                f"[CHAIN] Depth jump in {rel}: {n.get('node_id')} (depth={depth}) -> parent {pid} (depth={parent_depth})"
                            )
            for c in data.get("companies") or []:
                if c.get("node_id") not in by_id:
                    errors.append(f"[CHAIN] Company {c.get('entity_id')} in {rel} references missing node_id {c.get('node_id')}")
    return errors


def check_byos_protocol() -> list[str]:
    errors: list[str] = []
    sys.path.insert(0, str(ROOT))
    try:
        from interfaces.signal_plugin_protocol import (
            ChainNodeContext,
            MarketPulseFrame,
            ObservationSnapshot,
            RedTeamChecks,
            ReferenceNoOpSignalPlugin,
            SignalPlugin,
        )

        plugin = ReferenceNoOpSignalPlugin()
        if not isinstance(plugin, SignalPlugin):
            errors.append("[BYOS] ReferenceNoOpSignalPlugin does not satisfy SignalPlugin Protocol")

        pulse = MarketPulseFrame(
            entity_id="DEMO-AC01",
            asof_ts="2026-12-22T10:30:00+08:00",
            last_price=50.10,
            prev_close_adjusted=48.80,
            turnover_amount=6.2e8,
            estimated_full_day_turnover=8.4e8,
            speed_tier="focus_2s",
        )
        ctx = ChainNodeContext(
            sector_id="ai_compute_infra",
            node_id="ac_l3_resin_foil",
            node_depth=3,
            bottleneck_summary="Low-Df specialty resin qualification barrier",
            evidence_level="L4",
            fulfillment_stage="O",
            living_thesis_status="strengthened",
            relay_zone="upstream_coiling",
        )

        ok_res = plugin.evaluate(
            ObservationSnapshot(
                pulse=pulse,
                chain_context=ctx,
                macro_camp_share_pct=26.4,
                red_team=RedTeamChecks(False, False, False, False),
            )
        )
        if ok_res.state != "REDACTED":
            errors.append(f"[BYOS] Expected REDACTED for clean snapshot, got {ok_res.state}")

        blocked_res = plugin.evaluate(
            ObservationSnapshot(
                pulse=pulse,
                chain_context=ctx,
                macro_camp_share_pct=26.4,
                red_team=RedTeamChecks(has_extreme_valuation_flag=True),
            )
        )
        if blocked_res.state != "BLOCKED_BY_RISK":
            errors.append(f"[BYOS] Expected BLOCKED_BY_RISK for flagged snapshot, got {blocked_res.state}")
    except Exception as exc:
        errors.append(f"[BYOS] Protocol execution error: {exc}")
    return errors


def check_markdown_links() -> list[str]:
    errors: list[str] = []
    link_rx = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
    for md in sorted(ROOT.rglob("*.md")):
        if ".git" in md.parts:
            continue
        text = md.read_text(encoding="utf-8")
        for m in link_rx.finditer(text):
            target = m.group(1).strip().split("#")[0]
            if not target or target.startswith(("http://", "https://", "mailto:")):
                continue
            resolved = (md.parent / target).resolve()
            if not resolved.exists():
                errors.append(f"[LINK] Broken link in {md.relative_to(ROOT)} -> {target}")
    return errors


def check_zero_inline_styles_html_js() -> list[str]:
    errors: list[str] = []
    for rel in ("docs/index.html", "docs/showcase/app.js"):
        p = ROOT / rel
        text = p.read_text(encoding="utf-8")
        if "style=" in text or ".style." in text:
            errors.append(f"[CSP] Inline style usage detected in {rel}")
        if "innerHTML" in text:
            errors.append(f"[XSS] innerHTML usage detected in {rel}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Clean-room public release verifier")
    parser.add_argument(
        "--extra-rules",
        type=Path,
        default=None,
        help="Optional external file (outside this repo) with one regex per line for private redline scanning.",
    )
    args = parser.parse_args()

    compiled = load_patterns(args.extra_rules)
    checks = [
        (
            "Sensitive & Private Red-Line Scan",
            lambda: check_forbidden_terms(compiled, scan_self_for_extra=args.extra_rules is not None),
        ),
        ("JSON Schema, FK & Depth Continuity Check", check_json_files),
        ("BYOS SignalPlugin Protocol Unit Check", check_byos_protocol),
        ("Markdown Relative Link Integrity", check_markdown_links),
        ("Zero Inline-Style & Safe DOM Check", check_zero_inline_styles_html_js),
    ]

    all_errors: list[str] = []
    for title, fn in checks:
        errs = fn()
        status = "PASS" if not errs else f"FAIL ({len(errs)})"
        print(f"[{status}] {title}")
        for e in errs:
            print(f"  - {e}")
        all_errors.extend(errs)

    if all_errors:
        print(f"\nRelease gate FAILED with {len(all_errors)} issue(s).")
        return 1
    print("\nRelease gate PASSED: 0 sensitive leaks, all schemas/links/protocols verified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
