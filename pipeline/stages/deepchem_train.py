"""Train the DeepChem predictor stack.

Trains one model per enabled predictor in bundle.predictors. The library.csv
produced by stages.standardize is the training set (smiles + activity).

This stub uses sensible per-architecture defaults; tune per target.
"""
from __future__ import annotations
import sys
from pathlib import Path
from pipeline.config import Bundle


def _featurizer(model: str):
    import deepchem as dc
    if model == "GraphConvModel":
        return dc.feat.ConvMolFeaturizer()
    if model in ("MPNNModel", "AttentiveFPModel", "GCNModel"):
        return dc.feat.MolGraphConvFeaturizer(use_edges=True)
    return dc.feat.CircularFingerprint(size=2048)


def _build(model: str, n_tasks: int):
    import deepchem as dc
    from deepchem.models import (
        GraphConvModel, MPNNModel, AttentiveFPModel, GCNModel, MultitaskRegressor,
    )
    if model == "GraphConvModel":
        return GraphConvModel(n_tasks=n_tasks, mode="regression")
    if model == "MPNNModel":
        return MPNNModel(n_tasks=n_tasks, mode="regression", uncertainty=True)
    if model == "AttentiveFPModel":
        return AttentiveFPModel(n_tasks=n_tasks, mode="regression")
    if model == "GCNModel":
        return GCNModel(n_tasks=n_tasks, mode="regression")
    return MultitaskRegressor(n_tasks=n_tasks, n_features=2048)


def run(bundle: Bundle, **_kw):
    try:
        import deepchem as dc
    except ImportError:
        print("⚠ deepchem not installed — skipping (pip install deepchem)")
        bundle.progress("deepchem_train.skip", reason="not installed")
        return

    library_csv = bundle.data_dir / "library.csv"
    if not library_csv.exists():
        raise FileNotFoundError(f"Run stages.standardize first — missing {library_csv}")

    bundle.progress("deepchem_train.begin", n_predictors=sum(1 for p in bundle.predictors if p.get("enabled")))

    for pred in bundle.predictors:
        if not pred.get("enabled"):
            continue
        feat = _featurizer(pred["model"])
        loader = dc.data.CSVLoader(tasks=["activity"], feature_field="smiles", featurizer=feat)
        ds = loader.create_dataset(str(library_csv))

        model = _build(pred["model"], n_tasks=1)
        model.fit(ds, nb_epoch=50)
        out = bundle.model_dir / pred["id"]
        out.mkdir(exist_ok=True)
        model.save_checkpoint(model_dir=str(out))
        print(f"  ✓ trained {pred['id']} ({pred['model']})")
        bundle.progress("deepchem_train.done", endpoint=pred["id"], model=pred["model"])


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
