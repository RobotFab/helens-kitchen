/* phases.jsx — one component per pipeline phase */

const { useState, useMemo, useRef } = React;

// ─────────── Small shared helpers ───────────

function HkField({ label, hint, children, span }) {
  return (
    <div className="field" style={span ? { gridColumn: `span ${span}` } : null}>
      <label>{label}</label>
      {children}
      {hint ? <div className="hint">{hint}</div> : null}
    </div>
  );
}

function HkChips({ value, options, onChange, multi, color }) {
  const isOn = (v) => multi ? (value || []).includes(v) : value === v;
  const toggle = (v) => {
    if (multi) {
      const set = new Set(value || []);
      set.has(v) ? set.delete(v) : set.add(v);
      onChange(Array.from(set));
    } else {
      onChange(v);
    }
  };
  return (
    <div className="chip-group">
      {options.map(opt => {
        const v = typeof opt === 'string' ? opt : opt.value;
        const label = typeof opt === 'string' ? opt : opt.label;
        return (
          <span
            key={v}
            className={`chip ${isOn(v) ? 'on ' + (color || '') : ''}`}
            onClick={() => toggle(v)}
          >{label}</span>
        );
      })}
    </div>
  );
}

function HkCard({ title, badge, children, head }) {
  return (
    <div className="card">
      <div className="card-head">
        <h2>{title}</h2>
        {head || (badge ? <span className="badge">{badge}</span> : null)}
      </div>
      {children}
    </div>
  );
}

function HkPhaseHead({ num, title, sub }) {
  return (
    <div className="phase-head">
      <div className="index">{num}</div>
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
    </div>
  );
}

// ─────────── 01 · Objective ───────────

function HkSetupPhase({ project, patch }) {
  const s = project.setup;
  const upd = (k, v) => patch({ setup: { ...s, [k]: v } });
  return (
    <div>
      <HkPhaseHead num="01" title="Define the discovery objective" sub="Before anything runs, nail down what you're hunting." />
      <HkCard title="Target & pocket">
        <div className="row cols-2">
          <HkField label="Protein target" hint="e.g. JAK2, KRAS G12C, BTK">
            <input className="input" value={s.target} onChange={e => upd('target', e.target.value)} placeholder="Target name" />
          </HkField>
          <HkField label="UniProt ID">
            <input className="input" value={s.uniprot} onChange={e => upd('uniprot', e.target.value)} placeholder="P12345" />
          </HkField>
          <HkField label="PDB code">
            <input className="input" value={s.pdb} onChange={e => upd('pdb', e.target.value)} placeholder="3OG7" />
          </HkField>
          <HkField label="Organism">
            <input className="input" value={s.organism} onChange={e => upd('organism', e.target.value)} />
          </HkField>
          <HkField label="Binding pocket" hint="Allosteric, orthosteric, cryptic, etc." span={2}>
            <input className="input" value={s.pocket} onChange={e => upd('pocket', e.target.value)} placeholder="Orthosteric ATP site" />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Discovery mode">
        <HkField label="What are you trying to do?">
          <HkChips
            value={s.mode}
            onChange={v => upd('mode', v)}
            options={[
              { value: 'de-novo',       label: 'De novo' },
              { value: 'scaffold-hop',  label: 'Scaffold hop' },
              { value: 'lead-opt',      label: 'Lead optimization' },
              { value: 'linker',        label: 'Linker design' },
              { value: 'mol2mol',       label: 'Mol2Mol' },
            ]}
            color="pink"
          />
        </HkField>
        <div style={{ height: 14 }} />
        <div className="row cols-2">
          <HkField label="IP novelty pressure">
            <HkChips
              value={s.ipNovelty}
              onChange={v => upd('ipNovelty', v)}
              options={['low', 'medium', 'high', 'aggressive']}
              color="cyan"
            />
          </HkField>
          <HkField label="Desired activity">
            <input className="input" value={s.activityRange} onChange={e => upd('activityRange', e.target.value)} placeholder="< 100 nM IC50" />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Notes for the medicinal chemist">
        <textarea className="textarea" value={s.notes} onChange={e => upd('notes', e.target.value)} placeholder="Known liabilities, selectivity asks, prior series, prior art to avoid..." />
      </HkCard>
    </div>
  );
}

// ─────────── 02 · Ligand Library ───────────

