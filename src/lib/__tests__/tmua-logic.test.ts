/**
 * The TMUA Logic and Proof generator, ported from simplytk.com, with the website's own
 * tests (less the server's verifier and registration, which live on the website), and the
 * app's run state, extra time, exam conditions and copy.
 */
import {
  advance,
  ATOM_A,
  bestVariant,
  clockLabel,
  countDepartures,
  DRILL_NOTES,
  departureBadge,
  departureText,
  examFromParam,
  examGapText,
  EXAMPLE_ITEM,
  focusFromParam,
  focusNotice,
  formatClock,
  isRunComplete,
  LOBBY_CONVENTIONS,
  logDistraction,
  MAX_DISTRACTION_EVENTS,
  NON_AFFILIATION,
  normaliseExtraTime,
  pickAnswer,
  RELATED_GUIDES,
  runSeconds,
  skipItem,
  splitStatement,
  startRun,
  TMUA_LOGIC_LOBBY,
  TMUA_LOGIC_SUBTITLE,
  TMUA_LOGIC_TITLE,
  withExtraTime,
  ATOM_B,
  CONDITION_OPTIONS,
  CONDITION_PAIRS,
  CORRECT_PROOF,
  DOMAIN_WINDOW,
  generateTmuaLogicSession,
  isNegationOf,
  isTmuaLogicItem,
  NEGATION_SHAPES,
  PROOF_EXERCISES,
  REWORDING_SHAPES,
  sameMeaning,
  SUBSET_OPTIONS,
  subsetOption,
  TMUA_CONDITIONS,
  TMUA_LOGIC_DURATION,
  TMUA_LOGIC_ITEM_COUNT,
  TMUA_LOGIC_MAX_SCORE,
  TMUA_LOGIC_PLAN,
  TMUA_LOGIC_TOPICS,
  truthOf,
  type Condition,
  type TmuaLogicItem,
} from '@/lib/tmua-logic';

/** A seeded generator, so any failure names a reproducible run. */
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const RUNS = Array.from({ length: 60 }, (_, index) => generateTmuaLogicSession(seeded(index + 1)));
const ITEMS = RUNS.flat();

/** Every condition by its own text, so an item can be read back into conditions. */
const BY_TEXT = new Map<string, Condition>(
  Object.values(TMUA_CONDITIONS).map((c) => [c.text, c as Condition]),
);

/** An independent check of "for every n, if a then b" over a much wider window. */
function holdsWide(domain: "positive" | "integer", a: Condition, b: Condition): boolean {
  const [lo, hi] = domain === "positive" ? [1, 20000] : [-20000, 20000];
  for (let n = lo; n <= hi; n += 1) if (a.test(n) && !b.test(n)) return false;
  return true;
}

function domainOf(text: string): "positive" | "integer" {
  return text.includes("positive integer") ? "positive" : "integer";
}

describe("the constants", () => {
  it("runs sixteen items in twenty minutes, one point each", () => {
    expect(TMUA_LOGIC_ITEM_COUNT).toBe(16);
    expect(TMUA_LOGIC_DURATION).toBe(1200);
    expect(TMUA_LOGIC_MAX_SCORE).toBe(TMUA_LOGIC_ITEM_COUNT);
    expect(TMUA_LOGIC_PLAN).toHaveLength(TMUA_LOGIC_ITEM_COUNT);
  });

  it("covers every topic in a run and goes easiest first", () => {
    expect(new Set(TMUA_LOGIC_PLAN.map((slot) => slot.topic))).toEqual(new Set(TMUA_LOGIC_TOPICS));
    const tiers = TMUA_LOGIC_PLAN.map((slot) => slot.tier);
    expect([...tiers].sort((x, y) => x - y)).toEqual(tiers);
  });

  it("uses the TMUA's eight subset options and four condition verdicts", () => {
    expect(SUBSET_OPTIONS).toHaveLength(8);
    expect(new Set(SUBSET_OPTIONS).size).toBe(8);
    expect(CONDITION_OPTIONS).toHaveLength(4);
    expect(subsetOption(false, false, false)).toBe("None of them");
    expect(subsetOption(true, false, true)).toBe("I and III only");
    expect(subsetOption(true, true, true)).toBe("I, II and III");
  });
});

