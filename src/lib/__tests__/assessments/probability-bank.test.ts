
import { expect } from '@/test-utils/vitest-expect';
import {
  buildProbabilityOptions,
  combinations,
  generateProbabilityProblem,
  generateProbabilitySession,
  PROBABILITY_BUILDERS,
  PROBABILITY_HARD_RAMP_AT,
  PROBABILITY_OPTIONS,
  PROBABILITY_PROBLEM_COUNT,
  PROBABILITY_RAMP_AT,
  type ProbabilityCoreFamily,
  type ProbabilityFamily,
  type ProbabilityProblem,
} from "../../assessments/probability-bank";

/**
 * The point of this suite is that nothing checks a probability formula against
 * itself. Every family is re-derived a second way (enumerate the sample space,
 * solve the linear system, count a synthetic population) and compared with what
 * the generator produced. A formula that drifts fails here rather than teaching
 * someone the wrong answer.
 */

/**
 * Deterministic rand, so a failure can be reproduced from the seed.
 *
 * The warm up matters: a plain LCG seeded with small consecutive integers
 * returns nearly the same first value every time, which silently pins the
 * first choice the generator makes and made a family-coverage test pass for
 * the wrong reason. Discarding a few outputs decorrelates the seeds.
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

/** Generate many problems from one family, with a fresh seed each time. */
function sample(family: ProbabilityCoreFamily, count = 60): ProbabilityProblem[] {
  const builder = PROBABILITY_BUILDERS[family];
  return Array.from({ length: count }, (_, i) => builder(seeded(i * 7919 + 13)));
}

/** Answers are compared in the unit the problem is written in. */
const CLOSE = 1e-9;

describe("combinations", () => {
  it("matches Pascal's triangle built additively", () => {
    const rows: number[][] = [[1]];
    for (let n = 1; n <= 20; n += 1) {
      const previous = rows[n - 1];
      const row = [1];
      for (let k = 1; k < n; k += 1) row.push(previous[k - 1] + previous[k]);
      row.push(1);
      rows.push(row);
    }
    for (let n = 0; n <= 20; n += 1) {
      for (let k = 0; k <= n; k += 1) expect(combinations(n, k)).toBe(rows[n][k]);
    }
  });

  it("is zero outside the triangle", () => {
    expect(combinations(5, -1)).toBe(0);
    expect(combinations(5, 6)).toBe(0);
  });
});

