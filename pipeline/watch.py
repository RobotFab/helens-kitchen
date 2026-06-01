#!/usr/bin/env python
"""Watch configs/ for newly dropped bundle.json files and auto-dispatch run.py.

Usage:
    python pipeline/watch.py
"""
from __future__ import annotations
import subprocess, sys, time
from pathlib import Path

try:
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler
except ImportError:
    print("⚠ pip install watchdog")
    sys.exit(1)


class Handler(FileSystemEventHandler):
    def on_created(self, event):
        if event.is_directory:
            return
        p = Path(event.src_path)
        if p.name != "bundle.json":
            return
        project_id = p.parent.name
        print(f"▶ Detected new bundle for {project_id}, dispatching pipeline…")
        subprocess.Popen([sys.executable, "pipeline/run.py", project_id])


def main():
    root = Path("configs")
    root.mkdir(exist_ok=True)
    obs = Observer()
    obs.schedule(Handler(), str(root), recursive=True)
    obs.start()
    print(f"watching {root.resolve()} — drop bundles here, ctrl-c to stop")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        obs.stop()
    obs.join()


if __name__ == "__main__":
    main()
