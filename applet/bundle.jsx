/* bundle.jsx — project schema, defaults, and config emission */

const HK_SETTINGS_DEFAULTS = {
  schrodingerPath:  '/opt/schrodinger/suites/2025-1',
  licenseServer:    '27000@licsrv.example.com',
  reinventPriorDir: '~/reinvent4/priors',
  condaEnv:         'helens-kitchen',
  cudaDevice:       'cuda:0',
};

const HK_PHASES = [
  { id: 'setup',      num: '01', name: 'Objective',        sub: 'Target, pocket, mode' },
  { id: 'library',    num: '02', name: 'Ligand Library',   sub: 'SMILES + standardization' },
  { id: 'predictors', num: '03', name: 'DeepChem Stack',   sub: 'QSAR + ADMET predictors' },
  { id: 'receptor',   num: '04', name: 'Receptor',         sub: 'Grid + constraints' },
  { id: 'docking',    num: '05', name: 'DockStream',       sub: 'Glide / MM-GBSA / IFD' },
  { id: 'generator',  num: '06', name: 'REINVENT4',        sub: 'TL → RL → curriculum' },
  { id: 'reward',     num: '07', name: 'Reward',           sub: 'Multi-objective weights' },
  { id: 'admet',      num: '08', name: 'ADMET Gates',      sub: 'Hard cuts + soft penalties' },
  { id: 'loop',       num: '09', name: 'Active Learning',  sub: 'Iterate + retrain' },
  { id: 'funnel',     num: '10', name: 'Escalation',       sub: '10M → 5 candidates' },
  { id: 'output',     num: '11', name: 'Candidates',       sub: 'SMILES + scores' },
];

