"""Glide / DockStream docking stage.

Reads the dockstream.yaml the applet emitted and invokes DockStream. If
DockStream isn't installed, falls back to a thin Schrödinger 'glide' subprocess.
"""
from __future__ import annotations
import subprocess, sys
from pipeline.config import Bundle
from pipeline.utils import schrod


def run(bundle: Bundle, iteration: int = 1, **_kw):
    yaml_path = bundle.cfg_dir / "configs" / "dockstream.yaml"
    if not yaml_path.exists():
        yaml_path = bundle.cfg_dir / "dockstream.yaml"
    bundle.progress("dock.begin", iter=iteration, engine=bundle.docking["engine"], mode=bundle.docking["mode"])

    try:
        subprocess.run(["dockstream", "-conf", str(yaml_path)], check=True)
        bundle.progress("dock.done", iter=iteration, via="dockstream")
        return
    except FileNotFoundError:
        print("dockstream CLI not found — falling back to raw glide call")

    # Raw-glide fallback (no DockStream)
    grid = bundle.data_dir / f"{bundle.receptor['gridName']}.zip"
    if not grid.exists():
        print(f"⚠ Missing grid file {grid}. Generate it in Glide Receptor Grid Generation first.")
        bundle.progress("dock.skip", reason="no grid")
        return
    schrod.run("glide", [
        "-OVERWRITE",
        "-HOST", "localhost",
        "-JOBNAME", f"{bundle.id}_glide_{iteration}",
        f"PRECISION={bundle.docking['mode']}",
        f"GRIDFILE={grid}",
        f"POSES_PER_LIG={bundle.docking.get('poses', 4)}",
    ], cwd=bundle.results_dir)
    bundle.progress("dock.done", iter=iteration, via="glide-direct")


if __name__ == "__main__":
    run(Bundle.load(sys.argv[1]))
