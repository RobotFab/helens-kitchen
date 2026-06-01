"""Small file helpers."""
from __future__ import annotations
import csv
from pathlib import Path
from typing import Iterable, Mapping


def read_smi(path: Path) -> list[str]:
    return [ln.strip().split()[0] for ln in Path(path).read_text().splitlines() if ln.strip()]


def write_csv(path: Path, rows: Iterable[Mapping], columns: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with Path(path).open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=columns)
        w.writeheader()
        for r in rows:
            w.writerow({c: r.get(c, "") for c in columns})
