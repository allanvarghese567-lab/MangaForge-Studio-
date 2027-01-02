import type { VoiceProfile, InterviewQA, Chapter } from '../types';

function uid() {
  return `ch_${Math.random().toString(36).slice(2, 9)}`;
}

function pickAnswers(interview: InterviewQA[], minLen = 20): string[] {
  return interview
    .map((q) => q.answer.trim())
    .filter((a) => a.length >= minLen);
}

/**
 * Draft chapters from the author's own interview answers — not generic AI slop.
 * Uses their words as raw material; structure is editorial scaffolding.
 */
export function draftChapters(voice: VoiceProfile, interview: InterviewQA[]): Chapter[] {
  const answers = pickAnswers(interview);
  const topic = voice.topic.trim() || 'the subject';
  const tone = voice.tone.trim() || 'clear';
  const sampleHint = voice.samples.trim().slice(0, 280);

  const blocks = answers.length
    ? answers
    : [
        `[No interview answers yet. Complete Step 02 so drafts can use your real stories.]`,
      ];

  const chapterSpecs: { title: string; use: string[] }[] = [
    {
      title: 'Chapter 1 — The opening stake',
      use: blocks.slice(0, 2),
    },
    {
      title: 'Chapter 2 — What most people miss',
      use: blocks.slice(1, 3).length ? blocks.slice(1, 3) : blocks.slice(0, 1),
    },
    {
      title: 'Chapter 3 — A story only you can tell',
      use: blocks.slice(2, 4).length ? blocks.slice(2, 4) : blocks.slice(0, 1),
    },
    {
      title: 'Chapter 4 — The hard line',
      use: blocks.slice(3, 5).length ? blocks.slice(3, 5) : blocks.slice(0, 1),
    },
    {
      title: 'Chapter 5 — What changes for the reader',
      use: blocks.slice(4, 6).length ? blocks.slice(4, 6) : blocks.slice(0, 1),
    },
  ];

  return chapterSpecs.map((spec) => {
    const material = spec.use.join('\n\n');
    const outline = `For ${voice.audience || 'the reader'} · tone: ${tone} · grounded in interview material.`;
    const draft = [
      spec.title.toUpperCase(),
      '',
      `Topic frame: ${topic}.`,
      sampleHint ? `Voice cue from your sample: “${sampleHint}${voice.samples.length > 280 ? '…' : ''}”` : '',
      '',
      '— From your interview —',
      '',
      material,
      '',
      '— Editorial bridge (replace with your continued prose) —',
      '',
      `This chapter should stay in ${tone} voice, use concrete detail from the answers above, and end on a clear turn for the reader. Cut anything that sounds like a generic advice column.`,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      id: uid(),
      title: spec.title,
      outline,
      draft,
      status: answers.length ? 'drafted' : 'empty',
    };
  });
}
