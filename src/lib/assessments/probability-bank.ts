// From the website (simplytk-mentor-hub src/lib/probability-bank.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * Probability: the timed probability round trading assessments open with.
 *
 * Every problem here is generated rather than drawn from a written bank, and
 * the answer is computed from the parameters rather than typed in alongside
 * them. That is the whole reason for the design: a hand written probability
 * bank is one transcription slip away from teaching the wrong answer, and a
 * drill that is confidently wrong is worse than no drill. Because the answers
 * are derived, the tests can re-derive them a second way (brute force over the
 * sample space) and catch any formula that drifts.
 *
 * Distractors are not random noise around the answer. Each family lists the
 * mistakes people actually make on it: forgetting the binomial coefficient,
 * drawing with replacement when the question says without, multiplying a
 * per-trial probability by the number of trials, and above all base rate
 * neglect on the conditional questions. An option you can eliminate by
 * sanity check teaches nothing, so the wrong answers are the ones you would
 * reach by doing the question slightly wrong.
 *
 * Pure, and rand is injectable, so the daily challenge can hand everyone the
 * same questions (see generateProblem in mental-maths.ts for the same trick).
 */

/** How the answer is written: a probability as a percentage, or a plain count. */
export type ProbabilityUnit = "percent" | "value";

/** The families this file generates. The ramped drill draws from these only. */
export type ProbabilityCoreFamily =
  | "at_least_one"
  | "count_ev"
  | "ruin"
  | "geometric_ev"
  | "binomial"
  | "urn"
  | "max_dice"
  | "conditional_dice"
  | "bayes"
  | "biased_binomial"
  | "cards"
  | "dice_sum"
  | "double_headed"
  | "birthday"
  | "biased_ruin"
  | "run_wait"
  | "cycle_return"
  | "cycle_hit"
  | "reroll_ev"
  | "coupon"
  | "expected_max"
  | "dice_total"
  | "derangement";

/**
 * The families only the hard mode serves (see probability-hard-bank.ts). Named
 * here, next to the core list, so a problem's family is one closed type
 * wherever a problem travels.
 */
export type ProbabilityHardFamily =
  | "pair_removal"
  | "distinct_digits"
  | "stop_sum"
  | "repeat_stop"
  | "three_in_row"
  | "hand_free"
  | "shared_pick"
  | "grid_escape"
  | "polygon_meet"
  | "martingale"
  | "overshoot"
  | "digit_difference"
  | "bankrupt_in"
  | "power_sum";

export type ProbabilityFamily = ProbabilityCoreFamily | ProbabilityHardFamily;

export interface ProbabilityProblem {
  family: ProbabilityFamily;
  /** The question, as the player reads it. */
  prompt: string;
  /** The exact answer in the problem's unit. */
  answer: number;
  unit: ProbabilityUnit;
  /** Five distinct options, ascending. */
  options: string[];
  /** Which of `options` is right. Compared as a string, so order can change. */
  answerLabel: string;
  /** One line of working, shown once the question has been answered. */
  working: string;
  /**
   * The numbers the question was built from. Carried so the tests can derive
   * the answer a second way (brute force over the sample space) without
   * scraping it back out of the prompt text.
   */
  params: Record<string, number>;
}

/** Options per question. Five is what the timed probability rounds use. */
export const PROBABILITY_OPTIONS = 5;

/** How long a ranked run lasts. Matches Switch, the other deductive drill. */
export const PROBABILITY_DURATION = 360;

/**
 * Problems issued per session. A fast run answers roughly one every twenty
 * seconds, so this is several times more than six minutes can reach and the
 * list can never run out mid game.
 */
export const PROBABILITY_PROBLEM_COUNT = 120;

/**
 * Questions before the generator starts drawing from the harder families.
 *
 * The first ramp lets the hard tier in, the second the expert tier. Both sit
 * early because a six minute run reaches roughly eighteen questions: with the
 * old ramp at six and fourteen the questions people sit these drills for
 * arrived in the last third, and students who then met the real thing came
 * back saying the drill had been far easier.
 */
export const PROBABILITY_RAMP_AT = 2;
export const PROBABILITY_HARD_RAMP_AT = 5;

export function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

export function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

/** Exact for the small n these questions use; multiplicative to avoid overflow. */
export function combinations(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const j = Math.min(k, n - k);
  let out = 1;
  for (let i = 0; i < j; i += 1) out = (out * (n - i)) / (i + 1);
  return Math.round(out);
}

/** How an option or answer is written: percentages to one place, counts to two. */
export function formatValue(value: number, unit: ProbabilityUnit): string {
  if (unit === "percent") return `${round(value, 1)}%`;
  return String(round(value, 2));
}

export function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * How options are written, for a drill that does not want the exact answer
 * on the list: the hard mode rounds everything to two significant figures and
 * only accepts a distractor that sits strictly further from the truth than
 * the right option does, so "pick the closest" never has a tie.
 */
