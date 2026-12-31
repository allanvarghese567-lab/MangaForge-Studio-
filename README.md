# MangaForge Studio — updated frontend starter

A browser-based React + TypeScript prototype for editable manga scene planning.

## Requirements
- Node.js 20 or newer
- npm

## Run
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. To make a production build:
```bash
npm run build
npm run preview
```

## Included
- Text prompt and style/layout controls.
- Six-panel storyboard with selectable, editable shot, composition, action and element descriptions.
- Structured scene-plan JSON preview and download.
- Eleven independent visual-principle controls: Parallax, Perspective, Arcs, Staging, Silhouette, Light, Cel Shading, Negative Space, Scale, The Spiral and Color Contrast.
- Enable/disable, manual slider values, lock/unlock, reset and AI-recommended demo values.
- Parallel-adjustment mode toggle and responsive dark interface.

## Honest implementation status
This is a functional **scene-planning UI prototype**, not a finished drawing engine or production SaaS. Storyboard artwork is a CSS schematic placeholder. The JSON describes editable scene elements but does not yet contain generated SVG paths. Remote LLM/local model providers, AI scene generation, vector path editing, pressure-sensitive brushes, layer compositing, animation timeline, backend APIs, authentication, persistence, storage, billing and deployment are not implemented. The AI-recommended button uses local demo values and does not call an AI model.

The intended product direction is geometry-first: AI should return validated structured plans and editable geometry, not a flattened bitmap as the source of truth.
