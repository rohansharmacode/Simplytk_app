import {
  answerEventTime,
  answerWaitMs,
  createRunLog,
  failedLine,
  fractionFromSite,
  isTmuaItem,
  mathsFromSite,
  savedLine,
  sessionProblems,
  SITE_GAMES,
} from '@/lib/drills/ranked';
import { setSessionForTests } from '@/lib/session';
import { startDrillSession, submitDrillAnswers, submitDrillScore } from '@/lib/site-api';

jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })), onAuthStateChange: jest.fn() } },
}));
jest.mock('@/lib/community/drafts', () => ({ clearCommunityDrafts: jest.fn() }));

describe('answer timing', () => {
  it('records the first answer at its time', () => {
    expect(answerEventTime([], 1234.4)).toBe(1234);
  });

  it('holds back an answer within 220 ms of the last, as the site would stop counting there', () => {
    expect(answerEventTime([{ t: 1000 }], 1219)).toBeNull();
    expect(answerEventTime([{ t: 1000 }], 1220)).toBe(1220);
  });

  it('says how long a held-back answer waits', () => {
    expect(answerWaitMs([], 50)).toBe(0);
    expect(answerWaitMs([{ t: 1000 }], 1100)).toBe(120);
    expect(answerWaitMs([{ t: 1000 }], 5000)).toBe(0);
  });
});

describe('a run’s log', () => {
  it('keeps nothing for a practice run and takes every answer', () => {
    const log = createRunLog(null, 0);
    expect(log.record(0, '4', 10)).toBe(true);
    expect(log.record(1, '5', 20)).toBe(true);
    expect(log.answers()).toEqual([]);
  });

  it('times answers from the start, wrong picks included, and refuses one too soon', () => {
    const log = createRunLog({ sessionId: 's', problems: [] }, 10_000);
    expect(log.record(0, '0.25', 11_000)).toBe(true);
    expect(log.record(0, '0.5', 11_100)).toBe(false);
    expect(log.waitMs(11_100)).toBe(120);
    expect(log.record(0, '0.5', 11_400)).toBe(true);
    expect(log.answers()).toEqual([
      { i: 0, a: '0.25', t: 1000 },
      { i: 0, a: '0.5', t: 1400 },
    ]);
  });
});

describe('the site’s Mental Maths problems', () => {
  it('reads each operation the site writes', () => {
    expect(mathsFromSite({ text: '12 + 7', answer: 19 })).toEqual({ left: 12, op: '+', right: 7, answer: 19 });
    expect(mathsFromSite({ text: '57 - 12', answer: 45 })).toEqual({ left: 57, op: '−', right: 12, answer: 45 });
    expect(mathsFromSite({ text: '9 x 41', answer: 369 })).toEqual({ left: 9, op: '×', right: 41, answer: 369 });
    expect(mathsFromSite({ text: '84 / 7', answer: 12 })).toEqual({ left: 84, op: '÷', right: 7, answer: 12 });
  });

  it('refuses anything else', () => {
    expect(mathsFromSite({ text: '12 ^ 2', answer: 144 })).toBeNull();
    expect(mathsFromSite({ text: '12 + 7' })).toBeNull();
    expect(mathsFromSite(null)).toBeNull();
  });

  it('plays a session only when every problem reads', () => {
    expect(sessionProblems([{ text: '2 + 2', answer: 4 }], mathsFromSite)).toHaveLength(1);
    expect(sessionProblems([{ text: '2 + 2', answer: 4 }, { text: '?', answer: 1 }], mathsFromSite)).toBeNull();
    expect(sessionProblems([], mathsFromSite)).toBeNull();
  });
});

describe('the site’s Fast Fractions problems', () => {
  it('keeps the site’s options and finds the right one at three places', () => {
    const question = fractionFromSite({
      numerator: 7,
      denominator: 16,
      answer: '0.438',
      options: ['0.375', '0.406', '0.438', '0.469', '0.5'],
    });
    expect(question).toEqual({ numerator: 7, denominator: 16, options: ['0.375', '0.406', '0.438', '0.469', '0.5'], answerIndex: 2 });
  });

  it('refuses a problem without options or without its answer among them', () => {
    expect(fractionFromSite({ numerator: 1, denominator: 2, answer: '0.5' })).toBeNull();
    expect(fractionFromSite({ numerator: 1, denominator: 2, answer: '0.5', options: ['0.1', '0.2'] })).toBeNull();
  });
});