export interface OptionStyle {
  /** How a value is written as an option. The default is formatValue. */
  label: (value: number, unit: ProbabilityUnit) => string;
  /** An extra test a distractor must pass, given the number its label shows. */
  accept?: (labelled: number) => boolean;
}

/** The number an option label shows. */
export function labelValue(label: string): number {
  return Number(label.replace("%", ""));
}

/**
 * How a probability is shown. The drills hold every probability as a
 * percentage, and the option labels the server issues and marks against are
 * written that way. The real hard round is reported to write probabilities
 * as decimals between 0 and 1, so the hard mode shows them like that. The
 * change is made where a value is put on screen and never in a label, so
 * runs already issued and the answer strings sent back for marking are
 * untouched.
 */
export type ProbabilityNotation = "percent" | "decimal";

/**
 * A probability held as a percentage, written in a notation: 12.5 is "12.5%"
 * or "0.125". `places` is how many decimal places the percentage keeps. A
 * decimal keeps two more than that, and near 0 or 1 it keeps two significant
 * figures of the small part instead, so 0.45% is 0.0045 and 99.66% is 0.9966.
 */
export function writeProbability(
  percent: number,
  notation: ProbabilityNotation,
  places = 1,
): string {
  if (notation === "percent") return `${round(percent, places)}%`;
  const p = percent / 100;
  const tail = Math.min(p, 1 - p);
  if (tail > 0 && tail < 0.01) {
    const small = Number(tail.toPrecision(2));
    return String(Number((p < 0.5 ? small : 1 - small).toPrecision(10)));
  }
  return String(round(p, places + 2));
}

/**
 * An option label as it is shown: "25%" stays as it is or becomes "0.25",
 * and a count of five figures or more gains its separators.
 */
export function writeOption(label: string, notation: ProbabilityNotation): string {
  if (label.endsWith("%")) {
    if (notation === "percent") return label;
    return String(Number((labelValue(label) / 100).toPrecision(10)));
  }
  const value = Number(label);
  return Number.isFinite(value) && Math.abs(value) >= 10_000
    ? value.toLocaleString("en-GB")
    : label;
}

/**
 * Five options from the answer plus the error-derived candidates, ascending.
 *
 * Candidates are tried in the order the family lists them, so the mistake most
 * people actually make is the one most likely to be on screen. Anything that
 * collides with a value already taken, or that falls outside what the unit
 * allows, is dropped. When the family cannot supply four usable distractors
 * the backstop walks outwards in proportional steps, which keeps every option
 * the same order of magnitude as the answer: options that are obviously too
 * big or too small are free marks and this drill should not hand any out.
 *
 * The answer label is the answer written in the style; with the default style
 * that is the exact value, with a coarser one it is the nearest value the
 * style can write, which is what `answerLabel` then means.
 */
export function buildProbabilityOptions(
  answer: number,
  candidates: readonly number[],
  unit: ProbabilityUnit,
  rand: () => number = Math.random,
  style: OptionStyle = { label: formatValue },
): { options: string[]; answerLabel: string } {
  const answerLabel = style.label(answer, unit);
  const taken = new Set<string>([answerLabel]);
  const chosen: number[] = [];

  const usable = (value: number) => {
    if (!Number.isFinite(value) || value < 0) return false;
    if (unit === "percent" && value > 100) return false;
    if (unit === "value" && value <= 0) return false;
    const label = style.label(value, unit);
    if (taken.has(label)) return false;
    return style.accept ? style.accept(labelValue(label)) : true;
  };
  const take = (value: number) => {
    chosen.push(value);
    taken.add(style.label(value, unit));
  };

  for (const candidate of candidates) {
    if (chosen.length === PROBABILITY_OPTIONS - 1) break;
    if (usable(candidate)) take(candidate);
  }

  // Backstop: proportional steps either side, alternating, so the spread stays
  // sensible whether the answer is 2% or 90%.
  const steps = [1.35, 0.72, 1.7, 0.55, 2.2, 0.42, 3, 0.3];
  let step = 0;
  while (chosen.length < PROBABILITY_OPTIONS - 1 && step < steps.length) {
    const candidate =
      unit === "percent" ? clampPercent(answer * steps[step]) : answer * steps[step];
    if (usable(candidate)) take(candidate);
    step += 1;
  }
  // Last resort for answers pinned near a boundary, where scaling cannot move
  // far enough: additive nudges in whatever direction has room.
  let nudge = 1;
  while (chosen.length < PROBABILITY_OPTIONS - 1 && nudge <= 12) {
    const size = unit === "percent" ? nudge * 3.7 : Math.max(answer * 0.11, 0.5) * nudge;
    for (const candidate of [answer + size, answer - size]) {
      if (chosen.length === PROBABILITY_OPTIONS - 1) break;
      if (usable(candidate)) take(candidate);
    }
    nudge += 1;
  }

  // Shuffled before sorting only so that equal-valued ties (which the format
  // could produce) do not always land the same way round. Kept, even though
  // distinct labels make a tie impossible, because removing it would change
  // how much randomness a problem consumes and so every seeded run.
  for (let i = chosen.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }

  // Sorted by the value each label shows, so a coarse style that rounds two
  // values the same way (already excluded) could never misorder them.
  const options = [answer, ...chosen]
    .map((value) => style.label(value, unit))
    .sort((a, b) => labelValue(a) - labelValue(b));
  return { options, answerLabel };
}

