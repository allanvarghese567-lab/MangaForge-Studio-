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
  width: number;
  height: number;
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
