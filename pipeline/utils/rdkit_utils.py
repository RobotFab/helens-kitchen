"""RDKit helpers used across stages."""
from __future__ import annotations


def is_valid_smiles(smi: str) -> bool:
    try:
        from rdkit import Chem
    except ImportError:
        return True
    m = Chem.MolFromSmiles(smi)
    return m is not None


def canonical(smi: str) -> str | None:
    try:
        from rdkit import Chem
    except ImportError:
        return smi
    m = Chem.MolFromSmiles(smi)
    return Chem.MolToSmiles(m) if m else None


def physchem(smi: str) -> dict:
    try:
        from rdkit import Chem
        from rdkit.Chem import Descriptors, QED, Crippen
    except ImportError:
        return {}
    m = Chem.MolFromSmiles(smi)
    if m is None:
        return {}
    return {
        "mw":   Descriptors.MolWt(m),
        "logp": Crippen.MolLogP(m),
        "tpsa": Descriptors.TPSA(m),
        "hbd":  Descriptors.NumHDonors(m),
        "hba":  Descriptors.NumHAcceptors(m),
        "qed":  QED.qed(m),
    }
