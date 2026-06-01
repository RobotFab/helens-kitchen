/* app.jsx — root: project list, phase routing, persistence, tweaks */

const { useState: useStateA, useEffect: useEffectA, useMemo: useMemoA, useRef: useRefA } = React;

const HK_LS_KEY      = 'helens-kitchen.projects.v1';
const HK_LS_ACTIVE   = 'helens-kitchen.active.v1';
const HK_LS_SETTINGS = 'helens-kitchen.settings.v1';

function loadSettings() {
  try {
    const raw = localStorage.getItem(HK_LS_SETTINGS);
    if (raw) return { ...HK_SETTINGS_DEFAULTS, ...JSON.parse(raw) };
  } catch (e) {}
  return { ...HK_SETTINGS_DEFAULTS };
}

function saveSettings(s) {
  try { localStorage.setItem(HK_LS_SETTINGS, JSON.stringify(s)); } catch (e) {}
}

function loadProjects() {
  try {
    const raw = localStorage.getItem(HK_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (e) {}
  // Seed with a demo project so the app isn't empty on first load
  const seed = hkBlankProject('JAK2 kinase — allosteric');
  seed.setup.target = 'JAK2';
  seed.setup.uniprot = 'O60674';
  seed.setup.pdb = '3UGC';
  seed.setup.pocket = 'Pseudokinase JH2 allosteric';
  seed.setup.activityRange = '< 50 nM IC50';
  seed.setup.mode = 'scaffold-hop';
  seed.setup.ipNovelty = 'high';
  seed.setup.notes = 'Avoid pan-JAK toxicity. Prior series: ruxolitinib chemotype — escape it.';
  seed.library.seedSmiles = 'C[C@@H](Cc1ccc2[nH]ncc2c1)NC(=O)c1cnn(C)c1';
  seed.library.batchText = 'C[C@@H](Cc1ccc2[nH]ncc2c1)NC(=O)c1cnn(C)c1\\tIC50=45\nO=C(Nc1ccc2[nH]ncc2c1)c1cnccn1\\tIC50=120\nCOc1ccc(cc1)C(=O)Nc1ccc2[nH]ncc2c1\\tIC50=88';
  seed.library.fileName = 'jak2_chembl_known.smi';
  seed.library.fileCount = 312;
  return [seed];
}

function saveProjects(list) {
  try { localStorage.setItem(HK_LS_KEY, JSON.stringify(list)); } catch (e) {}
}

function HkNewProjectDialog({ onCreate, onCancel }) {
  const [name, setName] = useStateA('');
  return (
    <div className="dlg-bg" onClick={onCancel}>
      <div className="dlg" onClick={e => e.stopPropagation()}>
        <h2>New Project</h2>
        <HkField label="Project name" hint="e.g. ‘BTK covalent inhibitor — 2026 Q3'">
          <input className="input" autoFocus value={name} onChange={e => setName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && name.trim()) onCreate(name.trim()); }}
            placeholder="Untitled Project" />
        </HkField>
        <div className="actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary" disabled={!name.trim()} onClick={() => onCreate(name.trim())}>Create</button>
        </div>
      </div>
    </div>
  );
}

function HkSettingsDialog({ settings, onSave, onCancel }) {
  const [local, setLocal] = useStateA({ ...settings });
  const set = (k, v) => setLocal(prev => ({ ...prev, [k]: v }));
  return (
    <div className="dlg-bg" onClick={onCancel}>
      <div className="dlg" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
        <h2>Environment Settings</h2>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, margin: '0 0 20px', color: 'var(--ink-2)', lineHeight: 1.6 }}>
          Injected into every generated config file. Stored in browser localStorage — not part of the bundle itself.
        </p>
        <div className="col gap-3">
          <HkField label="Schrödinger install path" hint="Absolute path to your suite root, e.g. /opt/schrodinger/suites/2025-1">
            <input className="input" value={local.schrodingerPath}
              onChange={e => set('schrodingerPath', e.target.value)}
              placeholder="/opt/schrodinger/suites/2025-1" />
          </HkField>
          <HkField label="License server" hint="HOST:PORT or PORT@HOST format">
            <input className="input" value={local.licenseServer}
              onChange={e => set('licenseServer', e.target.value)}
              placeholder="27000@licsrv.example.com" />
          </HkField>
          <HkField label="REINVENT4 priors directory" hint="Folder containing .chkpt prior files">
            <input className="input" value={local.reinventPriorDir}
              onChange={e => set('reinventPriorDir', e.target.value)}
              placeholder="~/reinvent4/priors" />
          </HkField>
          <HkField label="Conda environment name" hint="The env to activate before running the pipeline">
            <input className="input" value={local.condaEnv}
              onChange={e => set('condaEnv', e.target.value)}
              placeholder="helens-kitchen" />
          </HkField>
          <HkField label="CUDA device" hint="cuda:0 for first GPU · cuda:1 for second · cpu for CPU-only">
            <input className="input" value={local.cudaDevice}
              onChange={e => set('cudaDevice', e.target.value)}
              placeholder="cuda:0" />
          </HkField>
        </div>
        <div className="actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary" onClick={() => onSave(local)}>Save &amp; apply</button>
        </div>
      </div>
    </div>
  );
}

