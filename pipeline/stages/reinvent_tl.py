"""REINVENT4 transfer learning.

Shells out to the 'reinvent' CLI with the transfer_learning.toml that the
applet generated.
"""
from __future__ import annotations
import subprocess, sys
from pipeline.config import Bundle


def run(bundle: Bundle, **_kw):
    toml = bundle.cfg_dir / "configs" / "transfer_learning.toml"
    if not toml.exists():
        toml = bundle.cfg_dir / "transfer_learning.toml"  # flat layout fallback
    if not toml.exists():
        raise FileNotFoundError(f"Missing {toml}")

    bundle.progress("reinvent_tl.begin", config=str(toml))
    try:
        subprocess.run(["reinvent", "-l", str(toml)], check=True)
    except FileNotFoundError:
        print("⚠ 'reinvent' CLI not found. Install REINVENT4 (pip install reinvent4) and retry.")
        bundle.progress("reinvent_tl.skip", reason="cli missing")
        return
    bundle.progress("reinvent_tl.done")


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
