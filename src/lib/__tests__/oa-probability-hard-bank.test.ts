
import {
  closestLabel,
  differenceProbability,
  distinctDigitCount,
  exactTotalProbability,
  expectedPowerOfTotal,
  expectedStopSum,
  expectedUnpaired,
  generateProbabilityHardProblem,
  generateProbabilityHardSession,
  gridEscapeTime,
  handAvoids,
  lastRollProbability,
  martingaleBets,
  martingaleWin,
  polygonMeetTime,
  PROBABILITY_HARD_BUILDERS,
  PROBABILITY_HARD_DURATION,
  PROBABILITY_HARD_QUESTIONS,
  PROBABILITY_HARD_SECONDS_PER_QUESTION,
  ruinWithin,
  runProbability,
  toClosestOptions,
} from "../oa/probability-hard-bank";
import {
  buildProbabilityOptions,
  combinations,
  labelValue,
  PROBABILITY_BUILDERS,
  PROBABILITY_OPTIONS,
  type ProbabilityHardFamily,
  type ProbabilityProblem,
} from "../oa/probability-bank";

/**
 * As with the ramped bank, nothing here checks a formula against itself.
 * Every family is re-derived a second way (enumerate the sample space, solve
 * the linear system by elimination, walk the chain forwards where the
 * generator walked it backwards) and compared with what the generator says.
 */

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = 0; i < 8; i += 1) next();
  return next;
}

function sample(family: ProbabilityHardFamily, count = 60): ProbabilityProblem[] {
  const builder = PROBABILITY_HARD_BUILDERS[family];
  return Array.from({ length: count }, (_, i) => builder(seeded(i * 7919 + 13)));
}

const HARD_FAMILIES = Object.keys(PROBABILITY_HARD_BUILDERS) as ProbabilityHardFamily[];

describe("pair removal", () => {
  it("matches E|H - T| summed over the binomial distribution built by Pascal's rule", () => {
    for (const problem of sample("pair_removal")) {
      const n = problem.params.coins;
      // Build the distribution of heads additively rather than with C(n, k).
      let dist = [1];
      for (let toss = 0; toss < n; toss += 1) {
        const next = new Array<number>(dist.length + 1).fill(0);
        for (let k = 0; k < dist.length; k += 1) {
          next[k] += dist[k] / 2;
          next[k + 1] += dist[k] / 2;
        }
        dist = next;
      }
      let expected = 0;
      for (let k = 0; k <= n; k += 1) expected += dist[k] * Math.abs(2 * k - n);
      expect(problem.answer).toBeCloseTo(expected, 6);
      // And it sits near the normal approximation sqrt(2n / pi).
      expect(problem.answer / Math.sqrt((2 * n) / Math.PI)).toBeGreaterThan(0.95);
      expect(problem.answer / Math.sqrt((2 * n) / Math.PI)).toBeLessThan(1.05);
    }
    expect(expectedUnpaired(2)).toBeCloseTo(1, 12);
  });
});