function HkLibraryPhase({ project, patch }) {
  const l = project.library;
  const upd = (k, v) => patch({ library: { ...l, [k]: v } });
  const updStd = (k, v) => upd('standardize', { ...l.standardize, [k]: v });

  const fileRef = useRef(null);
  const onFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean);
      upd('batchText', text);
      patch({ library: { ...l, batchText: text, fileName: f.name, fileCount: lines.length } });
    };
    reader.readAsText(f);
  };

  const batchCount = (l.batchText || '').split(/\r?\n/).filter(Boolean).length;

  return (
    <div>
      <HkPhaseHead num="02" title="Stage the ligand library" sub="Seeds, batches, known actives — anything that biases REINVENT toward useful chemistry." />
      <HkCard title="SMILES input" head={<span className="badge">{batchCount} mol</span>}>
        <div className="row cols-2">
          <HkField label="Single seed SMILES" hint="One molecule. Used as a scaffold anchor in mol2mol / linker modes.">
            <input className="input" value={l.seedSmiles} onChange={e => upd('seedSmiles', e.target.value)} placeholder="Cc1ccc(cc1)C(=O)Nc1ccc(cc1)C#N" />
          </HkField>
          <HkField label="Upload file" hint=".smi / .csv / .txt — one SMILES per line, optional activity column">
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <button className="btn btn-sm cyan" onClick={() => fileRef.current?.click()}>Choose file</button>
              <input ref={fileRef} type="file" style={{ display: 'none' }} accept=".smi,.csv,.txt" onChange={onFile} />
              <span className="mono small muted">{l.fileName || 'no file'}</span>
            </div>
          </HkField>
        </div>
        <div style={{ height: 14 }} />
        <HkField label="Batch paste" hint="One SMILES per line. Activity values (IC50/Ki/Kd) optional, tab- or comma-separated.">
          <textarea className="textarea" style={{ minHeight: 130 }} value={l.batchText} onChange={e => upd('batchText', e.target.value)}
            placeholder={'CC(C)Cc1ccc(cc1)C(C)C(=O)O\\tIC50=100\\nO=C(Nc1ccc(F)cc1)c1ccncc1\\tIC50=45\\n...'}
          />
        </HkField>
      </HkCard>

      <HkCard title="Standardization (RDKit)" badge="rdkit.Chem.MolStandardize">
        <div className="row cols-3">
          {[
            ['salts',             'Strip salts'],
            ['tautomers',         'Canonicalize tautomers'],
            ['stereo',            'Clean stereochemistry'],
            ['dedupe',            'Deduplicate'],
            ['neutralize',        'Neutralize charges'],
            ['normalizeIsotopes', 'Normalize isotopes'],
          ].map(([k, lbl]) => (
            <HkField key={k} label={lbl}>
              <span className={`chip ${l.standardize[k] ? 'on' : ''}`} onClick={() => updStd(k, !l.standardize[k])}>
                {l.standardize[k] ? '✓ on' : '○ off'}
              </span>
            </HkField>
          ))}
        </div>
      </HkCard>

      <HkCard title="Data sources">
        <HkChips
          value={l.sources}
          multi
          onChange={v => upd('sources', v)}
          options={['ChEMBL', 'BindingDB', 'PubChem BioAssay', 'Internal HTS', 'Patent literature', 'PDB ligands']}
          color="lime"
        />
      </HkCard>
    </div>
  );
}

// ─────────── 03 · Predictor Stack ───────────

function HkPredictorsPhase({ project, patch }) {
  const ps = project.predictors;
  const updOne = (i, k, v) => {
    const next = ps.slice();
    next[i] = { ...next[i], [k]: v };
    patch({ predictors: next });
  };
  return (
    <div>
      <HkPhaseHead num="03" title="DeepChem predictor stack" sub="Train ML scorers in parallel. They become the ‘soft' signals in the reward function." />
      {ps.map((p, i) => (
        <HkCard key={p.id} title={p.label} head={
          <div className="flex gap-2">
            <span className="badge">{p.id}</span>
            <span className={`chip ${p.enabled ? 'on lime' : ''}`} onClick={() => updOne(i, 'enabled', !p.enabled)}>{p.enabled ? '✓ enabled' : '○ disabled'}</span>
          </div>
        }>
          <div className="row cols-2">
            <HkField label="DeepChem model">
              <HkChips
                value={p.model}
                onChange={v => updOne(i, 'model', v)}
                options={['GraphConvModel', 'MPNNModel', 'AttentiveFPModel', 'GCNModel', 'MultitaskRegressor']}
                color="pink"
              />
            </HkField>
            <HkField label="Uncertainty estimation" hint="Drives the active-learning acquisition function downstream.">
              <HkChips
                value={p.uncertainty}
                onChange={v => updOne(i, 'uncertainty', v)}
                options={['ensemble', 'evidential', 'mc-dropout', 'bayesian']}
                color="cyan"
              />
            </HkField>
          </div>
        </HkCard>
      ))}
      <div className="placeholder">drop additional endpoints here — selectivity vs off-targets, PK rat oral bioavail, etc</div>
    </div>
  );
}