function clampPercent(value: number): number {
  return Math.min(Math.max(value, 0), 100);
}

/** Probability as a percentage, which is the unit every option is written in. */
export function pct(value: number): number {
  return value * 100;
}

export type Builder = (rand: () => number) => ProbabilityProblem;

/** At least one success in n independent trials: 1 minus all failures. */
const atLeastOne: Builder = (rand) => {
  const rolls = randInt(rand, 2, 5);
  const faces = pick([6, 6, 6, 4, 8], rand);
  const p = 1 - ((faces - 1) / faces) ** rolls;
  const answer = pct(p);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // The linear error: multiplying the per-roll chance by the roll count.
      pct(rolls / faces),
      // Forgetting to take the complement.
      pct(((faces - 1) / faces) ** rolls),
      pct(1 / faces),
      pct(1 - (1 / faces) ** rolls),
    ],
    "percent",
    rand,
  );
  return {
    family: "at_least_one",
    prompt: `A fair ${faces}-sided die is rolled ${rolls} times. What is the probability of at least one ${faces}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `1 minus the chance of missing every time: 1 - (${faces - 1}/${faces})^${rolls}.`,
    params: { rolls, faces },
  };
};

/** Expected count of successes: n times p, and nothing cleverer. */
const countEv: Builder = (rand) => {
  const rolls = randInt(rand, 12, 60);
  const faces = pick([6, 6, 4, 10], rand);
  const answer = rolls / faces;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [1 / faces, rolls / (faces * faces), rolls / (faces - 1), rolls / 2],
    "value",
    rand,
  );
  return {
    family: "count_ev",
    prompt: `A fair ${faces}-sided die is rolled ${rolls} times. What is the expected number of ${faces}s?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `Expectation is linear: ${rolls} x 1/${faces}.`,
    params: { rolls, faces },
  };
};

/** Fair gambler's ruin: the chance of reaching the target is the wealth share. */
const ruin: Builder = (rand) => {
  const target = pick([10, 12, 15, 20, 25, 40, 50], rand);
  const start = randInt(rand, 2, target - 2);
  const answer = pct(start / target);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [50, pct(1 - start / target), pct((start / target) ** 2), pct(start / (target - start))],
    "percent",
    rand,
  );
  return {
    family: "ruin",
    prompt: `You start with £${start} and bet £1 at a time on a fair coin, stopping when you reach £${target} or go broke. What is the probability you reach £${target}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `On a fair bet your money is a martingale, so the answer is your share of the target: ${start}/${target}.`,
    params: { start, target },
  };
};

/** Expected wait to the first success: one over the per-trial probability. */
const geometricEv: Builder = (rand) => {
  const faces = pick([2, 4, 6, 8, 10, 20], rand);
  const winners = faces <= 4 ? 1 : pick([1, 1, 2], rand);
  const p = winners / faces;
  const answer = 1 / p;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [1 / (1 - p), faces / 2, faces, winners / faces],
    "value",
    rand,
  );
  const target = winners === 1 ? `a ${faces}` : `one of the top ${winners} faces`;
  return {
    family: "geometric_ev",
    prompt: `A fair ${faces}-sided die is rolled repeatedly. What is the expected number of rolls until ${target} first appears?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `The wait to a first success is 1/p, and p is ${winners}/${faces}.`,
    params: { faces, winners },
  };
};

/** Exactly k heads in n fair flips. */
const binomial: Builder = (rand) => {
  const flips = randInt(rand, 5, 10);
  const heads = randInt(rand, 2, flips - 2);
  const total = 2 ** flips;
  const answer = pct(combinations(flips, heads) / total);
  let atLeast = 0;
  for (let i = heads; i <= flips; i += 1) atLeast += combinations(flips, i);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Forgetting the coefficient: one specific sequence rather than all of them.
      pct(1 / total),
      // Answering "at least k" for an "exactly k" question.
      pct(atLeast / total),
      pct(heads / flips),
      pct(combinations(flips, heads) / 2 ** heads),
    ],
    "percent",
    rand,
  );
  return {
    family: "binomial",
    prompt: `A fair coin is flipped ${flips} times. What is the probability of exactly ${heads} heads?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `C(${flips},${heads}) sequences out of 2^${flips}: ${combinations(flips, heads)}/${total}.`,
    params: { flips, heads },
  };
};

/** Drawing without replacement, where the classic slip is to use replacement. */
const urn: Builder = (rand) => {
  const red = randInt(rand, 3, 8);
  const blue = randInt(rand, 3, 8);
  const draws = randInt(rand, 2, Math.min(3, red));
  const total = red + blue;
  const answer = pct(combinations(red, draws) / combinations(total, draws));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Drawing with replacement when the question says without.
      pct((red / total) ** draws),
      pct(red / total),
      pct(combinations(red, draws) / combinations(total, red)),
      pct((draws * red) / total),
    ],
    "percent",
    rand,
  );
  return {
    family: "urn",
    prompt: `A bag holds ${red} red and ${blue} blue balls. You draw ${draws} without replacement. What is the probability all ${draws} are red?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `C(${red},${draws}) red sets out of C(${total},${draws}) sets in total.`,
    params: { red, blue, draws },
  };
};