function hkBlankProject(name) {
  return {
    id: 'p_' + Math.random().toString(36).slice(2, 9),
    name: name || 'Untitled Project',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    activePhase: 'setup',

    setup: {
      target: '',
      uniprot: '',
      organism: 'Homo sapiens',
      pdb: '',
      pocket: '',
      mode: 'de-novo',
      ipNovelty: 'medium',
      activityRange: '< 100 nM',
      notes: '',
    },

    library: {
      seedSmiles: '',
      batchText: '',
      fileName: '',
      fileCount: 0,
      standardize: {
        salts: true,
        tautomers: true,
        stereo: true,
        dedupe: true,
        neutralize: true,
        normalizeIsotopes: false,
      },
      sources: ['ChEMBL'],
    },

    predictors: [
      { id: 'potency',     label: 'Binding affinity', model: 'GraphConvModel', enabled: true,  uncertainty: 'ensemble' },
      { id: 'multitask',   label: 'Multitask QSAR',   model: 'MPNNModel',      enabled: true,  uncertainty: 'evidential' },
      { id: 'tox',         label: 'Toxicity',         model: 'AttentiveFP',    enabled: true,  uncertainty: 'mc-dropout' },
      { id: 'solubility',  label: 'Solubility',       model: 'GCN',            enabled: true,  uncertainty: 'ensemble' },
      { id: 'admet',       label: 'ADMET stack',      model: 'MultitaskRegressor', enabled: true, uncertainty: 'evidential' },
    ],

    receptor: {
      pdbFile: '',
      gridName: 'target_grid',
      gridCenter: '0.0, 0.0, 0.0',
      gridSize: '20 Å',
      constraints: '',
      metalRules: '',
      prepNotes: 'Run Protein Prep Wizard externally; drop grid.zip here.',
    },

    docking: {
      engine: 'Glide',
      mode: 'SP',
      mmgbsa: true,
      ifd: false,
      poses: 4,
      enrichmentCheck: true,
    },

    generator: {
      mode: 'RL',
      tlSeed: 'reinvent.prior',
      tlEpochs: 20,
      rlSteps: 1000,
      batchSize: 128,
      sigma: 128,
      learningRate: 0.0001,
      curriculum: [
        { id: 'A', name: 'Validity & QED', steps: 200, objectives: ['valid', 'qed', 'mw'] },
        { id: 'B', name: 'Docking + Potency', steps: 400, objectives: ['docking', 'potency'] },
        { id: 'C', name: 'Selectivity + ADMET', steps: 400, objectives: ['selectivity', 'admet', 'novelty'] },
      ],
      diversityFilter: 'IdenticalMurckoScaffold',
      memorySize: 25,
    },

    reward: {
      docking:  35,
      potency:  20,
      novelty:  10,
      qed:      10,
      sa:       10,
      admet:    10,
      diversity: 5,
    },

    admet: [
      { id: 'mw',     label: 'Molecular weight (Da)', hardMin: 200, hardMax: 500, softMin: 250, softMax: 450, weight: 1 },
      { id: 'logp',   label: 'logP',                  hardMin: -1,  hardMax: 5,   softMin: 0,   softMax: 4,   weight: 1 },
      { id: 'tpsa',   label: 'TPSA (Å²)',             hardMin: 0,   hardMax: 140, softMin: 20,  softMax: 120, weight: 1 },
      { id: 'hbd',    label: 'H-bond donors',         hardMin: 0,   hardMax: 5,   softMin: 0,   softMax: 4,   weight: 1 },
      { id: 'hba',    label: 'H-bond acceptors',      hardMin: 0,   hardMax: 10,  softMin: 0,   softMax: 8,   weight: 1 },
      { id: 'qed',    label: 'QED',                   hardMin: 0.2, hardMax: 1.0, softMin: 0.5, softMax: 1.0, weight: 1.5 },
      { id: 'sa',     label: 'SA score',              hardMin: 1,   hardMax: 6,   softMin: 1,   softMax: 4,   weight: 1.5 },
      { id: 'herg',   label: 'hERG pIC50',            hardMin: 0,   hardMax: 5,   softMin: 0,   softMax: 4,   weight: 2 },
      { id: 'cyp3a4', label: 'CYP3A4 inhibition',     hardMin: 0,   hardMax: 0.5, softMin: 0,   softMax: 0.3, weight: 1 },
      { id: 'logs',   label: 'logS',                  hardMin: -6,  hardMax: 1,   softMin: -4,  softMax: 0,   weight: 1 },
      { id: 'bbb',    label: 'BBB penetration',       hardMin: 0,   hardMax: 1,   softMin: 0,   softMax: 1,   weight: 0.5 },
      { id: 'pains',  label: 'PAINS alerts',          hardMin: 0,   hardMax: 0,   softMin: 0,   softMax: 0,   weight: 3 },
    ],

    loop: {
      iterations: 5,
      retrainEvery: 1,
      uncertaintyMethod: 'evidential',
      acquisition: 'UCB',
      batchSize: 100,
      explorationWeight: 0.3,
    },

    funnel: [
      { id: 'gen',    label: 'Generated',      count: 10000000, cost: '~$0 CPU' },
      { id: 'valid',  label: 'Valid SMILES',   count: 100000,   cost: 'RDKit free' },
      { id: 'dock',   label: 'Glide SP',       count: 10000,    cost: '~$0.01 / mol' },
      { id: 'mmgbsa', label: 'MM-GBSA',        count: 1000,     cost: '~$0.05 / mol' },
      { id: 'ifd',    label: 'IFD',            count: 100,      cost: '~$0.50 / mol' },
      { id: 'fep',    label: 'FEP+',           count: 20,       cost: '~$5 / mol' },
      { id: 'synth',  label: 'Synthesis pick', count: 5,        cost: 'med-chem review' },
    ],

    output: {
      importedFile: '',
      candidates: [],
    },
  };
}

// ─────────── Helpers ───────────

function hkAutoNormalize(weights) {
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  if (sum === 0) return weights;
  const out = {};
  for (const k of Object.keys(weights)) {
    out[k] = +(weights[k] / sum).toFixed(3);
  }
  return out;
}

function hkPad(s, n) { return (s + ' '.repeat(n)).slice(0, n); }

// ─────────── Config emitters ───────────

function hkEmitBundleJson(p) {
  return JSON.stringify({
    project: p.name,
    id: p.id,
    schema: 'helens-kitchen/v1',
    generatedAt: new Date().toISOString(),
    setup: p.setup,
    library: p.library,
    predictors: p.predictors,
    receptor: p.receptor,
    docking: p.docking,
    generator: p.generator,
    reward: { raw: p.reward, normalized: hkAutoNormalize(p.reward) },
    admet: p.admet,
    loop: p.loop,
    funnel: p.funnel,
  }, null, 2);
}