// ─────────── 04 · Receptor ───────────

function HkReceptorPhase({ project, patch }) {
  const r = project.receptor;
  const upd = (k, v) => patch({ receptor: { ...r, [k]: v } });
  return (
    <div>
      <HkPhaseHead num="04" title="Receptor preparation" sub="Schrödinger Protein Prep Wizard → Glide Receptor Grid Generation. Bring the grid back to the applet." />
      <HkCard title="Prepared receptor">
        <div className="row cols-2">
          <HkField label="PDB / Maestro file" hint="Prepped, protonated, minimized.">
            <input className="input" value={r.pdbFile} onChange={e => upd('pdbFile', e.target.value)} placeholder="receptor_prepped.mae.gz" />
          </HkField>
          <HkField label="Grid file name" hint="Becomes data/&lt;id&gt;/&lt;name&gt;.zip">
            <input className="input" value={r.gridName} onChange={e => upd('gridName', e.target.value)} />
          </HkField>
          <HkField label="Grid center (x, y, z)">
            <input className="input" value={r.gridCenter} onChange={e => upd('gridCenter', e.target.value)} />
          </HkField>
          <HkField label="Grid size">
            <input className="input" value={r.gridSize} onChange={e => upd('gridSize', e.target.value)} />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Constraints">
        <div className="row cols-2">
          <HkField label="H-bond / positional constraints" hint="One per line. e.g. HBOND:LIG:N1=ASP123:OD1">
            <textarea className="textarea" value={r.constraints} onChange={e => upd('constraints', e.target.value)} />
          </HkField>
          <HkField label="Metal coordination rules">
            <textarea className="textarea" value={r.metalRules} onChange={e => upd('metalRules', e.target.value)} placeholder="ZN:HIS,ASP,GLU,CYS within 2.5 Å" />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Prep notes">
        <textarea className="textarea" value={r.prepNotes} onChange={e => upd('prepNotes', e.target.value)} />
        <div style={{ height: 10 }} />
        <div className="placeholder">drop grid.zip from Glide Receptor Grid Generation into <span className="mono">data/{project.id}/{r.gridName}.zip</span></div>
      </HkCard>
    </div>
  );
}

// ─────────── 05 · DockStream ───────────

function HkDockingPhase({ project, patch }) {
  const d = project.docking;
  const upd = (k, v) => patch({ docking: { ...d, [k]: v } });
  return (
    <div>
      <HkPhaseHead num="05" title="DockStream → docking engine" sub="The bridge between REINVENT's RL loop and structure-based scoring." />
      <HkCard title="Docking engine">
        <div className="row cols-2">
          <HkField label="Backend">
            <HkChips value={d.engine} onChange={v => upd('engine', v)}
              options={['Glide', 'AutoDock Vina', 'rDock', 'OpenEye HYBRID']} color="pink" />
          </HkField>
          <HkField label="Precision / mode">
            <HkChips value={d.mode} onChange={v => upd('mode', v)}
              options={['SP', 'XP', 'HTVS']} color="cyan" />
          </HkField>
          <HkField label="Poses per ligand">
            <input className="input" type="number" min={1} max={20} value={d.poses} onChange={e => upd('poses', +e.target.value || 1)} />
          </HkField>
          <HkField label="Enrichment validation" hint="Dock known actives + decoys first; check ROC-AUC / EF1% / BEDROC before RL starts.">
            <span className={`chip ${d.enrichmentCheck ? 'on lime' : ''}`} onClick={() => upd('enrichmentCheck', !d.enrichmentCheck)}>
              {d.enrichmentCheck ? '✓ require enrichment ≥ baseline' : '○ skip'}
            </span>
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Refinement stages">
        <div className="row cols-2">
          <HkField label="MM-GBSA rescoring" hint="Medium-cost refinement on top-10k.">
            <span className={`chip ${d.mmgbsa ? 'on lime' : ''}`} onClick={() => upd('mmgbsa', !d.mmgbsa)}>{d.mmgbsa ? '✓ enabled' : '○ off'}</span>
          </HkField>
          <HkField label="Induced fit docking (IFD)" hint="Reserve for novel scaffolds / flexible pockets.">
            <span className={`chip ${d.ifd ? 'on pink' : ''}`} onClick={() => upd('ifd', !d.ifd)}>{d.ifd ? '✓ enabled' : '○ off'}</span>
          </HkField>
        </div>
      </HkCard>
    </div>
  );
}

