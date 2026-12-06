import {
  addQuote,
  addToLog,
  answerCap,
  anythingMarked,
  bandLabel,
  bandTone,
  boxNumber,
  canMark,
  describeFaces,
  EMPTY_MARKET,
  finalAnswer,
  finalAnswerNote,
  followUpClock,
  formatBand,
  intervalNote,
  MARKET_EXPLAIN_QUESTION,
  marketOpeningLine,
  mathsAnswer,
  mathsResultLine,
  modelAnswerFor,
  nextMarketLine,
  questionsOf,
  questionText,
  quotaUsedUp,
  quoteFrom,
  QUOTE_HINT,
  readinessTone,
  reportRounds,
  secondsUsed,
  settlement,
  splitLengthLabel,
  stepAfterItem,
  stepAfterRound,
  typedInterval,
  weakestRound,
} from '@/lib/quant-interview';
import type { MarketQuoteResult, QuantItemMark, QuantSession } from '@/lib/quant-interview-api';
import type { AiQuota } from '@/lib/site-api';

const session: QuantSession = {
  id: 'session-1',
  style: 'general',
  length: 'short',
  tier: 'full',
  opening: 'Hi.',
  rounds: [
    { index: 0, kind: 'mental_maths', intro: 'Arithmetic.', seconds: 60, items: [{ text: '2 + 2' }] },
    {
      index: 1,
      kind: 'probability',
      intro: 'Probability.',
      followUpSeconds: 45,
      items: [
        { prompt: 'Two dice: P(sum is 7)?', unit: 'percent', seconds: 120 },
        { prompt: 'Explain Bayes.', seconds: 120 },
      ],
    },
    {
      index: 2,
      kind: 'market_making',
      intro: 'A market.',
      market: { dice: 3, rounds: 2, seconds: 35, explainSeconds: 60, faces: [4, null, null] },
    },
    { index: 3, kind: 'estimation', intro: 'Estimate.', items: [{ prompt: 'Piano tuners?', answerUnit: 'tuners', seconds: 90 }] },
    { index: 4, kind: 'behavioural', intro: 'You.', items: [{ prompt: 'Why trading?', seconds: 90 }] },
  ],
};

const mark = (band: number): QuantItemMark => ({ band, feedback: [], interviewerReply: 'Okay.', followUp: null, correct: null });

describe('the order of the interview', () => {
  it('runs each round’s questions, then the next round, then the report', () => {
    expect(stepAfterItem(session, 1, 0)).toEqual({ kind: 'item', roundIndex: 1, itemIndex: 1 });
    expect(stepAfterItem(session, 1, 1)).toEqual({ kind: 'round', roundIndex: 2 });
    expect(stepAfterRound(session, 0)).toEqual({ kind: 'round', roundIndex: 1 });
    expect(stepAfterItem(session, 4, 0)).toEqual({ kind: 'finish' });
    expect(stepAfterRound(session, 4)).toEqual({ kind: 'finish' });
    // The sprint and the market have no spoken questions of their own.
    expect(stepAfterItem(session, 2, 0)).toEqual({ kind: 'round', roundIndex: 3 });
    expect(questionsOf(session.rounds[0])).toEqual([]);
    expect(questionsOf(session.rounds[2])).toEqual([]);
    expect(questionsOf(null)).toEqual([]);
  });

  it('shows the question, its follow-up or the market explanation', () => {
    expect(questionText(session.rounds[1], 0, 'answer', null)).toBe('Two dice: P(sum is 7)?');
    expect(questionText(session.rounds[1], 0, 'follow_up', 'And with three dice?')).toBe('And with three dice?');
    expect(questionText(session.rounds[2], 0, 'answer', null)).toBe(MARKET_EXPLAIN_QUESTION);
    expect(questionText(session.rounds[0], 0, 'answer', null)).toBe('');
  });

  it('caps the seconds an answer claims as the site does', () => {
    expect(answerCap(session.rounds[1], 0, 'answer')).toBe(120);
    expect(answerCap(session.rounds[1], 0, 'follow_up')).toBe(45);
    expect(answerCap(session.rounds[3], 0, 'follow_up')).toBe(90);
    expect(answerCap(session.rounds[2], 0, 'answer')).toBe(60);
    expect(answerCap(session.rounds[0], 0, 'answer')).toBe(60);
    expect(followUpClock(session.rounds[1])).toBe(45);
    expect(followUpClock(session.rounds[4])).toBe(60);
    expect(secondsUsed(1_000, 1_000, 90)).toBe(1);
    expect(secondsUsed(0, 41_400, 90)).toBe(41);
    expect(secondsUsed(0, 500_000, 90)).toBe(90);
  });

  it('marks only an answer long enough for the site', () => {
    expect(canMark('   short   ')).toBe(false);
    expect(canMark('one in six, so 16.7%')).toBe(true);
  });
});

