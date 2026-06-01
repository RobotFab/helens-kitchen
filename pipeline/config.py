"""Load and validate the bundle.json emitted by the applet."""
from __future__ import annotations
import json, os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

SCHEMA = "helens-kitchen/v1"


@dataclass
class Bundle:
    """Wraps a bundle.json with convenience accessors."""

    raw: Dict[str, Any]
    path: Path

    @classmethod
    def load(cls, project_id: str, root: Optional[Path] = None) -> "Bundle":
        root = Path(root or os.environ.get("HK_ROOT", ".")).resolve()
        bp = root / "configs" / project_id / "bundle.json"
        if not bp.exists():
            raise FileNotFoundError(
                f"No bundle.json at {bp}. Generate one from the applet and drop "
                f"it into configs/{project_id}/."
            )
        raw = json.loads(bp.read_text())
        if raw.get("schema") != SCHEMA:
            print(f"⚠ Schema mismatch: bundle says {raw.get('schema')}, expected {SCHEMA}")
        return cls(raw=raw, path=bp)

    # ── Convenience properties ───────────────────────────────────────────
    @property
    def id(self) -> str: return self.raw["id"]
    @property
    def name(self) -> str: return self.raw["project"]
    @property
    def setup(self) -> dict: return self.raw["setup"]
    @property
    def library(self) -> dict: return self.raw["library"]
    @property
    def predictors(self) -> List[dict]: return self.raw["predictors"]
    @property
    def receptor(self) -> dict: return self.raw["receptor"]
    @property
    def docking(self) -> dict: return self.raw["docking"]
    @property
    def generator(self) -> dict: return self.raw["generator"]
    @property
    def reward(self) -> dict: return self.raw["reward"]
    @property
    def admet(self) -> List[dict]: return self.raw["admet"]
    @property
    def loop(self) -> dict: return self.raw["loop"]
    @property
    def funnel(self) -> List[dict]: return self.raw["funnel"]

    # ── Path helpers ─────────────────────────────────────────────────────
    @property
    def root(self) -> Path: return self.path.parent.parent.parent
    @property
    def cfg_dir(self) -> Path: return self.path.parent
    @property
    def data_dir(self) -> Path:
        d = self.root / "data" / self.id
        d.mkdir(parents=True, exist_ok=True)
        return d
    @property
    def model_dir(self) -> Path:
        d = self.root / "models" / self.id
        d.mkdir(parents=True, exist_ok=True)
        return d
    @property
    def results_dir(self) -> Path:
        d = self.root / "results" / self.id
        d.mkdir(parents=True, exist_ok=True)
        return d

    def progress(self, stage: str, **kwargs: Any) -> None:
        """Append a JSONL line to results/<id>/progress.jsonl — applet polls this."""
        import time
        line = {"t": time.time(), "stage": stage, **kwargs}
        with (self.results_dir / "progress.jsonl").open("a") as f:
            f.write(json.dumps(line) + "\n")
        print(f"[{stage}] " + " ".join(f"{k}={v}" for k, v in kwargs.items()))