// ─────────── 06 · REINVENT4 Generator ───────────

function HkGeneratorPhase({ project, patch }) {
  const g = project.generator;
  const upd = (k, v) => patch({ generator: { ...g, [k]: v } });
  const updCurr = (i, k, v) => {
    const next = g.curriculum.slice();
    next[i] = { ...next[i], [k]: v };
    upd('curriculum', next);
  };
  return (
    <div>
      <HkPhaseHead num="06" title="REINVENT4 generator" sub="Transfer learn → curriculum RL. Don't optimize all objectives at once." />
      <HkCard title="Generative mode">
        <HkChips value={g.mode} onChange={v => upd('mode', v)}
          options={[
            { value: 'RL', label: 'Reinforcement learning' },
            { value: 'TL', label: 'Transfer learning only' },
            { value: 'scaffold', label: 'Scaffold hopping' },
            { value: 'linker', label: 'Linker design' },
            { value: 'mol2mol', label: 'Mol2Mol' },
          ]}
          color="pink"
        />
      </HkCard>
      <HkCard title="Transfer learning">
        <div className="row cols-3">
          <HkField label="Prior model">
            <input className="input" value={g.tlSeed} onChange={e => upd('tlSeed', e.target.value)} />
          </HkField>
          <HkField label="Epochs">
            <input className="input" type="number" value={g.tlEpochs} onChange={e => upd('tlEpochs', +e.target.value)} />
          </HkField>
          <HkField label="Batch size">
            <input className="input" type="number" value={g.batchSize} onChange={e => upd('batchSize', +e.target.value)} />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Curriculum stages">
        {g.curriculum.map((c, i) => (
          <div key={c.id} className="card" style={{ background: i === 0 ? '#FFF8C7' : i === 1 ? '#FFE0EE' : '#D8FAFF', boxShadow: 'none', marginBottom: 12 }}>
            <div className="card-head">
              <h2>Stage {c.id} — {c.name}</h2>
              <span className="badge">{c.steps} steps</span>
            </div>
            <div className="row cols-2">
              <HkField label="Stage label">
                <input className="input" value={c.name} onChange={e => updCurr(i, 'name', e.target.value)} />
              </HkField>
              <HkField label="Steps">
                <input className="input" type="number" value={c.steps} onChange={e => updCurr(i, 'steps', +e.target.value)} />
              </HkField>
            </div>
            <div style={{ height: 10 }} />
            <HkField label="Active objectives in this stage">
              <HkChips
                value={c.objectives}
                multi
                onChange={v => updCurr(i, 'objectives', v)}
                options={['valid', 'qed', 'mw', 'docking', 'potency', 'selectivity', 'admet', 'novelty', 'sa', 'diversity']}
              />
            </HkField>
          </div>
        ))}
      </HkCard>
      <HkCard title="RL hyper-params" badge="REINVENT4">
        <div className="row cols-4">
          <HkField label="Sigma (DAP)"><input className="input" type="number" value={g.sigma} onChange={e => upd('sigma', +e.target.value)} /></HkField>
          <HkField label="Learning rate"><input className="input" type="number" step="0.00001" value={g.learningRate} onChange={e => upd('learningRate', +e.target.value)} /></HkField>
          <HkField label="Diversity filter">
            <select className="select" value={g.diversityFilter} onChange={e => upd('diversityFilter', e.target.value)}>
              <option>IdenticalMurckoScaffold</option>
              <option>ScaffoldSimilarity</option>
              <option>IdenticalTopologicalScaffold</option>
              <option>NoFilter</option>
            </select>
          </HkField>
          <HkField label="Memory bucket"><input className="input" type="number" value={g.memorySize} onChange={e => upd('memorySize', +e.target.value)} /></HkField>
        </div>
      </HkCard>
    </div>
  );
}

