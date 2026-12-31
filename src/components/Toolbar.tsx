import {
  MousePointer2, PenTool, Pencil, Paintbrush, Square, Circle, Minus, Hand,
  User, Eye, Scissors, Undo2, Redo2, ZoomIn, ZoomOut, Trash2, Download,
  Upload, FilePlus, FileImage, FileText,
} from 'lucide-react';
import type { ToolId } from '../types';

type Props = {
  tool: ToolId;
  onTool: (t: ToolId) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onExportJSON: () => void;
  onExportSVG: () => void;
  onExportPNG: () => void;
  onExportPDF: () => void;
  onImport: (file: File) => void;
  onNew: () => void;
  zoom: number;
  onZoom: (z: number) => void;
};

const tools: { id: ToolId; icon: React.ReactNode; label: string; group: string }[] = [
  { id: 'select', icon: <MousePointer2 size={16} />, label: 'Select', group: 'core' },
  { id: 'hand', icon: <Hand size={16} />, label: 'Pan', group: 'core' },
  { id: 'pen', icon: <PenTool size={16} />, label: 'Pen / Bézier (Paper.js)', group: 'draw' },
  { id: 'pencil', icon: <Pencil size={16} />, label: 'Pencil (Paper.js)', group: 'draw' },
  { id: 'brush', icon: <Paintbrush size={16} />, label: 'Brush (Canvas 2D)', group: 'draw' },
  { id: 'line', icon: <Minus size={16} />, label: 'Line', group: 'draw' },
  { id: 'rect', icon: <Square size={16} />, label: 'Rectangle', group: 'draw' },
  { id: 'ellipse', icon: <Circle size={16} />, label: 'Ellipse', group: 'draw' },
  { id: 'face', icon: <User size={16} />, label: 'Face guide', group: 'anime' },
  { id: 'eyes', icon: <Eye size={16} />, label: 'Eye guide', group: 'anime' },
  { id: 'hair', icon: <Scissors size={16} />, label: 'Hair guide', group: 'anime' },
];

export function Toolbar(props: Props) {
  const {
    tool, onTool, canUndo, canRedo, onUndo, onRedo, onDelete,
    onExportJSON, onExportSVG, onExportPNG, onExportPDF, onImport, onNew, zoom, onZoom,
  } = props;

  return (
    <div className="toolbar">
      <div className="tool-group">
        {tools.filter((t) => t.group === 'core').map((t) => (
          <button key={t.id} className={`tool-btn ${tool === t.id ? 'active' : ''}`} title={t.label} onClick={() => onTool(t.id)}>
            {t.icon}
          </button>
        ))}
      </div>
      <div className="tool-group">
        {tools.filter((t) => t.group === 'draw').map((t) => (
          <button key={t.id} className={`tool-btn ${tool === t.id ? 'active' : ''}`} title={t.label} onClick={() => onTool(t.id)}>
            {t.icon}
          </button>
        ))}
      </div>
      <div className="tool-group anime">
        <span className="group-label">Anime</span>
        {tools.filter((t) => t.group === 'anime').map((t) => (
          <button key={t.id} className={`tool-btn ${tool === t.id ? 'active' : ''}`} title={t.label} onClick={() => onTool(t.id)}>
            {t.icon}
          </button>
        ))}
      </div>
      <div className="tool-group">
        <button className="tool-btn" title="Undo" disabled={!canUndo} onClick={onUndo}><Undo2 size={16} /></button>
        <button className="tool-btn" title="Redo" disabled={!canRedo} onClick={onRedo}><Redo2 size={16} /></button>
        <button className="tool-btn danger" title="Delete selected" onClick={onDelete}><Trash2 size={16} /></button>
      </div>
      <div className="tool-group">
        <button className="tool-btn" title="Zoom out" onClick={() => onZoom(Math.max(0.25, zoom / 1.15))}><ZoomOut size={16} /></button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button className="tool-btn" title="Zoom in" onClick={() => onZoom(Math.min(3, zoom * 1.15))}><ZoomIn size={16} /></button>
      </div>
      <div className="tool-group right">
        <button className="tool-btn" title="New project" onClick={onNew}><FilePlus size={16} /></button>
        <label className="tool-btn" title="Import JSON">
          <Upload size={16} />
          <input type="file" accept=".json,application/json" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = '';
          }} />
        </label>
        <button className="tool-btn" title="Export JSON" onClick={onExportJSON}><Download size={16} /><span className="btn-text">JSON</span></button>
        <button className="tool-btn" title="Export SVG" onClick={onExportSVG}><Download size={16} /><span className="btn-text">SVG</span></button>
        <button className="tool-btn" title="Export PNG" onClick={onExportPNG}><FileImage size={16} /><span className="btn-text">PNG</span></button>
        <button className="tool-btn primary" title="Export PDF" onClick={onExportPDF}><FileText size={16} /><span className="btn-text">PDF</span></button>
      </div>
    </div>
  );
}
