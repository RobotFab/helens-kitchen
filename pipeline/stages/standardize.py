"""Standardize the input ligand library with RDKit.

Reads the SMILES bundled in bundle.json (library.batchText / library.seedSmiles),
applies the standardization toggles, and writes:

    data/<id>/library.csv        smiles,activity
    data/<id>/actives.smi        for REINVENT4 transfer learning
    data/<id>/actives_val.smi    10% held-out
"""
from __future__ import annotations
import csv, random, sys
from pathlib import Path
from pipeline.config import Bundle


def _parse_lines(text: str):
    rows = []
    for line in (text or "").splitlines():
        line = line.strip()
        if not line:
            continue
        # accept 'smi<TAB>IC50=45' or 'smi,IC50=45' or just 'smi'
        parts = line.split("\t") if "\t" in line else line.split(",")
        smi = parts[0].strip()
        act = ""
        if len(parts) > 1:
            act = parts[1].strip()
            # extract first number if formatted "IC50=45"
            tail = act.split("=")[-1]
            try:
                act = float(tail)
            except ValueError:
                act = tail
        rows.append((smi, act))
    return rows


def _standardize_one(smi: str, opts: dict):
    try:
        from rdkit import Chem
        from rdkit.Chem.MolStandardize import rdMolStandardize
    except ImportError:
        return smi  # rdkit not installed — pass through

    mol = Chem.MolFromSmiles(smi)
    if mol is None:
        return None
    if opts.get("salts", True):
        mol = rdMolStandardize.FragmentParent(mol)
    if opts.get("neutralize", True):
        mol = rdMolStandardize.ChargeParent(mol)
    if opts.get("normalizeIsotopes", False):
        mol = rdMolStandardize.IsotopeParent(mol)
    if opts.get("tautomers", True):
        enumerator = rdMolStandardize.TautomerEnumerator()
        mol = enumerator.Canonicalize(mol)
    if opts.get("stereo", True):
        Chem.AssignStereochemistry(mol, cleanIt=True, force=True)
    return Chem.MolToSmiles(mol)


def run(bundle: Bundle, **_kw):
    lib = bundle.library
    opts = lib.get("standardize", {})

    rows = _parse_lines(lib.get("batchText", ""))
    if lib.get("seedSmiles"):
        rows.insert(0, (lib["seedSmiles"], ""))

    cleaned = []
    seen = set()
    for smi, act in rows:
        std = _standardize_one(smi, opts)
        if std is None:
            continue
        if opts.get("dedupe", True) and std in seen:
            continue
        seen.add(std)
        cleaned.append((std, act))

    bundle.progress("standardize", input=len(rows), kept=len(cleaned), dedup=opts.get("dedupe", True))

    # library.csv
    with (bundle.data_dir / "library.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["smiles", "activity"])
        w.writerows(cleaned)

    # train / val split for transfer learning
    rng = random.Random(42)
    shuf = cleaned[:]
    rng.shuffle(shuf)
    cut = max(1, int(len(shuf) * 0.9))
    train, val = shuf[:cut], shuf[cut:]
    (bundle.data_dir / "actives.smi").write_text("\n".join(s for s, _ in train) + "\n")
    (bundle.data_dir / "actives_val.smi").write_text("\n".join(s for s, _ in val) + "\n")

    print(f"  wrote {len(cleaned)} mols → {bundle.data_dir}")


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
