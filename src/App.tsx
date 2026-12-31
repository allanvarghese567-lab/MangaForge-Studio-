import { useCallback, useRef, useState } from 'react';
import { Layers3 } from 'lucide-react';
import type { ProjectMeta, ToolId, HistoryEntry } from './types';
import { Toolbar } from './components/Toolbar';
import { DrawingWorkspace } from './components/DrawingWorkspace';
import { jsPDF } from 'jspdf';

const defaultMeta = (): ProjectMeta => ({
  version: '0.3.0',
  name: 'Untitled MangaForge Project',
  width: 1200,
  height: 900,
  layers: [{ id: 'layer_1', name: 'Artwork', visible: true, locked: false, opacity: 1, order: 0 }],
  activeLayerId: 'layer_1',
  tool: 'select',
  viewport: { zoom: 1, panX: 0, panY: 0 },
});

export default function App() {
  const [meta, setMeta] = useState<ProjectMeta>(defaultMeta);
  const [brushDataURL, setBrushDataURL] = useState<string | null>(null);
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

  const onDelete = () => {
    capture('Delete');
  };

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
    const payload = {
      ...meta,
      paperJSON,
      brushLayerDataURL: (window as any).__mfGetBrush?.() ?? brushDataURL,
    };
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
      if (blob) download(blob, 'mangaforge.png');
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
    const pdf = new jsPDF({
      orientation: meta.width >= meta.height ? 'landscape' : 'portrait',
      unit: 'px',
      format: [meta.width, meta.height],
    });
    pdf.addImage(img, 'PNG', 0, 0, meta.width, meta.height);
    pdf.save('mangaforge.pdf');
  };

  const onImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as ProjectMeta & { paperJSON?: object };
        setMeta({ ...defaultMeta(), ...data, paperJSON: undefined });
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
    (window as any).__mfClearBrush?.();
    try {
      (window as any).__mfImportJSON?.([['Layer', { name: 'vector', children: [] }]]);
    } catch {}
    history.current = [];
    future.current = [];
    bump((n) => n + 1);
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
              <li><b>UI</b> · React + TypeScript</li>
              <li><b>History</b> · Command snapshots</li>
              <li><b>Storage</b> · JSON + SVG</li>
              <li><b>Export</b> · SVG, PNG, PDF</li>
              <li className="muted"><b>GPU</b> · PixiJS (phase later)</li>
            </ul>
          </div>
          <div className="panel">
            <div className="panel-head"><strong>Tools</strong></div>
            <p className="hint">
              Pen / Pencil / Shapes use <b>Paper.js</b>. Brush uses a separate <b>Canvas 2D</b> layer for pressure-style strokes. Anime tools drop editable construction paths.
            </p>
          </div>
        </aside>

        <DrawingWorkspace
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
              <input
                value={meta.name}
                onChange={(e) => setMeta((m) => ({ ...m, name: e.target.value }))}
              />
            </label>
            <div className="meta-row">
              <span>{meta.width} × {meta.height}</span>
              <span>v{meta.version}</span>
            </div>
          </div>
          <div className="panel">
            <div className="panel-head"><strong>Honest status</strong></div>
            <p className="hint">
              Hybrid professional anime editor. Vector core is Paper.js on canvas (exports to SVG). Raster brush is pure Canvas 2D. PixiJS is reserved for future GPU effects and timeline playback.
            </p>
          </div>
        </aside>
      </main>

      <footer>
        <span>MANGAFORGE STUDIO · v0.3 HYBRID VECTOR EDITOR</span>
        <span>Paper.js geometry · Canvas 2D brush · SVG / PNG / PDF export</span>
      </footer>
    </div>
  );
}