describe('the number boxes', () => {
  it('reads what the keypad types', () => {
    expect(boxNumber('12')).toBe(12);
    expect(boxNumber('-3')).toBe(-3);
    expect(boxNumber('2.5')).toBe(2.5);
    expect(boxNumber('12.')).toBe(12);
    expect(boxNumber('3/4')).toBe(0.75);
    expect(boxNumber('')).toBeNull();
    expect(boxNumber('-')).toBeNull();
    expect(boxNumber('1/0')).toBeNull();
    expect(mathsAnswer('408')).toBe(408);
    expect(mathsAnswer('')).toBeNull();
  });

  it('sends a fraction in a percentage box as a probability', () => {
    expect(finalAnswer('1/6', 'percent')).toBe(16.67);
    expect(finalAnswer('16.67', 'percent')).toBe(16.67);
    expect(finalAnswer('0.5', 'percent')).toBe(0.5);
    expect(finalAnswer('50/3', 'percent')).toBeCloseTo(16.667, 3);
    expect(finalAnswer('7/2', 'value')).toBe(3.5);
    expect(finalAnswer('', 'value')).toBeNull();
    expect(finalAnswerNote('1/6', 'percent')).toBe('Sent as 16.67%.');
    expect(finalAnswerNote('7/2', 'value')).toBe('Sent as 3.5.');
    expect(finalAnswerNote('17', 'percent')).toBeNull();
    expect(finalAnswerNote('', 'percent')).toBeNull();
    expect(finalAnswerNote('-', 'percent')).toBe('That isn’t a number yet.');
  });

  it('takes a range, and says when it isn’t one', () => {
    expect(typedInterval('1000', '50000')).toEqual({ low: 1000, high: 50000 });
    expect(typedInterval('', '')).toEqual({ low: null, high: null });
    expect(intervalNote('', '')).toBeNull();
    expect(intervalNote('1000', '')).toBeNull();
    expect(intervalNote('500', '100')).toBe('The high end should be above the low end.');
    expect(intervalNote('-', '100')).toBe('That isn’t a number yet.');
  });

  it('takes a quote to the nearest half, as the site does', () => {
    expect(quoteFrom('15', '17')).toEqual({ bid: 15, ask: 17 });
    expect(quoteFrom('15.2', '15.8')).toEqual({ bid: 15, ask: 16 });
    expect(quoteFrom('15.1', '15.2')).toEqual({ error: QUOTE_HINT });
    expect(quoteFrom('17', '15')).toEqual({ error: QUOTE_HINT });
    expect(quoteFrom('-1', '5')).toEqual({ error: QUOTE_HINT });
    expect(quoteFrom('190', '201')).toEqual({ error: QUOTE_HINT });
    expect(quoteFrom('', '17')).toEqual({ error: QUOTE_HINT });
  });
});

describe('what the interviewer says', () => {
  it('describes the dice and the next market', () => {
    expect(describeFaces([4, null, null])).toBe('one die showing a 4, 2 still hidden');
    expect(describeFaces([4, 2, null])).toBe('dice showing 4, 2, 1 still hidden');
    expect(describeFaces([null, null])).toBe('none of the dice showing, 2 still hidden');
    expect(marketOpeningLine([4, null])).toBe('We have one die showing a 4, 1 still hidden. Make me a market.');
    expect(nextMarketLine(5)).toBe('The next die is a 5. Make me a new market.');
    expect(nextMarketLine(null)).toBe('Make me a new market.');
    expect(mathsResultLine(12, 14)).toBe('Time. 12 right out of 14. Let’s move on.');
  });

  it('settles only once every die shows', () => {
    expect(settlement([4, 2, 6])).toBe(12);
    expect(settlement([4, null, 6])).toBeNull();
    expect(settlement([])).toBeNull();
  });
});

