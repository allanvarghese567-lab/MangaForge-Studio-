# StoryForge Engine

A **story / book writing engine** built around four steps — not one-shot AI chapters.

Inspired by offline-in-document language models (weights in a file, no network) and by a strict editorial pipeline: the book lives in **your answers**, drafts are shaped from that material, and a **five-editor panel** blocks ship until quality gates pass.

## How it works

| Step | What happens |
|------|----------------|
| **01 Voice profile** | Topic, audience, tone, voice samples → profile before any prose |
| **02 Interview** | Targeted questions; you answer with real stories and expertise |
| **03 Draft** | Chapters assembled from **your interview text** + light editorial scaffolding |
| **04 Five editors** | Clarity · Voice · Structure · Honesty · Polish — pass / revise / block |

This engine does **not** pretend a finished novel falls out of a single prompt. It extracts what’s already in your head and shapes it.

## Five editors (review model)

Heuristic quality gates (no network required):

- **Clarity** — length, sentence load  
- **Voice** — AI-tell phrases, overlap with your samples  
- **Structure** — paragraph beats  
- **Honesty** — concrete detail vs vague absolutes  
- **Polish** — passive voice, accidental repeats  

Overall chapter status: `passed` | `in-review` | `blocked`.

## Run

```bash
npm install
npm run dev
```

Node 20+.

## Honest scope

- **Demo drafting** uses your interview answers as the body; it is not a remote LLM chapter writer (same philosophy as a tiny in-PDF model: local, inspectable process).
- Wire `draft.ts` / `editors.ts` to a live model later if you want denser prose or deeper critique — keep the same four-step contract.
- No backend, auth, or cloud sync in v0.1.

## Relation to “AI model in a PDF”

The attached PDF is a **self-contained 2-layer transformer** (TinyStories, offline JS). StoryForge is the **editorial engine** around a model: interview → draft → multi-editor review. You can later plug a local or remote generator into Step 03 while keeping Steps 01, 02, and 04 as the anti-slop frame.