/** The higher of two dice being exactly m: the odd numbers over 36. */
const maxDice: Builder = (rand) => {
  const faces = 6;
  const target = randInt(rand, 2, faces);
  const answer = pct((2 * target - 1) / (faces * faces));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      pct(target / (faces * faces)),
      pct(1 / faces),
      pct((2 * target) / (faces * faces)),
      pct((target * target) / (faces * faces)),
    ],
    "percent",
    rand,
  );
  return {
    family: "max_dice",
    prompt: `Two fair dice are rolled. What is the probability that the higher of the two values is exactly ${target}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Both at most ${target} minus both at most ${target - 1}: (${target}^2 - ${target - 1}^2)/36.`,
    params: { faces, target },
  };
};

/** Conditioning on the sum, which changes the answer more than people expect. */
const conditionalDice: Builder = (rand) => {
  const threshold = randInt(rand, 7, 10);
  let matching = 0;
  let withSix = 0;
  for (let a = 1; a <= 6; a += 1) {
    for (let b = 1; b <= 6; b += 1) {
      if (a + b < threshold) continue;
      matching += 1;
      if (a === 6 || b === 6) withSix += 1;
    }
  }
  const answer = pct(withSix / matching);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Ignoring the condition entirely.
      pct(11 / 36),
      pct(1 / 6),
      pct(withSix / 36),
      pct(matching / 36),
    ],
    "percent",
    rand,
  );
  return {
    family: "conditional_dice",
    prompt: `Two fair dice are rolled. Given that the sum is at least ${threshold}, what is the probability that at least one die shows a 6?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `${withSix} of the ${matching} outcomes with a sum of at least ${threshold} contain a 6.`,
    params: { threshold },
  };
};

/**
 * The screening test. Base rate neglect (answering with the sensitivity) is
 * the single most common error in applied probability, so it is always one of
 * the options here.
 */
const bayes: Builder = (rand) => {
  const prevalence = pick([0.001, 0.002, 0.005, 0.01, 0.02, 0.05], rand);
  const sensitivity = pick([0.9, 0.95, 0.98, 0.99], rand);
  const specificity = pick([0.9, 0.92, 0.95, 0.98], rand);
  const truePositive = prevalence * sensitivity;
  const falsePositive = (1 - prevalence) * (1 - specificity);
  const answer = pct(truePositive / (truePositive + falsePositive));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Base rate neglect: reading back the sensitivity.
      pct(sensitivity),
      pct(specificity),
      pct(prevalence),
      pct(1 - specificity),
      pct(truePositive),
    ],
    "percent",
    rand,
  );
  return {
    family: "bayes",
    prompt: `A condition affects ${round(pct(prevalence), 1)}% of people. A test detects it ${round(pct(sensitivity), 0)}% of the time and is ${round(pct(specificity), 0)}% specific. Someone tests positive. What is the probability they have the condition?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `True positives over all positives: ${round(pct(truePositive), 3)}% / (${round(pct(truePositive), 3)}% + ${round(pct(falsePositive), 3)}%).`,
    params: { prevalence, sensitivity, specificity },
  };
};

