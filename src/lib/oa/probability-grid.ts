// Copied from the website (simplytk-mentor-hub src/lib/probability-grid.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * The option grids of the hard mode.
 *
 * Candidates who sat Optiver's Beat the Odds report five options that are
 * round and far apart (0.1, 0.3, 0.5, 0.7, 0.9, or 2, 4, 8, 16, 32), an
 * instruction to pick the one closest to the exact answer, and an exact
 * answer that is often not on the list. That is what makes estimating the
 * right way to sit it: a rough figure is enough to choose, and working the
 * exact value out is time thrown away.
 *
 * The first version of this mode wrote every option to two significant
 * figures, which put 97% next to 98% and 5.8% next to 5.9%. No estimate
 * separates those, only the exact arithmetic does, so the drill was training
 * the opposite of the skill the round tests.
 *
 * chooseGrid takes five consecutive values from a ladder of round numbers.
 * Of the grids that could hold the answer it prefers one on which
 *   - an estimate a few percent out still lands on the right option;
 *   - the values the known mistakes produce are options too, so a mistake
 *     is not given away by having nowhere to go;
 *   - the options are no further apart than those two things need.
 * docs/oa-interface-research.md has the reported grids these ladders are
 * modelled on.
 */

import { PROBABILITY_OPTIONS, type ProbabilityUnit } from "./probability-bank";

interface Ladder {
  /** The values an option can take, ascending. */
  rungs: number[];
  /**
   * The values just past each end. Never options: they stop a value far off
   * the ladder from reading as its end rung.
   */
  below: number;
  above: number;
}

export interface OptionGrid {
  /** Five round values, ascending. */
  options: number[];
  /** The option closest to the exact answer. */
  right: number;
  /**
   * How far out an estimate can be, as a share of the answer, and still be
   * closer to `right` than to any other option. For a probability the share
   * is of the answer or of its complement, whichever is smaller, because a
   * 97% is estimated through the 3%.
   */
  slack: number;
  /** How many of the other options a known mistake leads to. */
  traps: number;
}

/** Clears the binary dust off a value built by multiplying, so 3 x 0.1 is 0.3. */
function tidy(value: number): number {
  return Number(value.toPrecision(6));
}

function multiples(step: number, first: number, last: number): number[] {
  const out: number[] = [];
  for (let k = first; k <= last; k += 1) out.push(tidy(k * step));
  return out;
}

/**
 * Probabilities, in percent. The even grids, the quarters, the 1-2-5 decades
 * for small chances with their mirror for near-certainties, the mixed grid
 * the real round is reported to use most, and halving from a half.
 */
const PERCENT_LADDERS: readonly Ladder[] = [
  [10, 30, 50, 70, 90],
  [5, 25, 50, 75, 95],
  multiples(10, 1, 9),
  multiples(5, 1, 19),
  multiples(2, 1, 49),
  multiples(1, 1, 99),
  [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50],
  [50, 80, 90, 95, 98, 99, 99.5, 99.8, 99.9, 99.95, 99.98, 99.99, 99.995, 99.998, 99.999],
  [0.1, 1, 5, 10, 25, 50, 75, 90, 95, 99, 99.9],
  [1.5, 3, 6, 12, 25, 50],
].map((rungs) => ({ rungs, below: 0, above: 100 }));

/**
 * A mistake this many times the answer, or this small a share of it, is what
 * a tenfold list is for. Without one, 150 to 1,500,000 is four free marks.
 */
const ORDER_OF_MAGNITUDE_OUT = 8;

/**
 * Counts and expected values have no fixed range, so their ladders are built
 * around the answer: evenly spaced in steps of 1, 2 or 5, doubling, the 1-2-5
 * decades, and tenfold for the questions whose wrong answers are orders of
 * magnitude out.
 */
