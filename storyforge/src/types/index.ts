export type StepId = 1 | 2 | 3 | 4;

export type VoiceProfile = {
  topic: string;
  audience: string;
  tone: string;
  voiceNotes: string;
  /** Short samples the author pastes so the engine can match rhythm */
  samples: string;
};

export type InterviewQA = {
  id: string;
  question: string;
  answer: string;
};

export type Chapter = {
  id: string;
  title: string;
  outline: string;
  draft: string;
  status: 'empty' | 'drafted' | 'in-review' | 'passed' | 'blocked';
};

export type EditorId =
  | 'clarity'
  | 'voice'
  | 'structure'
  | 'honesty'
  | 'polish';

export type EditorVerdict = 'pass' | 'revise' | 'block';

export type EditorNote = {
  editorId: EditorId;
  name: string;
  role: string;
  verdict: EditorVerdict;
  score: number; // 0–100
  findings: string[];
  suggestion: string;
};

export type ChapterReview = {
  chapterId: string;
  notes: EditorNote[];
  overall: EditorVerdict;
  reviewedAt: string;
};

export type ProjectState = {
  voice: VoiceProfile;
  interview: InterviewQA[];
  chapters: Chapter[];
  reviews: Record<string, ChapterReview>;
  step: StepId;
};
