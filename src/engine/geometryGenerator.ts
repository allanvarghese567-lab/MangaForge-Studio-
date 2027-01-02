/**
 * Geometry generator: structured DrawingPlan → real Paper.js paths.
 * Each part remains independently selectable and editable.
 */
import paper from 'paper';
import type { DrawingPlan, PlanPart } from './aiPlan';
import { getPaper, placeFaceGuide, placeEyeGuide, placeHairGuide } from './paperSetup';

function partPoint(part: PlanPart, width: number, height: number): { x: number; y: number; scale: number } {
  const cx = (part.cx ?? 0.5) * width;
  const cy = (part.cy ?? 0.5) * height;
  const scale = part.scale ?? 1;
  return { x: cx, y: cy, scale };
}

function styleItem(item: paper.Item, part: PlanPart) {
  if ('strokeColor' in item) {
    (item as paper.Path).strokeColor = new paper.Color(part.stroke ?? '#91c69a');
  }
  if ('strokeWidth' in item) {
    (item as paper.Path).strokeWidth = 1.75;
  }
  item.data = {
    ...(item.data || {}),
    planPart: part.name,
    editable: part.editable !== false,
    fromAI: true,
  };
  item.name = part.name;
  if (part.editable === false) {
    item.locked = true;
  }
}

export function generatePart(part: PlanPart, width: number, height: number): paper.Item[] {
  const p = getPaper();
  if (!p) return [];

  const { x, y, scale } = partPoint(part, width, height);
  const name = part.name.toLowerCase();
  const created: paper.Item[] = [];

  if (name.includes('face') || name === 'jaw') {
    const g = placeFaceGuide(x, y, scale);
    if (g) {
      styleItem(g, part);
      created.push(g);
    }
    return created;
  }

  if (name.includes('left-eye') || name === 'eye-left') {
    const g = placeEyeGuide(x, y, scale * 0.85);
    if (g) {
      styleItem(g, part);
      created.push(g);
    }
    return created;
  }

  if (name.includes('right-eye') || name === 'eye-right') {
    const g = placeEyeGuide(x, y, scale * 0.85);
    if (g) {
      styleItem(g, part);
      created.push(g);
    }
    return created;
  }

  if (name === 'eyes' || name === 'eye') {
    const left = placeEyeGuide(x - 28 * scale, y, scale * 0.85);
    const right = placeEyeGuide(x + 28 * scale, y, scale * 0.85);
    [left, right].forEach((g) => {
      if (g) {
        styleItem(g, part);
        created.push(g);
      }
    });
    return created;
  }

  if (name.includes('hair')) {
    const g = placeHairGuide(x, y, scale);
    if (g) {
      styleItem(g, part);
      created.push(g);
    }
    return created;
  }

  if (part.type === 'ellipse') {
    p.vectorLayer.activate();
    const ell = new paper.Path.Ellipse({
      center: [x, y],
      size: [40 * scale, 30 * scale],
      strokeColor: new paper.Color(part.stroke ?? '#91c69a'),
      strokeWidth: 1.75,
      fillColor: part.fill && part.fill !== 'none' ? new paper.Color(part.fill) : null,
    });
    styleItem(ell, part);
    created.push(ell);
    return created;
  }

  p.vectorLayer.activate();
  const path = new paper.Path.Ellipse({
    center: [x, y],
    size: [50 * scale, 60 * scale],
    strokeColor: new paper.Color(part.stroke ?? '#91c69a'),
    strokeWidth: 1.75,
  });
  path.smooth();
  styleItem(path, part);
  created.push(path);

  if (part.children?.length) {
    for (const child of part.children) {
      created.push(...generatePart(child, width, height));
    }
  }

  return created;
}

export function generateFromPlan(plan: DrawingPlan, width: number, height: number): {
  count: number;
  names: string[];
} {
  const p = getPaper();
  if (!p) return { count: 0, names: [] };

  const names: string[] = [];
  let count = 0;

  for (const part of plan.parts) {
    const items = generatePart(part, width, height);
    count += items.length;
    names.push(part.name);
  }

  return { count, names };
}
