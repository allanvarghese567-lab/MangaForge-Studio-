export type ToolId =
  | 'select'
  | 'pen'
  | 'pencil'
  | 'brush'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'node'
  | 'face'
  | 'eyes'
  | 'hair'
  | 'hand';

export type Point = { x: number; y: number };

export type LayerInfo = {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  order: number;
};

export type Viewport = {
  zoom: number;
  panX: number;
  panY: number;
};

/** Serializable project — Paper.js items are converted to JSON/SVG on save */
export type ProjectMeta = {
  version: string;
  name: string;
  /** Artboard width in pixels (at the chosen DPI) */
  width: number;
  /** Artboard height in pixels (at the chosen DPI) */
  height: number;
  /**
   * Output / generation DPI. Minimum 300 for print-ready work.
   * Pixel size = physical inches × DPI when using print units.
   */
  dpi: number;
  layers: LayerInfo[];
  activeLayerId: string;
  tool: ToolId;
  viewport: Viewport;
  paperJSON?: object;
  brushLayerDataURL?: string | null;
};

export type HistoryEntry = {
  meta: ProjectMeta;
  paperJSON: object;
  brushDataURL: string | null;
  label: string;
};

/** Convert mm → pixels at a given DPI */
export function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / 25.4) * dpi);
}

/** Convert pixels → mm at a given DPI */
export function pxToMm(px: number, dpi: number): number {
  return (px / dpi) * 25.4;
}

export const MIN_DPI = 300;
export const DEFAULT_DPI = 300;
