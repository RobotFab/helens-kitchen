"""Wrap Schrödinger 'run' invocations.

Reads SCHRODINGER from the environment; falls back to 'module load schrodinger'
if a system module exists, otherwise prints a no-op message so the rest of the
pipeline can still execute against cached results.
"""
from __future__ import annotations
import os, shutil, subprocess
from pathlib import Path
from typing import Sequence


def _binary(name: str) -> str | None:
    root = os.environ.get("SCHRODINGER")
    if root:
        cand = Path(root) / name
        if cand.exists():
            return str(cand)
        runner = Path(root) / "run"
        if runner.exists():
            return f"{runner} {name}"
    return shutil.which(name)


def run(tool: str, args: Sequence[str], cwd: Path | None = None, optional: bool = False) -> int:
    bin_ = _binary(tool)
    if bin_ is None:
        msg = f"⚠ Schrödinger tool not found: {tool} (set $SCHRODINGER or module load schrodinger)"
        if optional:
            print(msg + " — skipping")
            return 0
        raise FileNotFoundError(msg)

    cmd = bin_.split() + list(args)
    print("$ " + " ".join(cmd))
    return subprocess.run(cmd, cwd=cwd, check=True).returncode