describe('the record and the report', () => {
  it('adds answers and puts a follow-up’s mark on the answer before it', () => {
    const first = addToLog([], 'answer', { kind: 'probability', prompt: 'Q1', transcript: 'A1', mark: mark(3) });
    const withFollowUp = addToLog(first, 'follow_up', { kind: 'probability', prompt: 'F1', transcript: 'B1', mark: mark(4) });
    expect(withFollowUp).toHaveLength(1);
    expect(withFollowUp[0].followUp).toEqual({ question: 'F1', transcript: 'B1', mark: mark(4) });
    expect(addToLog([], 'follow_up', { kind: 'probability', prompt: 'F', transcript: 'B', mark: mark(2) })).toEqual([]);
  });

  it('records each quote, or a missed one', () => {
    const result: MarketQuoteResult = {
      action: 'buy',
      line: 'I buy at 17.',
      revealed: 3,
      faces: [4, 3, null],
      position: -1,
      cash: 17,
      over: false,
    };
    const one = addQuote(EMPTY_MARKET, { bid: 15, ask: 17, timedOut: false }, result);
    const two = addQuote(one, { bid: 0, ask: 1, timedOut: true }, { ...result, line: 'Pass.', revealed: null, over: true });
    expect(two.quotes).toEqual([
      { bid: 15, ask: 17, line: 'I buy at 17.', revealed: 3 },
      { bid: null, ask: null, line: 'Pass.', revealed: null },
    ]);
    expect(two.result?.over).toBe(true);
    expect(anythingMarked([], false, EMPTY_MARKET)).toBe(false);
    expect(anythingMarked([], false, one)).toBe(false);
    expect(anythingMarked([], false, two)).toBe(true);
    expect(anythingMarked([], true, EMPTY_MARKET)).toBe(true);
  });

  it('picks the round to fix first: the lowest band, the heavier weight on a tie', () => {
    const weights = { mental_maths: 1, probability: 2, market_making: 1.5 };
    expect(weakestRound(weights, { mental_maths: 2, probability: 2, market_making: 4 })).toBe('probability');
    expect(weakestRound(weights, { mental_maths: 1, probability: 2 })).toBe('mental_maths');
    expect(weakestRound(undefined, { estimation: 3, behavioural: 3 })).toBe('estimation');
    expect(weakestRound(weights, {})).toBeNull();
    expect(reportRounds({ behavioural: 3, probability: 4 })).toEqual(['probability', 'behavioural']);
  });

  it('words and colours the bands as the site does', () => {
    expect(bandLabel(5)).toBe('Offer standard');
    expect(bandLabel(0)).toBe('Not there');
    expect(bandLabel(3.4)).toBe('Solid');
    expect(bandTone(4.2)).toBe('green');
    expect(bandTone(3)).toBe('amber');
    expect(bandTone(2.9)).toBe('red');
    expect(formatBand(3)).toBe('3.0');
    expect(formatBand(3.46)).toBe('3.5');
    expect(readinessTone('offer_pace')).toBe('green');
    expect(readinessTone('final_round')).toBe('blue');
    expect(readinessTone('borderline')).toBe('amber');
    expect(readinessTone('not_yet')).toBe('red');
  });

  it('finds the model answer for a question once it is finished', () => {
    const answers = [{ roundIndex: 1, itemIndex: 0, prompt: 'Q1', answer: '16.7%. One in six.', transcript: '' }];
    expect(modelAnswerFor(answers, 'Q1')).toBe('16.7%. One in six.');
    expect(modelAnswerFor(answers, 'Q2')).toBeNull();
    expect(modelAnswerFor(null, 'Q1')).toBeNull();
  });
});

describe('the setup', () => {
  it('splits the site’s length labels', () => {
    expect(splitLengthLabel('Full round, about 25 minutes')).toEqual({ name: 'Full round', detail: 'About 25 minutes' });
    expect(splitLengthLabel('Short')).toEqual({ name: 'Short', detail: '' });
  });

  it('knows when today’s interviews are used', () => {
    const quota: AiQuota = { pass: false, freePerDay: 1, freeLeft: 0, credits: 0, quickPerDay: 2, quickLeft: 0 };
    expect(quotaUsedUp(quota)).toBe(true);
    expect(quotaUsedUp({ ...quota, quickLeft: 1 })).toBe(false);
    expect(quotaUsedUp({ ...quota, credits: 1 })).toBe(false);
    expect(quotaUsedUp({ ...quota, pass: true })).toBe(false);
  });
});