// ─────────── 07 · Reward ───────────

function HkRewardPhase({ project, patch }) {
  const r = project.reward;
  const upd = (k, v) => patch({ reward: { ...r, [k]: Math.max(0, +v || 0) } });
  const total = Object.values(r).reduce((a, b) => a + b, 0);
  const norm = hkAutoNormalize(r);

  const items = [
    { id: 'docking',   label: 'Docking score',     color: '#FFE94A', desc: 'Glide score, transformed to reward.' },
    { id: 'potency',   label: 'DeepChem potency',  color: '#FF4FA3', desc: 'Predicted pIC50 from QSAR stack.' },
    { id: 'admet',     label: 'ADMET aggregate',   color: '#C8FF4F', desc: 'Soft penalty sum from Phase 08.' },
    { id: 'qed',       label: 'QED',               color: '#4FE3FF', desc: 'Drug-likeness, 0..1.' },
    { id: 'sa',        label: 'SA score',          color: '#FF8A3D', desc: 'Synthetic accessibility, 1 easy → 10 hard.' },
    { id: 'novelty',   label: 'Novelty',           color: '#B79CED', desc: 'Tanimoto distance from known actives.' },
    { id: 'diversity', label: 'Diversity',         color: '#FFA8C7', desc: 'In-batch chemical diversity.' },
  ];
  return (
    <div>
      <HkPhaseHead num="07" title="Multi-objective reward" sub="Weights auto-normalize to 1.0. Don't let docking dominate — that's how you get hydrophobic blobs." />
      <HkCard title="Reward components" head={<span className="badge">Σ raw = {total}</span>}>
        {items.map(it => (
          <div key={it.id} style={{ marginBottom: 14 }}>
            <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
              <div className="flex gap-2" style={{ alignItems: 'baseline' }}>
                <span style={{ display: 'inline-block', width: 14, height: 14, background: it.color, border: '2px solid #0a0a0a' }} />
                <strong className="mono upper" style={{ fontSize: 12 }}>{it.label}</strong>
                <span className="mono small muted">{it.desc}</span>
              </div>
              <span className="mono small">raw {r[it.id]} · norm <strong>{norm[it.id] ?? 0}</strong></span>
            </div>
            <div className="flex gap-3" style={{ alignItems: 'center' }}>
              <input className="slider" type="range" min={0} max={100} value={r[it.id]} onChange={e => upd(it.id, e.target.value)} />
              <input className="input" style={{ width: 64 }} type="number" min={0} max={100} value={r[it.id]} onChange={e => upd(it.id, e.target.value)} />
            </div>
          </div>
        ))}
      </HkCard>
      <HkCard title="Normalized distribution" badge="Σ = 1.0">
        <div style={{ display: 'flex', height: 36, border: '3px solid #0a0a0a', overflow: 'hidden' }}>
          {items.map(it => norm[it.id] > 0 && (
            <div key={it.id} title={`${it.label}: ${norm[it.id]}`} style={{
              width: `${norm[it.id] * 100}%`,
              background: it.color,
              borderRight: '2px solid #0a0a0a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 10,
              fontWeight: 700,
            }}>{Math.round(norm[it.id] * 100)}%</div>
          ))}
        </div>
      </HkCard>
    </div>
  );
}

// ─────────── 08 · ADMET ───────────