/** Exactly k successes at a probability that is not a half. */
const biasedBinomial: Builder = (rand) => {
  const trials = randInt(rand, 4, 8);
  const successes = randInt(rand, 1, Math.min(3, trials - 1));
  const p = pick([0.1, 0.2, 0.25, 0.3, 0.4], rand);
  const q = 1 - p;
  const coefficient = combinations(trials, successes);
  const answer = pct(coefficient * p ** successes * q ** (trials - successes));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // No coefficient: one specific ordering rather than all of them.
      pct(p ** successes * q ** (trials - successes)),
      // Success and failure the wrong way round.
      pct(coefficient * q ** successes * p ** (trials - successes)),
      pct(coefficient * p ** successes),
      pct(p * successes),
    ],
    "percent",
    rand,
  );
  return {
    family: "biased_binomial",
    prompt: `A machine produces a faulty part ${round(pct(p), 0)}% of the time, independently. In a batch of ${trials}, what is the probability exactly ${successes} ${successes === 1 ? "is" : "are"} faulty?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `C(${trials},${successes}) x ${p}^${successes} x ${round(q, 2)}^${trials - successes}.`,
    params: { trials, successes, p },
  };
};

/**
 * Two cards from a full deck without replacement. The slip on every variant
 * is treating the second draw as if the first card had gone back.
 */
const cards: Builder = (rand) => {
  const variant = randInt(rand, 0, 4);
  const ace = 4 / 52;
  let p: number;
  let event: string;
  let working: string;
  let slips: number[];
  switch (variant) {
    case 0:
      p = ace * (3 / 51);
      event = "both are aces";
      working = "4/52 for the first ace, then 3/51 for the second.";
      slips = [ace * ace, 2 * ace, ace, (1 / 13) * (1 / 12)];
      break;
    case 1:
      p = 12 / 51;
      event = "they are the same suit";
      working = "Whatever the first card is, 12 of the remaining 51 share its suit.";
      slips = [1 / 4, 1 / 16, 13 / 52, 12 / 52];
      break;
    case 2:
      p = 3 / 51;
      event = "they are the same rank";
      working = "Whatever the first card is, 3 of the remaining 51 match its rank.";
      slips = [1 / 13, 1 / 169, 3 / 52, 2 / 13];
      break;
    case 3:
      p = (26 / 52) * (25 / 51);
      event = "both are red";
      working = "26/52 for the first red card, then 25/51 for the second.";
      slips = [1 / 4, 1 / 2, 1 / 3, 25 / 51];
      break;
    default:
      p = 1 - (48 / 52) * (47 / 51);
      event = "at least one is an ace";
      working = "1 minus no aces: 1 - (48/52)(47/51).";
      slips = [2 * ace, ace, (48 / 52) * (47 / 51), 1 - (48 / 52) ** 2];
  }
  const answer = pct(p);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    slips.map((slip) => pct(slip)),
    "percent",
    rand,
  );
  return {
    family: "cards",
    prompt: `Two cards are drawn from a shuffled 52-card deck without replacement. What is the probability that ${event}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working,
    params: { variant },
  };
};

/** Counts the ways `dice` fair six-sided dice can total exactly `total`. */
function waysToTotal(dice: number, total: number): number {
  let ways = [1];
  for (let d = 0; d < dice; d += 1) {
    const next = new Array(ways.length + 6).fill(0);
    for (let s = 0; s < ways.length; s += 1) {
      if (ways[s] === 0) continue;
      for (let face = 1; face <= 6; face += 1) next[s + face] += ways[s];
    }
    ways = next;
  }
  return ways[total] ?? 0;
}

/** The exact total of two or three dice, where the count has to be done. */
const diceSum: Builder = (rand) => {
  const dice = pick([2, 3, 3], rand);
  const total = dice === 2 ? randInt(rand, 3, 11) : randInt(rand, 6, 15);
  const outcomes = 6 ** dice;
  const answer = pct(waysToTotal(dice, total) / outcomes);
  const slips =
    dice === 2
      ? [
          // Counting up past 7 as if the count kept rising.
          (total - 1) / 36,
          // Treating every total as equally likely.
          1 / 11,
          total / 36,
          (13 - total) / 36,
        ]
      : [
          // The unconstrained count of ordered triples summing to the total,
          // which ignores that no die shows more than 6.
          ((total - 1) * (total - 2)) / 2 / 216,
          1 / 16,
          waysToTotal(2, total) / 36,
          (total - 2) / 216,
        ];
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    slips.map((slip) => pct(slip)),
    "percent",
    rand,
  );
  return {
    family: "dice_sum",
    prompt: `${dice === 2 ? "Two" : "Three"} fair dice are rolled. What is the probability their total is exactly ${total}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `${waysToTotal(dice, total)} of the ${outcomes} ordered outcomes total ${total}.`,
    params: { dice, total },
  };
};

/** The double-headed coin: Bayes with a prior that is not a rate. */
const doubleHeaded: Builder = (rand) => {
  const coins = pick([2, 3, 4, 5, 10, 20, 100], rand);
  const flips = randInt(rand, 1, 6);
  const likelihood = 2 ** flips;
  const p = likelihood / (likelihood + coins - 1);
  const answer = pct(p);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Ignoring the evidence: the prior.
      pct(1 / coins),
      // Ignoring the prior: the chance a fair coin would not have done this.
      pct(1 - 1 / likelihood),
      50,
      pct(likelihood / (likelihood + coins)),
    ],
    "percent",
    rand,
  );
  return {
    family: "double_headed",
    prompt: `A bag holds ${coins} coins: ${coins - 1} fair and one with heads on both sides. You pick a coin at random and flip it ${flips === 1 ? "once" : `${flips} times`}, getting heads every time. What is the probability you picked the double-headed coin?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Weigh the two coins by how likely they were to do this: 1 x 1 against (${coins - 1}) x (1/2)^${flips}, so ${likelihood}/(${likelihood} + ${coins - 1}).`,
    params: { coins, flips },
  };
};

/** The birthday problem, where the intuition is out by an order of magnitude. */
const birthday: Builder = (rand) => {
  const people = pick([10, 15, 20, 23, 25, 30, 35, 40, 50], rand);
  let allDistinct = 1;
  for (let i = 0; i < people; i += 1) allDistinct *= (365 - i) / 365;
  const answer = pct(1 - allDistinct);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // Treating the pairs as if they could not overlap.
      pct(combinations(people, 2) / 365),
      // The chance someone shares your birthday, which is a different question.
      pct(1 - (364 / 365) ** (people - 1)),
      pct(people / 365),
      50,
    ],
    "percent",
    rand,
  );
  return {
    family: "birthday",
    prompt: `${people} people are in a room. Ignoring leap years and assuming birthdays are uniform, what is the probability that at least two share a birthday?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `1 minus everyone different: 1 - (365/365)(364/365)...(${365 - people + 1}/365).`,
    params: { people },
  };
};

