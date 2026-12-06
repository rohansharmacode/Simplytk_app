import {
  addAssessment,
  addYear,
  applyTemplate,
  assessmentWeightsOff,
  bandRanges,
  clampMark,
  classify,
  emptyBook,
  MAX_YEARS,
  moduleAverage,
  moduleProgress,
  moduleSubtitle,
  newModule,
  numericText,
  onTrackLine,
  overallSummary,
  parseBook,
  presetKey,
  readAmount,
  removeLastYear,
  semesterFromKey,
  semesterKey,
  SEMESTERS,
  setWeight,
  targetStatus,
  weightsProblem,
  WEIGHT_TEMPLATES,
  yearAverage,
  yearSummaries,
  type GradeBook,
  type Module,
} from '@/lib/grades/book';
import { createGradeBookStore } from '@/lib/grades/store';

function module(year: number, marks: [number, number | null][], credits = 15): Module {
  return {
    id: `${year}-${marks.map(([w]) => w).join('-')}-${credits}`,
    name: 'Module',
    year,
    semester: 1,
    credits,
    assessments: marks.map(([weight, mark], index) => ({
      id: String(index),
      name: `A${index}`,
      weight,
      mark,
    })),
  };
}

// The website's tests (src/lib/__tests__/grades.test.ts), unchanged but for the apostrophe.
describe('grades', () => {
  it('classifies on the UK bands', () => {
    expect(classify(72)).toBe('first');
    expect(classify(70)).toBe('first');
    expect(classify(69.9)).toBe('upper_second');
    expect(classify(60)).toBe('upper_second');
    expect(classify(55)).toBe('lower_second');
    expect(classify(45)).toBe('third');
    expect(classify(39)).toBe('below');
  });

  it('checks the year weights add up', () => {
    for (const template of WEIGHT_TEMPLATES) expect(weightsProblem(template.weights)).toBeNull();
    expect(weightsProblem([10, 30, 50])).toBe('The years add up to 90%, not 100%.');
    expect(weightsProblem([])).toBe('Add at least one year.');
    expect(weightsProblem([120, -20])).toBe('Each year’s weight is a percentage from 0 to 100.');
  });

  it('averages a module over the marks that are in', () => {
    expect(
      moduleAverage(
        module(1, [
          [30, 80],
          [70, null],
        ]),
      ),
    ).toBe(80);
    expect(
      moduleAverage(
        module(1, [
          [30, 80],
          [70, 60],
        ]),
      ),
    ).toBe(66);
    expect(moduleAverage(module(1, [[100, null]]))).toBeNull();
    expect(
      moduleProgress(
        module(1, [
          [30, 80],
          [70, null],
        ]),
      ),
    ).toBe(30);
  });

  it('weights a year by credits and the degree by year', () => {
    const modules = [module(2, [[100, 72]], 15), module(2, [[100, 64]], 15), module(2, [[100, 68]], 30), module(3, [[100, null]])];
    expect(yearAverage(modules, 2)).toBe(68);
    expect(yearAverage(modules, 3)).toBeNull();
    const book: GradeBook = { weights: [10, 30, 60], target: 'upper_second', modules };
    const summary = overallSummary(book);
    expect(summary.average).toBe(68);
    expect(summary.classification).toBe('upper_second');
    expect(summary.weightDone).toBe(30);
    // 60 x 100 = 6000 needed; 30 x 68 = 2040 in; 3960 / 70 remaining.
    expect(summary.neededForTarget).toBeCloseTo(3960 / 70, 5);
    expect(yearSummaries(book).map((y) => [y.year, y.marked])).toEqual([
      [1, 0],
      [2, 3],
      [3, 0],
    ]);
  });

  it('says where the degree stands', () => {
    const empty: GradeBook = { weights: [10, 30, 60], target: 'upper_second', modules: [] };
    expect(onTrackLine(empty)).toBe('Add a mark and the classification shows here.');
    const onTrack: GradeBook = {
      weights: [10, 30, 60],
      target: 'upper_second',
      modules: [module(1, [[100, 68]]), module(2, [[100, 69]])],
    };
    expect(onTrackLine(onTrack)).toMatch(/^On track for a 2:1: 68\.8% so far, 55% needed across the rest\.$/);
    const short: GradeBook = { ...onTrack, target: 'first' };
    expect(onTrackLine(short)).toMatch(/^Short of a First: 68\.8% so far, 71% needed across the rest\.$/);
    const done: GradeBook = {
      weights: [0, 50, 50],
      target: 'upper_second',
      modules: [module(2, [[100, 65]]), module(3, [[100, 63]])],
    };
    expect(onTrackLine(done)).toBe('64.0%: a 2:1, and it is in the bag.');
    const hopeless: GradeBook = {
      weights: [0, 50, 50],
      target: 'first',
      modules: [module(2, [[100, 30]])],
    };
    expect(onTrackLine(hopeless)).toContain('out of reach');
  });

  it('parses a stored book defensively', () => {
    const book = parseBook({
      weights: [0, 50, 'x'],
      target: 'first',
      modules: [
        {
          name: 'Econometrics',
          year: 2,
          semester: 1,
          credits: 15,
          assessments: [{ name: 'Exam', weight: 70, mark: 164 }, { bad: true }],
        },
        null,
      ],
    });
    expect(book.weights).toEqual([0, 50, 0]);
    expect(book.target).toBe('first');
    expect(book.modules).toHaveLength(1);
    expect(book.modules[0].assessments[0].mark).toBe(100);
    expect(book.modules[0].assessments[1].weight).toBe(0);
    expect(parseBook(null).weights).toEqual([10, 30, 60]);
  });
});

