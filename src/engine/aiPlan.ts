/**
 * Structured drawing-instruction plan returned by AI.
 * Never a finished bitmap — only editable geometry instructions.
 */

export type PlanPartType = 'path' | 'group' | 'ellipse' | 'guide';

export type PlanPart = {
  name: string;
  type: PlanPartType;
  editable: boolean;
  /** Optional relative placement hints (0–1 of artboard) */
  cx?: number;
  cy?: number;
  scale?: number;
  /** Optional style hints */
  stroke?: string;
  fill?: string;
  children?: PlanPart[];
};

export type DrawingPlan = {
  character?: string;
  style?: string;
  prompt: string;
  parts: PlanPart[];
  /** Artboard targets for generate */
  width?: number;
  height?: number;
  dpi?: number;
};

/** System instruction for any LLM: return ONLY this JSON shape, no image. */
export const AI_PLAN_SYSTEM_PROMPT = `You are MangaForge geometry planner.
Given a drawing prompt, return ONLY valid JSON (no markdown) matching:
{
  "character": "string-id",
  "style": "anime|manga|...",
  "prompt": "echo of user prompt",
  "parts": [
    { "name": "face", "type": "path", "editable": true, "cx": 0.5, "cy": 0.42, "scale": 1 },
    { "name": "left-eye", "type": "path", "editable": true, "cx": 0.42, "cy": 0.4, "scale": 1 },
    { "name": "right-eye", "type": "path", "editable": true, "cx": 0.58, "cy": 0.4, "scale": 1 },
    { "name": "hair", "type": "group", "editable": true, "cx": 0.5, "cy": 0.35, "scale": 1 }
  ]
}
Rules:
- Never return images or base64.
- Every part must be independently editable.
- Prefer type path|group|ellipse.
- cx/cy are 0–1 relative to artboard center framing.
- Include face, eyes, hair for character prompts when relevant.`;

/**
 * Local demo planner — produces a structured plan without calling a remote model.
 * Replace `requestDrawingPlan` body with a real LLM call when API keys are available.
 */
export function buildDemoPlan(prompt: string, width: number, height: number, dpi: number): DrawingPlan {
  const lower = prompt.toLowerCase();
  const isCharacter =
    /boy|girl|man|woman|character|face|person|anime|manga|hero|kun|chan/.test(lower) ||
    lower.length > 0;

  const parts: PlanPart[] = [];

  if (isCharacter) {
    parts.push(
      { name: 'face', type: 'path', editable: true, cx: 0.5, cy: 0.45, scale: 1.1 },
      { name: 'left-eye', type: 'path', editable: true, cx: 0.42, cy: 0.42, scale: 1 },
      { name: 'right-eye', type: 'path', editable: true, cx: 0.58, cy: 0.42, scale: 1 },
      { name: 'nose', type: 'path', editable: true, cx: 0.5, cy: 0.48, scale: 1 },
      { name: 'mouth', type: 'path', editable: true, cx: 0.5, cy: 0.54, scale: 1 },
      { name: 'hair', type: 'group', editable: true, cx: 0.5, cy: 0.32, scale: 1.15 }
    );
    if (/black hair|dark hair/.test(lower)) {
      parts[parts.length - 1].stroke = '#2a2a2a';
      parts[parts.length - 1].fill = 'none';
    }
  } else {
    parts.push(
      { name: 'main-shape', type: 'path', editable: true, cx: 0.5, cy: 0.5, scale: 1 }
    );
  }

  return {
    character: isCharacter ? 'anime-character-01' : 'scene-01',
    style: /seinen|shonen|shojo|kodomo/.exec(lower)?.[0] ?? 'anime',
    prompt,
    parts,
    width,
    height,
    dpi,
  };
}

/**
 * Request a structured drawing plan.
 * Demo mode by default. Wire a real provider here later.
 */
export async function requestDrawingPlan(
  prompt: string,
  width: number,
  height: number,
  dpi: number
): Promise<DrawingPlan> {
  const trimmed = prompt.trim();
  if (!trimmed) {
    throw new Error('Enter a prompt to generate a structured plan.');
  }
  await new Promise((r) => setTimeout(r, 400));
  return buildDemoPlan(trimmed, width, height, dpi);
}

export function parsePlanJSON(raw: string): DrawingPlan {
  const data = JSON.parse(raw) as DrawingPlan;
  if (!data.parts || !Array.isArray(data.parts)) {
    throw new Error('Plan must include a parts array');
  }
  return data;
}
