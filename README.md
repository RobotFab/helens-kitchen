# Helen's Kitchen 🍳

A neobrutalist de novo molecule design workbench. The front-end emits the configs;
the Python pipeline runs DeepChem, REINVENT4 and the Schrödinger suite.

```
helens-kitchen/
├── applet/                     ← open this in a browser (no server needed)
│   ├── helens-kitchen.html
│   └── … (React + JSX over Babel-in-browser)
│
├── pipeline/                   ← Python backend
│   ├── run.py                  pipeline entrypoint
│   ├── config.py               loads bundle.json
│   ├── splitter.py             split the .txt fallback bundle into files
│   ├── watch.py                auto-dispatch on new bundles
│   ├── stages/
│   │   ├── standardize.py      RDKit prep, dedupe, train/val split
│   │   ├── deepchem_train.py   QSAR + ADMET predictor stack
│   │   ├── reinvent_tl.py      transfer learning
│   │   ├── reinvent_rl.py      curriculum RL
│   │   ├── dock.py             DockStream → Glide
│   │   ├── mmgbsa.py           Prime MM-GBSA rescoring
│   │   ├── ifd.py              induced-fit docking
│   │   ├── fep.py              FEP+ refinement
│   │   ├── retrain.py          active-learning loop
│   │   └── export.py           candidates.csv → applet
│   └── utils/                  rdkit, io, schrod wrappers
│
├── configs/<project_id>/       drop applet bundles here
├── data/<project_id>/          library.csv, actives.smi, grids
├── models/<project_id>/        trained DeepChem checkpoints
├── results/<project_id>/       candidates.csv + progress.jsonl
│
├── environment.yml             conda env (rdkit + deepchem + reinvent4)
├── .env.example                Schrödinger paths, CUDA, license server
├── .vscode/                    tasks, debug configs, recommended extensions
└── .gitignore
```

## Quick start

```bash
# 1. Create the environment
conda env create -f environment.yml
conda activate helens-kitchen

# 2. Copy environment template and edit
cp .env.example .env
# point SCHRODINGER at your suite, set LICENSE_SERVER, etc.

# 3. Open the applet
open applet/helens-kitchen.html         # macOS
xdg-open applet/helens-kitchen.html     # Linux
# or run a tiny static server:
cd applet && python -m http.server 8765 # then http://localhost:8765/helens-kitchen.html

# 4. In the applet:
#    - Fill in all 11 phases
#    - Click "↓ Generate bundle" (right rail)
#    - Chromium browsers: folder picker → choose configs/
#    - Firefox/Safari: downloads a .txt → run `python pipeline/splitter.py path/to/file.txt`

# 5. Run the pipeline
python pipeline/run.py <project_id>      # full pipeline
python pipeline/run.py <id> --only dock  # one stage
python pipeline/run.py <id> --dry        # plan only

# 6. When done, drag results/<id>/candidates.csv into the applet's Candidates phase
```

## Configuring the ⚙ Settings menu

Before generating your first bundle, click **⚙ Settings** in the top-right of the
applet and fill in the five fields below. The values are saved in your browser's
`localStorage` and injected automatically into every config file the applet emits
(`run_pipeline.sh`, `dockstream.yaml`, `transfer_learning.toml`, `rl.toml`).

---

### Schrödinger install path

The root folder of your Schrödinger suite installation. The pipeline looks for
`$SCHRODINGER/run` and `$SCHRODINGER/glide` inside this directory.

| Platform | Typical path |
|----------|-------------|
| **Linux** | `/opt/schrodinger/suites/2025-1` |
| **Linux (HPC module)** | Leave blank — `module load schrodinger` will be used instead |
| **macOS** | `/opt/schrodinger/suites/2025-1` |
| **Windows (WSL2)** | `/mnt/c/Schrodinger/Schrodinger_2025-1` |
| **Windows (native path, rare)** | `C:\Schrodinger\Schrodinger_2025-1` |

To find your actual path:

```bash
# Linux / macOS / WSL2
ls /opt/schrodinger/          # lists available suite versions
which glide                   # if Schrödinger bin is already on PATH

# Windows (PowerShell)
dir "C:\Schrodinger"
```

---

### License server

The Schrödinger license server address. Format is `PORT@HOSTNAME` or `HOSTNAME:PORT`.

| Scenario | Example value |
|----------|--------------|
| **Institutional server** | `27000@licsrv.university.edu` |
| **Local FLEXlm daemon** | `27000@localhost` |
| **Environment already set** | Leave blank — `$LICENSE_SERVER` from your shell is used |

```bash
# Linux / macOS — check your current setting
echo $SCHRODINGER_LICENSE
cat ~/.schrodinger/schrodinger.hosts   # alternative location
```

---

### REINVENT4 priors directory

The folder containing REINVENT4 `.chkpt` prior files. The transfer-learning stage
looks for `<priors_dir>/<prior_name>.chkpt` (where `<prior_name>` is set in Phase 06).

| Platform | Typical path |
|----------|-------------|
| **Linux / macOS (pip install)** | `~/reinvent4/priors` |
| **Linux / macOS (conda)** | `~/miniconda3/envs/helens-kitchen/lib/python3.10/site-packages/reinvent/priors` |
| **Linux (clone from source)** | `~/software/REINVENT4/priors` |
| **Windows (WSL2)** | `/mnt/c/Users/<you>/reinvent4/priors` |

To find where REINVENT4 was installed and locate its priors:

