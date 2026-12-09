import {
  analyseDelivery,
  blankRound,
  capFor,
  EXTENDED_TIMING,
  historyLine,
  isMarked,
  MAX_OWN_QUESTIONS,
  ownQuestionSet,
  parseOwnQuestions,
  pickBankQuestions,
  secondsLeft,
  secondsUsed,
  sourceLine,
  STANDARD_TIMING,
  summariseRounds,
  timingFor,
  TYPED_PACE,
  withMark,
  withUnmarked,
} from '@/lib/mock-interview';
import type { BankQuestion, MockRound } from '@/lib/site-api';

const feedback = { score: 7, verdict: 'Solid', feedback: ['Name the result'], improvedAnswer: 'Better' };

describe('mock interview', () => {
  it('times a set like the site, half as long again on extended time', () => {
    expect(timingFor(false)).toBe(STANDARD_TIMING);
    expect(timingFor(true)).toEqual({ prepSeconds: 45, answerSeconds: 180, followUpSeconds: 135 });
    expect(capFor(STANDARD_TIMING, 'question')).toBe(120);
    expect(capFor(EXTENDED_TIMING, 'follow_up')).toBe(135);
  });

  it('reads the questions a student brings, one per line', () => {
    const text = [
      '1. Why KPMG?',
      '- A time you persuaded someone',
      'Q3: Tell us about a time you failed',
      'short',
      '',
      '2) why kpmg?',
      '• Why audit,   and not tax?',
    ].join('\n');
    expect(parseOwnQuestions(text)).toEqual([
      'Why KPMG?',
      'A time you persuaded someone',
      'Tell us about a time you failed',
      'Why audit, and not tax?',
    ]);
    const many = Array.from({ length: 9 }, (_, i) => `Question number ${i + 1}`).join('\n');
    expect(parseOwnQuestions(many)).toHaveLength(MAX_OWN_QUESTIONS);
    expect(parseOwnQuestions(`Why ${'x'.repeat(800)}`)[0]).toHaveLength(500);
    expect(ownQuestionSet(['Why KPMG?'])[0]).toEqual({
      question: 'Why KPMG?',
      whatTheyTest: 'Your own question, answered under the real clock.',
      tip: '',
    });
  });

  it('picks bank questions without repeats', () => {
    const bank: BankQuestion[] = ['a', 'b', 'c', 'd'].map((q) => ({
      category: 'fit',
      question: q,
      whatTheyTest: `${q} test`,
      tip: `${q} tip`,
    }));
    const picked = pickBankQuestions(bank, 3, () => 0);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((q) => q.question)).size).toBe(3);
    expect(picked[0]).not.toHaveProperty('category');
    expect(pickBankQuestions([], 3)).toEqual([]);
  });

  it('says where the set comes from', () => {
    expect(sourceLine(2, 'KPMG')).toBe('Your questions, in order');
    expect(sourceLine(0, ' KPMG ')).toBe('Written for KPMG');
    expect(sourceLine(0, 'K')).toBe('From the sector bank');
  });

  it('reads pace, length and fillers like the site', () => {
    const answer = Array.from({ length: 30 }, () => 'um I mean we basically shipped it').join(' ');
    const fast = analyseDelivery(answer, 60, 120);
    expect(fast.words).toBe(210);
    expect(fast.wordsPerMinute).toBe(210);
    expect(fast.fillers.count).toBe(90);
    expect(fast.fillers.top.map((f) => f.word)).toEqual(['um', 'basically', 'i mean']);
    expect(fast.notes.some((n) => n.startsWith('210 words a minute is fast'))).toBe(true);
    expect(fast.notes.some((n) => n.includes('filler words'))).toBe(true);

    const short = analyseDelivery('We grew the society to forty members in a term', 20, 120);
    expect(short.notes[0]).toBe(
      'You used 20 seconds of 120. Recorded interviews reward using most of the time with one developed example, not a short reply.',
    );
    expect(analyseDelivery('', 10, 120).notes).toEqual(['Nothing was captured. Type or dictate your answer and try again.']);
    expect(analyseDelivery('word '.repeat(300), 119, 120).notes[0]).toMatch(/^You ran to the cap/);
    expect(analyseDelivery('likely likeable', 60, 120).fillers.count).toBe(0);
  });

  it('says nothing about speech when the answer reads as typed', () => {
    const typed = analyseDelivery('so we basically rebuilt the rota and um it worked '.repeat(4), 90, 120);
    expect(typed.wordsPerMinute).toBeLessThan(TYPED_PACE);
    expect(typed.notes.some((n) => /words a minute|pause|listening|camera|silence|viewer/.test(n))).toBe(false);
    expect(typed.notes).toContain('8 filler words ("um" 4, "basically" 4). Cut them: each one dilutes the example.');

    const clean = analyseDelivery('we rebuilt the rota with the team and cut the wait by a third '.repeat(3), 60, 120);
    expect(clean.notes).toEqual(['Length and fluency read well. Now the content is what counts.']);

    const slowSpoken = analyseDelivery('word '.repeat(95), 60, 120);
    expect(slowSpoken.notes[0]).toMatch(/^95 words a minute is slow/);
  });

  it('keeps marks and unmarked answers in the set', () => {
    const delivery = analyseDelivery('one two three', 30, 120);
    const rounds = [blankRound({ question: 'Q1', whatTheyTest: 'T', tip: '' }), blankRound({ question: 'Q2', whatTheyTest: 'T', tip: '' })];
    const answer = { prompt: 'Q1', transcript: 'one two three', seconds: 30, delivery };
    const marked = withMark(rounds, 0, 'question', answer, feedback);
    expect(marked[0]).toMatchObject({ score: 7, verdict: 'Solid', transcript: 'one two three', seconds: 30, delivery });
    expect(marked[1]).toBe(rounds[1]);
    expect(isMarked(marked[0], 'question')).toBe(true);
    expect(isMarked(marked[0], 'follow_up')).toBe(false);

    const probed = withMark(marked, 0, 'follow_up', { ...answer, prompt: 'Why?' }, { ...feedback, score: 4 });
    expect(probed[0].followUp).toEqual({ question: 'Why?', transcript: 'one two three', score: 4, verdict: 'Solid' });
    expect(probed[0].score).toBe(7);

    const skipped = withUnmarked(rounds, 1, 'question', { ...answer, prompt: 'Q2' });
    expect(skipped[1]).toMatchObject({ score: null, transcript: 'one two three', seconds: 30 });
    expect(withUnmarked(marked, 0, 'question', { ...answer, transcript: 'later' })[0].transcript).toBe('one two three');
    expect(withUnmarked(marked, 0, 'follow_up', { ...answer, prompt: 'Why?' })[0].followUp).toEqual({
      question: 'Why?',
      transcript: 'one two three',
      score: null,
      verdict: null,
    });
  });

  it('sums up a set', () => {
    const round = (score: number | null, wpm: number, fillers: number): MockRound => ({
      ...blankRound({ question: `Q${score}`, whatTheyTest: '', tip: '' }),
      score,
      delivery: { words: 100, seconds: 60, wordsPerMinute: wpm, fillers: { count: 1, perMinute: fillers, top: [] }, notes: [] },
    });
    const summary = summariseRounds([round(8, 140, 1), round(5, 160, 2), round(null, 150, 3)]);
    expect(summary.averageScore).toBe(6.5);
    expect(summary.strongest?.score).toBe(8);
    expect(summary.weakest?.score).toBe(5);
    expect(summary.averageWpm).toBe(150);
    expect(summary.fillersPerMinute).toBe(2);
    expect(summariseRounds([round(6, 140, 0)]).weakest).toBeNull();
    expect(summariseRounds([]).averageScore).toBeNull();
  });

  it('runs the clock from timestamps', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 12_000)).toBe(0);
    expect(secondsUsed(0, 61_400, 120)).toBe(61);
    expect(secondsUsed(0, 500_000, 120)).toBe(120);
  });

  it('describes a saved set', () => {
    const rounds = [blankRound({ question: 'Q', whatTheyTest: '', tip: '' })];
    expect(historyLine({ createdAt: '2026-12-01T10:00:00Z', extended: true, rounds })).toBe('1 Dec · 1 question · extended time');
    expect(historyLine({ createdAt: '2026-12-01T10:00:00Z', rounds: [...rounds, ...rounds] })).toBe('1 Dec · 2 questions');
  });
});