function hkEmitTransferLearningToml(p, s = HK_SETTINGS_DEFAULTS) {
  return `# transfer_learning.toml — REINVENT4
# Project: ${p.name}
# Mode: ${p.generator.mode} (transfer-learning stage)

run_type = "transfer_learning"
device = "${s.cudaDevice}"
tb_logdir = "tb_logs/${p.id}_tl"
json_out_config = "configs/${p.id}/_tl_resolved.json"

[parameters]
num_epochs = ${p.generator.tlEpochs}
save_every_n_epochs = 5
batch_size = ${p.generator.batchSize}
sample_batch_size = 100
num_refs = 50
learning_rate = ${p.generator.learningRate}

input_model_file = "${s.reinventPriorDir}/${p.generator.tlSeed}.chkpt"
output_model_file = "models/${p.id}_tl.chkpt"

smiles_file = "data/${p.id}/actives.smi"
validation_smiles_file = "data/${p.id}/actives_val.smi"

standardize_smiles = ${p.library.standardize.tautomers ? 'true' : 'false'}
randomize_smiles = true
`;
}

function hkEmitRlToml(p, s = HK_SETTINGS_DEFAULTS) {
  const r = hkAutoNormalize(p.reward);
  const wDock    = r.docking ?? 0;
  const wPot     = r.potency ?? 0;
  const wNov     = r.novelty ?? 0;
  const wQed     = r.qed ?? 0;
  const wSa      = r.sa ?? 0;
  const wAdmet   = r.admet ?? 0;
  const wDiv     = r.diversity ?? 0;

  const admetComponents = p.admet
    .filter(a => a.id !== 'qed' && a.id !== 'sa' && a.id !== 'pains')
    .map(a => `
[[stage.scoring.component]]
  [stage.scoring.component.PhysChemDescriptor]
    [[stage.scoring.component.PhysChemDescriptor.endpoint]]
    name = "${a.label}"
    weight = ${a.weight}
    transform.type = "double_sigmoid"
    transform.low = ${a.softMin}
    transform.high = ${a.softMax}
    transform.coef_div = 100
    transform.coef_si = 20
    transform.coef_se = 20
    descriptor = "${a.id}"`).join('\n');

  return `# rl.toml — REINVENT4 reinforcement learning
# Project: ${p.name}
# Reward weights (auto-normalized to 1.0):
#   docking=${wDock}  potency=${wPot}  novelty=${wNov}
#   qed=${wQed}  sa=${wSa}  admet=${wAdmet}  diversity=${wDiv}

run_type = "staged_learning"
device = "${s.cudaDevice}"
tb_logdir = "tb_logs/${p.id}_rl"
json_out_config = "configs/${p.id}/_rl_resolved.json"

[parameters]
prior_file = "models/${p.id}_tl.chkpt"
agent_file = "models/${p.id}_tl.chkpt"
summary_csv_prefix = "results/${p.id}/rl"
use_checkpoint = false
purge_memories = false
batch_size = ${p.generator.batchSize}

[learning_strategy]
type = "dap"
sigma = ${p.generator.sigma}
rate = ${p.generator.learningRate}

[diversity_filter]
type = "${p.generator.diversityFilter}"
bucket_size = ${p.generator.memorySize}
minscore = 0.4
minsimilarity = 0.4

${p.generator.curriculum.map((c, i) => `# ─── Stage ${c.id}: ${c.name} ─── #
[[stage]]
max_score = 0.6
max_steps = ${c.steps}
chkpt_file = "models/${p.id}_rl_${c.id}.chkpt"

[stage.scoring]
type = "geometric_mean"

[[stage.scoring.component]]
  [stage.scoring.component.DockStream]
    [[stage.scoring.component.DockStream.endpoint]]
    name = "Glide ${p.docking.mode}"
    weight = ${wDock}
    transform.type = "reverse_sigmoid"
    transform.low = -12
    transform.high = -6
    transform.k = 0.25
    configuration_path = "configs/${p.id}/dockstream.yaml"
    docker_script_path = "scripts/dock.sh"

[[stage.scoring.component]]
  [stage.scoring.component.ExternalProcess]
    [[stage.scoring.component.ExternalProcess.endpoint]]
    name = "DeepChem potency"
    weight = ${wPot}
    transform.type = "sigmoid"
    transform.low = 4
    transform.high = 8
    transform.k = 0.5
    executable = "python"
    args = "scripts/predict_potency.py --model models/${p.id}_potency.h5"

[[stage.scoring.component]]
  [stage.scoring.component.QED]
    [[stage.scoring.component.QED.endpoint]]
    name = "QED"
    weight = ${wQed}

[[stage.scoring.component]]
  [stage.scoring.component.SAScore]
    [[stage.scoring.component.SAScore.endpoint]]
    name = "SA score"
    weight = ${wSa}
    transform.type = "reverse_sigmoid"
    transform.low = 2
    transform.high = 5
    transform.k = 0.5

[[stage.scoring.component]]
  [stage.scoring.component.TanimotoDistance]
    [[stage.scoring.component.TanimotoDistance.endpoint]]
    name = "Novelty vs known actives"
    weight = ${wNov}
    smiles_file = "data/${p.id}/actives.smi"
${admetComponents}
`).join('\n\n')}
`;
}