describe("the curated pairs", () => {
  it("state each direction correctly, checked on a window ten times wider", () => {
    for (const pair of CONDITION_PAIRS) {
      expect(holdsWide(pair.domain, pair.a, pair.b)).toBe(pair.ab != null);
      expect(holdsWide(pair.domain, pair.b, pair.a)).toBe(pair.ba != null);
      expect(truthOf(pair.domain, pair.a, pair.b)).toBe(pair.ab != null);
      expect(truthOf(pair.domain, pair.b, pair.a)).toBe(pair.ba != null);
    }
  });

  it("include every verdict on conditions in both orders", () => {
    const verdicts = new Set<string>();
    for (const pair of CONDITION_PAIRS) {
      for (const [a, b] of [
        [pair.a, pair.b],
        [pair.b, pair.a],
      ]) {
        const sufficient = truthOf(pair.domain, a, b);
        const necessary = truthOf(pair.domain, b, a);
        verdicts.add(`${necessary}/${sufficient}`);
      }
    }
    expect(verdicts).toEqual(new Set(["true/true", "true/false", "false/true", "false/false"]));
  });

  it("keep the windows wide enough to see every threshold and remainder", () => {
    expect(DOMAIN_WINDOW.positive[1]).toBeGreaterThanOrEqual(1000);
    expect(DOMAIN_WINDOW.integer[0]).toBeLessThanOrEqual(-1000);
  });
});