function valueLadders(truth: number, mistakes: readonly number[]): Ladder[] {
  const decade = Math.floor(Math.log10(truth));
  const ladders: Ladder[] = [];

  for (let exponent = decade - 1; exponent <= decade + 1; exponent += 1) {
    for (const mantissa of [1, 2, 5]) {
      const step = tidy(mantissa * 10 ** exponent);
      const around = Math.round(truth / step);
      if (around < 1) continue;
      const first = Math.max(1, around - 5);
      const last = around + 5;
      ladders.push({
        rungs: multiples(step, first, last),
        below: tidy((first - 1) * step),
        above: tidy((last + 1) * step),
      });
    }
  }

  for (let exponent = decade - 1; exponent <= decade; exponent += 1) {
    for (const mantissa of [1, 1.5, 2.5]) {
      const base = mantissa * 10 ** exponent;
      const rungs = [1, 2, 4, 8, 16, 32].map((k) => tidy(k * base));
      // 1.5, 3, 6, 12 reads as a list; 0.3, 0.6, 1.2, 2.4 does not. A doubling
      // ladder is kept only when every value is a whole number or a quarter.
      if (rungs.some((rung) => !Number.isInteger(rung * 4))) continue;
      ladders.push({ rungs, below: tidy(base / 2), above: tidy(base * 64) });
    }
  }

  const oneTwoFive: number[] = [];
  for (let exponent = decade - 3; exponent <= decade + 3; exponent += 1) {
    for (const mantissa of [1, 2, 5]) oneTwoFive.push(tidy(mantissa * 10 ** exponent));
  }
  ladders.push({
    rungs: oneTwoFive,
    below: tidy(5 * 10 ** (decade - 4)),
    above: tidy(10 ** (decade + 4)),
  });

  const farOut = mistakes.some(
    (mistake) =>
      mistake > 0 &&
      (mistake >= truth * ORDER_OF_MAGNITUDE_OUT || mistake <= truth / ORDER_OF_MAGNITUDE_OUT),
  );
  for (const mantissa of farOut ? [1, 1.5, 2, 3, 5] : []) {
    const rungs: number[] = [];
    for (let exponent = decade - 4; exponent <= decade + 4; exponent += 1) {
      rungs.push(tidy(mantissa * 10 ** exponent));
    }
    ladders.push({
      rungs,
      below: tidy(mantissa * 10 ** (decade - 5)),
      above: tidy(mantissa * 10 ** (decade + 5)),
    });
  }

  return ladders;
}

/**
 * The rung a value reads as: the nearest one, or null when the value is
 * nearer to one of the ends than to any rung, or sits level between two.
 */
function snap(ladder: Ladder, value: number): number | null {
  let best: number | null = null;
  let gap = Infinity;
  let tied = false;
  for (const rung of ladder.rungs) {
    const distance = Math.abs(rung - value);
    if (distance < gap - 1e-12) {
      gap = distance;
      best = rung;
      tied = false;
    } else if (Math.abs(distance - gap) <= 1e-12) {
      tied = true;
    }
  }
  if (tied) return null;
  if (Math.abs(ladder.below - value) <= gap || Math.abs(ladder.above - value) <= gap) return null;
  return best;
}

/** What an estimate's error is measured against. */
function room(value: number, unit: ProbabilityUnit): number {
  return unit === "percent" ? Math.min(value, 100 - value) : value;
}

/**
 * What a grid loses for leaving little room for error. At 8% an honest
 * estimate is safe. Below that the grid has to earn its place by separating
 * a mistake from the answer, and under 1.5% the question is a coin flip
 * between two options, which is ruled out.
 */
function slackCost(slack: number): number {
  if (slack >= 0.08) return 0;
  if (slack >= 0.05) return 0.75;
  if (slack >= 0.03) return 1.5;
  if (slack >= 0.015) return 3;
  return 10;
}

/**
 * The furthest the right option may sit from the exact answer, as a share of
 * it. The doubling and 1-2-5 grids stay inside this at their widest; a
 * tenfold grid passes only when the answer happens to fall near one of its
 * values. Without it 84.5 would be "closest" to 20 on a grid of 2, 20, 200,
 * which is true and no use to anyone.
 */
const FURTHEST_RIGHT = 0.45;

interface Assessed extends OptionGrid {
  /** Where the right option sits among the five, from 0. */
  position: number;
  /** How far the right option is from the exact answer, as a share of it. */
  off: number;
  /** The gap from the right option to its nearest neighbour, as a share of it. */
  spread: number;
}

