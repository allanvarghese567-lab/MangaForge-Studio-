# MangaForge Studio v0.3 — Hybrid Vector Editor

Browser-based **hybrid professional anime editor**: full vector tools plus dedicated anime construction guides.

## Technology stack (as specified)

| Component | Technology | Status |
|-----------|------------|--------|
| Vector rendering | **SVG** (via Paper.js export) | Implemented |
| Freehand brush | **Canvas 2D** overlay | Implemented |
| Geometry manipulation | **Paper.js** | Implemented |
| GPU effects | **PixiJS** | Deferred (later phase) |
| UI | **React + TypeScript** | Implemented |
| Undo/redo | **Command history** | Implemented |
| Project storage | **JSON + SVG** | Implemented |
| Export | **SVG, PNG, PDF** | Implemented |

## Artboard & DPI

- User-editable **width** and **height** in pixels (64–12000).
- **DPI** defaults to **300** and cannot go below **300** (print / generate minimum).
- Presets: **A4 @ 300**, **A3 @ 300**, **Manga page @ 300**.
- Print size is shown in mm: `px ÷ DPI × 25.4`.
- PNG / PDF / JSON exports use the current pixel size; JSON stores `dpi` for print workflows.
- PDF page size is set from physical mm derived from px + DPI.
- Changing size remounts the Paper.js + brush canvases to the new resolution.

Default artboard: **2480 × 3508 px @ 300 DPI** (approx. A4).

## Run

```bash
npm install
npm run dev
```

Requires Node.js 20+.

## Drawing tools

- **Select / Hand** — Paper.js hit-testing, move, pan
- **Pen / Pencil** — Paper.js paths with simplify
- **Brush** — Canvas 2D freehand with speed-based stroke width (pressure simulation)
- **Line, Rectangle, Ellipse** — Paper.js shape tools
- **Face / Eyes / Hair** — Anime construction guides as editable Paper.js paths

## Export

- **JSON** — full project (Paper.js JSON + brush raster + width/height/dpi meta)
- **SVG** — vector layer via Paper.js `exportSVG`
- **PNG** — composite at artboard pixel size (`…-{w}x{h}-{dpi}dpi.png`)
- **PDF** — same composite, page size in mm from DPI

## Architecture notes

1. **Paper.js** owns vector geometry (paths, Bézier, groups, hit-test, simplify).
2. **Canvas 2D** owns the raster brush layer so ink/pressure strokes stay separate from editable vectors.
3. **SVG** is the interchange and export format for vectors.
4. **PixiJS** is reserved for future GPU effects, timeline playback and high-performance frame preview.
5. **AI pipeline** (structured drawing instructions → editable geometry) is not wired yet; artboard size + ≥300 DPI is the target for future generate.

## Honest scope

Working hybrid drawing workspace prototype — not a finished SaaS. No backend, auth, cloud sync, or AI provider yet.