/** Gambler's ruin on a biased coin, where the fair-share answer is the trap. */
const biasedRuin: Builder = (rand) => {
  const target = pick([10, 12, 15, 20, 25], rand);
  const start = randInt(rand, 2, target - 2);
  const p = pick([0.4, 0.45, 0.55, 0.6], rand);
  const ratio = (1 - p) / p;
  const answer = pct((1 - ratio ** start) / (1 - ratio ** target));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      // The fair coin answer.
      pct(start / target),
      pct(p),
      pct((start / target) * 2 * p),
      100 - answer,
    ],
    "percent",
    rand,
  );
  return {
    family: "biased_ruin",
    prompt: `You start with £${start} and bet £1 at a time on a coin that comes up in your favour ${round(pct(p), 0)}% of the time, stopping when you reach £${target} or go broke. What is the probability you reach £${target}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `With r = q/p = ${round(ratio, 3)}, the chance is (1 - r^${start})/(1 - r^${target}).`,
    params: { start, target, p },
  };
};

/**
 * Expected flips to a pattern. A run of k heads takes 2^(k+1) - 2 flips; a
 * head followed by a tail takes 4, which is the one that surprises people
 * because HH and HT look symmetric and are not.
 */
const runWait: Builder = (rand) => {
  const thenTail = rand() < 0.3 ? 1 : 0;
  const heads = thenTail ? 1 : randInt(rand, 2, 4);
  const answer = thenTail ? 4 : 2 ** (heads + 1) - 2;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    thenTail
      ? [6, 2, 8, 3]
      : [2 ** heads, 2 * heads, 2 ** (heads + 1), 3 * heads, 2 ** heads + 2, 2 ** (heads + 2) - 2],
    "value",
    rand,
  );
  return {
    family: "run_wait",
    prompt: thenTail
      ? "A fair coin is flipped until a head is immediately followed by a tail. What is the expected number of flips?"
      : `A fair coin is flipped until ${heads} heads come up in a row. What is the expected number of flips?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: thenTail
      ? "Wait for the first head (2 flips on average), then for the first tail (2 more): 4."
      : `Condition on the first flip: E = 2^${heads + 1} - 2.`,
    params: { heads, thenTail },
  };
};

/** Random walk on a cycle: the expected return time is the number of points. */
const cycleReturn: Builder = (rand) => {
  const points = randInt(rand, 4, 12);
  const answer = points;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [points / 2, 2 * points, points * points, points - 1],
    "value",
    rand,
  );
  return {
    family: "cycle_return",
    prompt: `A token sits on one of ${points} points spaced evenly round a circle. Each second it moves to a neighbouring point, clockwise or anticlockwise with equal probability. What is the expected number of seconds until it is first back where it started?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `The walk spends equal time on every point, so the expected return time is 1/(1/${points}) = ${points}.`,
    params: { points },
  };
};

/** Random walk on a cycle: the expected time to a point k steps away is k(n - k). */
const cycleHit: Builder = (rand) => {
  const points = randInt(rand, 5, 12);
  const steps = randInt(rand, 1, Math.floor(points / 2));
  const answer = steps * (points - steps);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      steps * steps,
      points,
      2 * steps,
      points - steps,
      points * steps,
      (points - steps) * (points - steps),
    ],
    "value",
    rand,
  );
  const away = `${steps} ${steps === 1 ? "step" : "steps"}`;
  return {
    family: "cycle_hit",
    prompt: `A token sits on one of ${points} points spaced evenly round a circle. Each second it moves to a neighbouring point, clockwise or anticlockwise with equal probability. What is the expected number of seconds until it first reaches the point ${away} clockwise from where it started?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `Expected time to hit a point ${away} away round a cycle of ${points} is ${steps} x (${points} - ${steps}).`,
    params: { points, steps },
  };
};