function hkEmitDockstreamYaml(p, s = HK_SETTINGS_DEFAULTS) {
  const schrodPrefix = s.schrodingerPath
    ? `export SCHRODINGER=${s.schrodingerPath}; export LICENSE_SERVER=${s.licenseServer}`
    : 'module load schrodinger || true';
  return `# dockstream.yaml — connects REINVENT4 → ${p.docking.engine}
# Project: ${p.name}

docking:
  header:
    environment:
      # Schrödinger: ${s.schrodingerPath || '$SCHRODINGER (from env)'}
      logging:
        logfile: results/${p.id}/dockstream.log

  ligand_preparation:
    embedding_pools:
      - pool_id: ligprep
        type: Ligprep
        parameters:
          prefix_execution: "${schrodPrefix}"
          parallelization:
            number_cores: 8
          use_epik: true
          force_field: OPLS_2005
        input:
          standardize_smiles: ${p.library.standardize.tautomers}
        output:
          conformer_path: data/${p.id}/conformers.sdf
          format: SDF

  docking_runs:
    - backend: Glide
      run_id: glide_${p.docking.mode.toLowerCase()}
      input_pools:
        - ligprep
      parameters:
        prefix_execution: "${schrodPrefix}"
        parallelization:
          number_cores: 16
        glide_flags:
          "-HOST": "localhost"
        glide_keywords:
          PRECISION: "${p.docking.mode}"
          POSE_OUTTYPE: "ligandlib_sd"
          POSES_PER_LIG: ${p.docking.poses}
          GRIDFILE: "data/${p.id}/${p.receptor.gridName}.zip"
          AMIDE_MODE: "trans"
${p.docking.mmgbsa ? `        post_processing:
          mmgbsa: true
          mmgbsa_keywords:
            JOBNAME: "${p.id}_mmgbsa"
            CSV_PROPS: "yes"\n` : ''}      output:
        poses:
          poses_path: results/${p.id}/glide_poses.sdf
        scores:
          scores_path: results/${p.id}/glide_scores.csv
`;
}

