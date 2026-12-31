import { useEffect, useRef, useCallback, useState } from 'react';
import paper from 'paper';
import type { ToolId, ProjectMeta } from '../types';
import {
  initPaper,
  getPaper,
  placeFaceGuide,
  placeEyeGuide,
  placeHairGuide,
  exportPaperSVG,
  exportPaperJSON,
  importPaperJSON,
  bindTool,
} from '../engine/paperSetup';

type Props = {
  meta: ProjectMeta;
  tool: ToolId;
  onMetaChange: (patch: Partial<ProjectMeta>) => void;
  onHistoryCapture: (label: string) => void;
  brushDataURL: string | null;
  onBrushChange: (dataURL: string | null) => void;
};

export function DrawingWorkspace({
  meta,
  tool,
  onMetaChange,
  onHistoryCapture,
  brushDataURL,
  onBrushChange,
}: Props) {
  const vectorCanvasRef = useRef<HTMLCanvasElement>(null);
  const brushCanvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const pathRef = useRef<paper.Path | null>(null);
  const brushDrawing = useRef(false);
  const lastBrush = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = vectorCanvasRef.current;
    if (!canvas) return;
    const ctx = initPaper(canvas, meta.width, meta.height);
    const bg = new paper.Path.Rectangle({
      point: [0, 0],
      size: [meta.width, meta.height],
      fillColor: new paper.Color('#0f1512'),
      strokeColor: new paper.Color('#2a3a30'),
      strokeWidth: 1,
      locked: true,
      name: 'artboard',
    });
    bg.sendToBack();
    setReady(true);
    return () => {
      ctx.project.clear();
    };
  }, []);

  useEffect(() => {
    const c = brushCanvasRef.current;
    if (!c || !brushDataURL) return;
    const img = new Image();
    img.onload = () => {
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = brushDataURL;
  }, [brushDataURL]);

  useEffect(() => {
    if (!ready) return;
    const p = getPaper();
    if (!p) return;

    let currentTool: paper.Tool | null = null;

    const finishPath = () => {
      if (pathRef.current) {
        pathRef.current.simplify(2.5);
        pathRef.current = null;
        onHistoryCapture(`Draw ${tool}`);
      }
    };

    if (tool === 'select' || tool === 'node' || tool === 'hand') {
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          if (tool === 'hand') return;
          const hit = p.project.hitTest(e.point, {
            segments: true,
            stroke: true,
            fill: true,
            tolerance: 8,
          });
          if (hit?.item && hit.item.name !== 'artboard') {
            p.project.deselectAll();
            hit.item.selected = true;
            if (tool === 'node' && hit.segment) hit.segment.selected = true;
          } else {
            p.project.deselectAll();
          }
        },
        onMouseDrag: (e) => {
          if (tool === 'hand') {
            p.view.translate(e.delta);
            return;
          }
          p.project.selectedItems.forEach((item) => {
            if (item.name === 'artboard') return;
            item.translate(e.delta);
          });
        },
        onMouseUp: () => {
          if (tool !== 'hand') onHistoryCapture('Move / select');
        },
      });
    } else if (tool === 'pen' || tool === 'pencil') {
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          p.vectorLayer.activate();
          pathRef.current = new paper.Path({
            strokeColor: new paper.Color('#91c69a'),
            strokeWidth: tool === 'pencil' ? 2.5 : 2,
            strokeCap: 'round',
            strokeJoin: 'round',
          });
          pathRef.current.add(e.point);
          pathRef.current.name = tool === 'pen' ? 'Pen path' : 'Pencil stroke';
        },
        onMouseDrag: (e) => {
          pathRef.current?.add(e.point);
        },
        onMouseUp: finishPath,
      });
    } else if (tool === 'line') {
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          p.vectorLayer.activate();
          pathRef.current = new paper.Path.Line({
            from: e.point,
            to: e.point,
            strokeColor: new paper.Color('#91c69a'),
            strokeWidth: 2,
          });
          pathRef.current.name = 'Line';
        },
        onMouseDrag: (e) => {
          if (pathRef.current && pathRef.current.segments.length >= 2) {
            pathRef.current.segments[1].point = e.point;
          }
        },
        onMouseUp: () => {
          pathRef.current = null;
          onHistoryCapture('Line');
        },
      });
    } else if (tool === 'rect') {
      let start: paper.Point | null = null;
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          p.vectorLayer.activate();
          start = e.point;
          pathRef.current = new paper.Path.Rectangle({
            from: e.point,
            to: e.point,
            strokeColor: new paper.Color('#91c69a'),
            strokeWidth: 2,
            fillColor: new paper.Color(0.57, 0.78, 0.6, 0.12),
          });
          pathRef.current.name = 'Rectangle';
        },
        onMouseDrag: (e) => {
          if (!start || !pathRef.current) return;
          pathRef.current.remove();
          pathRef.current = new paper.Path.Rectangle({
            from: start,
            to: e.point,
            strokeColor: new paper.Color('#91c69a'),
            strokeWidth: 2,
            fillColor: new paper.Color(0.57, 0.78, 0.6, 0.12),
          });
          pathRef.current.name = 'Rectangle';
        },
        onMouseUp: () => {
          pathRef.current = null;
          start = null;
          onHistoryCapture('Rectangle');
        },
      });
    } else if (tool === 'ellipse') {
      let start: paper.Point | null = null;
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          p.vectorLayer.activate();
          start = e.point;
          pathRef.current = new paper.Path.Ellipse({
            center: e.point,
            size: [1, 1],
            strokeColor: new paper.Color('#91c69a'),
            strokeWidth: 2,
            fillColor: new paper.Color(0.57, 0.78, 0.6, 0.12),
          });
          pathRef.current.name = 'Ellipse';
        },
        onMouseDrag: (e) => {
          if (!start || !pathRef.current) return;
          const rect = new paper.Rectangle(start, e.point);
          pathRef.current.remove();
          pathRef.current = new paper.Path.Ellipse(rect);
          pathRef.current.strokeColor = new paper.Color('#91c69a');
          pathRef.current.strokeWidth = 2;
          pathRef.current.fillColor = new paper.Color(0.57, 0.78, 0.6, 0.12);
          pathRef.current.name = 'Ellipse';
        },
        onMouseUp: () => {
          pathRef.current = null;
          start = null;
          onHistoryCapture('Ellipse');
        },
      });
    } else if (tool === 'face' || tool === 'eyes' || tool === 'hair') {
      currentTool = bindTool(tool, {
        onMouseDown: (e) => {
          if (tool === 'face') placeFaceGuide(e.point.x, e.point.y);
          if (tool === 'eyes') placeEyeGuide(e.point.x, e.point.y);
          if (tool === 'hair') placeHairGuide(e.point.x, e.point.y);
          onHistoryCapture(`${tool} guide`);
        },
      });
    }

    return () => {
      currentTool?.remove();
    };
  }, [tool, ready, onHistoryCapture]);

  const getBrushPos = (e: React.PointerEvent) => {
    const c = brushCanvasRef.current!;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width;
    const scaleY = c.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const onBrushDown = (e: React.PointerEvent) => {
    if (tool !== 'brush') return;
    brushDrawing.current = true;
    const pos = getBrushPos(e);
    lastBrush.current = pos;
    const ctx = brushCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(145, 198, 154, 0.85)';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const onBrushMove = (e: React.PointerEvent) => {
    if (!brushDrawing.current || tool !== 'brush') return;
    const pos = getBrushPos(e);
    const ctx = brushCanvasRef.current?.getContext('2d');
    if (!ctx || !lastBrush.current) return;
    const dx = pos.x - lastBrush.current.x;
    const dy = pos.y - lastBrush.current.y;
    const speed = Math.hypot(dx, dy);
    const width = Math.max(1.5, Math.min(14, 12 - speed * 0.15));
    ctx.lineWidth = width;
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    lastBrush.current = pos;
  };

  const onBrushUp = () => {
    if (!brushDrawing.current) return;
    brushDrawing.current = false;
    lastBrush.current = null;
    const c = brushCanvasRef.current;
    if (c) {
      onBrushChange(c.toDataURL('image/png'));
      onHistoryCapture('Brush stroke');
    }
  };

  const clearBrush = useCallback(() => {
    const c = brushCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    onBrushChange(null);
  }, [onBrushChange]);

  useEffect(() => {
    (window as any).__mfExportSVG = () => exportPaperSVG();
    (window as any).__mfExportJSON = () => exportPaperJSON();
    (window as any).__mfImportJSON = (j: object) => importPaperJSON(j);
    (window as any).__mfClearBrush = clearBrush;
    (window as any).__mfGetBrush = () => brushCanvasRef.current?.toDataURL('image/png') ?? null;
  }, [clearBrush]);

  return (
    <div className="workspace-canvas">
      <div className="canvas-stack" style={{ width: meta.width, height: meta.height }}>
        <canvas
          ref={vectorCanvasRef}
          width={meta.width}
          height={meta.height}
          className="vector-canvas"
        />
        <canvas
          ref={brushCanvasRef}
          width={meta.width}
          height={meta.height}
          className={`brush-canvas ${tool === 'brush' ? 'active' : ''}`}
          onPointerDown={onBrushDown}
          onPointerMove={onBrushMove}
          onPointerUp={onBrushUp}
          onPointerLeave={onBrushUp}
        />
      </div>
      <div className="canvas-hint">
        {tool === 'brush' && 'Canvas 2D brush — pressure simulated by stroke speed.'}
        {tool === 'pen' && 'Paper.js Bézier pen — drag to draw, auto-simplified on release.'}
        {tool === 'pencil' && 'Paper.js freehand path.'}
        {tool === 'select' && 'Click to select · Drag to move · Paper.js hit-testing.'}
        {(tool === 'face' || tool === 'eyes' || tool === 'hair') &&
          'Click to place anime construction guides (editable Paper.js paths).'}
        {(tool === 'rect' || tool === 'ellipse' || tool === 'line') && `Paper.js ${tool} tool`}
      </div>
    </div>
  );
}