describe('the stored shape', () => {
  // A book as the website writes it to grade_books.book.
  const fromSite = {
    weights: [0, 40, 0, 60],
    target: 'first',
    modules: [
      {
        id: 'k3j9x2ab',
        name: 'Econometrics',
        year: 2,
        semester: 1,
        credits: 20,
        assessments: [
          { id: 'a1', name: 'Coursework', weight: 30, mark: 74.5 },
          { id: 'a2', name: 'Exam', weight: 70, mark: null },
        ],
      },
      {
        id: 'p0q8w7er',
        name: 'Dissertation',
        year: 4,
        semester: null,
        credits: 40,
        assessments: [{ id: 'b1', name: 'Exam', weight: 100, mark: 68 }],
      },
    ],
  };

  it('reads a website book and writes it back the same', () => {
    const book = parseBook(JSON.parse(JSON.stringify(fromSite)));
    expect(JSON.parse(JSON.stringify(book))).toEqual(fromSite);
    expect(Object.keys(book)).toEqual(['weights', 'target', 'modules']);
    expect(Object.keys(book.modules[0])).toEqual(['id', 'name', 'year', 'semester', 'credits', 'assessments']);
    expect(Object.keys(book.modules[0].assessments[0])).toEqual(['id', 'name', 'weight', 'mark']);
  });

  it('round-trips a book made in the app', () => {
    let book = emptyBook();
    const fresh = newModule(1);
    book = { ...book, modules: [{ ...fresh, name: 'Maths', assessments: [{ ...fresh.assessments[0], mark: 71 }] }] };
    book = addYear(book);
    const again = parseBook(JSON.parse(JSON.stringify(book)));
    expect(again).toEqual(book);
  });

  it('starts a module the way the website does', () => {
    const fresh = newModule(2);
    expect(fresh).toMatchObject({ name: '', year: 2, semester: null, credits: 15 });
    expect(fresh.assessments).toEqual([{ id: expect.any(String), name: 'Exam', weight: 100, mark: null }]);
  });
});