function hkEmitDeepchemTrain(p) {
  const lines = [
    '#!/usr/bin/env python',
    `# deepchem_train.py — predictor stack for ${p.name}`,
    '# Generated by Helen\'s Kitchen — do not hand-edit.',
    '',
    'import os, json, deepchem as dc',
    'from deepchem.models import GraphConvModel, MPNNModel, AttentiveFPModel, GCNModel, MultitaskRegressor',
    '',
    `PROJECT_ID = "${p.id}"`,
    'DATA_DIR = f"data/{PROJECT_ID}"',
    'MODEL_DIR = f"models/{PROJECT_ID}"',
    'os.makedirs(MODEL_DIR, exist_ok=True)',
    '',
    '# ─── Predictors enabled in the applet ───',
    'PREDICTORS = [',
    ...p.predictors.filter(x => x.enabled).map(x =>
      `    dict(id="${x.id}", label=${JSON.stringify(x.label)}, model="${x.model}", uncertainty="${x.uncertainty}"),`),
    ']',
    '',
    'def featurize(task):',
    '    if task["model"] in ("GraphConvModel",):',
    '        return dc.feat.ConvMolFeaturizer()',
    '    if task["model"] in ("MPNNModel", "AttentiveFPModel", "GCNModel"):',
    '        return dc.feat.MolGraphConvFeaturizer(use_edges=True)',
    '    return dc.feat.CircularFingerprint(size=2048)',
    '',
    'def build(task, n_tasks):',
    '    if task["model"] == "GraphConvModel":',
    '        return GraphConvModel(n_tasks=n_tasks, mode="regression")',
    '    if task["model"] == "MPNNModel":',
    '        return MPNNModel(n_tasks=n_tasks, mode="regression", uncertainty=True)',
    '    if task["model"] == "AttentiveFPModel":',
    '        return AttentiveFPModel(n_tasks=n_tasks, mode="regression")',
    '    if task["model"] == "GCNModel":',
    '        return GCNModel(n_tasks=n_tasks, mode="regression")',
    '    return MultitaskRegressor(n_tasks=n_tasks, n_features=2048)',
    '',
    'def main():',
    '    loader = dc.data.CSVLoader(',
    '        tasks=["activity"], feature_field="smiles",',
    '        featurizer=dc.feat.ConvMolFeaturizer(),',
    '    )',
    '    ds = loader.create_dataset(f"{DATA_DIR}/library.csv")',
    '    for task in PREDICTORS:',
    '        feat = featurize(task)',
    '        ds_t = loader.featurizer = feat',
    '        model = build(task, n_tasks=1)',
    '        model.fit(ds, nb_epoch=50)',
    '        model.save_checkpoint(model_dir=f"{MODEL_DIR}/{task[\'id\']}\")',
    '        print(f"trained {task[\'id\']} ({task[\'model\']})")',
    '',
    'if __name__ == "__main__":',
    '    main()',
    '',
  ];
  return lines.join('\n');
}

function hkEmitRunShell(p, s = HK_SETTINGS_DEFAULTS) {
  const cudaIdx = s.cudaDevice.replace(/^cuda:/, '');
  return `#!/usr/bin/env bash
# run_pipeline.sh — orchestrates the full Helen's Kitchen run
# Project: ${p.name}
# Usage:   bash scripts/run_pipeline.sh

set -euo pipefail
PROJECT_ID="${p.id}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# ── Environment ──────────────────────────────────────────────────────────────
export SCHRODINGER="${s.schrodingerPath}"
export SCHRODINGER_LICENSE="${s.licenseServer}"
export LICENSE_SERVER="${s.licenseServer}"
export REINVENT_PRIOR_DIR="${s.reinventPriorDir}"
export CUDA_VISIBLE_DEVICES="${cudaIdx}"
conda activate ${s.condaEnv} 2>/dev/null || source activate ${s.condaEnv} 2>/dev/null || true

echo "▶ Standardize ligand library"
python pipeline/stages/standardize.py "$PROJECT_ID"

echo "▶ Train DeepChem predictor stack"
python pipeline/stages/deepchem_train.py "$PROJECT_ID"

echo "▶ REINVENT4 transfer learning"
reinvent -l configs/$PROJECT_ID/transfer_learning.toml

for i in $(seq 1 ${p.loop.iterations}); do
  echo "▶ Active-learning iteration $i / ${p.loop.iterations}"
  reinvent -l configs/$PROJECT_ID/rl.toml
  python pipeline/stages/dock.py     "$PROJECT_ID" --iter "$i"
${p.docking.mmgbsa ? '  python pipeline/stages/mmgbsa.py   "$PROJECT_ID" --iter "$i"\n' : ''}  python pipeline/stages/retrain.py  "$PROJECT_ID" --iter "$i"
done

${p.docking.ifd ? 'echo "▶ Induced-fit docking on top chemotypes"\npython pipeline/stages/ifd.py "$PROJECT_ID"\n\n' : ''}echo "▶ FEP+ refinement on final shortlist"
python pipeline/stages/fep.py "$PROJECT_ID"

echo "▶ Export final candidates"
python pipeline/stages/export.py "$PROJECT_ID" --out results/$PROJECT_ID/candidates.csv

echo "✓ Done. Drop results/$PROJECT_ID/candidates.csv back into the applet."
`;
}

