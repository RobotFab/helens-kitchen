"""FEP+ free-energy refinement for the top ~20 candidates."""
from __future__ import annotations
import sys
from pipeline.config import Bundle
from pipeline.utils import schrod


def run(bundle: Bundle, **_kw):
    bundle.progress("fep.begin")
    schrod.run("fep_plus", [
        "-JOBNAME", f"{bundle.id}_fep",
        "-HOST", "localhost",
    ], cwd=bundle.results_dir, optional=True)
    bundle.progress("fep.done")


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