describe('the page’s controls', () => {
  it('says what the target needs', () => {
    const book: GradeBook = { weights: [10, 30, 60], target: 'upper_second', modules: [module(2, [[100, 68]])] };
    expect(targetStatus(book, overallSummary(book))).toEqual({ value: '57%', label: 'Needed for a 2:1' });
    const secured: GradeBook = {
      weights: [0, 50, 50],
      target: 'upper_second',
      modules: [module(2, [[100, 65]]), module(3, [[100, 63]])],
    };
    expect(targetStatus(secured, overallSummary(secured))).toEqual({ value: 'Secured', label: '2:1' });
    const hopeless: GradeBook = { weights: [0, 50, 50], target: 'first', modules: [module(2, [[100, 30]])] };
    expect(targetStatus(hopeless, overallSummary(hopeless)).value).toBe('Out of reach');
    const safe: GradeBook = { weights: [0, 50, 50], target: 'third', modules: [module(2, [[100, 90]])] };
    expect(targetStatus(safe, overallSummary(safe)).value).toBe('Secure');
    const missed: GradeBook = { weights: [0, 50, 50], target: 'first', modules: [module(2, [[100, 50]]), module(3, [[100, 50]])] };
    expect(targetStatus(missed, overallSummary(missed))).toEqual({ value: 'Final', label: 'No years left' });
  });

  it('matches the weights to a preset', () => {
    expect(presetKey([10, 30, 60])).toBe('10-30-60');
    expect(presetKey([0, 40, 0, 60])).toBe('placement');
    expect(presetKey([20, 30, 50])).toBe('custom');
    const book = applyTemplate(emptyBook(), 'integrated');
    expect(book.weights).toEqual([0, 20, 40, 40]);
    expect(applyTemplate(book, 'nope')).toBe(book);
    expect(setWeight(book, 1, 25).weights).toEqual([0, 25, 40, 40]);
  });

  it('adds and removes years, taking the last year’s modules with it', () => {
    const book: GradeBook = { weights: [10, 30, 60], target: 'upper_second', modules: [module(1, [[100, 60]]), module(3, [[100, 70]])] };
    const fewer = removeLastYear(book);
    expect(fewer.weights).toEqual([10, 30]);
    expect(fewer.modules.map((m) => m.year)).toEqual([1]);
    expect(removeLastYear({ ...book, weights: [100] }).weights).toEqual([100]);
    let more = book;
    for (let i = 0; i < 10; i += 1) more = addYear(more);
    expect(more.weights).toHaveLength(MAX_YEARS);
    expect(more.weights.slice(3)).toEqual([0, 0, 0]);
  });

  it('gives a new assessment what is left of the module', () => {
    const half = module(1, [[60, null]]);
    expect(addAssessment(half).assessments[1]).toMatchObject({ name: '', weight: 40, mark: null });
    expect(addAssessment(module(1, [[120, null]])).assessments[1].weight).toBe(0);
    expect(assessmentWeightsOff(half)).toBe(true);
    expect(assessmentWeightsOff(addAssessment(half))).toBe(false);
    expect(assessmentWeightsOff({ assessments: [] })).toBe(false);
  });

  it('reads typed numbers as the page does', () => {
    expect(clampMark('')).toBeNull();
    expect(clampMark('67.5')).toBe(67.5);
    expect(clampMark('67,5')).toBe(67.5);
    expect(clampMark('164')).toBe(100);
    expect(clampMark('.')).toBeNull();
    expect(readAmount('')).toBe(0);
    expect(readAmount('30')).toBe(30);
    expect(numericText('6a7.5.2')).toBe('67.52');
    expect(numericText('1,2,3')).toBe('1,23');
    expect(numericText('1.5', false)).toBe('15');
  });

  it('maps semesters and prints the bands and rows', () => {
    for (const [key] of SEMESTERS) expect(semesterKey(semesterFromKey(key))).toBe(key);
    expect(bandRanges().map((b) => `${b.label} ${b.range}`)).toEqual(['First 70+', '2:1 60 to 69', '2:2 50 to 59', 'Third 40 to 49']);
    expect(moduleSubtitle(module(1, [[100, 60]]))).toBe('15 credits · S1');
    expect(
      moduleSubtitle(
        module(1, [
          [30, 80],
          [70, null],
        ]),
      ),
    ).toBe('15 credits · S1 · 2 assessments · 30% in');
  });
});

