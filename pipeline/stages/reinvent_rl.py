"""REINVENT4 staged reinforcement learning."""
from __future__ import annotations
import subprocess, sys
from pipeline.config import Bundle


def run(bundle: Bundle, iteration: int = 1, **_kw):
    toml = bundle.cfg_dir / "configs" / "rl.toml"
    if not toml.exists():
        toml = bundle.cfg_dir / "rl.toml"
    if not toml.exists():
        raise FileNotFoundError(f"Missing {toml}")

    bundle.progress("reinvent_rl.begin", iter=iteration, config=str(toml))
    try:
        subprocess.run(["reinvent", "-l", str(toml)], check=True)
    except FileNotFoundError:
        print("⚠ 'reinvent' CLI not found.")
        bundle.progress("reinvent_rl.skip", reason="cli missing")
        return
    bundle.progress("reinvent_rl.done", iter=iteration)


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
