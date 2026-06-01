"""Induced-fit docking (Schrödinger IFD)."""
from __future__ import annotations
import sys
from pipeline.config import Bundle
from pipeline.utils import schrod


def run(bundle: Bundle, **_kw):
    if not bundle.docking.get("ifd"):
        print("IFD disabled — skipping")
        bundle.progress("ifd.skip", reason="disabled")
        return
    bundle.progress("ifd.begin")
    schrod.run("ifd", [
        "-NGLIDECPU", "16",
        "-NPRIMECPU", "8",
        "-HOST", "localhost",
        "-JOBNAME", f"{bundle.id}_ifd",
    ], cwd=bundle.results_dir)
    bundle.progress("ifd.done")


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