```bash
# Linux / macOS / WSL2
pip show reinvent4 | grep Location   # shows the site-packages path
find ~ -name "*.chkpt" 2>/dev/null   # search for .chkpt files under home

# The default prior shipped with REINVENT4 is usually named:
#   reinvent.prior.chkpt   (SMILES-based RNN)
#   mol2mol.prior.chkpt    (transformer, for scaffold decoration)
```

---

### Conda environment name

The name of the conda (or mamba) environment that has `reinvent4`, `deepchem`,
`rdkit`, and `dockstream` installed. The pipeline script activates this env before
running any stage.

| Scenario | Typical value |
|----------|--------------|
| **Created from `environment.yml`** | `helens-kitchen` |
| **Custom name** | Whatever you passed to `conda create -n <name>` |
| **Mamba** | Same — mamba uses the same env names as conda |

```bash
conda env list              # shows all environments and their paths
conda activate helens-kitchen && python -c "import deepchem; print(deepchem.__version__)"
```

> **Windows note:** On Windows with WSL2, use the Linux conda env name (no drive
> letters). On native Windows (without WSL2), replace the `conda activate` line in
> `run_pipeline.sh` manually — the bash script itself requires WSL2 or Git Bash.

---

### CUDA device

Which GPU to use for REINVENT4 training. Also sets `CUDA_VISIBLE_DEVICES` in the
shell script so other CUDA-aware tools (DeepChem, LigPrep) use the same device.

| Scenario | Value |
|----------|-------|
| **First GPU (most common)** | `cuda:0` |
| **Second GPU** | `cuda:1` |
| **CPU-only (no GPU)** | `cpu` |
| **Multi-GPU (let REINVENT4 decide)** | `cuda:0` and remove `CUDA_VISIBLE_DEVICES` from the script manually |

```bash
# Linux — list available GPUs
nvidia-smi
python -c "import torch; print(torch.cuda.device_count(), 'GPUs available')"
```

---

## Two ways to get bundles into `configs/`

**Manual drop** — generate the bundle from the applet, then drop the folder into `configs/`.

**Watch mode** — keep `python pipeline/watch.py` running in a terminal. Every time you
generate a bundle (or split a .txt one) it auto-dispatches `pipeline/run.py`.

## VS Code workflow

The `.vscode/` folder ships with:

- **Tasks** (`Cmd+Shift+P → Tasks: Run Task`) — one per stage, plus full pipeline,
  plus a static-server task for the applet
- **Debug** configs (F5) — launches `pipeline/run.py` or any individual stage
  with `debugpy` attached so you can set breakpoints
- **Recommended extensions** — Python, Pylance, Black, Jupyter, Even Better TOML,
  YAML, Docker, Remote-SSH, GitLens
- **Settings** — formatters, file watchers excluded for big artifacts, schema
  hints for the YAML / TOML configs

When you open the repo, VS Code will offer to install the recommended extensions
and pick the conda interpreter automatically (if you ran `conda activate helens-kitchen`
before launching `code .`).

## How the pieces talk

```
┌──────────────────────────┐    bundle.json     ┌─────────────────────────┐
│  applet/helens-kitchen   │  ───────────────▶  │   configs/<id>/          │
│  (browser, no server)    │  (FS Access API    │   ├── bundle.json        │
│                          │   or .txt + split) │   ├── configs/*.toml     │
│                          │                    │   └── scripts/run.sh     │
└────────────▲─────────────┘                    └──────────┬──────────────┘
             │                                             │
             │  candidates.csv                             │  python pipeline/run.py <id>
             │  (drag into Candidates                      ▼
             │  phase to view scores)         ┌──────────────────────────┐
             │                                │   pipeline/run.py        │
             │                                │     standardize          │
             │                                │     deepchem_train       │
             │                                │     reinvent_tl          │
             │                                │   ┌─ reinvent_rl   ┐     │
             │                                │   │  dock          │ × N │
             │                                │   │  mmgbsa        │     │
             │                                │   │  retrain       │     │
             │                                │   └─ ifd  · fep ──┘     │
             │                                │     export               │
             │                                └──────────┬──────────────┘
             │                                           │
             └───────────────────────────────────────────┘
                              results/<id>/candidates.csv
```

## What's a stub vs. what's real

The pipeline stubs are intentionally thin — they implement orchestration,
config loading, progress reporting, and the right CLI invocations, but each
stage is one or two function calls away from a production implementation. Tune:

- `pipeline/stages/standardize.py` — adjust dedup / tautomer policy per series
- `pipeline/stages/deepchem_train.py` — choose featurizers, epoch counts,
  train/val split, ensemble sizes per endpoint
- `pipeline/stages/dock.py` — DockStream `dockstream` CLI is preferred; the
  raw-Glide fallback is for when DockStream isn't on the path
- `pipeline/stages/retrain.py` — add the new docked+scored mols back into
  `library.csv` before re-training (current stub just re-trains on the seed)
- `pipeline/utils/schrod.py` — already honors `$SCHRODINGER`; extend if you
  need `module load` / SLURM `srun` wrappers

## License & dependencies

This scaffold itself is permissively licensed — the things it orchestrates are not:

- **REINVENT4** — Apache 2.0 (`pip install reinvent4`)
- **DeepChem** — MIT
- **RDKit** — BSD-3
- **DockStream** — Apache 2.0
- **Schrödinger suite** (Glide / IFD / FEP+ / Prime MM-GBSA) — commercial license
  required; the pipeline assumes you have one and that `$SCHRODINGER` points at it

—

Generated by Helen's Kitchen scaffolder. Iterate on this README as the pipeline matures.
