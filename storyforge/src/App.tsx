import { useMemo, useState } from 'react';
import {
  BookOpen,
  MessageSquare,
  PenLine,
  ShieldCheck,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import type { Chapter, ProjectState, StepId, VoiceProfile } from './types';
import { buildInterview } from './engine/interview';
import { draftChapters } from './engine/draft';
import { reviewChapter } from './engine/editors';

const emptyVoice = (): VoiceProfile => ({
  topic: '',
  audience: '',
  tone: '',
  voiceNotes: '',
  samples: '',
});

const STEPS: { id: StepId; label: string; blurb: string; icon: React.ReactNode }[] = [
  { id: 1, label: 'Voice profile', blurb: 'Topic, audience, tone, samples', icon: <BookOpen size={16} /> },
  { id: 2, label: 'Interview', blurb: 'Real stories, real answers', icon: <MessageSquare size={16} /> },
  { id: 3, label: 'Draft', blurb: 'Prose from your material', icon: <PenLine size={16} /> },
  { id: 4, label: 'Five editors', blurb: 'Quality gates before ship', icon: <ShieldCheck size={16} /> },
];

export default function App() {
  const [state, setState] = useState<ProjectState>({
    voice: emptyVoice(),
    interview: [],
    chapters: [],
    reviews: {},
    step: 1,
  });
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);

  const activeChapter = useMemo(
    () => state.chapters.find((c) => c.id === activeChapterId) ?? state.chapters[0] ?? null,
    [state.chapters, activeChapterId]
  );

  const setStep = (step: StepId) => setState((s) => ({ ...s, step }));

  const updateVoice = (patch: Partial<VoiceProfile>) =>
    setState((s) => ({ ...s, voice: { ...s.voice, ...patch } }));

  const startInterview = () => {
    const interview = buildInterview(state.voice);
    setState((s) => ({ ...s, interview, step: 2 }));
  };

  const setAnswer = (id: string, answer: string) =>
    setState((s) => ({
      ...s,
      interview: s.interview.map((q) => (q.id === id ? { ...q, answer } : q)),
    }));

  const runDraft = () => {
    const chapters = draftChapters(state.voice, state.interview);
    setState((s) => ({ ...s, chapters, step: 3, reviews: {} }));
    setActiveChapterId(chapters[0]?.id ?? null);
  };

  const updateDraft = (id: string, draft: string) =>
    setState((s) => ({
      ...s,
      chapters: s.chapters.map((c) => (c.id === id ? { ...c, draft, status: 'drafted' as const } : c)),
    }));

  const runReview = (chapter: Chapter) => {
    const review = reviewChapter(chapter, state.voice);
    setState((s) => ({
      ...s,
      reviews: { ...s.reviews, [chapter.id]: review },
      chapters: s.chapters.map((c) =>
        c.id === chapter.id
          ? {
              ...c,
              status:
                review.overall === 'pass'
                  ? 'passed'
                  : review.overall === 'block'
                    ? 'blocked'
                    : 'in-review',
            }
          : c
      ),
      step: 4,
    }));
    setActiveChapterId(chapter.id);
  };

  const answered = state.interview.filter((q) => q.answer.trim().length > 20).length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <BookOpen size={18} />
          <span>StoryForge Engine</span>
          <em>review · not slop</em>
        </div>
        <p className="tagline">
          Extracts what’s in your head · shapes it into prose that reads like you
        </p>
      </header>

      <nav className="steps">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`step ${state.step === s.id ? 'active' : ''} ${state.step > s.id ? 'done' : ''}`}
            onClick={() => setStep(s.id)}
          >
            <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="step-body">
              <strong>{s.label}</strong>
              <small>{s.blurb}</small>
            </span>
            {s.icon}
          </button>
        ))}
      </nav>

      <main className="main">
        {state.step === 1 && (
          <section className="panel wide">
            <h1>Step 01 — Tell the engine about your book</h1>
            <p className="lede">
              Topic, audience, tone, voice samples. A voice profile is built before a single drafted
              paragraph.
            </p>
            <div className="form-grid">
              <label>
                Topic
                <input
                  value={state.voice.topic}
                  onChange={(e) => updateVoice({ topic: e.target.value })}
                  placeholder="e.g. Building a product in public without burning out"
                />
              </label>
              <label>
                Audience
                <input
                  value={state.voice.audience}
                  onChange={(e) => updateVoice({ audience: e.target.value })}
                  placeholder="e.g. Solo founders in year one"
                />
              </label>
              <label>
                Tone
                <input
                  value={state.voice.tone}
                  onChange={(e) => updateVoice({ tone: e.target.value })}
                  placeholder="e.g. Warm, precise, no hype"
                />
              </label>
              <label className="full">
                Voice notes
                <textarea
                  rows={3}
                  value={state.voice.voiceNotes}
                  onChange={(e) => updateVoice({ voiceNotes: e.target.value })}
                  placeholder="What should never sound like generic AI? What do you always do on the page?"
                />
              </label>
              <label className="full">
                Voice samples (paste 1–3 short paragraphs you wrote)
                <textarea
                  rows={5}
                  value={state.voice.samples}
                  onChange={(e) => updateVoice({ samples: e.target.value })}
                  placeholder="Real prose you’ve already written — rhythm, diction, attitude."
                />
              </label>
            </div>
            <div className="actions">
              <button type="button" className="primary" onClick={startInterview}>
                Build interview <ChevronRight size={16} />
              </button>
            </div>
          </section>
        )}

        {state.step === 2 && (
          <section className="panel wide">
            <h1>Step 02 — Get interviewed</h1>
            <p className="lede">
              Answer with real stories, opinions, expertise. The book lives here — not in a generic
              prompt.
            </p>
            <p className="meta">
              {answered} / {state.interview.length} answers with substance (20+ chars)
            </p>
            <div className="qa-list">
              {state.interview.map((q, i) => (
                <article key={q.id} className="qa">
                  <h3>
                    <span>{String(i + 1).padStart(2, '0')}</span> {q.question}
                  </h3>
                  <textarea
                    rows={4}
                    value={q.answer}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Your answer — specific, lived, not polished yet."
                  />
                </article>
              ))}
            </div>
            <div className="actions">
              <button type="button" className="ghost" onClick={() => setStep(1)}>
                Back
              </button>
              <button type="button" className="primary" onClick={runDraft} disabled={answered < 1}>
                Draft from my answers <ChevronRight size={16} />
              </button>
            </div>
          </section>
        )}

        {state.step === 3 && (
          <section className="split">
            <aside className="chapter-list panel">
              <h2>Chapters</h2>
              {state.chapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chapter-row ${activeChapter?.id === c.id ? 'active' : ''}`}
                  onClick={() => setActiveChapterId(c.id)}
                >
                  <strong>{c.title}</strong>
                  <span className={`badge ${c.status}`}>{c.status}</span>
                </button>
              ))}
              <button type="button" className="ghost block" onClick={runDraft}>
                <RotateCcw size={14} /> Re-draft from interview
              </button>
            </aside>
            <div className="panel grow">
              <h1>Step 03 — Draft in your voice</h1>
              <p className="lede">
                Raw material is your interview. Edit freely. When ready, send the chapter to the
                five-editor panel.
              </p>
              {activeChapter ? (
                <>
                  <p className="outline">{activeChapter.outline}</p>
                  <textarea
                    className="draft-area"
                    rows={18}
                    value={activeChapter.draft}
                    onChange={(e) => updateDraft(activeChapter.id, e.target.value)}
                  />
                  <div className="actions">
                    <button type="button" className="ghost" onClick={() => setStep(2)}>
                      Back to interview
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => runReview(activeChapter)}
                    >
                      Run five editors <ShieldCheck size={16} />
                    </button>
                  </div>
                </>
              ) : (
                <p className="lede">No chapters yet — draft from interview first.</p>
              )}
            </div>
          </section>
        )}

        {state.step === 4 && (
          <section className="split">
            <aside className="chapter-list panel">
              <h2>Chapters</h2>
              {state.chapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`chapter-row ${activeChapter?.id === c.id ? 'active' : ''}`}
                  onClick={() => setActiveChapterId(c.id)}
                >
                  <strong>{c.title}</strong>
                  <span className={`badge ${c.status}`}>{c.status}</span>
                </button>
              ))}
            </aside>
            <div className="panel grow">
              <h1>Step 04 — Five editors review</h1>
              <p className="lede">
                Pattern detection for AI tells. Quality gates for clarity, voice, structure,
                honesty, polish. The panel says no until it’s right.
              </p>
              {activeChapter && (
                <>
                  <div className="actions tight">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => runReview(activeChapter)}
                    >
                      Re-run panel on this chapter
                    </button>
                    <button type="button" className="ghost" onClick={() => setStep(3)}>
                      Edit draft
                    </button>
                  </div>
                  {state.reviews[activeChapter.id] ? (
                    <>
                      <div className={`overall ${state.reviews[activeChapter.id].overall}`}>
                        Overall: <strong>{state.reviews[activeChapter.id].overall}</strong>
                        <span>
                          {new Date(state.reviews[activeChapter.id].reviewedAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="editor-grid">
                        {state.reviews[activeChapter.id].notes.map((n) => (
                          <article key={n.editorId} className={`editor-card ${n.verdict}`}>
                            <header>
                              <div>
                                <strong>{n.name}</strong>
                                <small>{n.role}</small>
                              </div>
                              <span className="score">{n.score}</span>
                            </header>
                            <p className="verdict">{n.verdict}</p>
                            <ul>
                              {n.findings.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                            <p className="suggestion">{n.suggestion}</p>
                          </article>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="lede">No review yet for this chapter.</p>
                  )}
                </>
              )}
            </div>
          </section>
        )}
      </main>

      <footer>
        <span>STORYFORGE ENGINE · 01 PROFILE · 02 INTERVIEW · 03 DRAFT · 04 FIVE EDITORS</span>
        <span>Heuristic gates · wire a live model when you want denser drafts</span>
      </footer>
    </div>
  );
}
