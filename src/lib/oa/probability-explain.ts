// Copied from the website (simplytk-mentor-hub src/lib/probability-explain.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * How to get a probability question close enough in under a minute.
 *
 * The drills carry one line of exact working per question. That line says
 * what the answer is; it does not say how anyone reaches it against a ninety
 * second clock, which is what people sitting the hard mode asked for. The
 * real round asks for the closest of five values, so the skill is a fast
 * route to roughly the right number: a rule of thumb, a bound that removes
 * options, a count that can be done in the head.
 *
 * explainProbability gives that route for a question, written with the
 * question's own numbers. It is worked out from the family and the params the
 * question already carries, so nothing is added to a session, nothing changes
 * on the server, and runs issued before this file existed can be explained
 * too. Each route ends in a number, and the tests check that the number picks
 * the right option for every family in the closest-value format.
 */

import {
  combinations,
  labelValue,
  pct,
  round,
  writeOption,
  writeProbability,
  type ProbabilityFamily,
  type ProbabilityNotation,
  type ProbabilityProblem,
} from "./probability-bank";
import { CARD_TYPES, differenceBands, STOP_RULES } from "./probability-hard-bank";

export interface ProbabilityExplanation {
  /** The principle the route rests on, in a sentence. */
  idea: string;
  /** The route with this question's numbers, one short line each. */
  steps: string[];
  /** What the route comes to, in the question's unit. */
  estimate: number;
  /** True when the route gives the exact answer rather than an approximation. */
  exact: boolean;
  /** A bound or sense check that rules options out before any arithmetic. */
  check?: string;
  /** The wrong turn most people take, and where it leads. */
  trap?: string;
  /**
   * The numbers that wrong turn comes to, in the question's unit, where it
   * comes to a number at all. The review uses them to say when the slip is
   * the option the player picked, and when the options are far enough apart
   * that it would not have cost the mark.
   */
  trapValues?: number[];
}

type Explainable = Pick<ProbabilityProblem, "family" | "params">;

/**
 * Writes a probability held as a percentage, in the notation of the drill
 * the explanation is for: "23.5%" in the ramped drill, "0.235" in the hard
 * mode. Figures quoted from the question ("a coin that wins 45% of the
 * time") stay as the question wrote them.
 */
type Write = (percent: number) => string;
type Explainer = (params: Record<string, number>, percent: Write) => ProbabilityExplanation;

/* ------------------------------------------------------------------------ */
/* Writing numbers                                                           */
/* ------------------------------------------------------------------------ */

/** A number to a few places, with thousands separators once it is long. */
function num(value: number, places = 2): string {
  const rounded = round(value, places);
  return Math.abs(rounded) >= 10_000 ? rounded.toLocaleString("en-GB") : String(rounded);
}

/** A number to three significant figures, for powers that shrink fast. */
function sig(value: number): string {
  return value === 0 ? "0" : String(Number(value.toPrecision(3)));
}

/**
 * A power worked by squaring, the way it is done in the head:
 * "0.92^2 = 0.846, ^4 = 0.716, ^5 = 0.659".
 */
function powerChain(base: number, exponent: number): string {
  const parts: string[] = [];
  let power = 1;
  let value = base;
  while (power * 2 <= exponent) {
    power *= 2;
    value *= value;
    parts.push(`^${power} = ${sig(value)}`);
  }
  if (power < exponent) parts.push(`^${exponent} = ${sig(base ** exponent)}`);
  if (parts.length === 0) return `${sig(base)}`;
  return `${sig(base)}${parts.join(", ")}`;
}

