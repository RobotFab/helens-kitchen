"""MM-GBSA rescoring of top docking poses (Prime MM-GBSA)."""
from __future__ import annotations
import sys
from pipeline.config import Bundle
from pipeline.utils import schrod


def run(bundle: Bundle, iteration: int = 1, **_kw):
    if not bundle.docking.get("mmgbsa"):
        print("MM-GBSA disabled in bundle.docking — skipping")
        bundle.progress("mmgbsa.skip", reason="disabled")
        return

    poses = bundle.results_dir / "glide_poses.sdf"
    if not poses.exists():
        print(f"⚠ Missing {poses} — run dock first")
        bundle.progress("mmgbsa.skip", reason="no poses")
        return

    bundle.progress("mmgbsa.begin", iter=iteration)
    schrod.run("prime_mmgbsa", [
        str(poses),
        "-job_type", "REAL_MIN",
        "-out_type", "COMPLEX",
        "-JOBNAME", f"{bundle.id}_mmgbsa_{iteration}",
    ], cwd=bundle.results_dir)
    bundle.progress("mmgbsa.done", iter=iteration)


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