describe('TMUA Logic items', () => {
  const item = {
    topic: 'negation',
    tier: 1,
    context: [],
    statements: ['I'],
    question: 'Which?',
    options: ['A', 'B'],
    answer: 'B',
    explanation: 'Because.',
  };

  it('takes a whole item', () => {
    expect(isTmuaItem(item)).toBe(true);
  });

  it('refuses one whose answer is not an option, or that is missing a field', () => {
    expect(isTmuaItem({ ...item, answer: 'C' })).toBe(false);
    expect(isTmuaItem({ ...item, question: undefined })).toBe(false);
  });
});

describe('result lines', () => {
  it('says a ranked run counted, and a new best', () => {
    expect(savedLine({ best: 30, scored: 28, unranked: false })).toBe('Counted on simplytk.com: 28. Your best on the board is 30.');
    expect(savedLine({ best: 31, scored: 31, unranked: false, improved: true })).toBe(
      'Counted on simplytk.com: 31, your new best on the board.',
    );
  });

  it('says a run over the day’s ranked runs was kept as practice, and never offers to buy one', () => {
    const line = savedLine({ best: 30, scored: 12, unranked: true });
    expect(line).toContain('practice');
    expect(line).not.toMatch(/buy|£|price|credit/i);
  });

  it('says a run past the day’s free runs was not saved, and when they come back', () => {
    const line = savedLine({ best: 30, scored: 12, unranked: true, overLimit: true, ranked: { left: 0, capped: true, runsPerDay: 2, runsLeft: 0 } });
    expect(line).toBe(
      'Not saved to simplytk.com: today’s 2 free runs on this drill are used. They come back at midnight UK time. Your run is kept on this phone.',
    );
    expect(line).not.toMatch(/buy|£|price|credit/i);
  });

  it('says an extra-time run is kept apart', () => {
    expect(savedLine({ best: 9, scored: 12, unranked: true, extraTime: 25 })).toContain('extra time');
  });

  it('formats a score in its unit', () => {
    expect(savedLine({ best: 240, scored: 251, unranked: false }, (ms) => `${ms} ms`)).toBe(
      'Counted on simplytk.com: 251 ms. Your best on the board is 240 ms.',
    );
  });

  it('gives the site’s reason when it refused', () => {
    expect(failedLine('That score is outside the range this game can produce.')).toBe(
      'Not saved to simplytk.com: That score is outside the range this game can produce. Your run is kept on this phone.',
    );
    expect(failedLine('')).toBe('Not saved to simplytk.com: something went wrong. Your run is kept on this phone.');
  });

  it('never uses a long dash', () => {
    const lines = [savedLine({ best: 1, scored: 1, unranked: true }), failedLine('x'), savedLine({ best: 1, scored: 2, unranked: false })];
    for (const line of lines) expect(line).not.toMatch(/\u2014/);
  });
});

describe('the drill routes', () => {
  const session = { access_token: 'token', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u1' } };
  let fetchMock: jest.Mock;

  beforeEach(() => {
    setSessionForTests(session as never);
    fetchMock = jest.fn(async () =>
      new Response(JSON.stringify({ best: 30, scored: 28, unranked: false }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    global.fetch = fetchMock;
  });

  const sent = () => {
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    return { url, method: init.method, auth: (init.headers as Record<string, string>).Authorization, body: JSON.parse(String(init.body)) };
  };

  it('starts a Mental Maths session with its length and operations', async () => {
    await startDrillSession({ game: SITE_GAMES['mental-maths'], durationSeconds: 120, operations: ['add', 'subtract', 'multiply', 'divide'] });
    expect(sent()).toMatchObject({
      url: expect.stringMatching(/\/api\/app\/drills\/session$/),
      method: 'POST',
      auth: 'Bearer token',
      body: { game: 'mental_maths', durationSeconds: 120, operations: ['add', 'subtract', 'multiply', 'divide'] },
    });
  });

  it('posts a verified run as its session and answers, never a score', async () => {
    await submitDrillAnswers('fast_fractions', 's1', [{ i: 0, a: '0.5', t: 900 }]);
    const { url, body } = sent();
    expect(url).toMatch(/\/api\/app\/drills\/score$/);
    expect(body).toEqual({ game: 'fast_fractions', sessionId: 's1', answers: [{ i: 0, a: '0.5', t: 900 }] });
  });

  it('posts a score-only run as its score', async () => {
    const saved = await submitDrillScore('reaction_time', 251);
    expect(sent().body).toEqual({ game: 'reaction_time', score: 251 });
    expect(saved.scored).toBe(28);
  });

  it('passes on the site’s refusal', async () => {
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify({ error: 'That score is outside the range this game can produce.' }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        }),
    );
    await expect(submitDrillScore('arrows', 999)).rejects.toThrow('outside the range');
  });
});
