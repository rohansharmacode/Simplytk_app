import {
  EMPTY_DRAFT,
  addTally,
  cappAnswer,
  cappStatus,
  draftTouched,
  emptyTallies,
  markMostLeast,
  parseRecentRuns,
  partOf,
  situationalNotes,
  sliderValueAt,
  sliderValueText,
  toggleOrder,
  typeKey,
  typedHint,
  withRecentRun,
  TYPED_MAX_LENGTH,
} from '../drills/capp-style-assessment';
import {
  EMPTY_NUMERICAL_TALLY,
  NUMERICAL_EXAMPLE,
  acceptsAnswer,
  answerNumerical,
  cellLabel,
  chartLayout,
  formatRunClock,
  numericalSummary,
  tableColumnWidth,
  ANSWER_GAP_MS,
  TABLE_MIN_COLUMN_WIDTH,
} from '../drills/numerical-reasoning';
import { RECENT_SESSIONS_READ, freshestFirst } from '../drills/site/bank-rotation';
import {
  CAPP_BANKS,
  CAPP_MAX_SCORE,
  CAPP_POINTS_PER_ITEM,
  CAPP_SESSION_COUNT,
  CAPP_SITUATIONAL_COUNT,
  CAPP_SLIDER_MAX,
  CAPP_SLIDER_START,
  generateCappSession,
  isCappSession,
  scoreCappAnswer,
  summariseTraits,
  type CappItem,
  type CappMostLeastItem,
  type CappRankItem,
  type CappTypeItem,
} from '../drills/site/capp-style';
import {
  NUMERICAL_ITEM_COUNT,
  checkNumericalProblem,
  generateNumericalSession,
  solveNumerical,
} from '../drills/site/numerical-reasoning';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('numerical reasoning: the site generator', () => {
  it('serves twelve checked questions with one right option each', () => {
    for (let seed = 1; seed <= 15; seed += 1) {
      const session = generateNumericalSession(seeded(seed));
      expect(session).toHaveLength(NUMERICAL_ITEM_COUNT);
      for (const problem of session) {
        expect(checkNumericalProblem(problem)).toBeNull();
        expect(problem.options).toHaveLength(5);
        expect(problem.options.filter((option) => option === problem.answer)).toHaveLength(1);
        expect(solveNumerical(problem.table, problem.family, problem.params)?.text).toBe(problem.answer);
      }
    }
  });

  it('keeps the ready screen example right', () => {
    const solution = solveNumerical(NUMERICAL_EXAMPLE.table, NUMERICAL_EXAMPLE.family, NUMERICAL_EXAMPLE.params);
    expect(solution?.text).toBe(NUMERICAL_EXAMPLE.answer);
    expect(NUMERICAL_EXAMPLE.options).toContain(NUMERICAL_EXAMPLE.answer);
  });
});

describe('numerical reasoning: the run', () => {
  const [problem] = generateNumericalSession(seeded(7));
  const wrong = problem.options.find((option) => option !== problem.answer) as string;

  it('scores one per right answer, nothing off for a wrong one, and keeps misses', () => {
    let tally = answerNumerical(EMPTY_NUMERICAL_TALLY, problem, problem.answer);
    tally = answerNumerical(tally, problem, wrong);
    tally = answerNumerical(tally, problem, null);
    expect(tally).toMatchObject({ correct: 1, wrong: 1, skipped: 1 });
    expect(tally.missed).toEqual([
      { problem, picked: wrong },
      { problem, picked: null },
    ]);
    expect(numericalSummary(tally)).toBe('1 wrong, 1 skipped');
    expect(EMPTY_NUMERICAL_TALLY).toEqual({ correct: 0, wrong: 0, skipped: 0, missed: [] });
  });

  it('formats the clock as the site does', () => {
    expect(formatRunClock(1080)).toBe('18:00');
    expect(formatRunClock(7.9)).toBe('0:07');
    expect(formatRunClock(-3)).toBe('0:00');
  });

  it('drops a second answer from a double tap', () => {
    expect(acceptsAnswer(null, 0)).toBe(true);
    expect(acceptsAnswer(1000, 1000 + ANSWER_GAP_MS - 1)).toBe(false);
    expect(acceptsAnswer(1000, 1000 + ANSWER_GAP_MS)).toBe(true);
  });
});