function hkEmitReadme(p) {
  return `# ${p.name}

Generated by **Helen's Kitchen** — a neobrutalist front-end that emits everything
the REINVENT4 / DeepChem / Schrödinger pipeline needs to find novel ligands.

## What's in the bundle

\`\`\`
${p.id}_bundle/
├── bundle.json                 canonical manifest (what the Python side reads)
├── configs/
│   ├── transfer_learning.toml  REINVENT4 transfer learning
│   ├── rl.toml                 REINVENT4 staged RL + reward
│   ├── dockstream.yaml         REINVENT4 → ${p.docking.engine} (${p.docking.mode})
│   └── deepchem_train.py       DeepChem predictor stack
├── scripts/
│   └── run_pipeline.sh         orchestrates the full run
└── README.md                   this file
\`\`\`

## VS Code project layout

\`\`\`
helens-kitchen/
├── applet/helens-kitchen.html  ← the front-end (open in browser, no server)
├── configs/${p.id}/            ← drop this bundle here
├── data/${p.id}/               ← library.csv, actives.smi, conformers.sdf
├── pipeline/
│   ├── run.py                  entrypoint — reads configs/<id>/bundle.json
│   └── stages/                 standardize, dock, mmgbsa, ifd, fep, retrain, export
├── results/${p.id}/            candidates.csv flows back to the applet
├── environment.yml             conda env (reinvent4, deepchem, rdkit, dockstream)
└── .vscode/
    ├── tasks.json              "Run pipeline" / per-stage tasks
    ├── launch.json             per-stage debug configs
    └── settings.json           interpreter, TOML schema, formatters
\`\`\`

## Quick start (cluster)

1. \`conda env create -f environment.yml && conda activate helens-kitchen\`
2. Set Schrödinger env: \`export SCHRODINGER=/opt/schrodinger/suites/\$(date +%Y-%m)\`
3. Drop \`${p.id}_bundle/\` into \`configs/${p.id}/\`
4. Stage your active set in \`data/${p.id}/library.csv\` (cols: \`smiles,activity\`)
5. Generate the receptor grid (Glide → Receptor Grid Generation) → \`data/${p.id}/${p.receptor.gridName}.zip\`
6. \`bash configs/${p.id}/scripts/run_pipeline.sh\`
7. When done, drag \`results/${p.id}/candidates.csv\` into the applet's **Candidates** phase

## Reward weights (normalized)

${(() => {
  const n = hkAutoNormalize(p.reward);
  return Object.entries(n).map(([k, v]) => `- **${k}** — ${v}`).join('\n');
})()}

## Funnel targets

${p.funnel.map(f => `- **${f.label}** → ${f.count.toLocaleString()} (${f.cost})`).join('\n')}

---
Schema: \`helens-kitchen/v1\` · generated ${new Date().toISOString()}
`;
}

function hkEmitAllFiles(p, s = HK_SETTINGS_DEFAULTS) {
  return [
    { name: 'bundle.json',                        content: hkEmitBundleJson(p) },
    { name: 'configs/transfer_learning.toml',     content: hkEmitTransferLearningToml(p, s) },
    { name: 'configs/rl.toml',                    content: hkEmitRlToml(p, s) },
    { name: 'configs/dockstream.yaml',            content: hkEmitDockstreamYaml(p, s) },
    { name: 'configs/deepchem_train.py',          content: hkEmitDeepchemTrain(p) },
    { name: 'scripts/run_pipeline.sh',            content: hkEmitRunShell(p, s) },
    { name: 'README.md',                          content: hkEmitReadme(p) },
  ];
}

Object.assign(window, {
  HK_PHASES,
  HK_SETTINGS_DEFAULTS,
  hkBlankProject,
  hkAutoNormalize,
  hkEmitBundleJson,
  hkEmitTransferLearningToml,
  hkEmitRlToml,
  hkEmitDockstreamYaml,
  hkEmitDeepchemTrain,
  hkEmitRunShell,
  hkEmitReadme,
  hkEmitAllFiles,
});