function assess(
  ladder: Ladder,
  start: number,
  truth: number,
  mistakes: readonly number[],
  unit: ProbabilityUnit,
): Assessed | null {
  const options = ladder.rungs.slice(start, start + PROBABILITY_OPTIONS);
  const right = snap(ladder, truth);
  if (right == null) return null;
  const position = options.indexOf(right);
  if (position < 0) return null;
  const scale = room(truth, unit);
  if (!(scale > 0)) return null;
  const off = Math.abs(right - truth) / scale;
  if (off > FURTHEST_RIGHT) return null;

  // An answer past the end of the list may overhang it by less than half the
  // last gap, as 0.97 does on a grid that stops at 0.95. Any further and the
  // list reads as if it had been cut off in the wrong place.
  const last = options.length - 1;
  if (truth <= options[0] - (options[1] - options[0]) / 2) return null;
  if (truth >= options[last] + (options[last] - options[last - 1]) / 2) return null;

  let slack = Infinity;
  let nearest = Infinity;
  for (const option of options) {
    if (option === right) continue;
    // How far the answer sits inside the right option's half of the gap.
    const boundary = (option + right) / 2;
    slack = Math.min(slack, ((boundary - truth) * Math.sign(option - right)) / scale);
    nearest = Math.min(nearest, Math.abs(option - right));
  }
  if (!(slack > 0)) return null;

  const led = new Set<number>();
  for (const mistake of mistakes) {
    const rung = snap(ladder, mistake);
    if (rung != null && rung !== right && options.includes(rung)) led.add(rung);
  }

  return {
    options,
    right,
    slack,
    traps: led.size,
    position,
    off,
    spread: nearest / Math.max(room(right, unit), 1e-9),
  };
}

/**
 * The grid for one question, or null when no ladder can hold the answer (a
 * probability of exactly 0 or 1, say). `mistakes` are the values the wrong
 * turns produce, in the answer's unit.
 *
 * A grid scores a point for every option a mistake leads to, and loses for
 * leaving an estimate little room, for a right option that is a long way
 * from the exact answer and for options further apart than they need to be.
 * Two draws of chance keep the result from being mechanical: a position the
 * right option is nudged towards, because the mistakes mostly fall below the
 * answer and the right option would otherwise sit near the top of the list
 * too often, and a little noise per grid, so questions with nothing to
 * separate them do not all get the same one. Both come from `rand`, so a
 * seed still fixes the run.
 */
export function chooseGrid(
  truth: number,
  mistakes: readonly number[],
  unit: ProbabilityUnit,
  rand: () => number = Math.random,
): OptionGrid | null {
  if (!Number.isFinite(truth) || truth <= 0) return null;
  const ladders = unit === "percent" ? PERCENT_LADDERS : valueLadders(truth, mistakes);
  const wanted = Math.floor(rand() * PROBABILITY_OPTIONS);

  let best: Assessed | null = null;
  let bestScore = -Infinity;
  for (const ladder of ladders) {
    if (ladder.rungs.length < PROBABILITY_OPTIONS) continue;
    const right = snap(ladder, truth);
    if (right == null) continue;
    const at = ladder.rungs.indexOf(right);
    const firstStart = Math.max(0, at - PROBABILITY_OPTIONS + 1);
    const lastStart = Math.min(at, ladder.rungs.length - PROBABILITY_OPTIONS);
    for (let start = firstStart; start <= lastStart; start += 1) {
      // Drawn before the grid is judged, so the count never depends on the verdict.
      const noise = rand() * 0.3;
      const grid = assess(ladder, start, truth, mistakes, unit);
      if (!grid) continue;
      const score =
        grid.traps -
        slackCost(grid.slack) -
        1.5 * grid.off -
        0.4 * Math.log2(1 + grid.spread) +
        (grid.position === wanted ? 0.4 : 0) +
        noise;
      if (score > bestScore) {
        bestScore = score;
        best = grid;
      }
    }
  }

  if (!best || slackCost(best.slack) >= 10) return null;
  const { options, right, slack, traps } = best;
  return { options, right, slack, traps };
}

/** How a grid value is written as an option label. */
export function gridLabel(value: number, unit: ProbabilityUnit): string {
  return unit === "percent" ? `${value}%` : String(value);
}