/** Expected score of a die with optional rerolls, playing optimally. */
function rerollValue(faces: number, rerolls: number): number {
  let value = (faces + 1) / 2;
  for (let r = 0; r < rerolls; r += 1) {
    let total = 0;
    for (let face = 1; face <= faces; face += 1) total += Math.max(face, value);
    value = total / faces;
  }
  return value;
}

/** The reroll game: keep the roll if it beats what a fresh roll is worth. */
const rerollEv: Builder = (rand) => {
  const faces = pick([6, 6, 8, 10, 20], rand);
  const rerolls = pick([1, 1, 2], rand);
  const answer = rerollValue(faces, rerolls);
  const single = (faces + 1) / 2;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [single, rerollValue(faces, rerolls + 1), single + rerolls, faces - 1],
    "value",
    rand,
  );
  return {
    family: "reroll_ev",
    prompt: `You roll a fair ${faces}-sided die. You may reroll up to ${rerolls === 1 ? "once" : "twice"}, but you must keep the last roll. Playing optimally, what is your expected score?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `A single roll is worth ${single}. Keep anything above that, otherwise reroll; repeat against the new value for each reroll.`,
    params: { faces, rerolls },
  };
};

/** Coupon collector: rolls to see every face. */
const coupon: Builder = (rand) => {
  const faces = pick([4, 6, 8, 10, 12, 20], rand);
  let answer = 0;
  for (let i = 1; i <= faces; i += 1) answer += faces / i;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [faces, 2 * faces, faces * faces, (faces * (faces + 1)) / 2],
    "value",
    rand,
  );
  return {
    family: "coupon",
    prompt: `A fair ${faces}-sided die is rolled repeatedly. What is the expected number of rolls until every face has appeared at least once?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `Sum the waits for each new face: ${faces}/${faces} + ${faces}/${faces - 1} + ... + ${faces}/1.`,
    params: { faces },
  };
};

/** The expected highest of several dice. */
const expectedMax: Builder = (rand) => {
  const dice = randInt(rand, 2, 4);
  const faces = pick([6, 6, 8, 10, 20], rand);
  let answer = 0;
  for (let m = 1; m <= faces; m += 1) answer += 1 - ((m - 1) / faces) ** dice;
  const single = (faces + 1) / 2;
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [single, single + dice - 1, (faces * dice) / (dice + 1), faces - 1],
    "value",
    rand,
  );
  return {
    family: "expected_max",
    prompt: `${dice} fair ${faces}-sided dice are rolled. What is the expected value of the highest die?`,
    answer,
    unit: "value",
    options,
    answerLabel,
    working: `Sum over m of P(max >= m) = 1 - ((m - 1)/${faces})^${dice}.`,
    params: { dice, faces },
  };
};

/** Probability that the total of many dice is at least a threshold. */
function totalAtLeast(dice: number, threshold: number): number {
  let dist = [1];
  for (let d = 0; d < dice; d += 1) {
    const next = new Array(dist.length + 6).fill(0);
    for (let s = 0; s < dist.length; s += 1) {
      if (dist[s] === 0) continue;
      for (let face = 1; face <= 6; face += 1) next[s + face] += dist[s] / 6;
    }
    dist = next;
  }
  let tail = 0;
  for (let s = threshold; s < dist.length; s += 1) tail += dist[s];
  return tail;
}

/**
 * The central limit question: pick the closest value, because nobody sums a
 * hundred dice by hand. The threshold sits a whole or half number of standard
 * deviations above the mean, so the estimate is a normal tail.
 */
const diceTotal: Builder = (rand) => {
  const dice = pick([10, 20, 30, 50, 100], rand);
  const z = pick([0.5, 1, 1.5, 2], rand);
  const mean = 3.5 * dice;
  const sd = Math.sqrt((35 * dice) / 12);
  const threshold = Math.round(mean + z * sd);
  const answer = pct(totalAtLeast(dice, threshold));
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [50, 100 - answer, answer * 2, answer / 2, answer / 4],
    "percent",
    rand,
  );
  return {
    family: "dice_total",
    prompt: `${dice} fair dice are rolled. What is the probability their total is at least ${threshold}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Mean ${mean}, standard deviation ${round(sd, 1)}; ${threshold} is about ${z} standard deviations above the mean, so the tail is roughly ${round(answer, 0)}%.`,
    params: { dice, threshold },
  };
};