/** The chance a standard normal value is more than z above its mean. */
export function normalTail(z: number): number {
  // Abramowitz and Stegun 26.2.17, good to seven places.
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const density = 0.3989422804 * Math.exp((-z * z) / 2);
  const tail =
    density *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? tail : 1 - tail;
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/* ------------------------------------------------------------------------ */
/* The ramped drill's families                                               */
/* ------------------------------------------------------------------------ */

const atLeastOne: Explainer = ({ rolls, faces }, percent) => {
  const miss = ((faces - 1) / faces) ** rolls;
  return {
    idea: "Find the chance of missing every time and take it from 1.",
    steps: [
      `Missing once is ${faces - 1}/${faces}. Missing ${rolls} times: ${powerChain((faces - 1) / faces, rolls)}.`,
      `1 - ${sig(miss)} = ${percent(pct(1 - miss))}.`,
    ],
    estimate: pct(1 - miss),
    exact: true,
    check: `A little under ${rolls}/${faces} = ${percent(pct(rolls / faces))}, which counts a roll with two successes twice.`,
    trap: `Adding the chances up to ${rolls}/${faces}. That only works for events that cannot happen together.`,
    trapValues: [pct(rolls / faces)],
  };
};

const countEv: Explainer = ({ rolls, faces }) => ({
  idea: "Expected counts simply add, one roll at a time.",
  steps: [
    `${rolls} rolls, each a ${faces} with probability 1/${faces}: ${rolls}/${faces} = ${num(rolls / faces)}.`,
  ],
  estimate: rolls / faces,
  exact: true,
});

const ruin: Explainer = ({ start, target }, percent) => ({
  idea: "A fair game cannot change what you expect to hold at the end.",
  steps: [
    `You finish on £${target} with probability p and on £0 otherwise, so ${target} x p must equal the £${start} you started with.`,
    `p = ${start}/${target} = ${percent(pct(start / target))}.`,
  ],
  estimate: pct(start / target),
  exact: true,
  // Starting exactly halfway, even money is the answer and there is no slip to warn of.
  ...(2 * start === target
    ? { check: "You start halfway between the two finishing lines, so it is even money." }
    : {
        trap: `Saying ${percent(50)} because the coin is fair. The coin is fair; the two finishing lines are not equally far away.`,
        trapValues: [50],
      }),
});

const geometricEv: Explainer = ({ faces, winners }) => ({
  idea: "The wait for something that happens with probability p is 1/p tries.",
  steps: [
    `p = ${winners}/${faces}, so the wait is ${faces}/${winners} = ${num(faces / winners)} rolls.`,
  ],
  estimate: faces / winners,
  exact: true,
  check:
    "The wait is the average, not the most likely outcome: more than half the time it is over sooner.",
});

const binomial: Explainer = ({ flips, heads }, percent) => {
  const row = Array.from({ length: Math.floor(flips / 2) + 1 }, (_, k) => combinations(flips, k));
  const ways = combinations(flips, heads);
  const total = 2 ** flips;
  return {
    idea: "Every sequence of heads and tails is equally likely, so count the sequences with the right number of heads.",
    steps: [
      `Row ${flips} of Pascal's triangle starts ${row.join(", ")} and then comes back down.`,
      `${ways} of the ${total} sequences have exactly ${heads} heads: ${percent(pct(ways / total))}.`,
    ],
    estimate: pct(ways / total),
    exact: true,
    check: `The most likely count has probability about 0.8/sqrt(${flips}) = ${percent(pct(0.8 / Math.sqrt(flips)))}, and the rest fall away from it.`,
    trap: `1/${total}: that is one particular order, and there are ${ways} orders with ${heads} heads.`,
    trapValues: [pct(1 / total)],
  };
};

const urn: Explainer = ({ red, blue, draws }, percent) => {
  const total = red + blue;
  const factors = Array.from({ length: draws }, (_, i) => `${red - i}/${total - i}`);
  const answer = pct(combinations(red, draws) / combinations(total, draws));
  return {
    idea: "Draw one ball at a time. Each red taken leaves one fewer red and one fewer ball.",
    steps: [`${factors.join(" x ")} = ${percent(answer)}.`],
    estimate: answer,
    exact: true,
    check: `A little under (${red}/${total})^${draws} = ${percent(pct((red / total) ** draws))}, the figure if each ball went back.`,
    trap: "Using the same fraction for every draw, as if the balls were replaced.",
  };
};

const maxDice: Explainer = ({ target }, percent) => ({
  idea: "The higher die is at most m exactly when both dice are at most m.",
  steps: [
    `Both at most ${target}: ${target * target} of the 36 outcomes. Both at most ${target - 1}: ${(target - 1) * (target - 1)}.`,
    `The difference, ${2 * target - 1}, is the L-shaped strip where the higher die is exactly ${target}: ${2 * target - 1}/36 = ${percent(pct((2 * target - 1) / 36))}.`,
  ],
  estimate: pct((2 * target - 1) / 36),
  exact: true,
  check: "The counts for a highest value of 1 to 6 are the odd numbers 1, 3, 5, 7, 9, 11.",
  trap: "1/6, as if the higher die were an ordinary die. High values are far more likely.",
  trapValues: [pct(1 / 6)],
});

const conditionalDice: Explainer = ({ threshold }, percent) => {
  let matching = 0;
  let withSix = 0;
  for (let a = 1; a <= 6; a += 1) {
    for (let b = 1; b <= 6; b += 1) {
      if (a + b < threshold) continue;
      matching += 1;
      if (a === 6 || b === 6) withSix += 1;
    }
  }
  return {
    idea: "A condition shrinks the list of outcomes. Count only the ones it leaves.",
    steps: [
      `Sums of 12, 11, 10, ... come up in 1, 2, 3, ... ways, so ${matching} of the 36 outcomes have a sum of at least ${threshold}.`,
      `${withSix} of those contain a 6: ${withSix}/${matching} = ${percent(pct(withSix / matching))}.`,
    ],
    estimate: pct(withSix / matching),
    exact: true,
    check: `It must be well above 11/36 = ${percent(pct(11 / 36))}, the chance of a 6 with no condition: a high sum makes a 6 likelier.`,
    trap: "Answering 11/36, which ignores the condition.",
    trapValues: [pct(11 / 36)],
  };
};

const bayes: Explainer = ({ prevalence, sensitivity, specificity }, percent) => {
  const people = 10_000;
  const ill = people * prevalence;
  const truePositive = ill * sensitivity;
  const falsePositive = (people - ill) * (1 - specificity);
  const answer = pct(truePositive / (truePositive + falsePositive));
  const shortcut = pct(prevalence / (prevalence + (1 - specificity)));
  return {
    idea: "Count people rather than multiplying probabilities.",
    steps: [
      `Of 10,000 people, ${num(ill, 0)} have the condition and about ${num(truePositive, 1)} of them test positive.`,
      `Of the ${num(people - ill, 0)} who do not, ${num(pct(1 - specificity), 0)}% test positive anyway: about ${num(falsePositive, 0)}.`,
      `${num(truePositive, 1)} / (${num(truePositive, 1)} + ${num(falsePositive, 0)}) = ${percent(answer)}.`,
    ],
    estimate: answer,
    exact: true,
    check: `Shortcut: the test rarely misses, so compare ${num(pct(prevalence), 1)}% who have it with ${num(pct(1 - specificity), 0)}% false alarms. ${num(pct(prevalence), 1)} / (${num(pct(prevalence), 1)} + ${num(pct(1 - specificity), 0)}) = ${percent(shortcut)}.`,
    trap: `Answering ${percent(pct(sensitivity))}, how often the test spots the condition. That ignores how rare the condition is.`,
    trapValues: [pct(sensitivity)],
  };
};

const biasedBinomial: Explainer = ({ trials, successes, p }, percent) => {
  const q = 1 - p;
  const ratio = p / q;
  let value = q ** trials;
  const steps = [`None faulty: ${powerChain(q, trials)}.`];
  const words = ["One", "Two", "Three"];
  for (let k = 0; k < successes; k += 1) {
    const factor = (trials - k) / (k + 1);
    value *= factor * ratio;
    steps.push(
      `${words[k] ?? k + 1} faulty: multiply by ${num(factor)} x ${num(p)}/${num(q)}, giving ${sig(value)}.`,
    );
  }
  // In the hard mode the last step is already the answer as it is written there.
  if (percent(50).endsWith("%")) steps.push(`As a percentage, ${percent(pct(value))}.`);
  const ways = combinations(trials, successes);
  return {
    idea: "Start from no faulty parts and step up one at a time. Going from k to k + 1 multiplies by (n - k)/(k + 1) and by p/q.",
    steps,
    estimate: pct(value),
    exact: true,
    check: `On average ${num(trials * p)} parts are faulty, so counts near that are the likely ones.`,
    trap: `Leaving out the ${ways} places the faulty ${successes === 1 ? "part" : "parts"} can sit, which gives ${percent(pct(value / ways))}.`,
    trapValues: [pct(value / ways)],
  };
};

const cards: Explainer = ({ variant }, percent) => {
  const trap = "Treating the second card as if the first had been put back.";
  switch (variant) {
    case 0:
      return {
        idea: "Deal one card at a time and ask what the second card has to be.",
        steps: [
          "First ace 4/52 = 1/13. Second ace 3/51 = 1/17.",
          `1/13 x 1/17 = 1/221 = ${percent(pct(1 / 221))}.`,
        ],
        estimate: pct(1 / 221),
        exact: true,
        check: `A little under (1/13)^2 = ${percent(pct(1 / 169))}, because one ace has already gone.`,
        trap,
      };
    case 1:
      return {
        idea: "The first card can be anything. Only the second card is a question.",
        steps: [`12 of the other 51 cards share its suit: 12/51 = ${percent(pct(12 / 51))}.`],
        estimate: pct(12 / 51),
        exact: true,
        check: "A little under 1/4, because the first card used up one of its own suit.",
        trap,
      };
    case 2:
      return {
        idea: "The first card can be anything. Only the second card is a question.",
        steps: [`3 of the other 51 cards match its rank: 3/51 = 1/17 = ${percent(pct(3 / 51))}.`],
        estimate: pct(3 / 51),
        exact: true,
        check: `A little under 1/13 = ${percent(pct(1 / 13))}, because the first card used up one of its own rank.`,
        trap,
      };
    case 3:
      return {
        idea: "Deal one card at a time and ask what the second card has to be.",
        steps: [
          `First red 1/2. Second red 25/51. Together ${percent(pct((26 / 52) * (25 / 51)))}.`,
        ],
        estimate: pct((26 / 52) * (25 / 51)),
        exact: true,
        check: "A little under 1/4, because the first red card left fewer reds behind.",
        trap,
      };
    default: {
      const none = (48 / 52) * (47 / 51);
      return {
        idea: "At least one is easier as 1 minus none.",
        steps: [
          `No ace on either card: 48/52 x 47/51 = ${percent(pct(none))}.`,
          `At least one: ${percent(pct(1 - none))}.`,
        ],
        estimate: pct(1 - none),
        exact: true,
        check: `A little under 2 x 1/13 = ${percent(pct(2 / 13))}, the two cards' chances added, which counts two aces twice.`,
        trap,
      };
    }
  }
};

/** Ordered ways for three dice to total `total`, by the mirrored triangle-number count. */
function threeDiceWays(total: number): number {
  const low = total > 10 ? 21 - total : total;
  const free = ((low - 1) * (low - 2)) / 2;
  const over = low > 8 ? (3 * (low - 7) * (low - 8)) / 2 : 0;
  return free - over;
}

const diceSum: Explainer = ({ dice, total }, percent) => {
  if (dice === 2) {
    const ways = 6 - Math.abs(7 - total);
    return {
      idea: "With two dice, 7 is the peak with 6 ways and each step away from 7 loses one.",
      steps: [
        `${total} is ${Math.abs(7 - total)} away from 7, so ${ways} ${ways === 1 ? "way" : "ways"} out of 36: ${percent(pct(ways / 36))}.`,
      ],
      estimate: pct(ways / 36),
      exact: true,
      trap: "Counting on past 7 as if the number of ways kept rising. It falls back just as it rose.",
    };
  }
  const low = total > 10 ? 21 - total : total;
  const ways = threeDiceWays(total);
  const free = ((low - 1) * (low - 2)) / 2;
  const steps: string[] = [];
  if (low !== total) {
    steps.push(`Three-dice totals mirror around 10.5, so ${total} has as many ways as ${low}.`);
  }
  steps.push(
    `Ways to split ${low} into three parts of at least 1: C(${low - 1}, 2) = ${free}.${
      low > 8
        ? ` Take off the splits that need a die above 6: 3 x C(${low - 7}, 2) = ${free - ways}.`
        : " None of them needs a die above 6."
    }`,
  );
  steps.push(`${ways}/216 = ${percent(pct(ways / 216))}.`);
  return {
    idea: "Count the ways as a triangle number, then remove any that need a die above 6.",
    steps,
    estimate: pct(ways / 216),
    exact: true,
    check: `The peak is 27/216 = ${percent(12.5)} at totals of 10 and 11. The ways run 1, 3, 6, 10, 15, 21, 25, 27 up to there.`,
    trap: "Forgetting that no die shows more than 6, which overcounts the middle totals.",
  };
};

const doubleHeaded: Explainer = ({ coins, flips }, percent) => {
  const likelihood = 2 ** flips;
  const answer = pct(likelihood / (likelihood + coins - 1));
  const headsOnly = pct(1 - 1 / likelihood);
  return {
    idea: "Work in odds. Each head doubles the case for the double-headed coin.",
    steps: [
      `Before any flip the odds are 1 to ${coins - 1}.`,
      `${flips === 1 ? "One head doubles them" : `${flips} heads multiply them by ${likelihood}`}: ${likelihood} to ${coins - 1}.`,
      `${likelihood} / (${likelihood} + ${coins - 1}) = ${percent(answer)}.`,
    ],
    estimate: answer,
    exact: true,
    // Ignoring the fair coins is only a slip where it moves the answer.
    ...(Math.abs(headsOnly - answer) < 1
      ? {
          trap: `1/${coins}, which ignores the heads. Each head is evidence, and it doubles the odds.`,
          trapValues: [pct(1 / coins)],
        }
      : {
          trap: `1/${coins}, which ignores the heads, or ${percent(headsOnly)}, which ignores how many fair coins were in the bag.`,
          trapValues: [pct(1 / coins), headsOnly],
        }),
  };
};

const birthday: Explainer = ({ people }, percent) => {
  const pairs = (people * (people - 1)) / 2;
  const simple = pairs / 365;
  // Past thirty people the pair count alone runs a point low. Each arrival
  // has fewer free days than the one before, which is worth a further
  // people/1100 of it (the next term of the series, n cubed over 6 x 365^2).
  const crowded = people >= 30;
  const expected = crowded ? simple * (1 + people / 1100) : simple;
  const none = Math.exp(-expected);
  return {
    idea: "Count the pairs. The chance of no match at all is about e to the minus expected number of matches.",
    steps: [
      `${people} people make ${people} x ${people - 1} / 2 = ${pairs} pairs, each a match with probability 1/365: ${num(simple)} matches on average.`,
      ...(crowded
        ? [
            `In a room this full each arrival has fewer free days than the last, which the pair count misses. Add ${people}/1100 of it: ${num(simple)} x ${num(1 + people / 1100, 3)} = ${num(expected)}.`,
          ]
        : []),
      `No match: e^-${num(expected)} = ${sig(none)}${expected < 0.4 ? " (for a small x, e^-x is about 1 - x + x^2/2)" : ""}.`,
      `At least one: about ${percent(pct(1 - none))}.`,
    ],
    estimate: pct(1 - none),
    exact: false,
    check: `23 people is the even-money point (253 pairs, and e^-0.69 = 1/2). ${people} is ${people < 23 ? "below" : people === 23 ? "exactly" : "above"} it.`,
    trap: `${people}/365 = ${percent(pct(people / 365))}: that is the chance someone shares one particular birthday. Any pair will do, and there are ${pairs} of them.`,
    trapValues: [pct(people / 365)],
  };
};

const biasedRuin: Explainer = ({ start, target, p }, percent) => {
  const q = 1 - p;
  const ratio = q / p;
  const answer = pct((1 - ratio ** start) / (1 - ratio ** target));
  const against = p < 0.5;
  const rough = against ? pct((p / q) ** (target - start)) : pct(1 - ratio ** start);
  return {
    idea: "On a biased coin every pound of distance multiplies the odds by r = q/p, so powers of r replace the plain distances of the fair game.",
    steps: [
      `r = ${num(q)}/${num(p)} = ${sig(ratio)}. By squaring, r^${start} = ${sig(ratio ** start)} and r^${target} = ${sig(ratio ** target)}.`,
      `(1 - r^${start}) / (1 - r^${target}) = ${sig(1 - ratio ** start)} / ${sig(1 - ratio ** target)} = ${percent(answer)}.`,
    ],
    estimate: answer,
    exact: true,
    check: against
      ? `Rough figure with the coin against you: you need ${target - start} net wins, about (p/q)^${target - start} = ${percent(rough)}. It overstates a little, more so when you start near zero.`
      : `Rough figure with the coin on your side: you go broke with probability about r^${start} = ${sig(ratio ** start)}, so you reach the target with probability about ${percent(rough)}.`,
    trap: `The fair-coin answer ${start}/${target} = ${percent(pct(start / target))}. A small edge compounds over every pound, so the true figure is far ${against ? "lower" : "higher"}.`,
    trapValues: [pct(start / target)],
  };
};

const runWait: Explainer = ({ heads, thenTail }) => {
  if (thenTail) {
    return {
      idea: "Two waits in a row, and the first cannot be undone.",
      steps: [
        "Wait for a head: 2 flips on average.",
        "Then wait for a tail: 2 more. A head while you wait changes nothing, because you still hold a head.",
        "2 + 2 = 4.",
      ],
      estimate: 4,
      exact: true,
      trap: "6, the answer for two heads in a row. A tail wrecks a run of heads; nothing wrecks a head waiting for its tail.",
      trapValues: [6],
    };
  }
  const chain = Array.from({ length: heads }, (_, i) => 2 ** (i + 2) - 2);
  return {
    idea: "Each extra head in the run doubles the wait and adds 2.",
    steps: [
      `One head takes 2 flips. To stretch a run by one you need one more flip, and half the time it is a tail and you start again: new wait = 2 x (old wait + 1).`,
      `That runs ${chain.join(", ")}: ${chain[chain.length - 1]} flips, which is 2^${heads + 1} - 2.`,
    ],
    estimate: 2 ** (heads + 1) - 2,
    exact: true,
    check: `More than ${2 ** heads}: one attempt in ${2 ** heads} succeeds and each failed attempt costs more than one flip.`,
    trap: `${2 ** heads}, one over the chance of ${heads} heads from a standing start. Attempts are not single flips.`,
    trapValues: [2 ** heads],
  };
};

const cycleReturn: Explainer = ({ points }) => ({
  idea: "Over a long time the token spends an equal share of its time on each point, so it is back on any one of them once every n seconds on average.",
  steps: [`${points} points, 1/${points} of the time on each: back every ${points} seconds.`],
  estimate: points,
  exact: true,
  check:
    "Half the time it is back after 2 seconds (out and straight back). Rare long trips round the circle make up the rest of the average.",
  trap: `${points * points} or ${num(points / 2)}. The size of the circle enters only once.`,
  trapValues: [points * points, points / 2],
});

const cycleHit: Explainer = ({ points, steps }) => {
  const answer = steps * (points - steps);
  // For the point straight opposite, the square of the distance is the answer.
  const turns = [
    { value: steps * steps, text: `${steps * steps}, the square of the short distance` },
    { value: points, text: `${points}, the time to come back to the start` },
  ].filter((turn) => turn.value !== answer);
  return {
    idea: "Cut the circle at the target and it becomes a line with the target at both ends. A walk leaves a stretch of line in a x b steps, where a and b are the distances to the two ends.",
    steps: [
      `The target is ${steps} ${steps === 1 ? "step" : "steps"} one way and ${points - steps} the other: ${steps} x ${points - steps} = ${answer}.`,
    ],
    estimate: answer,
    exact: true,
    check: `It can never beat ${num((points * points) / 4)}, the figure for the point straight opposite.`,
    ...(turns.length > 0
      ? {
          trap: `${turns.map((turn) => turn.text).join(", or ")}.`,
          trapValues: turns.map((turn) => turn.value),
        }
      : {}),
  };
};

const rerollEv: Explainer = ({ faces, rerolls }) => {
  let value = (faces + 1) / 2;
  const steps = [`A last roll is worth ${num(value)}.`];
  for (let r = 0; r < rerolls; r += 1) {
    const keepFrom = Math.floor(value) + 1;
    const kept = faces - keepFrom + 1;
    const keptMean = (keepFrom + faces) / 2;
    const next = (kept / faces) * keptMean + (1 - kept / faces) * value;
    steps.push(
      `With ${r === 0 ? "one reroll" : "two rerolls"} left, keep ${keepFrom} to ${faces} (average ${num(keptMean)}) and reroll the rest for ${num(value)}: ${kept}/${faces} x ${num(keptMean)} + ${faces - kept}/${faces} x ${num(value)} = ${num(next)}.`,
    );
    value = next;
  }
  const thumb = (rerolls === 1 ? 0.625 : 0.695) * faces + 0.5;
  return {
    idea: "Work backwards from the last roll. Keep a roll only if it beats what the rolls you have left are worth.",
    steps,
    estimate: value,
    exact: true,
    check: `Rule of thumb: one reroll is worth about 5/8 of the top face plus a half, two about 0.7 of it plus a half. Here ${num(thumb)}.`,
    trap: "Using the same cut-off at every stage. With more rerolls in hand you should be pickier.",
  };
};

const coupon: Explainer = ({ faces }) => {
  let exactValue = 0;
  for (let i = 1; i <= faces; i += 1) exactValue += faces / i;
  const trap = `Answering ${faces}, a roll for each face. Only the first face comes that cheaply: the last one takes ${faces} rolls on its own.`;
  if (faces <= 6) {
    const terms = Array.from({ length: faces }, (_, i) => `${faces}/${faces - i}`);
    return {
      idea: "Add up the waits for each new face. The first is instant and the last takes as many rolls as the die has faces.",
      steps: [`${terms.join(" + ")} = ${num(exactValue)}.`],
      estimate: exactValue,
      exact: true,
      check: `More than ${num(faces + faces / 2)}, which the last two faces alone cost, and far less than ${faces * faces}.`,
      trap,
      trapValues: [faces],
    };
  }
  // Held to three places, so the line of arithmetic shown is the sum it comes to.
  const log = round(Math.log(faces), 3);
  const half = round(1 / (2 * faces), 3);
  const harmonic = round(log + 0.577 + half, 3);
  return {
    idea: "Add up the waits for each new face: n/n + n/(n - 1) + ... + n/1, which is n times the sum 1 + 1/2 + ... + 1/n.",
    steps: [
      `That sum is about ln n + 0.577 + 1/(2n). ln ${faces} = ${log}, so it is about ${log} + 0.577 + ${half} = ${harmonic}.`,
      `${faces} x ${harmonic} = ${num(faces * harmonic)}.`,
    ],
    estimate: faces * harmonic,
    exact: false,
    check: `More than ${num(faces + faces / 2)}, which the last two faces alone cost, and far less than ${faces * faces}.`,
    trap,
    trapValues: [faces],
  };
};

const expectedMax: Explainer = ({ dice, faces }) => {
  const continuous = (faces * dice) / (dice + 1);
  const thumb = `Rule of thumb: the highest of k dice sits k/(k + 1) of the way up, plus a half because faces are whole numbers. ${dice}/${dice + 1} of ${faces} is ${num(continuous)}, so about ${num(continuous + 0.5)}.`;
  const trap = `Stopping at ${num(continuous)}. That is the answer for a spinner from 0 to ${faces}; a die's faces run half a step higher.`;
  if (dice > 3) {
    return {
      idea: "Drop k points at random on a line and the highest lands, on average, k/(k + 1) of the way along.",
      steps: [
        `${dice} dice: ${dice}/${dice + 1} of ${faces} is ${num(continuous)}.`,
        `Faces are whole numbers, which sit half a step above the continuous picture: about ${num(continuous + 0.5)}.`,
      ],
      estimate: continuous + 0.5,
      exact: false,
      check: `Above ${num((faces + 1) / 2)}, the average of one die, and below ${faces}.`,
      trap,
      trapValues: [continuous],
    };
  }
  // The highest die is below m only when every die is, so
  // E = sum over m of P(max >= m) = faces - (1^k + ... + (faces - 1)^k) / faces^k.
  let powers = 0;
  for (let m = 1; m < faces; m += 1) powers += m ** dice;
  const answer = faces - powers / faces ** dice;
  const sumRule =
    dice === 2
      ? `1^2 + 2^2 + ... + ${faces - 1}^2 = ${faces - 1} x ${faces} x ${2 * faces - 1} / 6 = ${powers}`
      : `1^3 + 2^3 + ... + ${faces - 1}^3 = (${faces - 1} x ${faces} / 2)^2 = ${powers}`;
  return {
    idea: "The highest die is below m only when every die is below m. Add up the chances that the highest is at least 1, at least 2, and so on.",
    steps: [
      `Each of those chances is 1 - ((m - 1)/${faces})^${dice}, so the total is ${faces} - (1^${dice} + ... + ${faces - 1}^${dice}) / ${faces}^${dice}.`,
      `${sumRule}, and ${faces}^${dice} = ${faces ** dice}.`,
      `${faces} - ${powers}/${faces ** dice} = ${num(answer)}.`,
    ],
    estimate: answer,
    exact: true,
    check: thumb,
    trap,
    trapValues: [continuous],
  };
};

const diceTotal: Explainer = ({ dice, threshold }, percent) => {
  const centre = 3.5 * dice;
  const sd = Math.sqrt((35 * dice) / 12);
  const z = (threshold - 0.5 - centre) / sd;
  const tail = pct(normalTail(z));
  return {
    idea: "The total of many dice is close to a bell curve: 3.5 a die on average, with a standard deviation of about 1.7 times the square root of the number of dice.",
    steps: [
      `Mean ${num(centre)}. Standard deviation 1.71 x sqrt(${dice}) = ${num(sd, 1)}.`,
      `Totals are whole numbers, so "at least ${threshold}" starts at ${threshold - 0.5}: (${threshold - 0.5} - ${num(centre)}) / ${num(sd, 1)} = ${num(z)} standard deviations up.`,
      `The tail beyond ${num(z)} is about ${percent(tail)}. The tails to know: ${percent(31)} beyond half a standard deviation, ${percent(16)} beyond one, ${percent(7)} beyond one and a half, ${percent(2.3)} beyond two.`,
    ],
    estimate: tail,
    exact: false,
    check: `Under ${percent(50)}, because ${threshold} is above the mean of ${num(centre)}.`,
    trap: `Forgetting the half step, or reading the ${percent(68)} and ${percent(95)} bands as tails. ${percent(32)} lies outside one standard deviation, ${percent(16)} on each side.`,
  };
};

const derangement: Explainer = ({ people, atLeastOne: some }, percent) => {
  if (people === 3) {
    const none = pct(2 / 6);
    return {
      idea: "With three people it is quicker to count the orders.",
      steps: [
        "Three hats can come back in 6 orders, and 2 of them move every hat.",
        some
          ? `Nobody matching is 2/6, so somebody does in 4/6 = ${percent(100 - none)}.`
          : `2/6 = ${percent(none)}.`,
      ],
      estimate: some ? 100 - none : none,
      exact: true,
      check: `For bigger groups the answer settles at 1/e = ${percent(37)} for nobody and ${percent(63)} for somebody.`,
      trap: "Treating the three people as independent. One person getting the right hat changes the chances for the others.",
    };
  }
  const none = pct(Math.exp(-1));
  return {
    idea: "Each person gets their own hat with probability 1/n, so one match is expected whatever the size of the group, and the chance of none is close to e^-1.",
    steps: [
      `Expected matches: ${people} x 1/${people} = 1.`,
      `No match at all: about e^-1 = ${percent(none)}${some ? `, so at least one is about ${percent(100 - none)}` : ""}.`,
    ],
    estimate: some ? 100 - none : none,
    exact: false,
    check: `The chance of no match barely moves with the size of the group: ${percent(37.5)} for four people, ${percent(36.7)} for five, then ${percent(36.8)} from there on.`,
    trap: `${percent(pct(some ? 1 / people : 1 - 1 / people))}, which is one person's chance, not the group's.`,
    trapValues: [pct(some ? 1 / people : 1 - 1 / people)],
  };
};

/* ------------------------------------------------------------------------ */
/* The hard mode's own families                                              */
/* ------------------------------------------------------------------------ */

const pairRemoval: Explainer = ({ coins }) => {
  const sd = Math.sqrt(coins);
  return {
    idea: "What is left is the gap between heads and tails, and a gap has a typical size even though it averages zero.",
    steps: [
      `Heads minus tails over ${coins} tosses has standard deviation sqrt(${coins}) = ${num(sd)}.`,
      `The average size of a bell-curve swing is 0.8 of its standard deviation: 0.8 x ${num(sd)} = ${num(0.8 * sd)}.`,
    ],
    estimate: 0.8 * sd,
    exact: false,
    check: `Not 0, since the two counts are rarely level, and nowhere near ${coins / 2}, which would need almost every coin to land the same way.`,
    trap: `Answering sqrt(${coins}) = ${num(sd)}. That is the standard deviation; the average swing is a fifth smaller.`,
    trapValues: [sd],
  };
};

/** Chance a number of exactly `digits` digits has no repeated digit: 0.9 x 0.8 x ... */
function distinctFixed(digits: number): number {
  let value = 1;
  for (let i = 1; i < digits; i += 1) value *= (10 - i) / 10;
  return value;
}

const distinctDigits: Explainer = ({ digits, fixedLength }, percent) => {
  const factors = Array.from({ length: digits - 1 }, (_, i) => num((9 - i) / 10, 1));
  const full = distinctFixed(digits);
  const product = `${factors.join(" x ")} = ${percent(pct(full))}`;
  if (fixedLength) {
    return {
      idea: "Build the number a digit at a time. Each new digit has to avoid the ones already used.",
      steps: [
        `The first digit is free. The second must avoid it (9 of 10 values), the third must avoid two (8 of 10), and so on.`,
        `${product}.`,
      ],
      estimate: pct(full),
      exact: true,
      check: `It falls fast with length: ${percent(72)} for three digits, ${percent(50.4)} for four, ${percent(30.2)} for five.`,
      trap: `Using 0.9 for every digit, which gives ${percent(pct(0.9 ** (digits - 1)))}. Later digits have more values to avoid.`,
      trapValues: [pct(0.9 ** (digits - 1))],
    };
  }
  const shorter = distinctFixed(digits - 1);
  const estimate = 0.9 * full + 0.1 * shorter;
  return {
    idea: `Nine tenths of the range are numbers with all ${digits} digits. Start from those and nudge up for the shorter ones.`,
    steps: [
      `${digits}-digit numbers: ${product}.`,
      `The other tenth of the range is shorter numbers, which repeat less often: about ${percent(pct(shorter))}.`,
      `0.9 x ${percent(pct(full))} + 0.1 x ${percent(pct(shorter))} = ${percent(pct(estimate))}.`,
    ],
    estimate: pct(estimate),
    exact: false,
    check: `Between ${percent(pct(full))} and ${percent(pct(shorter))}, and much nearer the first because long numbers dominate the range.`,
    trap: `Stopping at the ${digits}-digit figure. The shorter numbers repeat less often and lift the answer a little.`,
    trapValues: [pct(full)],
  };
};

const stopSum: Explainer = ({ ruleIndex, includeStop }) => {
  const rule = STOP_RULES[ruleIndex];
  const rolls = 6 / rule.faces.length;
  const others = [1, 2, 3, 4, 5, 6].filter((face) => !rule.faces.includes(face));
  const before = mean(others);
  if (includeStop) {
    return {
      idea: "Wald's identity: the expected total is the expected number of rolls times the average roll.",
      steps: [
        `The die shows ${rule.text} with probability ${rule.faces.length}/6, so it takes ${num(rolls)} rolls on average.`,
        `Counting every roll, the last included, a roll averages 3.5: ${num(rolls)} x 3.5 = ${num(rolls * 3.5)}.`,
      ],
      estimate: rolls * 3.5,
      exact: true,
      check: `More than 3.5, one roll's worth, and it scales with the wait: ${num(rolls)} rolls of 3.5.`,
      trap: `Averaging only the faces that do not stop (${num(before)}) for every roll. Taken over the whole run the faces turn up in their usual proportions, so 3.5 is right.`,
      trapValues: [rolls * before],
    };
  }
  return {
    idea: "Wald's identity: the expected total is the expected number of rolls times the average roll. Here the rolls that count are the ones before the stop.",
    steps: [
      `The die shows ${rule.text} with probability ${rule.faces.length}/6, so ${num(rolls)} rolls on average and ${num(rolls - 1)} before the stop.`,
      `Those rolls are known not to have stopped, so they only show ${others.join(", ")}: average ${num(before)}.`,
      `${num(rolls - 1)} x ${num(before)} = ${num((rolls - 1) * before)}.`,
    ],
    estimate: (rolls - 1) * before,
    exact: true,
    check: `Less than the total with the last roll, ${num(rolls * 3.5)}, by exactly the average stopping roll.`,
    trap: `Using 3.5 for the rolls before the stop (${num((rolls - 1) * 3.5)}). Those rolls cannot be ${rule.text}, which moves their average to ${num(before)}.`,
    trapValues: [(rolls - 1) * 3.5],
  };
};

const repeatStop: Explainer = ({ faces, askSum }) => {
  const rolls = faces + 1;
  const face = (faces + 1) / 2;
  return {
    idea: `After the first roll, every roll matches the one before it with probability 1/${faces}.`,
    steps: [
      `The wait for a 1 in ${faces} event is ${faces} rolls, plus the first roll that had nothing to match: ${rolls} rolls.`,
      ...(askSum
        ? [
            `By Wald's identity each roll averages ${num(face)}: ${rolls} x ${num(face)} = ${num(rolls * face)}.`,
          ]
        : []),
    ],
    estimate: askSum ? rolls * face : rolls,
    exact: true,
    trap: `Leaving out the first roll and answering ${askSum ? num(faces * face) : faces}. It cannot match anything, but it is still a roll${askSum ? " and still adds to the total" : ""}.`,
    trapValues: [askSum ? faces * face : faces],
  };
};

/** Strings of `length` fair bits with no `run` ones in a row, by the Fibonacci-style recurrence. */
function runFreeCount(length: number, run: number): number {
  const counts: number[] = [];
  for (let i = 1; i <= length; i += 1) {
    if (i < run) counts.push(2 ** i);
    else if (i === run) counts.push(2 ** i - 1);
    else counts.push(counts.slice(-run).reduce((sum, value) => sum + value, 0));
  }
  return counts[length - 1];
}

const threeInRow: Explainer = ({ tosses, run }, percent) => {
  const bits = tosses - 1;
  const need = run - 1;
  const free = runFreeCount(bits, need);
  const total = 2 ** bits;
  const answer = pct(1 - free / total);
  const sequence =
    need === 2
      ? "the Fibonacci numbers (2, 3, 5, 8, 13 and so on)"
      : "2, 4, 7, 13, 24 and so on, where each term is the sum of the three before it";
  const union = pct((tosses - run + 1) / 2 ** (run - 1));
  return {
    idea: `Rewrite each toss as "same as the last" or "different". A run of ${run} equal faces is ${need} sames in a row.`,
    steps: [
      `That leaves ${bits} fair same-or-different flips, and you need ${need} sames in a row somewhere.`,
      `Strings with no such run are counted by ${sequence}. For length ${bits} that is ${free}.`,
      `${free}/${total} = ${percent(pct(free / total))} have no run, so ${percent(answer)} do.`,
    ],
    estimate: answer,
    exact: true,
    check: `The first ${run} tosses alone do it with probability 1/${2 ** (run - 1)} = ${percent(pct(1 / 2 ** (run - 1)))}, and every later toss is another chance, so the answer is well above that.`,
    trap: `Adding 1/${2 ** (run - 1)} for each of the ${tosses - run + 1} places a run could start${union > 100 ? ", which comes to more than a certainty" : ` (${percent(union)})`}. The places overlap, so that overshoots.`,
    trapValues: [union],
  };
};

const handFree: Explainer = ({ size, typeIndex, some }, percent) => {
  const type = CARD_TYPES[typeIndex];
  const left = 52 - (size - 1) / 2;
  const factor = 1 - type.count / left;
  const none = factor ** size;
  const replaced = (1 - type.count / 52) ** size;
  return {
    idea: `Deal the cards one at a time. Each has to miss the ${type.count} cards in question, and the deck thins as you go.`,
    steps: [
      `The first card misses with probability ${52 - type.count}/52 and the last with ${52 - type.count - size + 1}/${52 - size + 1}. Use the middle of the deal, about ${num(left, 1)} cards left: 1 - ${type.count}/${num(left, 1)} = ${sig(factor)} a card.`,
      `${powerChain(factor, size)}, so about ${percent(pct(none))} miss them all.`,
      ...(some ? [`At least one is the rest: about ${percent(pct(1 - none))}.`] : []),
    ],
    estimate: pct(some ? 1 - none : none),
    exact: false,
    check: `With each card put back it would be (${52 - type.count}/52)^${size} = ${percent(pct(replaced))}. Without replacement every miss makes the next one harder, so missing them all is rarer than that${some ? " and at least one is commoner" : ""}.`,
    trap: `Stopping at the with-replacement figure, ${percent(pct(some ? 1 - replaced : replaced))}. For a short hand it is near enough; for a long one it is well out.`,
    trapValues: [pct(some ? 1 - replaced : replaced)],
  };
};

const sharedPick: Explainer = ({ n, m, some }, percent) => {
  const factors = Array.from({ length: m }, (_, i) => `${n - m - i}/${n - i}`);
  const none = combinations(n - m, m) / combinations(n, m);
  const overlap = (m * m) / n;
  const independent = (1 - m / n) ** m;
  return {
    idea: "Fix your own numbers and let your friend's come out one at a time. Each has to miss all of yours.",
    steps: [
      `${factors.join(" x ")} = ${percent(pct(none))}, the chance you share nothing.`,
      ...(some ? [`At least one in common is the rest: ${percent(pct(1 - none))}.`] : []),
    ],
    estimate: pct(some ? 1 - none : none),
    exact: true,
    check:
      overlap < 1
        ? `You share ${m} x ${m}/${n} = ${num(overlap)} numbers on average, and the chance of sharing at least one sits a little under that.`
        : `You share ${m} x ${m}/${n} = ${num(overlap)} numbers on average, so sharing at least one is the likely outcome.`,
    trap: `Treating your friend's numbers as independent: (1 - ${m}/${n})^${m} = ${percent(pct(independent))} for no overlap. After each miss there are fewer safe numbers left.`,
    trapValues: [pct(some ? 1 - independent : independent)],
  };
};

const gridEscape: Explainer = ({ size }) => {
  const inner = size - 2;
  const start = Math.floor((inner - 1) / 2);
  const a = start + 1;
  const b = inner - start;
  const line = a * b;
  return {
    idea: "On a line a walk needs a x b steps to get out, where a and b are the distances to the two ends. A square is two of those races run at once.",
    steps: [
      a === b
        ? `The edge squares are ${a} steps away in every direction, so one axis on its own needs ${a} x ${b} = ${line} of its own moves.`
        : `The edge squares are ${a} steps away one way and ${b} the other, so one axis on its own needs ${a} x ${b} = ${line} of its own moves.`,
      `Only half the moves go along that axis, which doubles it to ${2 * line}. But either axis can finish the job, and two equal races end in a little over half the time of one.`,
      `About 1.15 x ${line} = ${num(1.15 * line)}.`,
    ],
    estimate: 1.15 * line,
    exact: false,
    check: `Between ${line} and ${2 * line}: more than the line answer, less than one axis alone at half speed.`,
    trap: `Giving the line answer ${line}. It forgets that half the moves are sideways.`,
    trapValues: [line],
  };
};

const polygonMeet: Explainer = ({ vertices, apart }) => {
  const m = vertices / 2;
  const j = apart / 2;
  const single = apart * (vertices - apart);
  return {
    idea: "Follow the gap between the tokens, not the tokens.",
    steps: [
      `If only one token moved, the gap would be a plain walk round ${vertices} points and would close in ${apart} x ${vertices - apart} = ${single} seconds (the a x b rule).`,
      `With both moving, the gap changes by 2 a quarter of the time each way and stands still half the time. That is twice the spread per second, so half the time: ${single} / 2 = ${single / 2}.`,
    ],
    estimate: 2 * j * (m - j),
    exact: true,
    check: `The same thing in half-steps: a walk from ${j} on a ring of ${m} takes ${j} x ${m - j} = ${j * (m - j)} moves, and it moves only every other second, giving ${2 * j * (m - j)}.`,
    trap: `The one-token answer ${single}, or ${j * (m - j)}, which forgets that the gap stands still half the time.`,
    trapValues: [single, j * (m - j)],
  };
};

const martingale: Explainer = ({ bets, p, askBets }, percent) => {
  const q = 1 - p;
  const bankroll = 2 ** bets - 1;
  const allLose = q ** bets;
  const stakes = Array.from({ length: bets }, (_, i) => 2 ** i);
  const sum = bets <= 5 ? stakes.join(" + ") : `1 + 2 + 4 + ... + ${2 ** (bets - 1)}`;
  const cover = `£${bankroll} = ${sum}, which covers exactly ${bets} bets.`;
  if (askBets) {
    const answer = (1 - allLose) / p;
    return {
      idea: "You stop at the first win, so this is the wait for a win, cut off when the money runs out.",
      steps: [
        cover,
        `Bet number i is placed only if the i - 1 before it lost: 1 + ${num(q)} + ${num(q)}^2 + ... for ${bets} terms, which sums to (1 - ${num(q)}^${bets}) / ${num(p)}.`,
        `${num(q)}^${bets} = ${sig(allLose)}, so (1 - ${sig(allLose)}) / ${num(p)} = ${num(answer)}.`,
      ],
      estimate: answer,
      exact: true,
      check: `A little under 1/${num(p)} = ${num(1 / p)}, the wait with no limit on the bankroll.`,
      trap: `Answering ${bets}, as if every bet the bankroll covers were placed. Most runs end on the first or second bet.`,
      trapValues: [bets],
    };
  }
  return {
    idea: "Doubling means one win clears every earlier loss, so you finish £1 up unless every bet the bankroll covers loses.",
    steps: [
      cover,
      `All ${bets} lose with probability ${powerChain(q, bets)}.`,
      `So you finish £1 up with probability ${percent(pct(1 - allLose))}.`,
    ],
    estimate: pct(1 - allLose),
    exact: true,
    check: `Far above ${percent(pct(p))}, the chance of winning a single bet, because you get ${bets} tries. The rare loss costs the whole £${bankroll}.`,
    trap: `Miscounting the bets by one. Add the stakes up: ${bets - 1} bets need only £${2 ** (bets - 1) - 1}, and ${bets + 1} would need £${2 ** (bets + 1) - 1}.`,
  };
};

const overshoot: Explainer = ({ target, askExact, face }, percent) => {
  if (askExact) {
    return {
      idea: "A running total of dice jumps over some numbers and lands on others. Far from the start it lands on any given number with the same probability.",
      steps: [
        "The total moves 3.5 a roll on average, so it lands on one number in every 3.5.",
        `1/3.5 = 2/7 = ${percent(pct(2 / 7))}, and ${target} is far enough from 0 for that to hold.`,
      ],
      estimate: pct(2 / 7),
      exact: false,
      check: `Above 1/6 = ${percent(pct(1 / 6))}, the chance of arriving from one particular total, because there are six totals it can arrive from.`,
      trap: "1/6, as if only the last roll mattered.",
      trapValues: [pct(1 / 6)],
    };
  }
  return {
    idea: "The roll that crosses the line is not a typical roll. A bigger roll can cross from further back, so it is more often the last one.",
    steps: [
      `A ${face} finishes the run from any of the ${face} ${face === 1 ? "total" : "totals"} just below ${target}${face === 1 ? ` (${target - 1})` : ` (${target - face} to ${target - 1})`}.`,
      `The running total stands on each of those with probability about 2/7, and then rolls the ${face} with probability 1/6: ${face} x 2/7 x 1/6 = ${face}/21 = ${percent(pct(face / 21))}.`,
    ],
    estimate: pct(face / 21),
    exact: false,
    check: "The answers for the six faces are 1/21, 2/21, up to 6/21, and they add to 1.",
    trap: `1/6 = ${percent(pct(1 / 6))}, as if the last roll were an ordinary roll.`,
    trapValues: [pct(1 / 6)],
  };
};

const digitDifference: Explainer = ({ digits, bandIndex }, percent) => {
  const band = differenceBands(digits)[bandIndex];
  const range = 9 * 10 ** (digits - 1);
  const word = digits === 3 ? "three" : "two";
  // Within 9 of each other: a window of 19 values, less the corner the ends cut off.
  const close = 19 / range - (10 / range) ** 2;
  const far = (1 - 100 / range) ** 2;
  const window = `Whatever the first number is, the second must land within 9 of it: a window of 19 values out of ${range}, a touch fewer near the ends. About ${percent(pct(close))}.`;
  const idea =
    "Plot the two numbers as a point in a square. The difference is how far the point sits from the diagonal, so a range of differences is a band of the square.";
  const uniformTrap = `Treating every difference as equally likely. Small differences are the commonest: there are ${range - 1} pairs one apart and only one pair ${range - 1} apart, in each order.`;
  if (band.low === 0) {
    return {
      idea,
      steps: [window],
      estimate: pct(close),
      exact: false,
      check: `Roughly twice 10/${range}, because the second number can be above or below the first.`,
      trap: uniformTrap,
    };
  }
  if (digits === 2) {
    return {
      idea,
      steps: [window, `10 or more is the rest: about ${percent(pct(1 - close))}.`],
      estimate: pct(1 - close),
      exact: false,
      check: `Differences of 10 or more fill two corner triangles of the square, together (1 - 10/${range})^2 = ${percent(pct((1 - 10 / range) ** 2))} of it.`,
      trap: uniformTrap,
    };
  }
  if (band.low === 100) {
    return {
      idea,
      steps: [
        `Differences of 100 or more fill two corner triangles of the square. Each has sides 1 - 100/${range} = 8/9 of the square's, so together they cover (8/9)^2 of it.`,
        `(8/9)^2 = 64/81 = ${percent(pct(far))}.`,
      ],
      estimate: pct(far),
      exact: false,
      check: `Most pairs of ${word}-digit numbers are far apart: the average difference is a third of the range, ${num(range / 3, 0)}.`,
      trap: uniformTrap,
    };
  }
  const middle = 1 - far - close;
  return {
    idea,
    steps: [
      `Less than 100 apart is everything outside the two corner triangles: 1 - (8/9)^2 = ${percent(pct(1 - far))}.`,
      `Less than 10 apart is a window of 19 values out of ${range}: about ${percent(pct(close))}.`,
      `The band between them: ${percent(pct(1 - far))} - ${percent(pct(close))} = ${percent(pct(middle))}.`,
    ],
    estimate: pct(middle),
    exact: false,
    check: `About twice 90/${range}, trimmed a little because the band is cut off near the ends of the range.`,
    trap: uniformTrap,
  };
};

const bankruptIn: Explainer = ({ start, rolls }, percent) => {
  // The walk ends at start + 2 x wins - rolls. Below zero means few wins.
  const lastBelow = Math.ceil((rolls - start) / 2) - 1;
  const coefficients = Array.from({ length: lastBelow + 1 }, (_, wins) =>
    combinations(rolls, wins),
  );
  const total = 2 ** rolls;
  const below = coefficients.reduce((sum, value) => sum + value, 0) / total;
  const level = (rolls - start) % 2 === 0 ? combinations(rolls, (rolls - start) / 2) / total : 0;
  const answer = pct(2 * below + level);
  const steps = [
    `So P(broke) = 2 x P(the walk ends below £0)${level > 0 ? " + P(it ends exactly on £0)" : ""}, counted as if you could carry on past zero.`,
    `Ending below £0 means at most ${lastBelow} ${lastBelow === 1 ? "win" : "wins"} in ${rolls}: (${coefficients.join(" + ")}) / ${total} = ${percent(pct(below))}.`,
  ];
  if (level > 0) {
    steps.push(
      `Ending exactly on £0 means ${(rolls - start) / 2} wins: ${combinations(rolls, (rolls - start) / 2)} / ${total} = ${percent(pct(level))}.`,
    );
  }
  steps.push(
    level > 0
      ? `2 x ${percent(pct(below))} + ${percent(pct(level))} = ${percent(answer)}.`
      : `2 x ${percent(pct(below))} = ${percent(answer)}.`,
  );
  return {
    idea: "Reflection: every path that ends below zero touched zero on the way, and so did its mirror image that ends above. So touching zero is twice as likely as ending below it.",
    steps,
    estimate: answer,
    exact: true,
    check: `At least 1/${2 ** start} = ${percent(pct(1 / 2 ** start))}, the chance of losing the first ${start} bets straight, and it grows with every extra roll.`,
    trap: `Looking only at where the ${rolls} steps end (${percent(pct(below + level))}). That misses every path that touched £0 and would have climbed back.`,
    trapValues: [pct(below + level)],
  };
};

const powerSum: Explainer = ({ dice, base }) => {
  let single = 0;
  for (let face = 1; face <= 6; face += 1) single += base ** face;
  single /= 6;
  const answer = single ** dice;
  const naive = base ** (3.5 * dice);
  return {
    idea: "The dice are independent, so the expected value of a product is the product of the expected values.",
    steps: [
      `${base}^S is ${base}^(first die) x ${base}^(second die)${dice > 2 ? " x ..." : ""}, one factor for each die.`,
      `For one die: (${base} + ${base ** 2} + ... + ${base ** 6}) / 6 = ${num(single)}.`,
      `${num(single)}^${dice} = ${num(answer, 0)}.`,
    ],
    estimate: answer,
    exact: true,
    check: `Far above ${base}^${num(3.5 * dice, 1)} = ${num(naive, 0)}, the power of the average total. The big totals dominate an average of powers.`,
    trap: `Raising ${base} to the expected total, which gives ${num(naive, 0)}. The average of a curve that bends upwards is above the curve at the average.`,
    trapValues: [naive],
  };
};

const EXPLAINERS: Record<ProbabilityFamily, Explainer> = {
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
  pair_removal: pairRemoval,
  distinct_digits: distinctDigits,
  stop_sum: stopSum,
  repeat_stop: repeatStop,
  three_in_row: threeInRow,
  hand_free: handFree,
  shared_pick: sharedPick,
  grid_escape: gridEscape,
  polygon_meet: polygonMeet,
  martingale,
  overshoot,
  digit_difference: digitDifference,
  bankrupt_in: bankruptIn,
  power_sum: powerSum,
};

/** How a probability is written in the working, in each notation. */
function writer(notation: ProbabilityNotation): Write {
  // Two places under one percent, where one would round most of the figure away.
  return (percent) => writeProbability(percent, notation, percent < 1 ? 2 : 1);
}

/**
 * The fast route for a question, or null for a family this file does not
 * know (a run issued by a newer version of the bank, say) or one whose
 * params did not come through whole.
 */
export function explainProbability(
  problem: Explainable,
  notation: ProbabilityNotation = "percent",
): ProbabilityExplanation | null {
  const explainer = EXPLAINERS[problem.family] as Explainer | undefined;
  if (!explainer || !problem.params) return null;
  try {
    const explanation = explainer(problem.params, writer(notation));
    return Number.isFinite(explanation.estimate) ? explanation : null;
  } catch {
    // A stored run with params this version does not recognise (an index
    // past the end of a list, say) has no route to show; it still has its
    // answer and its one line of working.
    return null;
  }
}

/** The option whose value sits nearest to `value`. */
export function closestOption(options: readonly string[], value: number): string | null {
  let best: string | null = null;
  let gap = Infinity;
  for (const option of options) {
    const distance = Math.abs(labelValue(option) - value);
    if (distance < gap) {
      gap = distance;
      best = option;
    }
  }
  return best;
}

/**
 * Whether a value is one a player could have been reading off this list:
 * inside it, or past an end by no more than half the gap there. A wrong turn
 * that comes to 0.5 says nothing about a pick from 0.94 to 0.98.
 */
function withinList(options: readonly string[], value: number): boolean {
  const values = options.map(labelValue);
  if (values.length < 2) return false;
  const last = values.length - 1;
  return (
    value >= values[0] - (values[1] - values[0]) / 2 &&
    value <= values[last] + (values[last] - values[last - 1]) / 2
  );
}

/**
 * What the wrong turn would have done on this question's options, where
 * that is worth saying: that it is the option the player picked, or that
 * the options are far enough apart for the slip to land on the right one
 * anyway. Null when the trap has no number, comes to a number nowhere near
 * the list, or leads to some other option.
 */
export function trapNote(
  problem: Pick<ProbabilityProblem, "options" | "answerLabel">,
  explanation: ProbabilityExplanation,
  picked: string | null = null,
  notation: ProbabilityNotation = "percent",
): string | null {
  const values = (explanation.trapValues ?? []).filter(Number.isFinite);
  if (!explanation.trap || values.length === 0) return null;
  const reached = values
    .filter((value) => withinList(problem.options, value))
    .map((value) => closestOption(problem.options, value));
  if (picked !== null && picked !== problem.answerLabel && reached.includes(picked)) {
    return `That is the route to ${writeOption(picked, notation)}, the option you picked.`;
  }
  // Every number the wrong turn comes to has to be on the list and read as
  // the right option before the slip can be called harmless.
  if (reached.length === values.length && reached.every((l) => l === problem.answerLabel)) {
    return "Here it would not have cost the mark: the options are far enough apart that it still reads as the right one.";
  }
  return null;
}

/**
 * The line that ties the route back to the options on screen: what it came
 * to and which option that picks. It only names an option when the route
 * really does land on the right one, so the line is never wrong.
 */
export function explanationVerdict(
  problem: Pick<ProbabilityProblem, "options" | "answerLabel" | "answer" | "unit">,
  explanation: ProbabilityExplanation,
  notation: ProbabilityNotation = "percent",
): string {
  const write = (value: number) =>
    problem.unit === "percent" ? writer(notation)(value) : num(value);
  const reached = write(explanation.estimate);
  const exactValue = write(problem.answer);
  const right = writeOption(problem.answerLabel, notation);
  const lands = closestOption(problem.options, explanation.estimate) === problem.answerLabel;
  // Judged as written, so 0.5 is never called the closest option to 0.5.
  const onList = exactValue === right;
  if (explanation.exact) {
    return onList || !lands
      ? `That is the exact answer, ${exactValue}.`
      : `That is the exact answer, ${exactValue}, and the closest option is ${right}.`;
  }
  if (!lands) return `That gives about ${reached}. The exact answer is ${exactValue}.`;
  return reached === exactValue
    ? `That gives ${reached}, which is the exact answer to the figures shown, and the closest option is ${right}.`
    : `That gives about ${reached} against an exact ${exactValue}, and the closest option is ${right}.`;
}
