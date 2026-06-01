/* preview.jsx — right rail: live config preview + bundle download */

const { useState: useStateP, useMemo: useMemoP } = React;

function HkPreview({ project, settings }) {
  const [tab, setTab] = useStateP('bundle');
  const files = useMemoP(() => hkEmitAllFiles(project, settings), [project, settings]);
  const byName = useMemoP(() => Object.fromEntries(files.map(f => [f.name, f.content])), [files]);

  const tabs = [
    { id: 'bundle',     label: 'bundle.json',    file: 'bundle.json' },
    { id: 'tl',         label: 'transfer.toml',  file: 'configs/transfer_learning.toml' },
    { id: 'rl',         label: 'rl.toml',        file: 'configs/rl.toml' },
    { id: 'dock',       label: 'dockstream',     file: 'configs/dockstream.yaml' },
    { id: 'dc',         label: 'deepchem',       file: 'configs/deepchem_train.py' },
    { id: 'sh',         label: 'run.sh',         file: 'scripts/run_pipeline.sh' },
    { id: 'rdme',       label: 'README',         file: 'README.md' },
  ];
  const active = tabs.find(t => t.id === tab) || tabs[0];

  // Download bundle as one .txt manifest (works without JSZip dependency)
  const downloadBundle = async () => {
    try {
      // Try the FS Access API first for a folder-style write
      if (window.showDirectoryPicker) {
        const dir = await window.showDirectoryPicker({ mode: 'readwrite' });
        const root = await dir.getDirectoryHandle(`${project.id}_bundle`, { create: true });
        for (const f of files) {
          const parts = f.name.split('/');
          let cur = root;
          for (let i = 0; i < parts.length - 1; i++) {
            cur = await cur.getDirectoryHandle(parts[i], { create: true });
          }
          const fh = await cur.getFileHandle(parts[parts.length - 1], { create: true });
          const w = await fh.createWritable();
          await w.write(f.content);
          await w.close();
        }
        alert(`✓ Wrote ${files.length} files to ${project.id}_bundle/`);
        return;
      }
    } catch (e) {
      // user cancelled or unsupported — fall through to txt bundle
      console.warn('FS API failed, falling back', e);
    }

    // Fallback: single concatenated .txt with file separators
    const sep = '\n\n# ════════════════════════════════════════════════════════════════════\n';
    const blob = new Blob([
      `# Helen's Kitchen bundle — ${project.name} (${project.id})\n# Generated ${new Date().toISOString()}\n# Split this on the ════ separators into individual files at the paths shown.\n`,
      ...files.map(f => `${sep}# FILE: ${f.name}\n# ════════════════════════════════════════════════════════════════════\n\n${f.content}`)
    ], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id}_bundle.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyActive = () => {
    navigator.clipboard.writeText(byName[active.file] || '');
  };

  // Quick "cost estimate" derived from funnel
  const totalCost = useMemoP(() => {
    const costPer = { gen: 0, valid: 0, dock: 0.01, mmgbsa: 0.05, ifd: 0.5, fep: 5, synth: 0 };
    let total = 0;
    for (const step of project.funnel) {
      total += (costPer[step.id] || 0) * step.count;
    }
    return total;
  }, [project.funnel]);

  return (
    <>
      <div className="rail-head">
        <h3>Live Bundle</h3>
        <span className="mono small">{project.id}</span>
      </div>
      <div className="preview-tabs">
        {tabs.map(t => (
          <button key={t.id} className={`preview-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="preview-body">
        <code>{byName[active.file] || '— missing —'}</code>
      </div>
      <div className="preview-footer">
        <button className="btn btn-sm primary" onClick={downloadBundle}>↓ Generate bundle</button>
        <button className="btn btn-sm ghost" onClick={copyActive}>Copy active file</button>
        <div style={{ flex: 1 }} />
        <span className="mono small" style={{ color: '#9aa0a6', alignSelf: 'center' }}>
          est. compute · ${totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </span>
      </div>
    </>
  );
}

window.HkPreview = HkPreview;