describe("at least one", () => {
  it("matches an enumeration of every roll sequence", () => {
    for (const problem of sample("at_least_one")) {
      const { rolls, faces } = problem.params;
      let hits = 0;
      const total = faces ** rolls;
      for (let code = 0; code < total; code += 1) {
        let n = code;
        let found = false;
        for (let r = 0; r < rolls; r += 1) {
          if ((n % faces) + 1 === faces) found = true;
          n = Math.floor(n / faces);
        }
        if (found) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((hits / total) * 100, 9);
    }
  });
});

describe("expected count", () => {
  it("matches the binomial distribution summed term by term", () => {
    for (const problem of sample("count_ev")) {
      const { rolls, faces } = problem.params;
      const p = 1 / faces;
      let expected = 0;
      for (let k = 0; k <= rolls; k += 1) {
        expected += k * combinations(rolls, k) * p ** k * (1 - p) ** (rolls - k);
      }
      expect(problem.answer).toBeCloseTo(expected, 9);
    }
  });
});

describe("gambler's ruin", () => {
  it("matches the absorbing walk solved as a linear system", () => {
    for (const problem of sample("ruin")) {
      const { start, target } = problem.params;
      // Solve P(i) = 0.5 P(i-1) + 0.5 P(i+1), P(0) = 0, P(target) = 1 by
      // Gaussian elimination on the tridiagonal system. Never uses i/target.
      const n = target - 1;
      const a = new Array(n).fill(-0.5);
      const b = new Array(n).fill(1);
      const c = new Array(n).fill(-0.5);
      const d = new Array(n).fill(0);
      d[n - 1] = 0.5;
      for (let i = 1; i < n; i += 1) {
        const factor = a[i] / b[i - 1];
        b[i] -= factor * c[i - 1];
        d[i] -= factor * d[i - 1];
      }
      const x = new Array(n).fill(0);
      x[n - 1] = d[n - 1] / b[n - 1];
      for (let i = n - 2; i >= 0; i -= 1) x[i] = (d[i] - c[i] * x[i + 1]) / b[i];
      expect(problem.answer).toBeCloseTo(x[start - 1] * 100, 6);
    }
  });
});

describe("geometric wait", () => {
  it("matches the series sum of k p q^(k-1)", () => {
    for (const problem of sample("geometric_ev")) {
      const { faces, winners } = problem.params;
      const p = winners / faces;
      let expected = 0;
      for (let k = 1; k <= 20000; k += 1) expected += k * p * (1 - p) ** (k - 1);
      expect(problem.answer).toBeCloseTo(expected, 6);
    }
  });
});

describe("binomial", () => {
  it("matches an enumeration of every flip sequence", () => {
    for (const problem of sample("binomial")) {
      const { flips, heads } = problem.params;
      let hits = 0;
      const total = 2 ** flips;
      for (let code = 0; code < total; code += 1) {
        let count = 0;
        for (let bit = 0; bit < flips; bit += 1) if ((code >> bit) & 1) count += 1;
        if (count === heads) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((hits / total) * 100, 9);
    }
  });
});

describe("urn without replacement", () => {
  it("matches an enumeration of every subset drawn", () => {
    for (const problem of sample("urn")) {
      const { red, blue, draws } = problem.params;
      const total = red + blue;
      // Balls 0..red-1 are red. Count subsets of size `draws` that are all red.
      let all = 0;
      let allRed = 0;
      const walk = (start: number, chosen: number[]) => {
        if (chosen.length === draws) {
          all += 1;
          if (chosen.every((ball) => ball < red)) allRed += 1;
          return;
        }
        for (let ball = start; ball < total; ball += 1) walk(ball + 1, [...chosen, ball]);
      };
      walk(0, []);
      expect(all).toBe(combinations(total, draws));
      expect(problem.answer).toBeCloseTo((allRed / all) * 100, 9);
    }
  });
});

describe("higher of two dice", () => {
  it("matches an enumeration of the 36 outcomes", () => {
    for (const problem of sample("max_dice")) {
      const { faces, target } = problem.params;
      let hits = 0;
      for (let a = 1; a <= faces; a += 1) {
        for (let b = 1; b <= faces; b += 1) if (Math.max(a, b) === target) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((hits / (faces * faces)) * 100, 9);
    }
  });
});

describe("conditional dice", () => {
  it("matches the conditional counted off a known table", () => {
    // Sum at least S, and at least one six, counted by hand from the 6x6 grid.
    // Sixes come in pairs (6,x) and (x,6) minus the double count, which is the
    // step that makes this easy to get wrong by hand.
    const expected: Record<number, [withSix: number, matching: number]> = {
      7: [11, 21],
      8: [9, 15],
      9: [7, 10],
      10: [5, 6],
    };
    for (const problem of sample("conditional_dice")) {
      const [withSix, matching] = expected[problem.params.threshold];
      expect(problem.answer).toBeCloseTo((withSix / matching) * 100, 9);
    }
  });
});

describe("bayes", () => {
  it("matches counting a synthetic population", () => {
    for (const problem of sample("bayes")) {
      const { prevalence, sensitivity, specificity } = problem.params;
      // A population big enough that every rate lands on a whole number of
      // people for the values these questions use.
      const population = 100_000_000;
      const ill = Math.round(population * prevalence);
      const well = population - ill;
      const truePositives = Math.round(ill * sensitivity);
      const falsePositives = Math.round(well * (1 - specificity));
      const expected = (truePositives / (truePositives + falsePositives)) * 100;
      expect(problem.answer).toBeCloseTo(expected, 6);
    }
  });

  it("always offers the sensitivity as a distractor, because that is the error", () => {
    for (const problem of sample("bayes", 40)) {
      const sensitivity = `${Math.round(problem.params.sensitivity * 1000) / 10}%`;
      // The answer is far below the sensitivity for every parameter set here,
      // so the base-rate-neglect option is a genuine distractor, never the key.
      expect(problem.answerLabel).not.toBe(sensitivity);
      expect(problem.options).toContain(sensitivity);
    }
  });
});

describe("biased binomial", () => {
  it("matches an enumeration of every batch", () => {
    for (const problem of sample("biased_binomial")) {
      const { trials, successes, p } = problem.params;
      let total = 0;
      for (let code = 0; code < 2 ** trials; code += 1) {
        let count = 0;
        for (let bit = 0; bit < trials; bit += 1) if ((code >> bit) & 1) count += 1;
        if (count === successes) total += p ** count * (1 - p) ** (trials - count);
      }
      expect(problem.answer).toBeCloseTo(total * 100, 9);
    }
  });
});

describe("two cards", () => {
  it("matches an enumeration of every ordered pair from the deck", () => {
    for (const problem of sample("cards")) {
      const { variant } = problem.params;
      let hits = 0;
      let pairs = 0;
      for (let a = 0; a < 52; a += 1) {
        for (let b = 0; b < 52; b += 1) {
          if (a === b) continue;
          pairs += 1;
          const rankA = a % 13;
          const rankB = b % 13;
          const suitA = Math.floor(a / 13);
          const suitB = Math.floor(b / 13);
          const ace = (rank: number) => rank === 0;
          const red = (suit: number) => suit < 2;
          const hit =
            variant === 0
              ? ace(rankA) && ace(rankB)
              : variant === 1
                ? suitA === suitB
                : variant === 2
                  ? rankA === rankB
                  : variant === 3
                    ? red(suitA) && red(suitB)
                    : ace(rankA) || ace(rankB);
          if (hit) hits += 1;
        }
      }
      expect(problem.answer).toBeCloseTo((hits / pairs) * 100, 9);
    }
  });
});

describe("dice sum", () => {
  it("matches an enumeration of every roll", () => {
    for (const problem of sample("dice_sum")) {
      const { dice, total } = problem.params;
      let hits = 0;
      const outcomes = 6 ** dice;
      for (let code = 0; code < outcomes; code += 1) {
        let n = code;
        let sum = 0;
        for (let d = 0; d < dice; d += 1) {
          sum += (n % 6) + 1;
          n = Math.floor(n / 6);
        }
        if (sum === total) hits += 1;
      }
      expect(problem.answer).toBeCloseTo((hits / outcomes) * 100, 9);
    }
  });
});

describe("double-headed coin", () => {
  it("matches counting a synthetic population of draws", () => {
    for (const problem of sample("double_headed")) {
      const { coins, flips } = problem.params;
      // Every coin picked equally often, every flip sequence equally often.
      const sequences = 2 ** flips;
      const trials = coins * sequences;
      let allHeads = 0;
      let allHeadsAndDouble = 0;
      for (let coin = 0; coin < coins; coin += 1) {
        for (let seq = 0; seq < sequences; seq += 1) {
          // The double-headed coin (index 0) shows heads whatever the sequence
          // says; a fair coin shows the sequence's bits.
          const heads = coin === 0 || seq === sequences - 1;
          if (!heads) continue;
          allHeads += 1;
          if (coin === 0) allHeadsAndDouble += 1;
        }
      }
      expect(trials).toBeGreaterThan(0);
      expect(problem.answer).toBeCloseTo((allHeadsAndDouble / allHeads) * 100, 9);
    }
  });
});

describe("birthday", () => {
  it("matches the exact count of injective assignments", () => {
    for (const problem of sample("birthday")) {
      const { people } = problem.params;
      // 365!/(365 - n)! over 365^n, computed exactly in BigInt.
      let distinct = 1n;
      let all = 1n;
      for (let i = 0; i < people; i += 1) {
        distinct *= BigInt(365 - i);
        all *= 365n;
      }
      // Scale before converting so the ratio survives as a double.
      const ratio = Number((distinct * 10n ** 12n) / all) / 1e12;
      expect(problem.answer).toBeCloseTo((1 - ratio) * 100, 6);
    }
  });
});

/**
 * Expected hitting times on a random walk, by Gauss-Seidel on the linear
 * system E(s) = 1 + sum over neighbours of p * E(neighbour), with E = 0 on the
 * target set. Independent of every closed form the generator uses.
 */
function hittingTimes(
  states: number,
  neighbours: (state: number) => [next: number, p: number][],
  targets: Set<number>,
): number[] {
  const e = new Array(states).fill(0);
  for (let sweep = 0; sweep < 20000; sweep += 1) {
    let delta = 0;
    for (let s = 0; s < states; s += 1) {
      if (targets.has(s)) continue;
      let value = 1;
      for (const [next, p] of neighbours(s)) value += p * e[next];
      delta = Math.max(delta, Math.abs(value - e[s]));
      e[s] = value;
    }
    if (delta < 1e-12) break;
  }
  return e;
}

describe("biased gambler's ruin", () => {
  it("matches the absorbing walk solved as a linear system", () => {
    for (const problem of sample("biased_ruin")) {
      const { start, target, p } = problem.params;
      // P(i) = p P(i+1) + q P(i-1), P(0) = 0, P(target) = 1, by iteration.
      const win = new Array(target + 1).fill(0);
      win[target] = 1;
      for (let sweep = 0; sweep < 200000; sweep += 1) {
        let delta = 0;
        for (let i = 1; i < target; i += 1) {
          const value = p * win[i + 1] + (1 - p) * win[i - 1];
          delta = Math.max(delta, Math.abs(value - win[i]));
          win[i] = value;
        }
        if (delta < 1e-13) break;
      }
      expect(problem.answer).toBeCloseTo(win[start] * 100, 6);
    }
  });
});

describe("run wait", () => {
  it("matches the Markov chain over the progress towards the pattern", () => {
    for (const problem of sample("run_wait")) {
      const { heads, thenTail } = problem.params;
      if (thenTail) {
        // States: 0 nothing useful yet, 1 last flip was a head, 2 done.
        const e = hittingTimes(
          3,
          (s) =>
            s === 0
              ? [
                  [1, 0.5],
                  [0, 0.5],
                ]
              : [
                  [1, 0.5],
                  [2, 0.5],
                ],
          new Set([2]),
        );
        expect(problem.answer).toBeCloseTo(e[0], 6);
      } else {
        // State s is the current run of heads; a tail resets to 0.
        const e = hittingTimes(
          heads + 1,
          (s) => [
            [s + 1, 0.5],
            [0, 0.5],
          ],
          new Set([heads]),
        );
        expect(problem.answer).toBeCloseTo(e[0], 6);
      }
    }
  });
});

describe("random walk on a cycle", () => {
  const cycleNeighbours = (points: number) => (s: number) =>
    [
      [(s + 1) % points, 0.5],
      [(s - 1 + points) % points, 0.5],
    ] as [number, number][];

  it("returns to the start after the number of points, on average", () => {
    for (const problem of sample("cycle_return")) {
      const { points } = problem.params;
      // First step goes to a neighbour, then it is a hitting time to 0.
      const e = hittingTimes(points, cycleNeighbours(points), new Set([0]));
      expect(problem.answer).toBeCloseTo(1 + 0.5 * e[1] + 0.5 * e[points - 1], 6);
    }
  });

  it("reaches a point k steps away in k(n - k) steps, on average", () => {
    for (const problem of sample("cycle_hit")) {
      const { points, steps } = problem.params;
      const e = hittingTimes(points, cycleNeighbours(points), new Set([steps]));
      expect(problem.answer).toBeCloseTo(e[0], 6);
    }
  });
});

describe("reroll game", () => {
  it("is the best of every threshold strategy", () => {
    for (const problem of sample("reroll_ev")) {
      const { faces, rerolls } = problem.params;
      // A strategy is a threshold per stage: keep the roll if it is at least
      // the threshold, otherwise reroll. Try every combination.
      const single = (faces + 1) / 2;
      const valueOf = (thresholds: number[]): number => {
        if (thresholds.length === 0) return single;
        const [keepAtLeast, ...rest] = thresholds;
        const afterReroll = valueOf(rest);
        let total = 0;
        for (let face = 1; face <= faces; face += 1) {
          total += face >= keepAtLeast ? face : afterReroll;
        }
        return total / faces;
      };
      let best = 0;
      const explore = (chosen: number[]) => {
        if (chosen.length === rerolls) {
          best = Math.max(best, valueOf(chosen));
          return;
        }
        for (let t = 1; t <= faces + 1; t += 1) explore([...chosen, t]);
      };
      explore([]);
      expect(problem.answer).toBeCloseTo(best, 9);
    }
  });
});

describe("coupon collector", () => {
  it("matches the chain over how many faces have been seen", () => {
    for (const problem of sample("coupon")) {
      const { faces } = problem.params;
      // E(seen) = 1 + (seen/faces) E(seen) + ((faces - seen)/faces) E(seen + 1).
      const e = hittingTimes(
        faces + 1,
        (seen) => [
          [seen, seen / faces],
          [seen + 1, (faces - seen) / faces],
        ],
        new Set([faces]),
      );
      expect(problem.answer).toBeCloseTo(e[0], 6);
    }
  });
});

describe("expected maximum", () => {
  it("matches an enumeration of every roll", () => {
    for (const problem of sample("expected_max")) {
      const { dice, faces } = problem.params;
      const outcomes = faces ** dice;
      let total = 0;
      for (let code = 0; code < outcomes; code += 1) {
        let n = code;
        let best = 0;
        for (let d = 0; d < dice; d += 1) {
          best = Math.max(best, (n % faces) + 1);
          n = Math.floor(n / faces);
        }
        total += best;
      }
      expect(problem.answer).toBeCloseTo(total / outcomes, 9);
    }
  });
});

describe("dice total", () => {
  it("matches an exact BigInt count of the outcomes at or above the threshold", () => {
    for (const problem of sample("dice_total", 30)) {
      const { dice, threshold } = problem.params;
      let ways = [1n];
      for (let d = 0; d < dice; d += 1) {
        const next: bigint[] = new Array(ways.length + 6).fill(0n);
        for (let s = 0; s < ways.length; s += 1) {
          if (ways[s] === 0n) continue;
          for (let face = 1; face <= 6; face += 1) next[s + face] += ways[s];
        }
        ways = next;
      }
      let tail = 0n;
      let all = 0n;
      for (let s = 0; s < ways.length; s += 1) {
        all += ways[s];
        if (s >= threshold) tail += ways[s];
      }
      const ratio = Number((tail * 10n ** 12n) / all) / 1e12;
      expect(problem.answer).toBeCloseTo(ratio * 100, 6);
    }
  });

  it("sits in the tail, never near a coin flip", () => {
    for (const problem of sample("dice_total", 30)) {
      expect(problem.answer).toBeLessThan(35);
      expect(problem.answer).toBeGreaterThan(1);
    }
  });
});

describe("derangements", () => {
  it("matches an enumeration of every permutation", () => {
    for (const problem of sample("derangement")) {
      const { people, atLeastOne } = problem.params;
      let all = 0;
      let none = 0;
      const walk = (assigned: number[]) => {
        if (assigned.length === people) {
          all += 1;
          if (assigned.every((hat, person) => hat !== person)) none += 1;
          return;
        }
        for (let hat = 0; hat < people; hat += 1) {
          if (!assigned.includes(hat)) walk([...assigned, hat]);
        }
      };
      walk([]);
      const p = atLeastOne ? 1 - none / all : none / all;
      expect(problem.answer).toBeCloseTo(p * 100, 9);
    }
  });
});

describe("options", () => {
  const everyProblem = (): ProbabilityProblem[] =>
    (Object.keys(PROBABILITY_BUILDERS) as ProbabilityCoreFamily[]).flatMap((family) =>
      sample(family, 40),
    );

  it("always offers exactly five distinct options", () => {
    for (const problem of everyProblem()) {
      expect(problem.options).toHaveLength(PROBABILITY_OPTIONS);
      expect(new Set(problem.options).size).toBe(PROBABILITY_OPTIONS);
    }
  });

  it("always includes the answer exactly once", () => {
    for (const problem of everyProblem()) {
      expect(problem.options.filter((option) => option === problem.answerLabel)).toHaveLength(1);
    }
  });

  it("labels the answer the same way it formats the options", () => {
    for (const problem of everyProblem()) {
      const suffix = problem.unit === "percent" ? "%" : "";
      expect(problem.answerLabel.endsWith(suffix)).toBe(true);
      const parsed = Number(problem.answerLabel.replace("%", ""));
      expect(Math.abs(parsed - problem.answer)).toBeLessThan(
        problem.unit === "percent" ? 0.05 + CLOSE : 0.005 + CLOSE,
      );
    }
  });

  it("keeps percentages inside 0 to 100", () => {
    for (const problem of everyProblem()) {
      if (problem.unit !== "percent") continue;
      for (const option of problem.options) {
        const value = Number(option.replace("%", ""));
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
      }
    }
  });

  it("lists options in ascending order, so position carries no information", () => {
    for (const problem of everyProblem()) {
      const values = problem.options.map((option) => Number(option.replace("%", "")));
      for (let i = 1; i < values.length; i += 1) expect(values[i]).toBeGreaterThan(values[i - 1]);
    }
  });

  it("spreads the answer across every position over many questions", () => {
    const positions = new Set<number>();
    for (const problem of everyProblem()) {
      positions.add(problem.options.indexOf(problem.answerLabel));
    }
    // Always picking the same slot would make the drill gameable.
    expect(positions.size).toBe(PROBABILITY_OPTIONS);
  });

  it("fills to five even when every candidate collides with the answer", () => {
    const { options } = buildProbabilityOptions(50, [50, 50, 50, 50], "percent", seeded(1));
    expect(options).toHaveLength(PROBABILITY_OPTIONS);
    expect(new Set(options).size).toBe(PROBABILITY_OPTIONS);
  });

  it("fills to five for an answer pinned at the top of the range", () => {
    const { options, answerLabel } = buildProbabilityOptions(100, [], "percent", seeded(2));
    expect(new Set(options).size).toBe(PROBABILITY_OPTIONS);
    expect(options).toContain(answerLabel);
  });

  it("fills to five for an answer pinned at the bottom of the range", () => {
    const { options, answerLabel } = buildProbabilityOptions(0, [], "percent", seeded(3));
    expect(new Set(options).size).toBe(PROBABILITY_OPTIONS);
    expect(options).toContain(answerLabel);
  });
});

describe("session", () => {
  it("issues a full run", () => {
    const problems = generateProbabilitySession(seeded(99));
    expect(problems).toHaveLength(PROBABILITY_PROBLEM_COUNT);
  });

  it("opens on the easier families and lets the hard ones in later", () => {
    const familiesAt = (index: number) => {
      const seen = new Set<ProbabilityFamily>();
      for (let seed = 0; seed < 400; seed += 1) {
        seen.add(generateProbabilityProblem(index, seeded(seed)).family);
      }
      return seen;
    };
    const early = familiesAt(0);
    expect(early.has("bayes")).toBe(false);
    expect(early.has("cycle_return")).toBe(false);
    expect(early.has("count_ev")).toBe(true);
    expect(early.has("binomial")).toBe(true);
    // The ramp points are boundaries, not suggestions.
    const atRamp = familiesAt(PROBABILITY_RAMP_AT);
    expect(atRamp.has("bayes")).toBe(true);
    expect(atRamp.has("cycle_return")).toBe(false);
    const atHardRamp = familiesAt(PROBABILITY_HARD_RAMP_AT);
    expect(atHardRamp.has("cycle_return")).toBe(true);
    expect(atHardRamp.has("biased_ruin")).toBe(true);
  });

  it("spends most of a run on the hard and expert tiers", () => {
    // A six minute run reaches about eighteen questions, so the questions
    // people sit the drill for have to arrive inside that window.
    const expert = new Set<ProbabilityFamily>([
      "biased_ruin",
      "run_wait",
      "cycle_return",
      "cycle_hit",
      "reroll_ev",
      "coupon",
      "expected_max",
      "dice_total",
      "derangement",
    ]);
    const easy = new Set<ProbabilityFamily>(["at_least_one", "count_ev", "ruin", "geometric_ev"]);
    let expertCount = 0;
    let easyCount = 0;
    let total = 0;
    for (let seed = 0; seed < 100; seed += 1) {
      const run = generateProbabilitySession(seeded(seed), 18);
      for (const problem of run.slice(PROBABILITY_HARD_RAMP_AT)) {
        total += 1;
        if (expert.has(problem.family)) expertCount += 1;
        if (easy.has(problem.family)) easyCount += 1;
      }
    }
    expect(expertCount / total).toBeGreaterThan(0.3);
    expect(easyCount / total).toBeLessThan(0.2);
  });

  it("is deterministic for a given seed", () => {
    const a = generateProbabilitySession(seeded(7), 20);
    const b = generateProbabilitySession(seeded(7), 20);
    expect(a).toEqual(b);
  });
});
