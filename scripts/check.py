"""One local release check. No downloads and no writes to the working tree."""
from __future__ import annotations

import argparse
import os
from pathlib import Path
from shutil import which
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extra-rules", type=Path, help="Additional private patterns outside the repository")
    options = parser.parse_args()
    node = which("node")
    if node is None:
        parser.error("Full checks require Node.js. Python-only checks are in scripts/verify_public_release.py")
    py = [sys.executable, "-B"]
    gate = py + ["scripts/verify_public_release.py"]
    if options.extra_rules is not None:
        gate += ["--extra-rules", str(options.extra_rules.resolve())]
    commands = [
        gate,
        py + ["-m", "unittest", "discover", "-s", "tests"],
        *([node, "--check", str(p.relative_to(ROOT))] for p in sorted((ROOT / "docs/showcase").glob("*.js"))),
        [node, "--test", *(str(p.relative_to(ROOT)) for p in sorted((ROOT / "tests").glob("*.test.cjs")))],
    ]
    env = dict(os.environ, PYTHON=sys.executable, PYTHONDONTWRITEBYTECODE="1")
    for command in commands:
        result = subprocess.run(command, cwd=ROOT, env=env)
        if result.returncode:
            return 1
    print("All local checks completed. Browser acceptance and publication review are separate.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