describe('numerical table and chart layout', () => {
  it('fills a wide screen and scrolls on a narrow one', () => {
    expect(tableColumnWidth(600, 4, 100)).toEqual({ width: 125, overflows: false });
    expect(tableColumnWidth(343, 4, 108)).toEqual({ width: TABLE_MIN_COLUMN_WIDTH, overflows: true });
    expect(tableColumnWidth(0, 0)).toEqual({ width: TABLE_MIN_COLUMN_WIDTH, overflows: false });
  });

  it('reads a cell out with its row, header and unit', () => {
    const column = NUMERICAL_EXAMPLE.table.columns[1];
    expect(cellLabel('North', column, 1230)).toBe('North, Revenue 2025 (£000s): 1,230');
  });

  it('draws the two money columns as bars and keeps the rest as a table', () => {
    const layout = chartLayout(NUMERICAL_EXAMPLE.table);
    expect(layout.series.map((column) => column.key)).toEqual(['prior', 'current']);
    expect(layout.rest.columns.map((column) => column.key)).toEqual(['cost', 'count']);
    expect(layout.rest.title).toBe('Costs 2025 and Headcount by region');
    const east = layout.rows.find((row) => row.label === 'East');
    expect(east?.bars[1]).toMatchObject({ value: 2090, fraction: 1, text: '2,090' });
    expect(layout.rows[0].bars[0].fraction).toBeCloseTo(1000 / 2090);
    expect(layout.description).toContain('North: Revenue 2024 (£000s) 1,000, Revenue 2025 (£000s) 1,230');
  });
});

describe('capp-style assessment: the site generator', () => {
  it('draws a full sitting the scorer can read, in block order', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const session = generateCappSession(seeded(seed));
      expect(session).toHaveLength(CAPP_SESSION_COUNT);
      expect(isCappSession(session)).toBe(true);
      const sections = session.map((item) => item.section);
      expect(sections.indexOf('behavioural')).toBe(CAPP_SITUATIONAL_COUNT);
      expect(sections.lastIndexOf('situational')).toBeLessThan(sections.indexOf('behavioural'));
      expect(sections.lastIndexOf('behavioural')).toBeLessThan(sections.indexOf('numerical'));
    }
  });

  it('gives full marks to every key, so the maximum is reachable', () => {
    const session = generateCappSession(seeded(3));
    const total = session.reduce((sum, item) => sum + scoreCappAnswer(item, item.answer), 0);
    expect(total).toBe(CAPP_MAX_SCORE);
  });

  it('puts scenarios met in the last run behind unseen ones', () => {
    const first = generateCappSession(seeded(4));
    const recent = withRecentRun(first, []);
    const second = generateCappSession(seeded(5), null, CAPP_BANKS, recent);
    const seen = new Set(recent[0]);
    const repeats = second.filter((item) => item.section === 'situational' && seen.has(item.id));
    const bank = CAPP_BANKS.rank.length + CAPP_BANKS.mostLeast.length;
    // Each bank holds at least twice what a run draws, so nothing repeats straight away.
    if (bank >= CAPP_SITUATIONAL_COUNT * 2) expect(repeats).toHaveLength(0);
    expect(freshestFirst(CAPP_BANKS.rank, recent, seeded(1))).toHaveLength(CAPP_BANKS.rank.length);
  });
});

