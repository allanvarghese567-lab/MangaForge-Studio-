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

- **JSON** — full project (Paper.js JSON + brush raster data URL + meta)
- **SVG** — vector layer via Paper.js `exportSVG`
- **PNG** — composite of vector canvas + brush canvas
- **PDF** — same composite via jsPDF

## Architecture notes

1. **Paper.js** owns vector geometry (paths, Bézier, groups, hit-test, simplify).
2. **Canvas 2D** owns the raster brush layer so ink/pressure strokes stay separate from editable vectors.
3. **SVG** is the interchange and export format for vectors.
4. **PixiJS** is reserved for future GPU effects, timeline playback and high-performance frame preview — not required for the editor core.

Build the vector + brush engine first; connect AI generation later so the model returns structured editable geometry instead of flat bitmaps.

## Honest scope

This is a working hybrid drawing workspace prototype. It is not a finished SaaS: no backend, auth, cloud sync, live multiplayer, or AI provider wiring yet. PixiJS and advanced pressure tablet APIs remain next-phase work.