describe('the grade book store', () => {
  const site = (): GradeBook => ({ weights: [10, 30, 60], target: 'first', modules: [] });

  function setup(fetched: () => Promise<GradeBook> = () => Promise.resolve(site())) {
    const saves: GradeBook[] = [];
    let fail = false;
    const save = jest.fn(async (_userId: string, book: GradeBook) => {
      if (fail) throw new Error('offline');
      saves.push(book);
    });
    const store = createGradeBookStore({ fetch: fetched, save, delay: 900 });
    return { store, saves, save, failNext: (value: boolean) => (fail = value) };
  }

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('loads the student’s book and nothing without a student', async () => {
    const { store } = setup();
    await store.load();
    expect(store.getState().book).toBeNull();
    store.setUser('u1');
    await store.load();
    expect(store.getState()).toMatchObject({ userId: 'u1', book: site(), loading: false, error: null, save: 'idle' });
  });

  it('saves once after the edits stop', async () => {
    const { store, saves } = setup();
    store.setUser('u1');
    await store.load();
    store.update((b) => ({ ...b, target: 'upper_second' }));
    jest.advanceTimersByTime(500);
    store.update((b) => ({ ...b, weights: [0, 50, 50] }));
    expect(store.getState().save).toBe('pending');
    jest.advanceTimersByTime(899);
    expect(saves).toHaveLength(0);
    jest.advanceTimersByTime(1);
    await Promise.resolve();
    await Promise.resolve();
    expect(saves).toEqual([{ weights: [0, 50, 50], target: 'upper_second', modules: [] }]);
    expect(store.getState().save).toBe('saved');
  });

  it('keeps an unsaved edit over a reload, and takes the website’s once saved', async () => {
    let remote = site();
    const { store } = setup(() => Promise.resolve(remote));
    store.setUser('u1');
    await store.load();
    store.update((b) => ({ ...b, target: 'third' }));
    remote = { ...remote, target: 'lower_second' };
    await store.load();
    expect(store.getState().book?.target).toBe('third');
    await store.flush();
    expect(store.hasUnsaved()).toBe(false);
    await store.load();
    expect(store.getState().book?.target).toBe('lower_second');
  });

  it('shows a failed save and saves on retry', async () => {
    const { store, saves, failNext } = setup();
    store.setUser('u1');
    await store.load();
    failNext(true);
    store.update((b) => ({ ...b, target: 'third' }));
    await store.flush();
    expect(store.getState()).toMatchObject({ save: 'failed', saveError: 'offline' });
    failNext(false);
    await store.flush();
    expect(store.getState().save).toBe('saved');
    expect(saves.at(-1)?.target).toBe('third');
  });

  it('saves an edit made during a save after it, newest last', async () => {
    let release: () => void = () => {};
    const saves: string[] = [];
    const store = createGradeBookStore({
      fetch: () => Promise.resolve(site()),
      save: (_u, book) =>
        new Promise<void>((resolve) => {
          saves.push(book.target);
          release = resolve;
        }),
    });
    store.setUser('u1');
    await store.load();
    store.update((b) => ({ ...b, target: 'third' }));
    const first = store.flush();
    store.update((b) => ({ ...b, target: 'lower_second' }));
    const second = store.flush();
    release();
    // The second save starts once the first is back.
    for (let i = 0; i < 20 && saves.length < 2; i += 1) await Promise.resolve();
    release();
    await Promise.all([first, second]);
    expect(saves).toEqual(['third', 'lower_second']);
    expect(store.getState().save).toBe('saved');
  });

  it('forgets everything when the student changes', async () => {
    const { store, save } = setup();
    store.setUser('u1');
    await store.load();
    store.update((b) => ({ ...b, target: 'third' }));
    store.setUser(null);
    jest.advanceTimersByTime(2000);
    expect(save).not.toHaveBeenCalled();
    expect(store.getState()).toMatchObject({ userId: null, book: null, save: 'idle' });
  });

  it('reports a failed first load', async () => {
    const { store } = setup(() => Promise.reject(new Error('Network request failed')));
    store.setUser('u1');
    await store.ensureLoaded();
    expect(store.getState()).toMatchObject({ book: null, loading: false, error: 'Network request failed' });
  });
});