describe('capp-style assessment: drafts become the site answer strings', () => {
  const session = generateCappSession(seeded(9));
  const rank = session.find((item): item is CappRankItem => item.kind === 'rank') as CappRankItem;
  const mostLeast = session.find((item): item is CappMostLeastItem => item.kind === 'mostLeast') as CappMostLeastItem;
  const slider = session.find((item) => item.kind === 'slider') as CappItem;
  const pick = session.find((item) => item.kind === 'pick') as CappItem & { kind: 'pick' };
  const typed = session.find((item): item is CappTypeItem => item.kind === 'type') as CappTypeItem;
  const rows = session.find((item) => item.kind === 'rankRows') as CappItem & { kind: 'rankRows' };

  it('has every kind of item in a full run', () => {
    expect([rank, mostLeast, slider, pick, typed, rows].every(Boolean)).toBe(true);
  });

  it('ranks in tap order and only when complete', () => {
    let order: string[] = [];
    for (const id of rank.key.slice(0, 4)) order = toggleOrder(order, id, rank.responses.length);
    expect(cappAnswer(rank, { ...EMPTY_DRAFT, order })).toBeNull();
    expect(cappStatus(rank, { ...EMPTY_DRAFT, order })).toBe('Tap your number 5 of 5.');
    order = toggleOrder(order, rank.key[4], rank.responses.length);
    const answer = cappAnswer(rank, { ...EMPTY_DRAFT, order });
    expect(answer).toBe(rank.answer);
    expect(scoreCappAnswer(rank, answer as string)).toBe(CAPP_POINTS_PER_ITEM);
    // Untapping one moves the rest up; a full ranking takes no more.
    expect(toggleOrder(order, rank.key[0], 5)).toEqual(rank.key.slice(1));
    expect(toggleOrder(rank.key.slice(0, 5), 'z', 5)).toEqual(rank.key.slice(0, 5));
  });

  it('marks most and least, one mark per response', () => {
    let marks = markMostLeast(EMPTY_DRAFT, 'most', 'a');
    expect(marks).toEqual({ most: 'a', least: null });
    marks = markMostLeast(marks, 'least', 'a');
    expect(marks).toEqual({ most: null, least: 'a' });
    marks = markMostLeast(marks, 'least', 'a');
    expect(marks).toEqual({ most: null, least: null });
    const keyed = { ...EMPTY_DRAFT, most: mostLeast.key[0], least: mostLeast.key[mostLeast.key.length - 1] };
    const answer = cappAnswer(mostLeast, keyed);
    expect(answer).toBe(mostLeast.answer);
    expect(scoreCappAnswer(mostLeast, answer as string)).toBe(CAPP_POINTS_PER_ITEM);
  });

  it('needs the slider moved, and scores it nothing', () => {
    expect(cappAnswer(slider, EMPTY_DRAFT)).toBeNull();
    const answer = cappAnswer(slider, { ...EMPTY_DRAFT, slider: 80, sliderMoved: true });
    expect(answer).toBe('80');
    expect(scoreCappAnswer(slider, answer as string)).toBe(0);
    expect(sliderValueAt(0, 300)).toBe(0);
    expect(sliderValueAt(300, 300)).toBe(CAPP_SLIDER_MAX);
    expect(sliderValueAt(-20, 300)).toBe(0);
    expect(sliderValueAt(150, 0)).toBe(CAPP_SLIDER_START);
    expect(sliderValueText(50)).toBe('50 of 100, in the middle');
    expect(sliderValueText(20)).toBe('20 of 100, toward the first statement');
  });

  it('scores a picked option and a typed number as the site does', () => {
    expect(scoreCappAnswer(pick, cappAnswer(pick, { ...EMPTY_DRAFT, pick: pick.answer }) as string)).toBe(10);
    let text = '';
    for (const char of String(typed.number)) text = typeKey(text, char as never);
    const answer = cappAnswer(typed, { ...EMPTY_DRAFT, typed: text });
    expect(scoreCappAnswer(typed, answer as string)).toBe(CAPP_POINTS_PER_ITEM);
    expect(cappAnswer(typed, { ...EMPTY_DRAFT, typed: '-' })).toBeNull();
  });

  it('ranks the rows by label', () => {
    let order: string[] = [];
    for (const label of rows.key) order = toggleOrder(order, label, rows.key.length);
    expect(scoreCappAnswer(rows, cappAnswer(rows, { ...EMPTY_DRAFT, order }) as string)).toBe(10);
  });

  it('knows when there is something to clear', () => {
    expect(draftTouched(EMPTY_DRAFT)).toBe(false);
    expect(draftTouched({ ...EMPTY_DRAFT, typed: '1' })).toBe(true);
    expect(draftTouched({ ...EMPTY_DRAFT, sliderMoved: true })).toBe(true);
  });

  it('notes where a ranking or a pair strayed from the key', () => {
    const reversed = [...rank.key].reverse().join(',');
    expect(situationalNotes(rank, reversed)[0]).toBe('you had it 5th');
    expect(situationalNotes(rank, rank.answer).every((note) => note === null)).toBe(true);
    expect(situationalNotes(rank, null).every((note) => note === null)).toBe(true);
    const flipped = `${mostLeast.key[mostLeast.key.length - 1]},${mostLeast.key[0]}`;
    const notes = situationalNotes(mostLeast, flipped);
    expect(notes[0]).toBe('you picked it as least likely');
    expect(notes[mostLeast.key.length - 1]).toBe('you picked it as most likely');
  });

  it('works out the part an item sits in', () => {
    expect(partOf(rank, session)).toEqual({ part: 1, total: 3 });
    expect(partOf(pick, session)).toEqual({ part: 3, total: 3 });
  });
});

