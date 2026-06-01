#!/usr/bin/env python
"""Helen's Kitchen — pipeline entrypoint.

Usage:
    python pipeline/run.py <project_id> [--from STAGE] [--to STAGE] [--dry]
    python pipeline/run.py <project_id> --only dock

Reads configs/<project_id>/bundle.json, dispatches each stage in order,
writes progress to results/<project_id>/progress.jsonl, and a final
candidates.csv that the applet imports.
"""
from __future__ import annotations
import argparse
import sys
from pathlib import Path

# allow 'python pipeline/run.py' as well as 'python -m pipeline.run'
if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from pipeline.config import Bundle
from pipeline.stages import (
    standardize, deepchem_train, reinvent_tl, reinvent_rl,
    dock, mmgbsa, ifd, fep, retrain, export,
)

STAGES = [
    ("standardize",     standardize.run),
    ("deepchem_train",  deepchem_train.run),
    ("reinvent_tl",     reinvent_tl.run),
    ("reinvent_rl",     reinvent_rl.run),
    ("dock",            dock.run),
    ("mmgbsa",          mmgbsa.run),
    ("ifd",             ifd.run),
    ("fep",             fep.run),
    ("retrain",         retrain.run),
    ("export",          export.run),
]


def main() -> int:
    ap = argparse.ArgumentParser(description="Helen's Kitchen pipeline runner")
    ap.add_argument("project_id", help="Project ID (folder under configs/)")
    ap.add_argument("--from", dest="frm", default=None, help="Start from this stage")
    ap.add_argument("--to",   dest="to",  default=None, help="Stop after this stage")
    ap.add_argument("--only", dest="only", default=None, help="Run only one stage")
    ap.add_argument("--dry",  action="store_true", help="List stages, do not run")
    args = ap.parse_args()

    bundle = Bundle.load(args.project_id)
    names = [n for n, _ in STAGES]

    if args.only:
        plan = [args.only]
    else:
        start = names.index(args.frm) if args.frm else 0
        stop = names.index(args.to) + 1 if args.to else len(names)
        plan = names[start:stop]

    # Honor active-learning loop config: re-run dock → mmgbsa → retrain N times
    iters = max(1, int(bundle.loop.get("iterations", 1)))

    print(f"╔══ Helen's Kitchen · {bundle.name} ({bundle.id})")
    print(f"║   stages : {' → '.join(plan)}")
    print(f"║   loop   : {iters} iteration(s)")
    print(f"║   docking: {bundle.docking['engine']} {bundle.docking['mode']}")
    print(f"╚══")

    if args.dry:
        return 0

    bundle.progress("pipeline.start", stages=plan, iterations=iters)

    for name in plan:
        fn = dict(STAGES)[name]
        loop_this = name in ("reinvent_rl", "dock", "mmgbsa", "retrain")
        if loop_this and iters > 1:
            for i in range(1, iters + 1):
                bundle.progress(f"{name}.iter", iter=i, of=iters)
                fn(bundle, iteration=i)
        else:
            fn(bundle)

    bundle.progress("pipeline.done")
    print("✓ Pipeline complete. Drag results/{id}/candidates.csv into the applet.".format(id=bundle.id))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