function usePanelResize(initialLeft = 240, initialRight = 380) {
  const [leftW, setLeftW] = useStateA(initialLeft);
  const [rightW, setRightW] = useStateA(initialRight);
  const [dragging, setDragging] = useStateA(null);

  const startDrag = (which, e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = which === 'left' ? leftW : rightW;
    setDragging(which);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (ev) => {
      const delta = ev.clientX - startX;
      if (which === 'left') {
        setLeftW(Math.max(160, Math.min(520, startW + delta)));
      } else {
        setRightW(Math.max(200, Math.min(640, startW - delta)));
      }
    };
    const onUp = () => {
      setDragging(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  return { leftW, rightW, dragging, startDrag };
}

function HkApp() {
  const [projects, setProjects] = useStateA(() => loadProjects());
  const [activeId, setActiveId] = useStateA(() => {
    try {
      return localStorage.getItem(HK_LS_ACTIVE) || null;
    } catch (e) { return null; }
  });
  const [showNew, setShowNew] = useStateA(false);
  const [showSettings, setShowSettings] = useStateA(false);
  const [settings, setSettings] = useStateA(() => loadSettings());
  const { leftW, rightW, dragging, startDrag } = usePanelResize(240, 520);

  // Tweaks
  const [t, setTweak] = useTweaks(window.__TWEAK_DEFAULTS);

  // Resolve active project
  const project = useMemoA(() => {
    return projects.find(p => p.id === activeId) || projects[0];
  }, [projects, activeId]);

  useEffectA(() => {
    if (project && project.id !== activeId) {
      setActiveId(project.id);
    }
  }, [project, activeId]);

  useEffectA(() => { saveProjects(projects); }, [projects]);
  useEffectA(() => { if (activeId) { try { localStorage.setItem(HK_LS_ACTIVE, activeId); } catch (e) {} } }, [activeId]);

  // Apply tweak: accent color
  useEffectA(() => {
    document.documentElement.style.setProperty('--pink', t.accent);
  }, [t.accent]);
  // Apply tweak: density
  useEffectA(() => {
    const map = { compact: 12, regular: 14, comfy: 16 };
    document.body.style.fontSize = (map[t.density] || 14) + 'px';
  }, [t.density]);
  // Apply tweak: grid background
  useEffectA(() => {
    document.body.style.backgroundImage = t.showGrid
      ? `linear-gradient(var(--bg-2) 1px, transparent 1px), linear-gradient(90deg, var(--bg-2) 1px, transparent 1px)`
      : 'none';
  }, [t.showGrid]);

  const patch = (delta) => {
    setProjects(prev => prev.map(p => p.id === project.id
      ? { ...p, ...delta, updatedAt: Date.now() }
      : p));
  };

  const setActivePhase = (phaseId) => patch({ activePhase: phaseId });

  const createProject = (name) => {
    const np = hkBlankProject(name);
    setProjects(prev => [np, ...prev]);
    setActiveId(np.id);
    setShowNew(false);
  };

  const deleteProject = (id) => {
    if (!confirm('Delete this project? Cannot undo.')) return;
    setProjects(prev => prev.filter(p => p.id !== id));
    if (id === activeId) setActiveId(null);
  };

  const renameProject = (id) => {
    const name = prompt('Rename project', projects.find(p => p.id === id)?.name);
    if (name && name.trim()) {
      setProjects(prev => prev.map(p => p.id === id ? { ...p, name: name.trim(), updatedAt: Date.now() } : p));
    }
  };

  const gridStyle = { gridTemplateColumns: `${leftW}px 6px 1fr 6px ${rightW}px` };

  if (!project) {
    return (
      <div className="app" style={gridStyle}>
        <div className="topbar">
          <div className="brand"><span className="brand-mark" />Helen's Kitchen</div>
          <span className="crumb">— de novo molecule atelier</span>
          <div className="spacer" />
          <button className="btn btn-sm ghost" onClick={() => setShowSettings(true)}>⚙ Settings</button>
          <button className="btn primary" onClick={() => setShowNew(true)}>+ New Project</button>
        </div>
        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="placeholder" style={{ maxWidth: 360 }}>no projects · click + new project to start</div>
        </div>
        {showNew && <HkNewProjectDialog onCreate={createProject} onCancel={() => setShowNew(false)} />}
        {showSettings && (
          <HkSettingsDialog
            settings={settings}
            onSave={(s) => { setSettings(s); saveSettings(s); setShowSettings(false); }}
            onCancel={() => setShowSettings(false)}
          />
        )}
      </div>
    );
  }

  const PhaseView = HK_PHASE_VIEWS[project.activePhase] || HK_PHASE_VIEWS.setup;
  const currentPhase = HK_PHASES.find(p => p.id === project.activePhase) || HK_PHASES[0];

  return (
    <div className="app" style={gridStyle}>
      <div className="topbar">
        <div className="brand"><span className="brand-mark" />Helen's Kitchen</div>
        <span className="crumb">/ {project.name} / {currentPhase.num} {currentPhase.name}</span>
        <div className="spacer" />
        <div className="topbar-actions">
          <span className="mono small" style={{ color: '#a0a0a0' }}>updated {new Date(project.updatedAt).toLocaleTimeString()}</span>
          <button className="btn btn-sm ghost" onClick={() => renameProject(project.id)}>Rename</button>
          <button className="btn btn-sm ghost" onClick={() => setShowSettings(true)}>⚙ Settings</button>
          <button className="btn btn-sm primary" onClick={() => setShowNew(true)}>+ New project</button>
        </div>
      </div>

      {/* LEFT RAIL — Projects */}
      <div className="rail-left">
        <div className="rail-head">
          <h3>Projects · {projects.length}</h3>
          <button className="btn btn-sm" onClick={() => setShowNew(true)}>+</button>
        </div>
        <div className="proj-list">
          {projects.map(p => (
            <div
              key={p.id}
              className={`proj-item ${p.id === project.id ? 'active' : ''}`}
              onClick={() => setActiveId(p.id)}
              onDoubleClick={() => renameProject(p.id)}
            >
              <div className="name">{p.name}</div>
              <div className="meta">
                <span className="pill">{p.setup.mode}</span>
                <span>{p.setup.target || '—'}</span>
              </div>
              <div className="meta">
                <span>updated {new Date(p.updatedAt).toLocaleDateString()}</span>
              </div>
              <button
                className="btn btn-sm"
                style={{ position: 'absolute', top: 8, right: 8, padding: '2px 6px', fontSize: 10, opacity: 0.6 }}
                onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                title="Delete"
              >×</button>
            </div>
          ))}
        </div>
        {projects.length === 0 && <div className="proj-empty">no projects yet</div>}

        <div style={{ marginTop: 'auto', padding: 12, borderTop: '3px solid var(--ink)', background: 'var(--bg-2)' }}>
          <div className="mono small upper" style={{ marginBottom: 6 }}>VS Code handoff</div>
          <div className="mono small muted">
            Tomorrow: drop <span className="mono">{project.id}_bundle/</span> into <span className="mono">configs/{project.id}/</span> and run <span className="mono">bash scripts/run_pipeline.sh</span>.
          </div>
        </div>
      </div>

      {/* DIVIDER left */}
      <div
        className={`panel-divider${dragging === 'left' ? ' dragging' : ''}`}
        style={{ gridColumn: 2 }}
        onMouseDown={(e) => startDrag('left', e)}
        title="Drag to resize"
      />

      {/* MIDDLE — workbench */}
      <div className="work">
        <div className="phase-tabs">
          {HK_PHASES.map(ph => (
            <button
              key={ph.id}
              className={`phase-tab ${project.activePhase === ph.id ? 'active' : ''}`}
              onClick={() => setActivePhase(ph.id)}
              title={ph.sub}
            >
              <span className="num">{ph.num}</span>
              {ph.name}
            </button>
          ))}
        </div>
        <div className="work-body">
          <PhaseView project={project} patch={patch} />
        </div>
      </div>

      {/* DIVIDER right */}
      <div
        className={`panel-divider${dragging === 'right' ? ' dragging' : ''}`}
        style={{ gridColumn: 4 }}
        onMouseDown={(e) => startDrag('right', e)}
        title="Drag to resize"
      />

      {/* RIGHT RAIL — preview */}
      <div className="rail-right">
        <HkPreview project={project} settings={settings} />
      </div>

      {/* TWEAKS */}
      <TweaksPanel title="Tweaks">
        <TweakSection label="Theme" />
        <TweakColor label="Accent" value={t.accent}
          options={['#FF4FA3', '#FFE94A', '#4FE3FF', '#C8FF4F', '#FF8A3D', '#B79CED']}
          onChange={(v) => setTweak('accent', v)} />
        <TweakRadio label="Density" value={t.density}
          options={['compact', 'regular', 'comfy']}
          onChange={(v) => setTweak('density', v)} />
        <TweakToggle label="Grid background" value={t.showGrid}
          onChange={(v) => setTweak('showGrid', v)} />
        <TweakSection label="Project" />
        <TweakButton label="Reset active project" onClick={() => {
          if (!confirm('Reset all fields on this project to defaults?')) return;
          const fresh = hkBlankProject(project.name);
          setProjects(prev => prev.map(p => p.id === project.id ? { ...fresh, id: project.id, name: project.name } : p));
        }}>Reset</TweakButton>
        <TweakButton label="Clear all storage" onClick={() => {
          if (!confirm('Delete ALL projects and reload?')) return;
          localStorage.removeItem(HK_LS_KEY);
          localStorage.removeItem(HK_LS_ACTIVE);
          location.reload();
        }}>Wipe</TweakButton>
      </TweaksPanel>

      {showNew && <HkNewProjectDialog onCreate={createProject} onCancel={() => setShowNew(false)} />}

      {showSettings && (
        <HkSettingsDialog
          settings={settings}
          onSave={(s) => { setSettings(s); saveSettings(s); setShowSettings(false); }}
          onCancel={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<HkApp />);
