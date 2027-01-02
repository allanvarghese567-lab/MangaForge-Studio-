import { useCallback, useRef, useState } from 'react';
import { Layers3 } from 'lucide-react';
import type { ProjectMeta, ToolId, HistoryEntry } from './types';
import { MIN_DPI, DEFAULT_DPI, pxToMm } from './types';
import { Toolbar } from './components/Toolbar';
import { DrawingWorkspace } from './components/DrawingWorkspace';
import { jsPDF } from 'jspdf';
import { requestDrawingPlan, type DrawingPlan } from './engine/aiPlan';
import { generateFromPlan } from './engine/geometryGenerator';

const defaultMeta = (): ProjectMeta => ({
  version: '0.3.0',
  name: 'Untitled MangaForge Project',
  width: 2480,
  height: 3508,
  dpi: 300,
  layers: [{ id: 'layer_1', name: 'Artwork', visible: true, locked: false, opacity: 1, order: 0 }],
  activeLayerId: 'layer_1',
  tool: 'select',
  viewport: { zoom: 0.25, panX: 0, panY: 0 },
});

export default function App() {
  const [meta, setMeta] = useState<ProjectMeta>(defaultMeta);
  const [brushDataURL, setBrushDataURL] = useState<string | null>(null);
  const [promptText, setPromptText] = useState('Draw a Japanese anime boy with black hair.');
  const [planPreview, setPlanPreview] = useState<DrawingPlan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateStatus, setGenerateStatus] = useState<string | null>(null);
  const history = useRef<HistoryEntry[]>([]);
  const future = useRef<HistoryEntry[]>([]);
  const [, bump] = useState(0);

  const capture = useCallback((label: string) => {
    const paperJSON = (window as any).__mfExportJSON?.() ?? {};
    const brush = (window as any).__mfGetBrush?.() ?? brushDataURL;
    history.current.push({
      meta: structuredClone(meta),
      paperJSON,
      brushDataURL: brush,
      label,
    });
    if (history.current.length > 50) history.current.shift();
    future.current = [];
    bump((n) => n + 1);
  }, [meta, brushDataURL]);

  const undo = () => {
    const entry = history.current.pop();
    if (!entry) return;
    const currentPaper = (window as any).__mfExportJSON?.() ?? {};
    const currentBrush = (window as any).__mfGetBrush?.() ?? brushDataURL;
    future.current.push({
      meta: structuredClone(meta),
      paperJSON: currentPaper,
      brushDataURL: currentBrush,
      label: 'redo',
    });
    setMeta(entry.meta);
    setBrushDataURL(entry.brushDataURL);
    (window as any).__mfImportJSON?.(entry.paperJSON);
    bump((n) => n + 1);
  };

  const redo = () => {
    const entry = future.current.pop();
    if (!entry) return;
    const currentPaper = (window as any).__mfExportJSON?.() ?? {};
    const currentBrush = (window as any).__mfGetBrush?.() ?? brushDataURL;
    history.current.push({
      meta: structuredClone(meta),
      paperJSON: currentPaper,
      brushDataURL: currentBrush,
      label: 'undo',
    });
    setMeta(entry.meta);
    setBrushDataURL(entry.brushDataURL);
    (window as any).__mfImportJSON?.(entry.paperJSON);
    bump((n) => n + 1);
  };

  const setTool = (tool: ToolId) => setMeta((m) => ({ ...m, tool }));
  const onDelete = () => { capture('Delete'); };

  const download = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const paperJSON = (window as any).__mfExportJSON?.() ?? {};
    const payload = { ...meta, paperJSON, brushLayerDataURL: (window as any).__mfGetBrush?.() ?? brushDataURL };
    download(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'mangaforge-project.json');
  };

  const exportSVG = () => {
    const svg = (window as any).__mfExportSVG?.() ?? '';
    download(new Blob([svg], { type: 'image/svg+xml' }), 'mangaforge.svg');
  };

  const exportPNG = () => {
    const vector = document.querySelector('.vector-canvas') as HTMLCanvasElement | null;
    const brush = document.querySelector('.brush-canvas') as HTMLCanvasElement | null;
    if (!vector) return;
    const out = document.createElement('canvas');
    out.width = meta.width;
    out.height = meta.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = '#0f1512';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(vector, 0, 0);
    if (brush) ctx.drawImage(brush, 0, 0);
    out.toBlob((blob) => {
      if (blob) download(blob, `mangaforge-${meta.width}x${meta.height}-${meta.dpi}dpi.png`);
    }, 'image/png');
  };

  const exportPDF = () => {
    const vector = document.querySelector('.vector-canvas') as HTMLCanvasElement | null;
    const brush = document.querySelector('.brush-canvas') as HTMLCanvasElement | null;
    if (!vector) return;
    const out = document.createElement('canvas');
    out.width = meta.width;
    out.height = meta.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = '#0f1512';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(vector, 0, 0);
    if (brush) ctx.drawImage(brush, 0, 0);
    const img = out.toDataURL('image/png');
    const wMm = (meta.width / meta.dpi) * 25.4;
    const hMm = (meta.height / meta.dpi) * 25.4;
    const pdf = new jsPDF({
      orientation: meta.width >= meta.height ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [wMm, hMm],
    });
    pdf.addImage(img, 'PNG', 0, 0, wMm, hMm);
    pdf.save(`mangaforge-${meta.width}x${meta.height}-${meta.dpi}dpi.pdf`);
  };

  const onImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as ProjectMeta & { paperJSON?: object };
        const merged = { ...defaultMeta(), ...data, paperJSON: undefined };
        if (!merged.dpi || merged.dpi < MIN_DPI) merged.dpi = MIN_DPI;
        setMeta(merged);
        if (data.paperJSON) (window as any).__mfImportJSON?.(data.paperJSON);
        if (data.brushLayerDataURL) setBrushDataURL(data.brushLayerDataURL);
        capture('Import');
      } catch {
        alert('Invalid MangaForge project JSON');
      }
    };
    reader.readAsText(file);
  };

  const onNew = () => {
    setMeta(defaultMeta());
    setBrushDataURL(null);
    setPlanPreview(null);
    setGenerateStatus(null);
    (window as any).__mfClearBrush?.();
    try {
      (window as any).__mfImportJSON?.([['Layer', { name: 'vector', children: [] }]]);
    } catch {}
    history.current = [];
    future.current = [];
    bump((n) => n + 1);
  };

  const onGenerateStructure = async () => {
    setGenerating(true);
    setGenerateStatus(null);
    try {
      const plan = await requestDrawingPlan(promptText, meta.width, meta.height, meta.dpi);
      setPlanPreview(plan);
      const result = generateFromPlan(plan, meta.width, meta.height);
      capture('AI structure generate');
      setGenerateStatus(
        `Plan → geometry: ${result.count} editable item(s) · ${result.names.join(', ') || 'none'}`
      );
    } catch (err) {
      setGenerateStatus(err instanceof Error ? err.message : 'Generate failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Layers3 size={18} />
          <span>MangaForge Studio</span>
          <em>v0.3 · Hybrid Vector</em>
        </div>
        <div className="stack-badges">
          <span>SVG</span>
          <span>Paper.js</span>
          <span>Canvas 2D</span>
          <span>React</span>
          <span className="later">PixiJS later</span>
        </div>
      </header>

      <Toolbar
        tool={meta.tool}
        onTool={setTool}
        canUndo={history.current.length > 0}
        canRedo={future.current.length > 0}
        onUndo={undo}
        onRedo={redo}
        onDelete={onDelete}
        onExportJSON={exportJSON}
        onExportSVG={exportSVG}
        onExportPNG={exportPNG}
        onExportPDF={exportPDF}
        onImport={onImport}
        onNew={onNew}
        zoom={meta.viewport.zoom}
        onZoom={(z) => setMeta((m) => ({ ...m, viewport: { ...m.viewport, zoom: z } }))}
      />

      <main className="main">
        <aside className="side left">
          <div className="panel">
            <div className="panel-head"><strong>Stack</strong></div>
            <ul className="stack-list">
              <li><b>Vector</b> · SVG via Paper.js</li>
              <li><b>Geometry</b> · Paper.js paths, hit-test, simplify</li>
              <li><b>Freehand brush</b> · Canvas 2D overlay</li>
              <li><b>AI plan</b> · structured parts → editable paths</li>
              <li><b>UI</b> · React + TypeScript</li>
              <li><b>History</b> · Command snapshots</li>
              <li><b>Export</b> · SVG, PNG, PDF @ ≥300 DPI</li>
              <li className="muted"><b>GPU</b> · PixiJS (phase later)</li>
            </ul>
          </div>
          <div className="panel">
            <div className="panel-head"><strong>Tools</strong></div>
            <p className="hint">
              Pen / Pencil / Shapes use Paper.js. Brush uses Canvas 2D. Anime tools place editable guides. Artboard is user-sized at ≥300 DPI.
            </p>
          </div>
          <div className="panel">
            <div className="panel-head"><strong>AI structure</strong></div>
            <p className="hint">
              Prompt → structured plan (parts, types, editable) → Paper.js geometry. No finished bitmap.
            </p>
            <label className="field">
              Prompt
              <textarea
                className="prompt-area"
                rows={3}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Draw a Japanese anime boy with black hair."
              />
            </label>
            <button
              type="button"
              className="generate-btn"
              disabled={generating}
              onClick={onGenerateStructure}
            >
              {generating ? 'Generating plan…' : 'Generate structure'}
            </button>
            {generateStatus && <p className="generate-status">{generateStatus}</p>}
            {planPreview && (
              <pre className="plan-json">{JSON.stringify(planPreview, null, 2)}</pre>
            )}
          </div>
        </aside>

        <DrawingWorkspace
          key={`${meta.width}x${meta.height}x${meta.dpi}`}
          meta={meta}
          tool={meta.tool}
          onMetaChange={(patch) => setMeta((m) => ({ ...m, ...patch }))}
          onHistoryCapture={capture}
          brushDataURL={brushDataURL}
          onBrushChange={setBrushDataURL}
        />

        <aside className="side right">
          <div className="panel">
            <div className="panel-head"><strong>Project</strong></div>
            <label className="field">
              Name
              <input value={meta.name} onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value }))} />
            </label>
            <div className="dims-grid">
              <label className="field">
                Width (px)
                <input type="number" min={64} max={12000} value={meta.width}
                  onChange={(e) => setMeta((m) => ({ ...m, width: Math.max(64, Math.min(12000, Number(e.target.value) || 64)) }))} />
              </label>
              <label className="field">
                Height (px)
                <input type="number" min={64} max={12000} value={meta.height}
                  onChange={(e) => setMeta((m) => ({ ...m, height: Math.max(64, Math.min(12000, Number(e.target.value) || 64)) }))} />
              </label>
            </div>
            <label className="field">
              DPI <span className="field-hint">min {MIN_DPI} for generate / print</span>
              <input type="number" min={MIN_DPI} max={600} step={1} value={meta.dpi}
                onChange={(e) => setMeta((m) => ({ ...m, dpi: Math.max(MIN_DPI, Math.min(600, Number(e.target.value) || MIN_DPI)) }))} />
            </label>
            <div className="presets">
              <button type="button" className="preset-btn" onClick={() => setMeta((m) => ({ ...m, width: 2480, height: 3508, dpi: 300 }))}>A4 @ 300</button>
              <button type="button" className="preset-btn" onClick={() => setMeta((m) => ({ ...m, width: 3508, height: 4961, dpi: 300 }))}>A3 @ 300</button>
              <button type="button" className="preset-btn" onClick={() => setMeta((m) => ({ ...m, width: 1800, height: 2700, dpi: 300 }))}>Manga page</button>
            </div>
            <div className="meta-row">
              <span>{meta.width} × {meta.height}px · {meta.dpi} DPI</span>
              <span>~{pxToMm(meta.width, meta.dpi).toFixed(0)}×{pxToMm(meta.height, meta.dpi).toFixed(0)} mm</span>
            </div>
            <div className="meta-row">
              <span>v{meta.version}</span>
              <span className="dpi-badge">Generate ≥ {MIN_DPI} DPI</span>
            </div>
          </div>
          <div className="panel">
            <div className="panel-head"><strong>Honest status</strong></div>
            <p className="hint">
              Structured AI plan uses a local demo planner today. Swap requestDrawingPlan for a real LLM that returns the same JSON. Geometry generator already maps parts → editable Paper.js paths.
            </p>
          </div>
        </aside>
      </main>

      <footer>
        <span>MANGAFORGE STUDIO · v0.3 HYBRID VECTOR EDITOR</span>
        <span>{meta.width}×{meta.height}px @ {meta.dpi} DPI · plan → geometry</span>
      </footer>
    </div>
  );
}
