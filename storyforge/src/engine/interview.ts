import type { VoiceProfile, InterviewQA } from '../types';

function uid() {
  return `q_${Math.random().toString(36).slice(2, 9)}`;
}

/** Targeted interview questions from the voice profile — the book lives in the answers. */
export function buildInterview(voice: VoiceProfile): InterviewQA[] {
  const topic = voice.topic.trim() || 'your subject';
  const audience = voice.audience.trim() || 'your readers';
  const tone = voice.tone.trim() || 'clear and direct';

  const questions = [
    `What is the one idea about ${topic} that most people get wrong — and how did you learn they were wrong?`,
    `Tell a specific story from your life that only you could tell about ${topic}. Include a concrete moment, place, or decision.`,
    `Who is this book for among ${audience}? Name a real person (or type of person) and what they struggle with on Monday morning.`,
    `What do you refuse to simplify or soft-pedal when writing about ${topic}? Where do other books go too polite?`,
    `Describe your voice in three contrasts (e.g. “warm but not soft,” “precise but not cold”). Tone goal: ${tone}.`,
    `What should a reader be able to *do* or *see differently* after finishing chapter one?`,
    `What expertise or scars give you the right to write this — and what are you still unsure about?`,
    `If a chapter had to open with a single true sentence from your experience, what would it be?`,
  ];

  return questions.map((question) => ({
    id: uid(),
    question,
    answer: '',
  }));
}
