#!/usr/bin/env python
"""Split a .txt fallback bundle (Firefox/Safari download) into individual files.

Usage:
    python pipeline/splitter.py /path/to/p_abc1234_bundle.txt [--out configs/p_abc1234/]
"""
from __future__ import annotations
import argparse, re, sys
from pathlib import Path

SEP = re.compile(r"^# FILE: (.+)$", re.M)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("txt")
    ap.add_argument("--out", default=None)
    args = ap.parse_args()

    text = Path(args.txt).read_text()
    # First non-comment line of bundle.json should contain the project id; use file name otherwise
    stem = Path(args.txt).stem.replace("_bundle", "")
    out = Path(args.out) if args.out else Path("configs") / stem
    out.mkdir(parents=True, exist_ok=True)

    # split on the file headers
    parts = re.split(r"\n# ════════════════════+\n", text)
    written = 0
    for part in parts:
        m = SEP.search(part)
        if not m:
            continue
        rel = m.group(1).strip()
        body = part[m.end():].lstrip("\n")
        # drop the trailing separator line if present
        body = re.sub(r"\n# ════════════════════+\n.*$", "", body, flags=re.S)
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(body)
        written += 1
        print(f"  ✓ {dest}")

    print(f"Wrote {written} files to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