describe("issued items", () => {
  it("are complete runs that the page and the verifier can read", () => {
    for (const run of RUNS) {
      expect(run).toHaveLength(TMUA_LOGIC_ITEM_COUNT);
      for (const item of run) {
        expect(isTmuaLogicItem(item)).toBe(true);
        expect(new Set(item.options).size).toBe(item.options.length);
        expect(item.options.length).toBeGreaterThanOrEqual(4);
        expect(item.options.length).toBeLessThanOrEqual(8);
        expect(item.explanation.length).toBeGreaterThan(40);
      }
    }
  });

  it("never repeat an item within a run", () => {
    for (const run of RUNS) {
      const keys = run.map((item) => `${item.context.join("|")}${item.statements.join("|")}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it("use no em dash, no en dash, no stray placeholder and no wrong article", () => {
    for (const item of ITEMS) {
      const text = [
        ...item.context,
        ...item.statements,
        item.question,
        ...item.options,
        item.explanation,
      ].join("\n");
      expect(text).not.toContain(String.fromCharCode(0x2014));
      expect(text).not.toContain(String.fromCharCode(0x2013));
      expect(text).not.toMatch(/undefined|null|NaN|\$\{/);
      expect(text).not.toMatch(/\ba integer\b/);
    }
  });

  it("reproduce from a seed", () => {
    expect(generateTmuaLogicSession(seeded(42))).toEqual(generateTmuaLogicSession(seeded(42)));
  });

  it("weight a focused run toward its topic", () => {
    for (const topic of TMUA_LOGIC_TOPICS) {
      const run = generateTmuaLogicSession(seeded(9), topic);
      expect(run).toHaveLength(TMUA_LOGIC_ITEM_COUNT);
      expect(run.filter((item) => item.topic === topic).length).toBeGreaterThanOrEqual(8);
    }
  });

  it("rejects malformed rows", () => {
    expect(isTmuaLogicItem(null)).toBe(false);
    expect(isTmuaLogicItem({ ...ITEMS[0], answer: "not an option" })).toBe(false);
    expect(isTmuaLogicItem({ ...ITEMS[0], topic: "other" })).toBe(false);
  });
});

function itemsOf(topic: TmuaLogicItem["topic"]): TmuaLogicItem[] {
  const items = ITEMS.filter((item) => item.topic === topic);
  expect(items.length).toBeGreaterThan(10);
  return items;
}

describe("every computed answer, recomputed independently", () => {
  it("counterexamples: exactly one option makes P true and Q false", () => {
    for (const item of itemsOf("counterexample")) {
      const match = /^For every (positive integer|integer) n, if (.+), then (.+)\.$/.exec(
        item.context[0],
      );
      expect(match).toBeTruthy();
      const a = BY_TEXT.get(match![2])!;
      const b = BY_TEXT.get(match![3])!;
      expect(a && b).toBeTruthy();
      const counterexamples = item.options.filter((option) => {
        const n = Number(option.replace("n = ", ""));
        return a.test(n) && !b.test(n);
      });
      expect(counterexamples).toEqual([item.answer]);
      // The classic wrong answer is on offer: a value where P is false too.
      expect(
        item.options.some((option) => {
          const n = Number(option.replace("n = ", ""));
          return !a.test(n) && !b.test(n);
        })).toBe(true);
    }
  });

  it("conditions: the verdict matches both directions", () => {
    const seen = new Set<string>();
    for (const item of itemsOf("conditions")) {
      const domain = domainOf(item.context[0]);
      const a = BY_TEXT.get(item.context[1].replace("P: ", ""))!;
      const b = BY_TEXT.get(item.context[2].replace("Q: ", ""))!;
      const sufficient = holdsWide(domain, a, b);
      const necessary = holdsWide(domain, b, a);
      const expected =
        necessary && sufficient
          ? CONDITION_OPTIONS[0]
          : necessary
            ? CONDITION_OPTIONS[1]
            : sufficient
              ? CONDITION_OPTIONS[2]
              : CONDITION_OPTIONS[3];
      expect(item.answer).toBe(expected);
      seen.add(item.answer);
    }
    expect(seen.size).toBe(4);
  });

  it("converse: I and III agree, II is the reverse direction", () => {
    for (const item of itemsOf("converse")) {
      const match =
        /^Consider the statement: for every (positive integer|integer) n, if (.+), then (.+)\.$/.exec(
          item.context[0],
        );
      expect(match).toBeTruthy();
      const domain = match![1] === "positive integer" ? "positive" : "integer";
      const a = BY_TEXT.get(match![2])!;
      const b = BY_TEXT.get(match![3])!;
      const forward = holdsWide(domain, a, b);
      const backward = holdsWide(domain, b, a);
      expect(item.answer).toBe(subsetOption(forward, backward, forward));
    }
  });

  it("only if: I is 'if B then A', II is 'if A then B', III needs both", () => {
    for (const item of itemsOf("only_if")) {
      const match = /^I For every (positive integer|integer) n, (.+) if (.+)\.$/.exec(
        item.statements[0],
      );
      expect(match).toBeTruthy();
      const domain = match![1] === "positive integer" ? "positive" : "integer";
      const a = BY_TEXT.get(match![2])!;
      const b = BY_TEXT.get(match![3])!;
      const ab = holdsWide(domain, a, b);
      const ba = holdsWide(domain, b, a);
      expect(item.answer).toBe(subsetOption(ba, ab, ab && ba));
    }
  });

  it("negation: the answer is the one option opposite to the statement in every world", () => {
    for (const shape of NEGATION_SHAPES) {
      expect(isNegationOf(shape.correct, shape.statement)).toBe(true);
      for (const wrong of shape.distractors) {
        expect(isNegationOf(wrong, shape.statement)).toBe(false);
        expect(sameMeaning(wrong, shape.correct)).toBe(false);
      }
    }
    for (const item of itemsOf("negation")) {
      expect(item.options).toHaveLength(5);
      expect(item.options).toContain(item.answer);
    }
  });

  it("equivalence: the rewordings mean what the generator says they mean", () => {
    const base = { quant: null, body: { op: "implies", x: ATOM_A, y: ATOM_B } } as const;
    const same = REWORDING_SHAPES.filter((r) =>
      sameMeaning({ quant: null, body: r.meaning }, base),
    );
    // B if A, A only if B, the contrapositive, not A or B, A sufficient for B, B necessary for A.
    expect(same).toHaveLength(6);
    const everyday = { a: "x", aNot: "not x", b: "y", bNot: "not y" };
    const sameText = new Set(same.map((r) => r.write(everyday)));
    expect(sameText).toEqual(
      new Set([
        "Y if x.",
        "X only if y.",
        "If not y, then not x.",
        "Not x or y.",
        '"X" is a sufficient condition for "y".',
        '"Y" is a necessary condition for "x".',
      ]),
    );
    for (const item of itemsOf("equivalence")) expect(SUBSET_OPTIONS).toContain(item.answer);
  });
});

describe("the proof exercises", () => {
  it("each have a reachable answer and enough of them for a focused run", () => {
    expect(PROOF_EXERCISES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(PROOF_EXERCISES.map((p) => p.id)).size).toBe(PROOF_EXERCISES.length);
    for (const exercise of PROOF_EXERCISES) {
      const options = exercise.options ?? [
        CORRECT_PROOF,
        ...exercise.lines.map(
          (_, i) => `The first error is in line ${["I", "II", "III", "IV", "V", "VI", "VII"][i]}`,
        ),
      ];
      expect(options).toContain(exercise.answer);
      expect(exercise.explanation.length).toBeGreaterThan(40);
    }
  });

  it("mix correct arguments with flawed ones", () => {
    const correct = PROOF_EXERCISES.filter((p) => p.answer === CORRECT_PROOF).length;
    expect(correct).toBeGreaterThanOrEqual(3);
    expect(PROOF_EXERCISES.length - correct).toBeGreaterThanOrEqual(8);
  });

  it("keep the arithmetic they rely on right", () => {
    expect(40 * 40 + 40 + 41).toBe(41 * 41);
    expect([1, 2, 3].map((n) => n * n + n + 41)).toEqual([43, 47, 53]);
    // (x + 3)² - (x - 3)² is 12x, so the student's 18 is wrong.
    for (const x of [-2, 0, 1, 5]) expect((x + 3) ** 2 - (x - 3) ** 2).toBe(12 * x);
    // x = -1 is not a solution of √(x + 2) = x, and x = 2 is.
    expect(Math.sqrt(-1 + 2)).not.toBe(-1);
    expect(Math.sqrt(2 + 2)).toBe(2);
  });
});

describe('a run in the app', () => {
  const run = generateTmuaLogicSession(seeded(7));
  const wrongOf = (item: TmuaLogicItem) => item.options.find((option) => option !== item.answer)!;

  it('scores a right pick, keeps a wrong one for the review and moves on after the verdict', () => {
    let state = startRun(run);
    state = pickAnswer(state, run[0].answer);
    expect(state.correct).toBe(1);
    expect(state.picked).toBe(run[0].answer);
    expect(state.index).toBe(0);
    // A second pick while the verdict shows is ignored.
    expect(pickAnswer(state, wrongOf(run[0]))).toBe(state);
    expect(skipItem(state)).toBe(state);
    state = advance(state);
    expect(state.index).toBe(1);
    expect(state.picked).toBeNull();

    state = advance(pickAnswer(state, wrongOf(run[1])));
    expect(state.wrong).toBe(1);
    expect(state.review).toEqual([{ item: run[1], picked: wrongOf(run[1]) }]);

    state = skipItem(state);
    expect(state.index).toBe(3);
    expect(state.skipped).toBe(1);
    expect(state.review[1]).toEqual({ item: run[2], picked: null });
  });

  it('ignores an option that is not on the item', () => {
    const state = startRun(run);
    expect(pickAnswer(state, 'not an option')).toBe(state);
  });

  it('ends once every item is done, with one point per right answer and nothing off', () => {
    let state = startRun(run);
    run.forEach((item, i) => {
      state = advance(pickAnswer(state, i % 2 === 0 ? item.answer : wrongOf(item)));
      expect(isRunComplete(state)).toBe(i === run.length - 1);
    });
    expect(state.correct).toBe(TMUA_LOGIC_ITEM_COUNT / 2);
    expect(state.wrong).toBe(TMUA_LOGIC_ITEM_COUNT / 2);
    expect(state.review).toHaveLength(TMUA_LOGIC_ITEM_COUNT / 2);
    expect(pickAnswer(state, run[0].answer)).toBe(state);
  });

  it('reads the focus and exam links the website uses', () => {
    expect(focusFromParam('negation')).toBe('negation');
    expect(focusFromParam(['proof'])).toBe('proof');
    expect(focusFromParam('other')).toBeNull();
    expect(focusFromParam(undefined)).toBeNull();
    expect(focusFromParam('x'.repeat(41))).toBeNull();
    expect(examFromParam('1')).toBe(true);
    expect(examFromParam('true')).toBe(true);
    expect(examFromParam('0')).toBe(false);
    expect(examFromParam(undefined)).toBe(false);
  });
});

describe('extra time', () => {
  it('stretches the twenty minutes and rounds up', () => {
    expect(runSeconds(0)).toBe(1200);
    expect(runSeconds(25)).toBe(1500);
    expect(runSeconds(50)).toBe(1800);
    expect(withExtraTime(90, 25)).toBe(113);
    expect(clockLabel(0)).toBe('20 min');
    expect(clockLabel(25)).toBe('25 min (25% extra time)');
  });

  it('reads only the offered percentages', () => {
    expect(normaliseExtraTime('25')).toBe(25);
    expect(normaliseExtraTime(50)).toBe(50);
    expect(normaliseExtraTime('30')).toBe(0);
    expect(normaliseExtraTime(null)).toBe(0);
  });

  it('keeps exam and extra-time bests apart', () => {
    expect(new Set([bestVariant(false, 0), bestVariant(true, 0), bestVariant(false, 25)]).size).toBe(3);
  });

  it('formats the clock', () => {
    expect(formatClock(1200)).toBe('20:00');
    expect(formatClock(59.2)).toBe('1:00');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('exam conditions', () => {
  it('counts leaving the app once, however many callbacks fire', () => {
    const events = [
      { type: 'blur' as const, t: 1000 },
      { type: 'hidden' as const, t: 1200 },
      { type: 'blur' as const, t: 9000 },
    ];
    expect(countDepartures(events)).toBe(2);
    expect(countDepartures([])).toBe(0);
  });

  it('caps the log', () => {
    let events: { type: 'hidden' | 'blur'; t: number }[] = [];
    for (let i = 0; i < MAX_DISTRACTION_EVENTS + 10; i += 1) events = logDistraction(events, { type: 'hidden', t: i * 2000 });
    expect(events).toHaveLength(MAX_DISTRACTION_EVENTS);
  });

  it('words the result as the website does', () => {
    expect(departureText(0)).toBe('You stayed on the test the whole way through.');
    expect(departureText(2)).toContain('2 times');
    expect(departureBadge(1)).toBe('Left the app once');
    expect(examGapText(null, 10)).toBeNull();
    expect(examGapText(8, null)).toContain('Closed-book best: 8');
    expect(examGapText(10, 10)).toContain('No gap');
    expect(examGapText(8, 10)).toContain('a 20% gap');
  });
});

describe('the copy', () => {
  it('has no em dash, no en dash and nothing for sale', () => {
    const text = [
      TMUA_LOGIC_TITLE,
      TMUA_LOGIC_SUBTITLE,
      TMUA_LOGIC_LOBBY,
      NON_AFFILIATION,
      ...DRILL_NOTES.flatMap((note) => [note.title, ...note.paragraphs]),
      ...LOBBY_CONVENTIONS.map((c) => c.text),
      ...RELATED_GUIDES.map((g) => g.title),
      ...TMUA_LOGIC_TOPICS.map((topic) => focusNotice(topic)),
      ...EXAMPLE_ITEM.context,
      EXAMPLE_ITEM.explanation,
      departureText(1),
      departureText(3),
      examGapText(8, 10)!,
      examGapText(10, 10)!,
      examGapText(8, null)!,
    ].join('\n');
    expect(text).not.toContain(String.fromCharCode(0x2014));
    expect(text).not.toContain(String.fromCharCode(0x2013));
    expect(text).not.toMatch(/£|\$\d|price|checkout|subscribe|premium/i);
  });

  it('keeps the example a real item with its answer on offer', () => {
    expect(isTmuaLogicItem(EXAMPLE_ITEM)).toBe(true);
  });

  it('splits a labelled statement', () => {
    expect(splitStatement('III n is a multiple of 4')).toEqual({ label: 'III', text: 'n is a multiple of 4' });
  });
});
