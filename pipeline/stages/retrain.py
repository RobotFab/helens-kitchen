"""Active-learning retrain: fold new docked data back into the predictors."""
from __future__ import annotations
import sys
from pipeline.config import Bundle
from pipeline.stages import deepchem_train


def run(bundle: Bundle, iteration: int = 1, **_kw):
    every = max(1, int(bundle.loop.get("retrainEvery", 1)))
    if iteration % every != 0:
        bundle.progress("retrain.skip", iter=iteration, every=every)
        return
    bundle.progress("retrain.begin", iter=iteration)
    # Re-train DeepChem predictors with augmented library.csv
    # (in a real impl: merge new docked + scored mols into library.csv first)
    deepchem_train.run(bundle)
    bundle.progress("retrain.done", iter=iteration)


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
