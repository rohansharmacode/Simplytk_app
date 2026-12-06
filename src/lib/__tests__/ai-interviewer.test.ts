import {
  answerSeconds,
  bandTone,
  canMark,
  clockSeconds,
  coverageLine,
  cvLabel,
  followUpSeconds,
  formatBand,
  handedText,
  kindLabel,
  questionSummary,
  quotaExhausted,
  readinessText,
  readinessTone,
  recordMark,
  secondsLeft,
  shortDate,
  stepAfter,
  stepLabel,
} from '@/lib/ai-interviewer';
import type { AnswerReview, InterviewMark, InterviewQuestion } from '@/lib/ai-interviewer-api';

const quota = { pass: false, freePerDay: 1, freeLeft: 0, credits: 0, quickPerDay: 2, quickLeft: 0 };

function question(index: number, seconds = 120): InterviewQuestion {
  return { index, topic: `Topic ${index}`, kind: 'technical', prompt: `Question ${index}?`, seconds };
}

function mark(followUp: string | null = null, feedback: string[] = ['Name the discount rate.']): InterviewMark {
  return { band: 3.5, feedback, interviewerReply: 'Thanks.', followUp };
}

const interview = { questions: [question(0), question(1, 200), question(2)] };

describe('AI interviewer', () => {
  it('marks an answer only once it says something', () => {
    expect(canMark('   ')).toBe(false);
    expect(canMark('Too short.')).toBe(false);
    expect(canMark('I would value it with a DCF.')).toBe(true);
  });

  it('gives a follow-up 60% of its question’s clock, between one and two minutes', () => {
    expect(followUpSeconds(120)).toBe(72);
    expect(followUpSeconds(60)).toBe(60);
    expect(followUpSeconds(300)).toBe(120);
    expect(clockSeconds(120, 'answer')).toBe(120);
    expect(clockSeconds(120, 'follow_up')).toBe(72);
  });

  it('sends the time taken, at least a second and at most a minute over the clock', () => {
    expect(answerSeconds(0, 120)).toBe(1);
    expect(answerSeconds(-5000, 120)).toBe(1);
    expect(answerSeconds(64_400, 120)).toBe(64);
    expect(answerSeconds(900_000, 120)).toBe(180);
  });

  it('counts the clock down to zero and no further', () => {
    expect(secondsLeft(120, 1_000, 1_000)).toBe(120);
    expect(secondsLeft(120, 1_000, 31_999)).toBe(90);
    expect(secondsLeft(120, 1_000, 500_000)).toBe(0);
    expect(secondsLeft(120, 1_000, 0)).toBe(120);
  });

  it('knows when the day’s interviews are used', () => {
    expect(quotaExhausted(quota)).toBe(true);
    expect(quotaExhausted({ ...quota, quickLeft: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, freeLeft: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, credits: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, pass: true })).toBe(false);
  });

  it('colours and writes bands as the site does', () => {
    expect(bandTone(4)).toBe('green');
    expect(bandTone(3.9)).toBe('amber');
    expect(bandTone(2.9)).toBe('red');
    expect(formatBand(4)).toBe('4.0');
    expect(formatBand(3.46)).toBe('3.5');
    expect(readinessTone('ready')).toBe('green');
    expect(readinessTone('nearly')).toBe('blue');
    expect(readinessTone('work_needed')).toBe('amber');
    expect(readinessTone('not_yet')).toBe('red');
  });

  it('labels questions, and copes with a kind or readiness the app does not know', () => {
    expect(kindLabel({ cv: 'Your experience' }, 'cv')).toBe('Your experience');
    expect(kindLabel({}, 'brain_teaser')).toBe('Brain teaser');
    expect(stepLabel(1, 4, 'answer', 'Technical')).toBe('Question 2 of 4 · Technical');
    expect(stepLabel(1, 4, 'follow_up', 'Technical')).toBe('Question 2 of 4 · Follow-up');
    const setup = { readiness: { ready: { label: 'Interview ready', line: 'Every answer.' } } } as never;
    expect(readinessText(setup, 'ready').label).toBe('Interview ready');
    expect(readinessText(setup, 'work_needed')).toEqual({ label: 'work needed', line: '' });
  });

  it('says how many questions the bands cover when some went unanswered', () => {
    expect(coverageLine({ answered: 4, asked: 4 })).toBeNull();
    expect(coverageLine({ answered: 2, asked: 4 })).toBe('2 of 4 questions answered. The bands cover the answered ones.');
  });

  it('asks the follow-up a main answer’s mark carries, then moves on', () => {
    expect(stepAfter(interview, 1, 'answer', mark('Why that rate?'))).toEqual({
      kind: 'follow_up',
      question: 'Why that rate?',
      seconds: 120,
    });
    expect(stepAfter(interview, 0, 'answer', mark())).toEqual({ kind: 'question', index: 1 });
    expect(stepAfter(interview, 0, 'follow_up', mark('Another?'))).toEqual({ kind: 'question', index: 1 });
    expect(stepAfter(interview, 0, 'answer', null)).toEqual({ kind: 'question', index: 1 });
    expect(stepAfter(interview, 2, 'answer', mark())).toEqual({ kind: 'end' });
  });

  it('logs answers and puts each follow-up on its own question', () => {
    let log = recordMark([], { index: 0, part: 'answer', prompt: 'Q0', transcript: 'A0', mark: mark('F0') });
    log = recordMark(log, { index: 1, part: 'answer', prompt: 'Q1', transcript: 'A1', mark: mark() });
    log = recordMark(log, { index: 0, part: 'follow_up', prompt: 'F0', transcript: 'FA0', mark: mark() });
    expect(log.map((entry) => entry.index)).toEqual([0, 1]);
    expect(log[0].followUp).toEqual({ question: 'F0', transcript: 'FA0', mark: mark() });
    expect(log[1].followUp).toBeUndefined();
    // A main answer marked again replaces its entry rather than adding a second.
    log = recordMark(log, { index: 1, part: 'answer', prompt: 'Q1', transcript: 'again', mark: mark() });
    expect(log.filter((entry) => entry.index === 1)).toHaveLength(1);
  });

  it('builds the report from the server’s review, and from the log while it loads', () => {
    const entry = {
      index: 0,
      prompt: 'Q0',
      transcript: 'What I said',
      mark: mark('F0', ['From the log']),
      followUp: { question: 'F0', transcript: 'Follow-up said', mark: mark(null, ['Follow-up note']) },
    };
    const fromLog = questionSummary(0, { bands: { '0': 3.2 } }, entry, undefined);
    expect(fromLog).toMatchObject({
      band: 3.2,
      transcript: 'What I said',
      feedback: ['From the log'],
      followUp: 'F0',
      followUpTranscript: 'Follow-up said',
      followUpFeedback: ['Follow-up note'],
      lookFor: [],
      modelAnswer: '',
    });
    const review: AnswerReview = {
      index: 0,
      topic: 'DCF',
      prompt: 'Q0',
      lookFor: ['Free cash flow'],
      modelAnswer: 'Project the cash flows.',
      transcript: 'Stored transcript',
      band: 3.2,
      feedback: [],
      followUp: null,
      followUpTranscript: null,
      followUpFeedback: [],
    };
    const fromReview = questionSummary(0, { bands: {} }, entry, review);
    expect(fromReview.band).toBeNull();
    expect(fromReview.transcript).toBe('Stored transcript');
    expect(fromReview.feedback).toEqual(['From the log']);
    // A review without a follow-up keeps the one the log heard, as the site does.
    expect(fromReview.followUp).toBe('F0');
    expect(fromReview.lookFor).toEqual(['Free cash flow']);
    expect(questionSummary(1, { bands: {} }, undefined, undefined).transcript).toBe('');
  });

  it('formats the small things', () => {
    expect(shortDate('2026-12-06T10:00:00Z')).toBe('6 Dec');
    expect(shortDate('not a date')).toBe('');
    expect(cvLabel({ fileName: 'cv.pdf', targetRole: ' Analyst ' })).toBe('Analyst');
    expect(cvLabel({ fileName: 'cv.pdf', targetRole: '' })).toBe('cv.pdf');
    expect(handedText(['first', 'second'], 3)).toBe('fir');
    expect(handedText(undefined, 10)).toBe('');
  });
});
