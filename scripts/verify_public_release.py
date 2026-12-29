#!/usr/bin/env python3
"""Run offline checks from the repository root or any other directory."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
if __package__ in (None, ""):
    sys.path.insert(0, str(ROOT))

from scripts import build_showcase, contracts, hygiene


def examples():
    for path in hygiene.paths(ROOT):
        if path.suffix == ".json":
            contracts.read(path)
    dimensions = contracts.read(ROOT / "interfaces/observation_dimensions.json")
    parts = contracts.index(dimensions["layers"], "layer_id", "dimensions")
    if len(parts.get("macro_camp_rotation", {}).get("camps", [])) != 7:
        return ["expected seven observation groups"]
    result = contracts.load_examples()
    if len(result["chains"]) != 3:
        return ["expected three public boards"]
    if build_showcase.OUTPUT.read_bytes() != build_showcase.source().encode("utf-8"):
        return ["outdated fixtures, run python3 -B scripts/build_showcase.py"]
    if build_showcase.FIGURE.read_bytes() != build_showcase.render(build_showcase.payload()):
        return ["outdated README figure, run python3 -B scripts/build_showcase.py"]
    if (ROOT / "docs/index.html").read_bytes() != build_showcase.versioned_index():
        return ["stale asset versions, run python3 -B scripts/build_showcase.py"]
    return []


def byos():
    from examples.inspect_observation import cases
    from interfaces.signal_plugin_protocol import SignalPlugin, ReferenceNoOpSignalPlugin

    plugin = ReferenceNoOpSignalPlugin()
    if not isinstance(plugin, SignalPlugin):
        return ["reference implementation does not satisfy SignalPlugin"]
    states = [plugin.evaluate(row).state for _, row in cases()]
    expected = ["REDACTED", "INSUFFICIENT_DATA", "BLOCKED_BY_RISK"]
    return [] if states == expected else ["unexpected contract result"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extra-rules", type=Path, help="Additional patterns from a file outside the repository")
    args = parser.parse_args()
    try:
        rules = hygiene.patterns(ROOT, args.extra_rules)
    except (OSError, ValueError, re.error):
        print("[FAIL] External rule file is missing, invalid or inside the repository.")
        return 1
    for name, check in (
        ("Public file boundaries", lambda: hygiene.scan(ROOT, rules)),
        ("Example schemas, references and browser fixture", examples),
        ("BYOS reference states", byos),
        ("Local Markdown links", lambda: hygiene.links(ROOT)),
        ("Offline assets and DOM rules", lambda: hygiene.frontend(ROOT)),
    ):
        try:
            errors = check()
        except contracts.ContractError as exc:
            errors = [str(exc)]
        except (OSError, UnicodeError, json.JSONDecodeError, KeyError, TypeError, ValueError) as exc:
            errors = [f"invalid input ({type(exc).__name__})"]
        print(f"[{'FAIL' if errors else 'PASS'}] {name}")
        if errors:
            for message in errors:
                print("  -", message)
            return 1
    print("Checks passed. Review the staged diff before publishing.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
