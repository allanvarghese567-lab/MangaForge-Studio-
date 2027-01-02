import type { Chapter, EditorNote, ChapterReview, VoiceProfile } from '../types';

const PANEL: { id: EditorNote['editorId']; name: string; role: string }[] = [
  { id: 'clarity', name: 'Clarity', role: 'Sense & readability' },
  { id: 'voice', name: 'Voice', role: 'Sounds like the author' },
  { id: 'structure', name: 'Structure', role: 'Arc & pacing' },
  { id: 'honesty', name: 'Honesty', role: 'Specificity & truth' },
  { id: 'polish', name: 'Polish', role: 'Prose craft' },
];

const AI_TELLS = [
  /\bas an ai\b/i,
  /\bin conclusion\b/i,
  /\bin today's (fast-paced|digital) world\b/i,
  /\blet's delve\b/i,
  /\btapestry of\b/i,
  /\bnavigating the (complexities|landscape)\b/i,
  /\bit is important to note\b/i,
  /\bin summary\b/i,
  /\bfurthermore\b/i,
  /\bmoreover\b/i,
];

function scoreClarity(text: string): { score: number; findings: string[] } {
  const findings: string[] = [];
  const words = text.trim().split(/\s+/).filter(Boolean);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  let score = 78;
  if (words.length < 80) {
    score -= 15;
    findings.push('Too short to carry a full chapter beat.');
  }
  if (sentences.some((s) => s.split(/\s+/).length > 40)) {
    score -= 10;
    findings.push('At least one sentence is overloaded — split for breath.');
  }
  if (!findings.length) findings.push('Readable length and sentence mix look workable.');
  return { score: clamp(score), findings };
}

function scoreVoice(text: string, voice: VoiceProfile): { score: number; findings: string[] } {
  const findings: string[] = [];
  let score = 72;
  const lower = text.toLowerCase();
  for (const re of AI_TELLS) {
    if (re.test(text)) {
      score -= 12;
      findings.push(`AI-pattern tell detected: ${re.source}`);
    }
  }
  if (voice.samples && voice.samples.length > 40) {
    const sampleWords = new Set(
      voice.samples.toLowerCase().split(/\W+/).filter((w) => w.length > 4)
    );
    const draftWords = lower.split(/\W+/).filter((w) => w.length > 4);
    const overlap = draftWords.filter((w) => sampleWords.has(w)).length;
    if (overlap < 3) {
      score -= 8;
      findings.push('Little lexical overlap with your voice samples — check rhythm and diction.');
    } else {
      findings.push('Some diction aligns with your voice samples.');
      score += 6;
    }
  }
  if (!findings.length) findings.push('No strong AI-slop markers in a quick pass.');
  return { score: clamp(score), findings };
}

function scoreStructure(text: string): { score: number; findings: string[] } {
  const findings: string[] = [];
  let score = 75;
  const paras = text.split(/\n\n+/).filter((p) => p.trim());
  if (paras.length < 3) {
    score -= 12;
    findings.push('Needs clearer paragraph turns (opening / middle / close).');
  }
  if (!/\n/.test(text)) {
    score -= 10;
    findings.push('Wall of text — break into scenes or beats.');
  }
  if (paras.length >= 3) findings.push('Has multiple beats to work with.');
  return { score: clamp(score), findings };
}

function scoreHonesty(text: string): { score: number; findings: string[] } {
  const findings: string[] = [];
  let score = 70;
  const hasConcrete =
    /\b(19\d{2}|20\d{2}|monday|january|street|said|asked|remember|when i)\b/i.test(text) ||
    /\d/.test(text);
  if (!hasConcrete) {
    score -= 15;
    findings.push('Low specificity — add a real time, place, name, or quoted moment.');
  } else {
    findings.push('Some concrete anchors present.');
    score += 8;
  }
  if (/\balways\b|\bnever\b|\beveryone\b/i.test(text)) {
    score -= 6;
    findings.push('Absolute language may overclaim — check honesty.');
  }
  return { score: clamp(score), findings };
}

function scorePolish(text: string): { score: number; findings: string[] } {
  const findings: string[] = [];
  let score = 76;
  const passive = (text.match(/\b(was|were|been|being)\s+\w+ed\b/gi) || []).length;
  if (passive > 6) {
    score -= 10;
    findings.push('Heavy passive voice — tighten verbs.');
  }
  const repeats = text.match(/\b(\w+)\s+\1\b/gi);
  if (repeats?.length) {
    score -= 5;
    findings.push('Repeated adjacent words found.');
  }
  if (!findings.length) findings.push('No major polish red flags in a heuristic pass.');
  return { score: clamp(score), findings };
}

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function verdictFromScore(score: number): EditorNote['verdict'] {
  if (score >= 75) return 'pass';
  if (score >= 55) return 'revise';
  return 'block';
}

/** Five-editor panel: pattern detection + quality gates. Nothing ships until the panel agrees. */
export function reviewChapter(chapter: Chapter, voice: VoiceProfile): ChapterReview {
  const text = chapter.draft || '';
  const runners: Record<
    EditorNote['editorId'],
    (t: string, v: VoiceProfile) => { score: number; findings: string[] }
  > = {
    clarity: (t) => scoreClarity(t),
    voice: (t, v) => scoreVoice(t, v),
    structure: (t) => scoreStructure(t),
    honesty: (t) => scoreHonesty(t),
    polish: (t) => scorePolish(t),
  };

  const notes: EditorNote[] = PANEL.map((p) => {
    const { score, findings } = runners[p.id](text, voice);
    const verdict = verdictFromScore(score);
    const suggestion =
      verdict === 'pass'
        ? 'Clear this gate.'
        : verdict === 'revise'
          ? 'Revise against findings, then re-run the panel.'
          : 'Blocked — fix root issues before another review.';
    return {
      editorId: p.id,
      name: p.name,
      role: p.role,
      verdict,
      score,
      findings,
      suggestion,
    };
  });

  const blocks = notes.filter((n) => n.verdict === 'block').length;
  const revises = notes.filter((n) => n.verdict === 'revise').length;
  const overall: ChapterReview['overall'] =
    blocks > 0 ? 'block' : revises > 1 ? 'revise' : revises === 1 ? 'revise' : 'pass';

  return {
    chapterId: chapter.id,
    notes,
    overall,
    reviewedAt: new Date().toISOString(),
  };
}