describe("distinct digits", () => {
  it("matches a brute force over every number in range", () => {
    for (const problem of sample("distinct_digits", 30)) {
      const { digits, fixedLength } = problem.params;
      const low = fixedLength ? 10 ** (digits - 1) : 1;
      const high = fixedLength ? 10 ** digits - 1 : 10 ** digits;
      let hits = 0;
      for (let n = low; n <= high; n += 1) {
        const text = String(n);
        if (new Set(text).size === text.length) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((100 * hits) / (high - low + 1), 9);
    }
    expect(distinctDigitCount(2)).toBe(81);
    expect(distinctDigitCount(3)).toBe(648);
  });
});

describe("stop sum", () => {
  it("matches a chain that tracks mass and accumulated sum roll by roll", () => {
    const rules = [[6], [1], [5, 6], [1, 2], [4, 5, 6], [2, 4, 6]];
    for (const problem of sample("stop_sum")) {
      const faces = rules[problem.params.ruleIndex];
      const includeStop = problem.params.includeStop === 1;
      // mass: probability the game is still going; carried: E[sum so far; still going].
      let mass = 1;
      let carried = 0;
      let expected = 0;
      for (let roll = 0; roll < 2000 && mass > 1e-16; roll += 1) {
        let nextMass = 0;
        let nextCarried = 0;
        for (let face = 1; face <= 6; face += 1) {
          if (faces.includes(face)) {
            expected += carried / 6 + (includeStop ? (mass * face) / 6 : 0);
          } else {
            nextMass += mass / 6;
            nextCarried += carried / 6 + (mass * face) / 6;
          }
        }
        mass = nextMass;
        carried = nextCarried;
      }
      expect(problem.answer).toBeCloseTo(expected, 8);
    }
    expect(expectedStopSum([6], true)).toBeCloseTo(21, 12);
    expect(expectedStopSum([5, 6], false)).toBeCloseTo(5, 12);
  });
});

describe("repeat stop", () => {
  it("matches a chain over the last face shown", () => {
    for (const problem of sample("repeat_stop")) {
      const { faces, askSum } = problem.params;
      // After the first roll: mass on each last face, with accumulated sum.
      let mass = 1;
      let carried = (faces + 1) / 2;
      let rolls = 1;
      let expectedRolls = 0;
      let expectedSum = 0;
      for (let step = 0; step < 4000 && mass > 1e-16; step += 1) {
        rolls += 1;
        // One face in `faces` matches and stops; the rest continue.
        const stopMass = mass / faces;
        // The stopping roll shows the same value as the last roll, whose
        // conditional mean is (faces + 1) / 2 by symmetry.
        expectedRolls += stopMass * rolls;
        expectedSum += carried / faces + stopMass * ((faces + 1) / 2);
        const goMass = mass - stopMass;
        carried = carried * ((faces - 1) / faces) + goMass * ((faces + 1) / 2);
        mass = goMass;
      }
      expect(problem.answer).toBeCloseTo(askSum ? expectedSum : expectedRolls, 6);
    }
  });

  it("produces the 24.5 candidates report, which is on no list and reads as the nearest round value", () => {
    // Keep drawing until the builder lands on six faces and the sum.
    let found = 0;
    const read = new Set<string>();
    for (let seed = 0; seed < 400; seed += 1) {
      const problem = PROBABILITY_HARD_BUILDERS.repeat_stop(seeded(seed));
      if (problem.params.faces !== 6 || problem.params.askSum !== 1) continue;
      found += 1;
      expect(problem.answer).toBe(24.5);
      const closest = toClosestOptions(problem, seeded(seed));
      expect(closest.options).not.toContain("24.5");
      expect(Math.abs(labelValue(closest.answerLabel) - 24.5)).toBeLessThanOrEqual(4.5);
      expect(
        closest.working.startsWith(
          `Exactly 24.5, so the closest option is ${closest.answerLabel}.`,
        )).toBe(true);
      read.add(closest.answerLabel);
    }
    expect(found).toBeGreaterThan(5);
    // Mostly 25, off a list in fives; sometimes 24 or 20, off a doubling one.
    expect(read.has("25")).toBe(true);
  });
});

describe("three in a row", () => {
  it("matches an enumeration of every toss sequence", () => {
    for (const problem of sample("three_in_row", 30)) {
      const { tosses, run } = problem.params;
      let hits = 0;
      for (let bits = 0; bits < 2 ** tosses; bits += 1) {
        let longest = 1;
        let current = 1;
        for (let i = 1; i < tosses; i += 1) {
          if (((bits >> i) & 1) === ((bits >> (i - 1)) & 1)) current += 1;
          else current = 1;
          longest = Math.max(longest, current);
        }
        if (longest >= run) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((100 * hits) / 2 ** tosses, 9);
    }
    expect(runProbability(3, 3)).toBeCloseTo(0.25, 12);
  });
});

describe("hand free", () => {
  it("matches the hypergeometric count", () => {
    const counts = [4, 12, 13];
    for (const problem of sample("hand_free")) {
      const { size, typeIndex, some } = problem.params;
      const count = counts[typeIndex];
      const none = combinations(52 - count, size) / combinations(52, size);
      expect(problem.answer).toBeCloseTo(100 * (some ? 1 - none : none), 9);
    }
    expect(handAvoids(13, 4)).toBeCloseTo(combinations(48, 13) / combinations(52, 13), 12);
  });
});

describe("shared pick", () => {
  it("matches an enumeration of the friend's picks against a fixed pick", () => {
    for (const problem of sample("shared_pick")) {
      const { n, m, some } = problem.params;
      let total = 0;
      let disjoint = 0;
      // Every m-subset of {0..n-1}, tested against {0..m-1}.
      const walk = (start: number, chosen: number[]) => {
        if (chosen.length === m) {
          total += 1;
          if (chosen.every((x) => x >= m)) disjoint += 1;
          return;
        }
        for (let x = start; x < n; x += 1) walk(x + 1, [...chosen, x]);
      };
      walk(0, []);
      const none = disjoint / total;
      expect(problem.answer).toBeCloseTo(100 * (some ? 1 - none : none), 9);
    }
  });
});

describe("grid escape", () => {
  /** Dense Gaussian elimination on the interior squares' hitting times. */
  function solveByElimination(size: number): number {
    const inner = size - 2;
    const count = inner * inner;
    const id = (r: number, c: number) => r * inner + c;
    const matrix = Array.from({ length: count }, () => new Array<number>(count + 1).fill(0));
    for (let r = 0; r < inner; r += 1) {
      for (let c = 0; c < inner; c += 1) {
        const row = matrix[id(r, c)];
        row[id(r, c)] = 1;
        row[count] = 1;
        for (const [dr, dc] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nc >= 0 && nr < inner && nc < inner) row[id(nr, nc)] -= 0.25;
        }
      }
    }
    for (let col = 0; col < count; col += 1) {
      let pivot = col;
      for (let r = col + 1; r < count; r += 1) {
        if (Math.abs(matrix[r][col]) > Math.abs(matrix[pivot][col])) pivot = r;
      }
      [matrix[col], matrix[pivot]] = [matrix[pivot], matrix[col]];
      for (let r = 0; r < count; r += 1) {
        if (r === col) continue;
        const factor = matrix[r][col] / matrix[col][col];
        if (factor === 0) continue;
        for (let k = col; k <= count; k += 1) matrix[r][k] -= factor * matrix[col][k];
      }
    }
    const start = Math.floor((inner - 1) / 2);
    return matrix[id(start, start)][count] / matrix[id(start, start)][id(start, start)];
  }

  it("matches the system solved by elimination", () => {
    for (const size of [5, 6, 7, 8, 9, 10, 11]) {
      expect(gridEscapeTime(size)).toBeCloseTo(solveByElimination(size), 6);
    }
    for (const problem of sample("grid_escape", 20)) {
      expect(problem.answer).toBeCloseTo(solveByElimination(problem.params.size), 6);
    }
  });

  it("gives 4.5 on a 5 by 5 grid, by hand", () => {
    // c = 1 + e; e = 1 + c/4 + o/2; o = 1 + e/2, which solves to c = 4.5.
    expect(gridEscapeTime(5)).toBeCloseTo(4.5, 8);
  });
});

describe("polygon meet", () => {
  /**
   * Hitting time to "same vertex" over the joint positions, by relaxation.
   * Only states an even distance apart are solved: an odd separation never
   * changes parity, so those tokens never meet and their times diverge.
   */
  function jointChain(vertices: number, apart: number): number {
    const times = new Array<number>(vertices * vertices).fill(0);
    const id = (a: number, b: number) => a * vertices + b;
    const reachable = (a: number, b: number) => (((b - a) % vertices) + vertices) % 2 === 0;
    for (let sweep = 0; sweep < 100_000; sweep += 1) {
      let delta = 0;
      for (let a = 0; a < vertices; a += 1) {
        for (let b = 0; b < vertices; b += 1) {
          if (a === b || !reachable(a, b)) continue;
          let total = 1;
          for (const da of [1, -1]) {
            for (const db of [1, -1]) {
              const na = (a + da + vertices) % vertices;
              const nb = (b + db + vertices) % vertices;
              total += (na === nb ? 0 : times[id(na, nb)]) / 4;
            }
          }
          delta = Math.max(delta, Math.abs(total - times[id(a, b)]));
          times[id(a, b)] = total;
        }
      }
      if (delta < 1e-10) break;
    }
    return times[id(0, apart)];
  }

  it("matches the joint chain", () => {
    const solved = new Map<string, number>();
    for (const problem of sample("polygon_meet", 30)) {
      const { vertices, apart } = problem.params;
      const key = `${vertices}:${apart}`;
      if (!solved.has(key)) solved.set(key, jointChain(vertices, apart));
      expect(problem.answer).toBeCloseTo(solved.get(key)!, 6);
    }
    expect(polygonMeetTime(8, 4)).toBe(8);
    expect(polygonMeetTime(4, 2)).toBe(2);
  });
});

describe("martingale", () => {
  it("matches an enumeration of the bet sequences", () => {
    for (const problem of sample("martingale")) {
      const { bets, p, askBets } = problem.params;
      let win = 0;
      let expectedBets = 0;
      // Win on bet i after i - 1 losses, or lose all of them.
      for (let i = 1; i <= bets; i += 1) {
        const chance = (1 - p) ** (i - 1) * p;
        win += chance;
        expectedBets += chance * i;
      }
      expectedBets += (1 - p) ** bets * bets;
      expect(problem.answer).toBeCloseTo(askBets ? expectedBets : 100 * win, 9);
    }
    expect(martingaleWin(6, 0.5)).toBeCloseTo(63 / 64, 12);
    expect(martingaleBets(3, 0.5)).toBeCloseTo(1.75, 12);
  });
});

describe("overshoot", () => {
  it("matches a backward recursion from the stopping line", () => {
    for (const problem of sample("overshoot", 40)) {
      const { target, askExact, face } = problem.params;
      const memo = new Map<number, number>();
      const from = (s: number): number => {
        if (memo.has(s)) return memo.get(s)!;
        let p = 0;
        for (let roll = 1; roll <= 6; roll += 1) {
          const next = s + roll;
          if (next >= target)
            p += (askExact ? (next === target ? 1 : 0) : roll === face ? 1 : 0) / 6;
          else p += from(next) / 6;
        }
        memo.set(s, p);
        return p;
      };
      expect(problem.answer).toBeCloseTo(100 * from(0), 9);
    }
    // Far from the start the last roll is size-biased: a 6 ends it 6/21 of the time.
    expect(lastRollProbability(1000, 6)).toBeCloseTo(6 / 21, 6);
    expect(exactTotalProbability(1000)).toBeCloseTo(2 / 7, 6);
  });
});

describe("digit difference", () => {
  it("matches a brute force over every ordered pair", () => {
    for (const problem of sample("digit_difference", 12)) {
      const { digits, bandIndex } = problem.params;
      const bands =
        digits === 3
          ? [
              [0, 9],
              [10, 99],
              [100, 899],
            ]
          : [
              [0, 9],
              [10, 89],
            ];
      const [low, high] = bands[bandIndex];
      const from = 10 ** (digits - 1);
      const to = 10 ** digits - 1;
      let hits = 0;
      for (let a = from; a <= to; a += 1) {
        for (let b = from; b <= to; b += 1) {
          const d = Math.abs(a - b);
          if (d >= low && d <= high) hits += 1;
        }
      }
      const range = to - from + 1;
      expect(problem.answer).toBeCloseTo((100 * hits) / (range * range), 9);
    }
    expect(differenceProbability(2, 0, 89)).toBeCloseTo(1, 12);
  });
});

describe("bankrupt in", () => {
  it("matches an enumeration of every path", () => {
    for (const problem of sample("bankrupt_in", 40)) {
      const { start, rolls } = problem.params;
      let broke = 0;
      for (let bits = 0; bits < 2 ** rolls; bits += 1) {
        let wealth = start;
        for (let i = 0; i < rolls; i += 1) {
          wealth += (bits >> i) & 1 ? 1 : -1;
          if (wealth === 0) {
            broke += 1;
            break;
          }
        }
      }
      expect(problem.answer).toBeCloseTo((100 * broke) / 2 ** rolls, 9);
    }
    expect(ruinWithin(1, 1)).toBeCloseTo(0.5, 12);
  });
});

describe("power of total", () => {
  it("matches an enumeration of the dice", () => {
    for (const problem of sample("power_sum", 20)) {
      const { dice, base } = problem.params;
      let total = 0;
      const outcomes = 6 ** dice;
      for (let code = 0; code < outcomes; code += 1) {
        let sum = 0;
        let rest = code;
        for (let d = 0; d < dice; d += 1) {
          sum += (rest % 6) + 1;
          rest = Math.floor(rest / 6);
        }
        total += base ** sum;
      }
      expect(problem.answer).toBeCloseTo(total / outcomes, 6);
    }
    expect(expectedPowerOfTotal(3, 2)).toBe(9261);
  });
});

describe("builder options", () => {
  const everyProblem = (): ProbabilityProblem[] =>
    HARD_FAMILIES.flatMap((family) => sample(family, 40));

  it("always offers exactly five distinct options that include the answer once", () => {
    for (const problem of everyProblem()) {
      expect(problem.options).toHaveLength(PROBABILITY_OPTIONS);
      expect(new Set(problem.options).size).toBe(PROBABILITY_OPTIONS);
      expect(problem.options.filter((option) => option === problem.answerLabel)).toHaveLength(1);
    }
  });

  it("keeps percentages inside 0 to 100 and counts above zero", () => {
    for (const problem of everyProblem()) {
      for (const option of problem.options) {
        const value = labelValue(option);
        expect(value).toBeGreaterThanOrEqual(0);
        if (problem.unit === "percent") expect(value).toBeLessThanOrEqual(100);
        else expect(value).toBeGreaterThan(0);
      }
    }
  });

  it("lists options in ascending order", () => {
    for (const problem of everyProblem()) {
      const values = problem.options.map(labelValue);
      for (let i = 1; i < values.length; i += 1) expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });
});

/** How far out an estimate can be, as a share of the answer, and still pick the right option. */
function slackOf(problem: ProbabilityProblem): number {
  const right = labelValue(problem.answerLabel);
  const room =
    problem.unit === "percent" ? Math.min(problem.answer, 100 - problem.answer) : problem.answer;
  let slack = Infinity;
  for (const option of problem.options) {
    if (option === problem.answerLabel) continue;
    const value = labelValue(option);
    const boundary = (value + right) / 2;
    slack = Math.min(slack, ((boundary - problem.answer) * Math.sign(value - right)) / room);
  }
  return slack;
}

describe("closest options", () => {
  const everyFamily = () =>
    [
      ...HARD_FAMILIES.flatMap((family) => sample(family, 60)),
      ...Object.values(PROBABILITY_BUILDERS).flatMap((builder) =>
        Array.from({ length: 30 }, (_, i) => builder(seeded(i * 104729 + 7))),
      ),
    ].map((problem, i) => toClosestOptions(problem, seeded(i)));

  it("still writes the fallback's values to two significant figures", () => {
    expect(closestLabel(24.5, "value")).toBe("25");
    expect(closestLabel(9.5238, "percent")).toBe("9.5%");
    expect(closestLabel(9261, "value")).toBe("9300");
    expect(closestLabel(0.4523, "percent")).toBe("0.45%");
    expect(closestLabel(100, "percent")).toBe("100%");
    expect(closestLabel(0, "percent")).toBe("0%");
    expect(labelValue("9.5%")).toBe(9.5);
  });

  it("makes the right option the strict closest to the exact answer, with no tie", () => {
    for (const problem of everyFamily()) {
      expect(problem.options).toHaveLength(PROBABILITY_OPTIONS);
      expect(new Set(problem.options).size).toBe(PROBABILITY_OPTIONS);
      expect(problem.options).toContain(problem.answerLabel);
      const rightGap = Math.abs(labelValue(problem.answerLabel) - problem.answer);
      for (const option of problem.options) {
        if (option === problem.answerLabel) continue;
        expect(Math.abs(labelValue(option) - problem.answer)).toBeGreaterThan(rightGap);
      }
      const values = problem.options.map(labelValue);
      for (let i = 1; i < values.length; i += 1) expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  it("leaves room for an estimate: never a coin flip between two options, and rarely tight", () => {
    const problems = everyFamily();
    let comfortable = 0;
    for (const problem of problems) {
      const slack = slackOf(problem);
      // The answer could be out by 1.5% of itself and still be closest to the right option.
      expect(slack).toBeGreaterThanOrEqual(0.015);
      if (slack >= 0.05) comfortable += 1;
    }
    expect(comfortable / problems.length).toBeGreaterThan(0.95);
  });

  it("no longer puts two options within a few percent of each other", () => {
    // The two-figure format put 97% next to 98% in one question in seven.
    const problems = everyFamily();
    let crowded = 0;
    for (const problem of problems) {
      const right = labelValue(problem.answerLabel);
      const room = problem.unit === "percent" ? Math.min(right, 100 - right) : right;
      const nearest = Math.min(
        ...problem.options
          .filter((option) => option !== problem.answerLabel)
          .map((option) => Math.abs(labelValue(option) - right)),
      );
      if (nearest / room < 0.05) crowded += 1;
    }
    expect(crowded).toBe(0);
  });

  it("keeps the right option within reach of the exact answer", () => {
    for (const problem of everyFamily()) {
      const room =
        problem.unit === "percent"
          ? Math.min(problem.answer, 100 - problem.answer)
          : problem.answer;
      const off = Math.abs(labelValue(problem.answerLabel) - problem.answer) / room;
      expect(off).toBeLessThanOrEqual(0.45);
    }
  });

  it("keeps probabilities strictly between 0% and 100% and counts above zero", () => {
    for (const problem of everyFamily()) {
      for (const option of problem.options) {
        const value = labelValue(option);
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThan(0);
        if (problem.unit === "percent") {
          expect(option.endsWith("%")).toBe(true);
          expect(value).toBeLessThan(100);
        } else {
          expect(option.endsWith("%")).toBe(false);
        }
      }
    }
  });

  it("says in the working what the exact answer was when it is not on the list", () => {
    const built = buildProbabilityOptions(24.5, [24, 21, 28, 35], "value", seeded(4));
    const problem: ProbabilityProblem = {
      family: "repeat_stop",
      prompt: "",
      answer: 24.5,
      unit: "value",
      options: built.options,
      answerLabel: built.answerLabel,
      working: "Seven rolls at 3.5.",
      params: {},
    };
    const closest = toClosestOptions(problem, seeded(5));
    expect(closest.options).not.toContain("24.5");
    expect(closest.working).toBe(
      `Exactly 24.5, so the closest option is ${closest.answerLabel}. Seven rolls at 3.5.`,
    );
    expect(closest.answer).toBe(24.5);
  });

  it("leaves the working alone when the exact answer is itself the closest option", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const built = buildProbabilityOptions(50, [25, 75, 10, 90], "percent", seeded(seed));
      const problem: ProbabilityProblem = {
        family: "ruin",
        prompt: "",
        answer: 50,
        unit: "percent",
        options: built.options,
        answerLabel: built.answerLabel,
        working: "Halfway there.",
        params: {},
      };
      const closest = toClosestOptions(problem, seeded(seed + 1));
      // Every ladder of probabilities has a half on it.
      expect(closest.answerLabel).toBe("50%");
      expect(closest.working).toBe("Halfway there.");
    }
  });

  it("falls back to two significant figures for an answer no list can hold", () => {
    const problem: ProbabilityProblem = {
      family: "ruin",
      prompt: "",
      answer: 100,
      unit: "percent",
      options: ["20%", "40%", "60%", "80%", "100%"],
      answerLabel: "100%",
      working: "Certain.",
      params: {},
    };
    const closest = toClosestOptions(problem, seeded(2));
    expect(closest.answerLabel).toBe("100%");
    expect(closest.options).toHaveLength(PROBABILITY_OPTIONS);
    expect(closest.options).toContain("100%");
  });
});

describe("session", () => {
  it("issues thirty questions on ninety second clocks", () => {
    expect(PROBABILITY_HARD_QUESTIONS).toBe(30);
    expect(PROBABILITY_HARD_SECONDS_PER_QUESTION).toBe(90);
    expect(PROBABILITY_HARD_DURATION).toBe(2700);
    expect(generateProbabilityHardSession(seeded(1))).toHaveLength(PROBABILITY_HARD_QUESTIONS);
  });

  it("never serves an easy or medium family", () => {
    const easyOrMedium = new Set([
      "at_least_one",
      "count_ev",
      "ruin",
      "geometric_ev",
      "binomial",
      "urn",
      "max_dice",
      "conditional_dice",
    ]);
    for (let seed = 0; seed < 40; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        expect(easyOrMedium.has(problem.family)).toBe(false);
      }
    }
  });

  it("spends about half the run on the hard-only families", () => {
    const hardOnly = new Set<string>(HARD_FAMILIES);
    let count = 0;
    let total = 0;
    for (let seed = 0; seed < 60; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        total += 1;
        if (hardOnly.has(problem.family)) count += 1;
      }
    }
    expect(count / total).toBeGreaterThan(0.4);
    expect(count / total).toBeLessThan(0.6);
  });

  it("reaches every hard-only family", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 300; seed += 1) {
      seen.add(generateProbabilityHardProblem(seeded(seed)).family);
    }
    for (const family of HARD_FAMILIES) expect(seen.has(family)).toBe(true);
  });

  it("does not serve the same family twice running", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const run = generateProbabilityHardSession(seeded(seed));
      for (let i = 1; i < run.length; i += 1) {
        expect(run[i].family).not.toBe(run[i - 1].family);
      }
    }
  });

  it("does not ask the same question twice in a run", () => {
    for (let seed = 0; seed < 80; seed += 1) {
      const prompts = generateProbabilityHardSession(seeded(seed)).map((p) => p.prompt);
      expect(new Set(prompts).size).toBe(prompts.length);
    }
  });

  it("writes every question in the closest-option style", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        expect(problem.options).toHaveLength(PROBABILITY_OPTIONS);
        expect(slackOf(problem)).toBeGreaterThanOrEqual(0.015);
      }
    }
  });

  it("does not always put the right option in the same place", () => {
    const places = [0, 0, 0, 0, 0];
    let total = 0;
    for (let seed = 0; seed < 100; seed += 1) {
      for (const problem of generateProbabilityHardSession(seeded(seed))) {
        places[problem.options.indexOf(problem.answerLabel)] += 1;
        total += 1;
      }
    }
    for (const count of places) {
      expect(count / total).toBeGreaterThan(0.05);
      expect(count / total).toBeLessThan(0.4);
    }
  });

  it("is deterministic for a given seed", () => {
    expect(generateProbabilityHardSession(seeded(9))).toEqual(
      generateProbabilityHardSession(seeded(9)),
    );
  });
});