/** Hats in a pile: nobody gets their own back, or somebody does. */
const derangement: Builder = (rand) => {
  const people = randInt(rand, 3, 7);
  const atLeastOne = rand() < 0.4 ? 1 : 0;
  // !n/n! by the inclusion-exclusion sum.
  let none = 0;
  let factorial = 1;
  for (let k = 0; k <= people; k += 1) {
    if (k > 0) factorial *= k;
    none += (k % 2 === 0 ? 1 : -1) / factorial;
  }
  const answer = pct(atLeastOne ? 1 - none : none);
  const { options, answerLabel } = buildProbabilityOptions(
    answer,
    [
      pct(atLeastOne ? 1 / people : 1 - 1 / people),
      // Treating the people as independent.
      pct(atLeastOne ? 1 - (1 - 1 / people) ** people : (1 - 1 / people) ** people),
      50,
      pct(atLeastOne ? 1 - 1 / people : 1 / people),
    ],
    "percent",
    rand,
  );
  return {
    family: "derangement",
    prompt: `${people} people throw their hats in a pile and each takes one back at random. What is the probability that ${atLeastOne ? "at least one person gets their own hat back" : "nobody gets their own hat back"}?`,
    answer,
    unit: "percent",
    options,
    answerLabel,
    working: `Nobody matching is 1 - 1/1! + 1/2! - ... ± 1/${people}!, which is close to 1/e for any group size.`,
    params: { people, atLeastOne },
  };
};

const EASY: Builder[] = [atLeastOne, countEv, ruin, geometricEv];
const MEDIUM: Builder[] = [binomial, urn, maxDice, conditionalDice];
const HARD: Builder[] = [bayes, biasedBinomial, cards, diceSum, doubleHeaded, birthday];
const EXPERT: Builder[] = [
  biasedRuin,
  runWait,
  cycleReturn,
  cycleHit,
  rerollEv,
  coupon,
  expectedMax,
  diceTotal,
  derangement,
];

/**
 * The two upper tiers, for the hard mode's pool (probability-hard-bank.ts),
 * which serves them alongside its own families and nothing easier.
 */
export const PROBABILITY_HARD_TIER: readonly Builder[] = HARD;
export const PROBABILITY_EXPERT_TIER: readonly Builder[] = EXPERT;

/**
 * Every family by name. Exported so the tests can hit one family at a time and
 * check its answer against a brute force over the sample space, rather than
 * generating at random and hoping the family they wanted came up.
 */
export const PROBABILITY_BUILDERS: Record<ProbabilityCoreFamily, Builder> = {
  at_least_one: atLeastOne,
  count_ev: countEv,
  ruin,
  geometric_ev: geometricEv,
  binomial,
  urn,
  max_dice: maxDice,
  conditional_dice: conditionalDice,
  bayes,
  biased_binomial: biasedBinomial,
  cards,
  dice_sum: diceSum,
  double_headed: doubleHeaded,
  birthday,
  biased_ruin: biasedRuin,
  run_wait: runWait,
  cycle_return: cycleReturn,
  cycle_hit: cycleHit,
  reroll_ev: rerollEv,
  coupon,
  expected_max: expectedMax,
  dice_total: diceTotal,
  derangement,
};

/** Which tiers a question at this index draws from, and how they are weighted. */
export function probabilityTiersAt(index: number): Array<{ tier: Builder[]; weight: number }> {
  if (index < PROBABILITY_RAMP_AT) {
    return [
      { tier: EASY, weight: 1 },
      { tier: MEDIUM, weight: 1 },
    ];
  }
  if (index < PROBABILITY_HARD_RAMP_AT) {
    return [
      { tier: EASY, weight: 1 },
      { tier: MEDIUM, weight: 2 },
      { tier: HARD, weight: 3 },
    ];
  }
  return [
    { tier: EASY, weight: 1 },
    { tier: MEDIUM, weight: 2 },
    { tier: HARD, weight: 3 },
    { tier: EXPERT, weight: 4 },
  ];
}

/**
 * One problem, at a difficulty set by how far into the run it is.
 *
 * The first two questions come from the easy and medium tiers so the run
 * opens on a method rather than a wall, the hard tier arrives on the third
 * question and the expert tier on the sixth. From there the draw is weighted
 * towards the harder tiers, because the real probability rounds are mostly
 * made of them and a drill that spends its six minutes on expected value
 * teaches nothing about the questions people fail.
 */
export function generateProbabilityProblem(
  index: number,
  rand: () => number = Math.random,
): ProbabilityProblem {
  const tiers = probabilityTiersAt(index);
  const total = tiers.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rand() * total;
  let chosen = tiers[tiers.length - 1].tier;
  for (const entry of tiers) {
    roll -= entry.weight;
    if (roll <= 0) {
      chosen = entry.tier;
      break;
    }
  }
  return pick(chosen, rand)(rand);
}

/** A whole run's worth, in the order they will be served. */
export function generateProbabilitySession(
  rand: () => number = Math.random,
  count: number = PROBABILITY_PROBLEM_COUNT,
): ProbabilityProblem[] {
  return Array.from({ length: count }, (_, index) => generateProbabilityProblem(index, rand));
}
