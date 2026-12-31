import paper from 'paper';
import type { ToolId } from '../types';

export type PaperContext = {
  scope: paper.PaperScope;
  project: paper.Project;
  view: paper.View;
  vectorLayer: paper.Layer;
  guideLayer: paper.Layer;
};

let ctx: PaperContext | null = null;

export function initPaper(canvas: HTMLCanvasElement, width: number, height: number): PaperContext {
  const scope = new paper.PaperScope();
  scope.setup(canvas);
  scope.view.viewSize = new scope.Size(width, height);

  const vectorLayer = new scope.Layer();
  vectorLayer.name = 'vector';
  const guideLayer = new scope.Layer();
  guideLayer.name = 'guides';
  vectorLayer.activate();

  ctx = { scope, project: scope.project, view: scope.view, vectorLayer, guideLayer };
  return ctx;
}

export function getPaper(): PaperContext | null {
  return ctx;
}

export function clearPaper() {
  if (!ctx) return;
  ctx.vectorLayer.removeChildren();
  ctx.guideLayer.removeChildren();
  ctx.vectorLayer.activate();
}

export function placeFaceGuide(cx: number, cy: number, scale = 1) {
  if (!ctx) return;
  const { scope, guideLayer } = ctx;
  guideLayer.activate();
  const s = scale;
  const group = new scope.Group();
  group.name = 'Face guide';
  group.data = { guide: 'face', editable: true };

  const jaw = new scope.Path({
    segments: [
      [cx - 55 * s, cy - 20 * s],
      [cx, cy + 85 * s],
      [cx + 55 * s, cy - 20 * s],
      [cx, cy - 92 * s],
    ],
    closed: true,
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
    fillColor: null,
  });
  jaw.smooth({ type: 'continuous' });

  const leftEye = new scope.Path.Ellipse({
    center: [cx - 20 * s, cy - 18 * s],
    size: [28 * s, 16 * s],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
  });
  const rightEye = new scope.Path.Ellipse({
    center: [cx + 20 * s, cy - 18 * s],
    size: [28 * s, 16 * s],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
  });
  const nose = new scope.Path({
    segments: [[cx, cy - 5 * s], [cx - 4 * s, cy + 12 * s], [cx + 6 * s, cy + 12 * s]],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.25,
  });
  const mouth = new scope.Path({
    segments: [[cx - 14 * s, cy + 28 * s], [cx, cy + 36 * s], [cx + 14 * s, cy + 28 * s]],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.25,
  });
  mouth.smooth();

  group.addChildren([jaw, leftEye, rightEye, nose, mouth]);
  ctx.vectorLayer.activate();
  return group;
}

export function placeEyeGuide(cx: number, cy: number, scale = 1) {
  if (!ctx) return;
  const { scope, guideLayer } = ctx;
  guideLayer.activate();
  const s = scale;
  const group = new scope.Group();
  group.name = 'Eye guide';
  group.data = { guide: 'eyes' };

  const upper = new scope.Path({
    segments: [[cx - 28 * s, cy], [cx, cy - 16 * s], [cx + 28 * s, cy]],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
  });
  upper.smooth();
  const lower = new scope.Path({
    segments: [[cx - 28 * s, cy], [cx, cy + 10 * s], [cx + 28 * s, cy]],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
  });
  lower.smooth();
  const iris = new scope.Path.Ellipse({
    center: [cx, cy],
    size: [18 * s, 18 * s],
    strokeColor: new scope.Color('#6fa87a'),
    strokeWidth: 1.5,
  });
  group.addChildren([upper, lower, iris]);
  ctx.vectorLayer.activate();
  return group;
}

export function placeHairGuide(cx: number, cy: number, scale = 1) {
  if (!ctx) return;
  const { scope, guideLayer } = ctx;
  guideLayer.activate();
  const s = scale;
  const group = new scope.Group();
  group.name = 'Hair guide';
  group.data = { guide: 'hair' };

  const bangs = new scope.Path({
    segments: [
      [cx - 50 * s, cy - 30 * s],
      [cx - 10 * s, cy - 75 * s],
      [cx + 20 * s, cy - 40 * s],
      [cx + 52 * s, cy - 25 * s],
    ],
    strokeColor: new scope.Color('#8ab894'),
    strokeWidth: 1.75,
  });
  bangs.smooth();
  const sideL = new scope.Path({
    segments: [[cx - 55 * s, cy - 20 * s], [cx - 68 * s, cy + 40 * s], [cx - 48 * s, cy + 80 * s]],
    strokeColor: new scope.Color('#8ab894'),
    strokeWidth: 1.75,
  });
  sideL.smooth();
  const sideR = new scope.Path({
    segments: [[cx + 55 * s, cy - 20 * s], [cx + 68 * s, cy + 40 * s], [cx + 48 * s, cy + 80 * s]],
    strokeColor: new scope.Color('#8ab894'),
    strokeWidth: 1.75,
  });
  sideR.smooth();
  group.addChildren([bangs, sideL, sideR]);
  ctx.vectorLayer.activate();
  return group;
}

export function exportPaperSVG(): string {
  if (!ctx) return '';
  return ctx.project.exportSVG({ asString: true, bounds: 'content' }) as string;
}

export function exportPaperJSON(): object {
  if (!ctx) return {};
  return ctx.project.exportJSON({ asString: false }) as object;
}

export function importPaperJSON(json: object | string) {
  if (!ctx) return;
  ctx.project.clear();
  ctx.project.importJSON(typeof json === 'string' ? json : JSON.stringify(json));
  const layers = ctx.project.layers;
  ctx.vectorLayer = layers.find((l) => l.name === 'vector') || layers[0];
  ctx.guideLayer = layers.find((l) => l.name === 'guides') || new ctx.scope.Layer();
  ctx.guideLayer.name = 'guides';
}

export type ActiveToolHandlers = {
  onMouseDown?: (e: paper.ToolEvent) => void;
  onMouseDrag?: (e: paper.ToolEvent) => void;
  onMouseUp?: (e: paper.ToolEvent) => void;
};

export function bindTool(toolId: ToolId, handlers: ActiveToolHandlers) {
  if (!ctx) return null;
  const tool = new ctx.scope.Tool();
  if (handlers.onMouseDown) tool.onMouseDown = handlers.onMouseDown;
  if (handlers.onMouseDrag) tool.onMouseDrag = handlers.onMouseDrag;
  if (handlers.onMouseUp) tool.onMouseUp = handlers.onMouseUp;
  tool.activate();
  return tool;
}