function HkAdmetPhase({ project, patch }) {
  const a = project.admet;
  const upd = (i, k, v) => {
    const next = a.slice();
    next[i] = { ...next[i], [k]: v };
    patch({ admet: next });
  };
  return (
    <div>
      <HkPhaseHead num="08" title="ADMET gates" sub="Hard cuts kill molecules outright. Soft penalties feed the reward." />
      <HkCard title="Endpoints" badge={`${a.length} gates`}>
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: '24%' }}>Endpoint</th>
              <th>Hard min</th>
              <th>Hard max</th>
              <th>Soft min</th>
              <th>Soft max</th>
              <th>Weight</th>
            </tr>
          </thead>
          <tbody>
            {a.map((row, i) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.label}</strong>
                  <div className="small muted">{row.id}</div>
                </td>
                {['hardMin', 'hardMax', 'softMin', 'softMax', 'weight'].map(k => (
                  <td key={k}>
                    <input className="input" style={{ padding: '4px 6px' }} type="number" step="0.1"
                      value={row[k]} onChange={e => upd(i, k, +e.target.value)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </HkCard>
      <HkCard title="Behavior" badge="REINVENT4 transforms">
        <div className="mono small">
          • Outside <strong>[hard min, hard max]</strong> → molecule rejected before scoring.<br />
          • Inside <strong>[soft min, soft max]</strong> → reward contribution = weight × 1.0.<br />
          • Between hard and soft bands → smooth <strong>double_sigmoid</strong> transform.<br />
          • PAINS = 0/0 hard cut; any alert → discarded.
        </div>
      </HkCard>
    </div>
  );
}

// ─────────── 09 · Active learning ───────────

function HkLoopPhase({ project, patch }) {
  const l = project.loop;
  const upd = (k, v) => patch({ loop: { ...l, [k]: v } });
  return (
    <div>
      <HkPhaseHead num="09" title="Active learning loop" sub="Each iteration: generate → dock → MMGBSA subset → retrain predictors → restart RL." />
      <HkCard title="Loop parameters">
        <div className="row cols-3">
          <HkField label="Iterations">
            <input className="input" type="number" min={1} max={50} value={l.iterations} onChange={e => upd('iterations', +e.target.value)} />
          </HkField>
          <HkField label="Retrain every N iterations">
            <input className="input" type="number" min={1} value={l.retrainEvery} onChange={e => upd('retrainEvery', +e.target.value)} />
          </HkField>
          <HkField label="Batch size per iter">
            <input className="input" type="number" value={l.batchSize} onChange={e => upd('batchSize', +e.target.value)} />
          </HkField>
        </div>
      </HkCard>
      <HkCard title="Acquisition strategy">
        <div className="row cols-2">
          <HkField label="Uncertainty method">
            <HkChips value={l.uncertaintyMethod} onChange={v => upd('uncertaintyMethod', v)}
              options={['ensemble', 'evidential', 'mc-dropout', 'bayesian']} color="cyan" />
          </HkField>
          <HkField label="Acquisition function">
            <HkChips value={l.acquisition} onChange={v => upd('acquisition', v)}
              options={['UCB', 'EI', 'Thompson', 'Greedy', 'Random']} color="pink" />
          </HkField>
        </div>
        <div style={{ height: 12 }} />
        <HkField label={`Exploration weight (β = ${l.explorationWeight})`} hint="Higher → favor uncertain, novel chemistry. Lower → exploit known potent space.">
          <input className="slider" type="range" min={0} max={1} step={0.05}
            value={l.explorationWeight} onChange={e => upd('explorationWeight', +e.target.value)} />
        </HkField>
      </HkCard>
    </div>
  );
}

// ─────────── 10 · Funnel ───────────

function HkFunnelPhase({ project, patch }) {
  const f = project.funnel;
  const upd = (i, k, v) => {
    const next = f.slice();
    next[i] = { ...next[i], [k]: v };
    patch({ funnel: next });
  };
  const max = Math.max(...f.map(s => s.count));
  return (
    <div>
      <HkPhaseHead num="10" title="Escalation funnel" sub="Cheap volume → expensive precision. Do not FEP+ everything." />
      <HkCard title="Funnel thresholds" badge="10M → 5">
        <div className="funnel">
          {f.map((step, i) => (
            <div key={step.id} className="funnel-step">
              <div className="stage">{step.label}</div>
              <div className="funnel-bar" style={{ width: `${Math.max(8, (step.count / max) * 100)}%`, background: i === 0 ? '#FFE94A' : i === f.length - 1 ? '#FF4FA3' : '#C8FF4F' }}>
                <span className="lbl">{step.count.toLocaleString()}</span>
              </div>
              <div className="cost">{step.cost}</div>
            </div>
          ))}
        </div>
      </HkCard>
      <HkCard title="Edit thresholds">
        <table className="tbl">
          <thead><tr><th>Stage</th><th>Count</th><th>Cost note</th></tr></thead>
          <tbody>
            {f.map((s, i) => (
              <tr key={s.id}>
                <td><strong>{s.label}</strong></td>
                <td><input className="input" type="number" value={s.count} onChange={e => upd(i, 'count', +e.target.value)} /></td>
                <td><input className="input" value={s.cost} onChange={e => upd(i, 'cost', e.target.value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </HkCard>
    </div>
  );
}

// ─────────── 11 · Candidates ───────────

function HkOutputPhase({ project, patch }) {
  const o = project.output;
  const fileRef = useRef(null);

  const parseCsv = (text) => {
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length === 0) return [];
    const header = lines[0].split(/[,\t]/).map(s => s.trim().toLowerCase());
    return lines.slice(1).map(line => {
      const cells = line.split(/[,\t]/).map(s => s.trim());
      const row = {};
      header.forEach((h, i) => row[h] = cells[i]);
      return row;
    });
  };

  const onFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result || ''));
      patch({ output: { ...o, importedFile: f.name, candidates: rows } });
    };
    reader.readAsText(f);
  };

  const loadDemo = () => {
    const rows = [
      { smiles: 'COc1ccc(cc1)C(=O)Nc1ccc2[nH]ncc2c1', docking: '-10.4', potency: '8.21', qed: '0.74', sa: '2.9', herg: '4.2', novelty: '0.71' },
      { smiles: 'Cc1cc(Nc2nccc(n2)c2cccnc2)nc(N)n1',   docking: '-9.8',  potency: '7.95', qed: '0.69', sa: '3.1', herg: '4.0', novelty: '0.83' },
      { smiles: 'O=C(N1CCN(CC1)c1ncc(F)cn1)c1ccc(Cl)cc1', docking: '-9.5', potency: '7.71', qed: '0.66', sa: '2.7', herg: '4.6', novelty: '0.65' },
      { smiles: 'Cc1ccc2nc(Nc3ccccc3C#N)sc2c1',         docking: '-9.3',  potency: '7.42', qed: '0.71', sa: '2.5', herg: '3.9', novelty: '0.77' },
      { smiles: 'COc1cc2ncnc(Nc3ccc(N4CCOCC4)cc3)c2cc1OC', docking: '-9.1', potency: '7.55', qed: '0.58', sa: '3.4', herg: '4.4', novelty: '0.62' },
    ];
    patch({ output: { ...o, importedFile: 'demo_candidates.csv', candidates: rows } });
  };

  const rows = o.candidates || [];
  const cols = rows.length ? Object.keys(rows[0]) : [];

  return (
    <div>
      <HkPhaseHead num="11" title="Candidate shortlist" sub="Drop candidates.csv back in from the pipeline run." />
      <HkCard title="Import results"
        head={
          <div className="flex gap-2">
            <button className="btn btn-sm cyan" onClick={() => fileRef.current?.click()}>Import CSV</button>
            <button className="btn btn-sm" onClick={loadDemo}>Load demo</button>
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt" style={{ display: 'none' }} onChange={onFile} />
          </div>
        }>
        <div className="mono small muted">{o.importedFile ? `Loaded: ${o.importedFile} (${rows.length} rows)` : 'No file imported yet. Expected columns: smiles, docking, potency, qed, sa, herg, novelty, ...'}</div>
      </HkCard>
      {rows.length > 0 ? (
        <HkCard title="Candidates" badge={`${rows.length} mol`}>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead><tr>{cols.map(c => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {cols.map(c => <td key={c}>{c === 'smiles' ? <span className="mono small">{row[c]}</span> : row[c]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </HkCard>
      ) : (
        <div className="placeholder">candidates.csv from pipeline/run.py lands here · smiles · docking · potency · qed · sa · admet</div>
      )}
    </div>
  );
}

// ─────────── Routing ───────────

const HK_PHASE_VIEWS = {
  setup:      HkSetupPhase,
  library:    HkLibraryPhase,
  predictors: HkPredictorsPhase,
  receptor:   HkReceptorPhase,
  docking:    HkDockingPhase,
  generator:  HkGeneratorPhase,
  reward:     HkRewardPhase,
  admet:      HkAdmetPhase,
  loop:       HkLoopPhase,
  funnel:     HkFunnelPhase,
  output:     HkOutputPhase,
};

Object.assign(window, {
  HK_PHASE_VIEWS,
  HkField, HkChips, HkCard, HkPhaseHead,
});