describe('capp-style assessment: typing, tallies and recent runs', () => {
  it('types numbers on the pad', () => {
    expect(typeKey('', '.')).toBe('0.');
    expect(typeKey('12', '.')).toBe('12.');
    expect(typeKey('12.', '.')).toBe('12.');
    expect(typeKey('12', '-')).toBe('-12');
    expect(typeKey('-12', '-')).toBe('12');
    expect(typeKey('12', 'back')).toBe('1');
    expect(typeKey('1'.repeat(TYPED_MAX_LENGTH), '2')).toBe('1'.repeat(TYPED_MAX_LENGTH));
  });

  it('words the hint by the box', () => {
    const base = { prefix: '', suffix: '' } as CappTypeItem;
    expect(typedHint(base)).toBe('Answer as a number');
    expect(typedHint({ ...base, prefix: '£' })).toBe('Answer in £');
    expect(typedHint({ ...base, suffix: '%' })).toBe('Answer in percent');
    expect(typedHint({ ...base, prefix: '$', suffix: 'm' })).toBe('Answer in $ millions');
  });

  it('adds up each section', () => {
    let tallies = emptyTallies();
    tallies = addTally(tallies, 'numerical', 10, 10, 30);
    tallies = addTally(tallies, 'numerical', 0, 10, 45);
    expect(tallies.numerical).toEqual({ points: 10, max: 20, seconds: 75, answered: 2 });
    expect(tallies.situational.answered).toBe(0);
  });

  it('reads the slider readout from the site', () => {
    const [trait] = CAPP_BANKS.traits;
    const pair = CAPP_BANKS.sliders.filter((item) => item.trait === trait.key);
    const readout = summariseTraits(
      pair.map((item) => ({ item, value: item.poleSide === 'left' ? 10 : 90 })),
      CAPP_BANKS.traits,
    );
    expect(readout[0]).toMatchObject({ position: 90, consistent: true });
  });

  it('stores the last runs, newest first, and survives bad storage', () => {
    expect(parseRecentRuns(null)).toEqual([]);
    expect(parseRecentRuns('not json')).toEqual([]);
    expect(parseRecentRuns('{"a":1}')).toEqual([]);
    expect(parseRecentRuns('[["a",1],"x",["b"]]')).toEqual([['a'], ['b']]);
    let runs: string[][] = [];
    for (let n = 0; n < RECENT_SESSIONS_READ + 2; n += 1) runs = withRecentRun([{ id: `item-${n}` }], runs);
    expect(runs).toHaveLength(RECENT_SESSIONS_READ);
    expect(runs[0]).toEqual([`item-${RECENT_SESSIONS_READ + 1}`]);
    expect(withRecentRun([], runs)).toEqual(runs);
    expect(parseRecentRuns(JSON.stringify(runs))).toEqual(runs);
  });
});
