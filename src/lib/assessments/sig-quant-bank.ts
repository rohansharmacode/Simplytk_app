// From the website (simplytk-mentor-hub src/lib/sig-quant-bank.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * The question families of the SIG-style quant paper (src/lib/sig-style.ts):
 * seventeen of them, one per question, in the order the real Problem Solving
 * Assessment sets its topics, each a harder relative of the one candidates
 * report. Every family draws fresh numbers each sitting, the way the real
 * paper randomises its numbers, and computes the answer exactly.
 *
 * How each is harder than the reported question, in one line each:
 *  1. legs: four animals and two relations, not three animals and two ratios.
 *  2. seating: six people and every clue needed, not five.
 *  3. survey: two smudged entries to recover first, then a compound condition.
 *  4. mobile: six or seven kinds of shape over five or more bars.
 *  5. factories: three factories, unequal output and a mixed sample.
 *  6. dice: three or four dice with payouts that depend on the pattern.
 *  7. bakery: two items that can each run out, not one.
 *  8. cats: four people and five or six statements, at least two of them lies.
 *  9. river: a drift while they rest, which the speed has to absorb.
 * 10. cookies: three flavours, limited stock and an adjacency rule.
 * 11. greyhounds: four runners over two races, not three over one.
 * 12. spinner: three distinct regions from four, not two from three.
 * 13. bloom: two different windows, so the square becomes a rectangle.
 * 14. skyscraper: five by five, not four by four.
 * 15. ranks: three or four of a rank and exactly two of one, by linearity.
 * 16. bold: a target of six to ten chips, so the states form longer cycles.
 * 17. frog: a bigger grid and a puddle to avoid as well.
 *
 * The wording is ours: the real paper's questions are not reproduced.
 * Pure: shared by the drill, the server and the tests.
 */

import { generateMobile, generateSkyscraper, mobileShape } from "./sig-figures";
import { stacked, type SigItem, type SigTableFigure } from "./sig-items";
import {
  add,
  choose,
  div,
  fracText,
  mul,
  nearRoundingTie,
  ONE,
  pickOne,
  pow,
  q,
  randInt,
  retry,
  roundHalfUp,
  shuffle,
  solveLinear,
  sub,
  sum,
  toNumber,
  ZERO,
  type Q,
} from "./sig-maths";

/** First names for the people in the logic questions: short, distinct and easy to tell apart. */
export const SIG_NAMES = [
  "Ada",
  "Ben",
  "Cleo",
  "Dev",
  "Esme",
  "Finn",
  "Gus",
  "Hana",
  "Ivo",
  "Jade",
  "Kai",
  "Lila",
  "Milo",
  "Nell",
  "Omar",
  "Pia",
  "Remy",
  "Saul",
  "Tess",
  "Uma",
  "Vik",
  "Wren",
  "Yara",
  "Zane",
] as const;

function words(n: number): string {
  const small = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  return n >= 0 && n < small.length ? small[n] : String(n);
}

function times(k: number): string {
  if (k === 2) return "twice";
  if (k === 3) return "three times";
  if (k === 4) return "four times";
  return `${k} times`;
}

/** Hours written for a prompt: 2 → "2 hours", 1.5 → "1.5 hours", 1 → "1 hour". */
function hoursText(value: Q): string {
  const text = value.d === 1 ? String(value.n) : String(toNumber(value));
  return `${text} ${value.n === value.d ? "hour" : "hours"}`;
}

/** A fraction as a terminating decimal when it is one ("1.5"), else n/d. */
export function decimalText(value: Q): string {
  let d = value.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1 ? String(toNumber(value)) : fracText(value);
}

/** Minutes since midnight as hh:mm on the 24-hour clock. */
export function clockText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/* -------------------------------------------------------------------------
 * 1. Legs.
 * ---------------------------------------------------------------------- */

const ANIMALS = [
  { key: "spiders", legs: 8 },
  { key: "beetles", legs: 6 },
  { key: "cows", legs: 4 },
  { key: "chickens", legs: 2 },
] as const;

export function legsItem(rand: () => number): SigItem {
  return retry(() => {
    const cows = randInt(rand, 3, 12);
    const k = pickOne([2, 3], rand);
    const chickens = k * cows;
    const beetles = randInt(rand, 4, 16);
    const d = randInt(rand, 2, 7);
    const spiders = beetles + d;
    const counts: Record<string, number> = { spiders, beetles, cows, chickens };
    const heads = spiders + beetles + cows + chickens;
    const legs = ANIMALS.reduce((total, animal) => total + animal.legs * counts[animal.key], 0);
    const asked = pickOne(ANIMALS, rand).key;
    const r1 = heads - d;
    const r2 = legs - 8 * d;
    return {
      id: "legs",
      family: "legs",
      body: [
        `A barn is home to spiders, beetles, cows and chickens, and nothing else; a spider has eight legs and a beetle six. Between them they have ${heads} heads and ${legs} legs. There are ${times(k)} as many chickens as cows, and ${d} more spiders than beetles.`,
        `How many ${asked} are in the barn?`,
      ],
      format: "integer",
      answer: String(counts[asked]),
      working: `Write c for the cows and b for the beetles, so there are ${k}c chickens and b + ${d} spiders. Heads: 2b + ${1 + k}c = ${r1}. Legs: 14b + ${4 + 2 * k}c = ${r2}. Seven times the first less the second gives ${3 + 5 * k}c = ${7 * r1 - r2}, so c = ${cows} and b = ${beetles}: ${spiders} spiders, ${beetles} beetles, ${cows} cows and ${chickens} chickens.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 2. Seating at a round table.
 *
 * Seats are numbered clockwise and the person directly to someone's left
 * sits in the next seat clockwise. The other convention mirrors every
 * seating, and since the condition and the question use the same one, the
 * answer is the same either way.
 * ---------------------------------------------------------------------- */

const SEATS = 6;

/** Every seating of six with person 0 in seat 0: seat → person. */
function allSeatings(): number[][] {
  const out: number[][] = [];
  const rest = [1, 2, 3, 4, 5];
  const permute = (prefix: number[], left: number[]) => {
    if (left.length === 0) {
      out.push([0, ...prefix]);
      return;
    }
    for (let i = 0; i < left.length; i += 1) {
      permute([...prefix, left[i]], [...left.slice(0, i), ...left.slice(i + 1)]);
    }
  };
  permute([], rest);
  return out;
}

const SEATINGS = allSeatings();

function seatOf(seating: readonly number[]): number[] {
  const seat = new Array<number>(SEATS);
  seating.forEach((person, at) => {
    seat[person] = at;
  });
  return seat;
}

function nextTo(seating: readonly number[], a: number, b: number): boolean {
  const seat = seatOf(seating);
  const gap = (seat[a] - seat[b] + SEATS) % SEATS;
  return gap === 1 || gap === SEATS - 1;
}

function leftOf(seating: readonly number[], person: number): number {
  const seat = seatOf(seating);
  return seating[(seat[person] + 1) % SEATS];
}

interface SeatingClue {
  who: number;
  avoids: number[];
}

/** The people who can sit directly to the left of `asked` across every seating that fits. */
export function seatingAnswers(
  clues: readonly SeatingClue[],
  condition: { left: number; of: number } | null,
  asked: number,
): Set<number> {
  const answers = new Set<number>();
  for (const seating of SEATINGS) {
    if (clues.some((clue) => clue.avoids.some((other) => nextTo(seating, clue.who, other)))) {
      continue;
    }
    if (condition && leftOf(seating, condition.of) !== condition.left) continue;
    answers.add(leftOf(seating, asked));
  }
  return answers;
}

export function seatingItem(rand: () => number): SigItem {
  return retry(() => {
    const names = shuffle(SIG_NAMES, rand).slice(0, SEATS).sort();
    const hidden = SEATINGS[randInt(rand, 0, SEATINGS.length - 1)];
    const apart: Array<[number, number]> = [];
    for (let a = 0; a < SEATS; a += 1) {
      for (let b = a + 1; b < SEATS; b += 1) if (!nextTo(hidden, a, b)) apart.push([a, b]);
    }
    // Up to four people with one or two others each that they avoid.
    const subjects = shuffle([0, 1, 2, 3, 4, 5], rand).slice(0, 4);
    let clues: SeatingClue[] = [];
    for (const who of subjects) {
      const others = shuffle(
        apart.filter(([a, b]) => a === who || b === who).map(([a, b]) => (a === who ? b : a)),
        rand,
      ).slice(0, randInt(rand, 1, 2));
      if (others.length > 0) clues.push({ who, avoids: others.sort((x, y) => x - y) });
    }
    const of = randInt(rand, 0, SEATS - 1);
    const condition = { left: leftOf(hidden, of), of };
    const askable = shuffle(
      [0, 1, 2, 3, 4, 5].filter((p) => p !== of && p !== condition.left),
      rand,
    );
    for (const asked of askable) {
      const answer = leftOf(hidden, asked);
      if (seatingAnswers(clues, condition, asked).size !== 1) continue;
      // Drop clues the answer does not need, then insist on what is left.
      for (let i = clues.length - 1; i >= 0; i -= 1) {
        const without = clues.filter((_, j) => j !== i);
        if (seatingAnswers(without, condition, asked).size === 1) clues = without;
      }
      if (clues.length < 3) return null;
      if (seatingAnswers(clues, null, asked).size === 1) return null;
      const lines = clues.map((clue) => {
        const others = clue.avoids.map((p) => names[p]);
        return `${names[clue.who]} won't sit next to ${others.join(" or ")}.`;
      });
      return {
        id: "seating",
        family: "seating",
        body: [
          "Six friends are seating themselves around a round table for dinner, but some of them refuse to sit together.",
          { list: lines },
          `If ${names[condition.left]} is sitting directly to the left of ${names[of]}, who is sitting directly to the left of ${names[asked]}?`,
        ],
        format: "choice",
        options: [...names],
        answer: names[answer],
        working: `Fix ${names[of]} and put ${names[condition.left]} on their left, then try the four remaining seats against the clues. Every seating that survives puts ${names[answer]} directly to the left of ${names[asked]}. Without the condition more than one person could sit there, and each clue is needed.`,
      };
    }
    return null;
  });
}

/* -------------------------------------------------------------------------
 * 3. A survey table with two smudged entries.
 * ---------------------------------------------------------------------- */

const SURVEY_THEMES = [
  {
    topic: "how they usually get to work",
    rows: [
      { label: "Walk", does: "walks", base: "walk", not: "does not walk" },
      { label: "Cycle", does: "cycles", base: "cycle", not: "does not cycle" },
      { label: "Bus", does: "takes the bus", base: "take the bus", not: "does not take the bus" },
      { label: "Drive", does: "drives", base: "drive", not: "does not drive" },
    ],
  },
  {
    topic: "which hot drink they like best",
    rows: [
      {
        label: "Coffee",
        does: "likes coffee best",
        base: "like coffee best",
        not: "does not like coffee best",
      },
      {
        label: "Tea",
        does: "likes tea best",
        base: "like tea best",
        not: "does not like tea best",
      },
      {
        label: "Cocoa",
        does: "likes cocoa best",
        base: "like cocoa best",
        not: "does not like cocoa best",
      },
      {
        label: "Other",
        does: "likes another drink best",
        base: "like another drink best",
        not: "likes one of the three named drinks best",
      },
    ],
  },
] as const;

const AGE_BANDS = ["18-24", "25-34", "35-44", "45-54"] as const;

const AGE_GROUPS: ReadonlyArray<{ columns: number[]; phrase: string }> = [
  { columns: [0, 1], phrase: "under 35" },
  { columns: [2, 3], phrase: "35 or older" },
  { columns: [1, 2], phrase: "between 25 and 44" },
  { columns: [0, 1, 2], phrase: "under 45" },
  { columns: [1, 2, 3], phrase: "25 or older" },
];

export function surveyItem(rand: () => number): SigItem {
  return retry(() => {
    const theme = pickOne(SURVEY_THEMES, rand);
    const cells = theme.rows.map(() => AGE_BANDS.map(() => randInt(rand, 18, 130)));
    const rowTotals = cells.map((row) => row.reduce((a, b) => a + b, 0));
    const colTotals = AGE_BANDS.map((_, c) => cells.reduce((a, row) => a + row[c], 0));
    const total = rowTotals.reduce((a, b) => a + b, 0);
    // Two smudged entries in different rows and columns.
    const [r1, r2] = shuffle([0, 1, 2, 3], rand);
    const [c1, c2] = shuffle([0, 1, 2, 3], rand);
    const hiddenCells = new Set([`${r1},${c1}`, `${r2},${c2}`]);
    const ages = pickOne(AGE_GROUPS, rand);
    const kind = pickOne(["exclude", "either"] as const, rand);
    let givenRows: number[];
    let targetRows: number[];
    let targetColumns: number[];
    let question: string;
    if (kind === "exclude") {
      const [skip, target] = shuffle([0, 1, 2, 3], rand);
      givenRows = [0, 1, 2, 3].filter((r) => r !== skip);
      targetRows = [target];
      targetColumns = ages.columns;
      question = `You meet a respondent who is ${ages.phrase} and ${theme.rows[skip].not}. What is the probability that they ${theme.rows[target].base}?`;
    } else {
      const [a, b] = shuffle([0, 1, 2, 3], rand);
      givenRows = [a, b].sort();
      targetRows = givenRows;
      targetColumns = ages.columns;
      question = `You meet a respondent who either ${theme.rows[a].does} or ${theme.rows[b].does}. What is the probability that they are ${ages.phrase}?`;
    }
    const givenColumns = kind === "exclude" ? ages.columns : [0, 1, 2, 3];
    let top = 0;
    let bottom = 0;
    let usesHidden = false;
    for (const r of givenRows) {
      for (const c of givenColumns) {
        bottom += cells[r][c];
        const inTarget = targetRows.includes(r) && targetColumns.includes(c);
        if (inTarget) top += cells[r][c];
        if (inTarget && hiddenCells.has(`${r},${c}`)) usesHidden = true;
      }
    }
    if (!usesHidden || top === 0 || top === bottom) return null;
    const answer = q(top, bottom);
    if (answer.d < 5) return null;
    const figure: SigTableFigure = {
      kind: "table",
      corner: "",
      columns: [...AGE_BANDS, "Total"],
      rows: [
        ...theme.rows.map((row, r) => ({
          label: row.label,
          cells: [
            ...cells[r].map((value, c) => (hiddenCells.has(`${r},${c}`) ? null : value)),
            rowTotals[r],
          ],
        })),
        { label: "Total", cells: [...colTotals, total] },
      ],
    };
    const recovered = [
      `${theme.rows[r1].label} aged ${AGE_BANDS[c1]} is ${cells[r1][c1]}`,
      `${theme.rows[r2].label} aged ${AGE_BANDS[c2]} is ${cells[r2][c2]}`,
    ];
    const raw = `${top}/${bottom}`;
    const reduced = fracText(answer);
    return {
      id: "survey",
      family: "survey",
      body: [
        `${total.toLocaleString("en-US")} people were asked ${theme.topic}. The table shows their answers by age, but two entries have been smudged.`,
        question,
      ],
      figure,
      format: "fraction",
      answer: reduced,
      working: `Each smudged entry is its row total less the rest of the row: ${recovered.join(" and ")}. The people who fit the condition number ${bottom}, and ${top} of them fit the question, so the probability is ${raw === reduced ? raw : `${raw} = ${reduced}`}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 4. A balanced mobile.
 * ---------------------------------------------------------------------- */

export function mobileItem(rand: () => number): SigItem {
  return retry(() => {
    const drawn = generateMobile(rand);
    if (!drawn) return null;
    const shape = mobileShape(drawn.asked);
    if (!shape) return null;
    const present = Object.keys(drawn.weights)
      .filter((key) => JSON.stringify(drawn.root).includes(`"${key}"`))
      .map((key) => `${mobileShape(key)?.name ?? key} ${drawn.weights[key]}`);
    return {
      id: "mobile",
      family: "mobile",
      body: [
        `The mobile below hangs perfectly balanced. Every bar hangs from its midpoint, the bars and strings weigh nothing, and shapes of the same kind weigh the same. The whole mobile weighs ${drawn.total} grams.`,
        `How many grams does one ${shape.name} weigh?`,
      ],
      figure: { kind: "mobile", root: drawn.root },
      format: "integer",
      answer: String(drawn.answer),
      working: `The two sides of every bar weigh the same. Writing those equalities from the lowest bars up fixes the weights in proportion, and the total of ${drawn.total} grams fixes the scale: ${present.join(", ")} grams. So one ${shape.name} weighs ${drawn.answer} grams.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 5. Three factories and a mixed sample.
 * ---------------------------------------------------------------------- */

const FACTORY_SHARES: ReadonlyArray<[number, number, number]> = [
  [50, 30, 20],
  [45, 35, 20],
  [40, 35, 25],
  [60, 25, 15],
  [55, 25, 20],
  [40, 40, 20],
  [50, 25, 25],
];

export function factoriesItem(rand: () => number): SigItem {
  return retry(() => {
    const shares = shuffle(pickOne(FACTORY_SHARES, rand), rand);
    const reds = shuffle([10, 20, 30, 40, 50, 60, 70, 80, 90], rand).slice(0, 3);
    const picks = pickOne([2, 3], rand);
    const redCount = picks === 2 ? 1 : 2;
    const labels = ["A", "B", "C"];
    const weights = shares.map((share, i) =>
      mul(
        q(share, 100),
        mul(pow(q(reds[i], 100), redCount), pow(q(100 - reds[i], 100), picks - redCount)),
      ),
    );
    const total = sum(weights);
    const asked = randInt(rand, 0, 2);
    const answer = div(weights[asked], total);
    if (answer.d === 1 || answer.d > 9999) return null;
    const scaled = weights.map((w) => mul(w, q(10 ** (2 + 2 * picks))));
    return {
      id: "factories",
      family: "factories",
      body: [
        `A warehouse buys all its widgets from three factories: A makes ${shares[0]}% of them, B makes ${shares[1]}% and C makes ${shares[2]}%. A widget from A is red with probability ${reds[0]}%, from B ${reds[1]}% and from C ${reds[2]}%; every widget that is not red is black.`,
        `A crate arrives, packed entirely at one factory, each factory as likely as its share of output. You take ${words(picks)} widgets from it at random, and the crate is big enough that each draw is independent. ${picks === 2 ? "One is red and one is black." : "Two are red and one is black."}`,
        `What is the probability that the crate came from factory ${labels[asked]}?`,
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `Each factory's weight is its share times the chance of this mix of colours (the count of orders is the same for all three and cancels): A ${fracText(scaled[0])}, B ${fracText(scaled[1])}, C ${fracText(scaled[2])}, on a common scale. Factory ${labels[asked]} has ${fracText(scaled[asked])} of the ${fracText(sum(scaled))}, which is ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 6. Dice with payouts that depend on the pattern.
 * ---------------------------------------------------------------------- */

interface DiceRule {
  dice: number;
  text: string;
  /** The payout of one roll and the name of its class, for the working. */
  pay: (roll: number[]) => { amount: number; kind: string };
}

function counts(roll: readonly number[]): Map<number, number> {
  const seen = new Map<number, number>();
  for (const face of roll) seen.set(face, (seen.get(face) ?? 0) + 1);
  return seen;
}

function diceRule(rand: () => number): DiceRule {
  const variant = randInt(rand, 0, 2);
  if (variant === 0) {
    const triple = pickOne([20, 25, 30, 40, 50], rand);
    return {
      dice: 3,
      text: `Roll three fair six-sided dice. If all three show the same number, you win $${triple}. If exactly two match, you win that matching number in dollars. If all three are different, you pay the lowest number showing, in dollars.`,
      pay: (roll) => {
        const seen = counts(roll);
        if (seen.size === 1) return { amount: triple, kind: "three of a kind" };
        if (seen.size === 2) {
          const pair = [...seen].find(([, n]) => n === 2)?.[0] ?? 0;
          return { amount: pair, kind: "exactly one pair" };
        }
        return { amount: -Math.min(...roll), kind: "all different" };
      },
    };
  }
  if (variant === 1) {
    const fee = randInt(rand, 2, 9);
    return {
      dice: 4,
      text: `Roll four fair six-sided dice. You are paid, in dollars, the largest number that shows on at least two of the dice. If all four dice show different numbers, you pay $${fee} instead.`,
      pay: (roll) => {
        const seen = counts(roll);
        const repeated = [...seen].filter(([, n]) => n >= 2).map(([face]) => face);
        if (repeated.length === 0) return { amount: -fee, kind: "all different" };
        return { amount: Math.max(...repeated), kind: "some number repeated" };
      },
    };
  }
  const bonus = pickOne([12, 15, 18, 24], rand);
  return {
    dice: 3,
    // A pair costs its number, not the pair's total: at the total the game is
    // worth less than nothing for every bonus, and the draw below refuses it.
    text: `Roll three fair six-sided dice. If all three are different, you are paid the middle number in dollars. If exactly two match, you pay the matching number in dollars. If all three match, you win $${bonus}.`,
    pay: (roll) => {
      const seen = counts(roll);
      if (seen.size === 1) return { amount: bonus, kind: "three of a kind" };
      if (seen.size === 2) {
        const pair = [...seen].find(([, n]) => n === 2)?.[0] ?? 0;
        return { amount: -pair, kind: "exactly one pair" };
      }
      const sorted = [...roll].sort((a, b) => a - b);
      return { amount: sorted[1], kind: "all different" };
    },
  };
}

/** Every roll of n dice, in order. */
export function allRolls(n: number): number[][] {
  let rolls: number[][] = [[]];
  for (let i = 0; i < n; i += 1) {
    rolls = rolls.flatMap((roll) => [1, 2, 3, 4, 5, 6].map((face) => [...roll, face]));
  }
  return rolls;
}

export function diceItem(rand: () => number): SigItem {
  return retry(() => {
    const rule = diceRule(rand);
    const rolls = allRolls(rule.dice);
    const byKind = new Map<string, { rolls: number; total: number }>();
    let total = 0;
    for (const roll of rolls) {
      const { amount, kind } = rule.pay(roll);
      total += amount;
      const entry = byKind.get(kind) ?? { rolls: 0, total: 0 };
      entry.rolls += 1;
      entry.total += amount;
      byKind.set(kind, entry);
    }
    const ev = q(total, rolls.length);
    if (toNumber(ev) < 0.1) return null;
    if (nearRoundingTie(ev, 2)) return null;
    const parts = [...byKind].map(
      ([kind, entry]) =>
        `${entry.rolls} rolls are ${kind} and add ${entry.total >= 0 ? entry.total : `-${-entry.total}`}`,
    );
    return {
      id: "dice",
      family: "dice",
      body: [rule.text, "What is your expected payoff?"],
      format: "money",
      answer: roundHalfUp(ev, 2),
      working: `Of the ${rolls.length} equally likely rolls, ${parts.join("; ")}. The total, ${total}, over ${rolls.length} is ${fracText(ev)} dollars, which is $${roundHalfUp(ev, 2)} to the nearest cent.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 7. A café that can run out of two things.
 * ---------------------------------------------------------------------- */

/** Probability that n customers, each wanting a muffin (pm) or a croissant (pc) or neither, are all served. */
export function cafeServed(n: number, muffins: number, croissants: number, pm: Q, pc: Q): Q {
  const neither = sub(ONE, add(pm, pc));
  let total = ZERO;
  for (let m = 0; m <= Math.min(n, muffins); m += 1) {
    for (let c = 0; c <= Math.min(n - m, croissants); c += 1) {
      const ways = choose(n, m) * choose(n - m, c);
      total = add(total, mul(q(ways), mul(pow(pm, m), mul(pow(pc, c), pow(neither, n - m - c)))));
    }
  }
  return total;
}

export function bakeryItem(rand: () => number): SigItem {
  return retry(() => {
    const muffins = randInt(rand, 1, 3);
    const croissants = randInt(rand, 2, 4);
    const n = randInt(rand, Math.max(muffins, croissants) + 2, 8);
    const pmPercent = pickOne([15, 20, 25, 30], rand);
    const pcPercent = pickOne([30, 35, 40, 45, 50], rand);
    const pm = q(pmPercent, 100);
    const pc = q(pcPercent, 100);
    const served = cafeServed(n, muffins, croissants, pm, pc);
    const percent = mul(served, q(100));
    const value = toNumber(percent);
    if (value < 20 || value > 95) return null;
    if (nearRoundingTie(percent, 0, 0.05)) return null;
    return {
      id: "bakery",
      family: "bakery",
      body: [
        `A café has ${words(muffins)} ${muffins === 1 ? "muffin" : "muffins"} and ${words(croissants)} croissants left, and ${words(n)} customers are queueing. Each customer, independently, wants a muffin with probability ${pmPercent}%, a croissant with probability ${pcPercent}%, and otherwise only a coffee, which never runs out.`,
        "What is the probability that every customer in the queue gets what they want?",
      ],
      format: "percent",
      answer: roundHalfUp(percent, 0),
      working: `Let M and C count the muffin and croissant orders. Everyone is served exactly when M is at most ${muffins} and C at most ${croissants}. Adding the multinomial probabilities of those (M, C) pairs, each n!/(M! C! (n-M-C)!) times ${pmPercent}%^M ${pcPercent}%^C ${100 - pmPercent - pcPercent}%^(n-M-C), gives ${value.toFixed(2)}%, which rounds to ${roundHalfUp(percent, 0)}%.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 8. Cats and the people who keep them.
 *
 * A pool generated offline (finding a puzzle with exactly one solution
 * takes too long to do per sitting) and checked by brute force in the
 * tests: four people with different counts from 1 to 30, where a statement
 * is true exactly when its speaker keeps more cats than its listener.
 * ---------------------------------------------------------------------- */

export type CatStatement =
  | { kind: "most" | "fewest"; x: number; y: number }
  | { kind: "ratio" | "atleast" | "total"; x: number; y: number; k: number }
  | { kind: "avg" | "more"; x: number; y: number; z: number }
  | { kind: "times" | "diff"; x: number; y: number; z: number; k: number };

export interface CatPuzzle {
  counts: [number, number, number, number];
  statements: CatStatement[];
}

/** Whether a statement holds for the counts. */
export function catStatementHolds(statement: CatStatement, counts: readonly number[]): boolean {
  const { x, y } = statement;
  switch (statement.kind) {
    case "most":
      return counts.every((value, i) => i === y || value < counts[y]);
    case "fewest":
      return counts.every((value, i) => i === y || value > counts[y]);
    case "ratio":
      return counts[x] * 100 === counts[y] * (100 + statement.k);
    case "avg":
      return 2 * counts[y] === counts[x] + counts[statement.z];
    case "atleast":
      return counts[y] - counts[x] >= statement.k;
    case "total":
      return counts.reduce((a, b) => a + b, 0) === statement.k;
    case "times":
      return counts[statement.z] === statement.k * counts[y];
    case "diff":
      return counts[statement.z] - counts[y] === statement.k;
    case "more":
      return counts[x] > counts[statement.z];
    default:
      return false;
  }
}

function catStatementText(statement: CatStatement, names: readonly string[]): string {
  const speaker = names[statement.x];
  const listener = names[statement.y];
  let said: string;
  switch (statement.kind) {
    case "most":
      said = "You keep more cats than anyone else here.";
      break;
    case "fewest":
      said = "You keep fewer cats than anyone else here.";
      break;
    case "ratio":
      // As a multiple, never "150% more", which half of readers take as 1.5 times.
      said =
        statement.k === 100
          ? "I keep twice as many cats as you."
          : statement.k === 150
            ? "I keep two and a half times as many cats as you."
            : `I keep ${(100 + statement.k) / 100} times as many cats as you.`;
      break;
    case "avg":
      said = `Your number of cats is exactly halfway between mine and ${names[statement.z]}'s.`;
      break;
    case "atleast":
      said =
        statement.k === 1
          ? "You keep more cats than I do."
          : `You keep at least ${statement.k} more cats than I do.`;
      break;
    case "total":
      said = `The four of us keep ${statement.k} cats between us.`;
      break;
    case "times":
      said = `${names[statement.z]} keeps ${times(statement.k)} as many cats as you.`;
      break;
    case "diff":
      said = `${names[statement.z]} keeps exactly ${statement.k === 1 ? "one more cat" : `${statement.k} more cats`} than you.`;
      break;
    case "more":
      said = `I keep more cats than ${names[statement.z]}.`;
      break;
    default:
      said = "";
  }
  return `${speaker} tells ${listener}: “${said}”`;
}

export const CAT_PUZZLES: readonly CatPuzzle[] = [
  {
    counts: [8, 7, 20, 19],
    statements: [
      { kind: "ratio", x: 2, y: 0, k: 150 },
      { kind: "total", x: 0, y: 2, k: 56 },
      { kind: "atleast", x: 3, y: 2, k: 4 },
      { kind: "atleast", x: 0, y: 3, k: 12 },
      { kind: "avg", x: 1, y: 0, z: 3 },
      { kind: "total", x: 3, y: 1, k: 54 },
    ],
  },
  {
    counts: [15, 30, 26, 25],
    statements: [
      { kind: "fewest", x: 3, y: 2 },
      { kind: "diff", x: 2, y: 0, z: 1, k: 15 },
      { kind: "ratio", x: 3, y: 1, k: 100 },
      { kind: "atleast", x: 0, y: 2, k: 13 },
      { kind: "diff", x: 1, y: 0, z: 2, k: 11 },
      { kind: "total", x: 1, y: 2, k: 96 },
    ],
  },
  {
    counts: [10, 14, 23, 29],
    statements: [
      { kind: "total", x: 2, y: 1, k: 76 },
      { kind: "diff", x: 3, y: 0, z: 2, k: 13 },
      { kind: "total", x: 2, y: 3, k: 77 },
      { kind: "total", x: 1, y: 2, k: 75 },
      { kind: "diff", x: 1, y: 0, z: 3, k: 19 },
      { kind: "atleast", x: 0, y: 1, k: 6 },
    ],
  },
  {
    counts: [30, 24, 29, 28],
    statements: [
      { kind: "total", x: 0, y: 2, k: 111 },
      { kind: "avg", x: 3, y: 0, z: 2 },
      { kind: "most", x: 3, y: 2 },
      { kind: "diff", x: 2, y: 1, z: 3, k: 4 },
      { kind: "avg", x: 1, y: 3, z: 2 },
    ],
  },
  {
    counts: [18, 28, 25, 26],
    statements: [
      { kind: "atleast", x: 0, y: 1, k: 12 },
      { kind: "total", x: 3, y: 2, k: 97 },
      { kind: "most", x: 2, y: 3 },
      { kind: "diff", x: 1, y: 0, z: 2, k: 7 },
      { kind: "fewest", x: 0, y: 3 },
    ],
  },
  {
    counts: [8, 7, 20, 19],
    statements: [
      { kind: "ratio", x: 2, y: 0, k: 150 },
      { kind: "total", x: 0, y: 2, k: 56 },
      { kind: "atleast", x: 3, y: 2, k: 4 },
      { kind: "atleast", x: 0, y: 3, k: 12 },
      { kind: "avg", x: 1, y: 0, z: 3 },
      { kind: "total", x: 3, y: 1, k: 54 },
    ],
  },
  {
    counts: [15, 30, 26, 25],
    statements: [
      { kind: "fewest", x: 3, y: 2 },
      { kind: "diff", x: 2, y: 0, z: 1, k: 15 },
      { kind: "ratio", x: 3, y: 1, k: 100 },
      { kind: "atleast", x: 0, y: 2, k: 13 },
      { kind: "diff", x: 1, y: 0, z: 2, k: 11 },
      { kind: "total", x: 1, y: 2, k: 96 },
    ],
  },
];

export function catsItem(rand: () => number): SigItem {
  const index = randInt(rand, 0, CAT_PUZZLES.length - 1);
  const puzzle = CAT_PUZZLES[index];
  const names = shuffle(SIG_NAMES, rand).slice(0, 4);
  const asked = randInt(rand, 0, 3);
  const lines = shuffle(puzzle.statements, rand).map((statement) =>
    catStatementText(statement, names),
  );
  const lies = puzzle.statements.filter(
    (statement) => puzzle.counts[statement.x] < puzzle.counts[statement.y],
  ).length;
  return {
    id: `cats-${index}`,
    family: "cats",
    body: [
      `${names.slice(0, 3).join(", ")} and ${names[3]} each keep a different number of cats, between 1 and 30. When one of them speaks to another, they tell the truth if they keep more cats than the person they are speaking to, and lie if they keep fewer. Here is what they say.`,
      { list: lines },
      `How many cats does ${names[asked]} keep?`,
    ],
    format: "integer",
    answer: String(puzzle.counts[asked]),
    working: `A statement is true exactly when its speaker keeps more cats than its listener, so each statement either holds and points up the order or fails and points down it. Only one set of counts fits all of them: ${names.map((name, i) => `${name} ${puzzle.counts[i]}`).join(", ")}. ${lies} of the ${puzzle.statements.length} statements are lies.`,
  };
}

/* -------------------------------------------------------------------------
 * 9. A canoe trip with a drift.
 * ---------------------------------------------------------------------- */

export function riverItem(rand: () => number): SigItem {
  return retry(() => {
    const current = randInt(rand, 2, 4);
    const speed = randInt(rand, current + 2, current + 12);
    const t1 = q(randInt(rand, 2, 6), 2);
    const delta = q(randInt(rand, 1, 4), 2);
    const t2 = add(t1, delta);
    const drift = pickOne([20, 30, 40, 45, 60, 90], rand);
    const fixed = mul(q(current), add(add(t1, t2), q(drift, 60)));
    const distance = add(mul(q(speed), delta), fixed);
    if (distance.d !== 1) return null;
    const minutes = div(mul(distance, q(60)), q(speed - current));
    if (minutes.d !== 1 || minutes.n > 8 * 60) return null;
    const departure = 6 * 60 + 5 * randInt(rand, 0, 60);
    const arrival = departure + minutes.n;
    if (arrival >= 22 * 60) return null;
    return {
      id: "river",
      family: "river",
      body: [
        `Two friends paddle a canoe upstream for ${hoursText(t1)}. They stop for a ${drift}-minute lunch, and while they eat, the canoe drifts downstream with the current. They then paddle downstream for ${hoursText(t2)} and reach their campsite, which is downstream of where they set out.`,
        `The next day they paddle back upstream to where they set out, ${distance.n} miles away, and arrive at ${clockText(arrival)}. The river flows at ${current} miles per hour, and the friends always paddle at the same speed through the water.`,
        "At what time did they leave the campsite?",
      ],
      format: "time",
      answer: clockText(departure),
      working: `Let v be their speed through the water, in mph. Measured downstream from the start, the campsite is ${decimalText(t2)}(v + ${current}) + ${current} × ${decimalText(q(drift, 60))} - ${decimalText(t1)}(v - ${current}) = ${decimalText(delta)}v + ${decimalText(fixed)} miles away, the drift included. That equals ${distance.n}, so v = ${speed}. Upstream they make ${speed - current} mph, so the ${distance.n} miles take ${minutes.n} minutes, and ${clockText(arrival)} less that is ${clockText(departure)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 10. Cookies in a row.
 * ---------------------------------------------------------------------- */

const FLAVOURS = ["ginger", "lemon", "oat"] as const;

/** Lines of `length` cookies from the stock that satisfy the rule, counted by brute force. */
export function countCookieLines(
  stock: readonly number[],
  length: number,
  rule: { kind: "apart"; flavour: number } | { kind: "alternate" },
): number {
  let count = 0;
  const line: number[] = [];
  const used = stock.map(() => 0);
  const place = () => {
    if (line.length === length) {
      count += 1;
      return;
    }
    for (let f = 0; f < stock.length; f += 1) {
      if (used[f] >= stock[f]) continue;
      const last = line[line.length - 1];
      if (rule.kind === "alternate" && last === f) continue;
      if (rule.kind === "apart" && f === rule.flavour && last === f) continue;
      used[f] += 1;
      line.push(f);
      place();
      line.pop();
      used[f] -= 1;
    }
  };
  place();
  return count;
}

export function cookiesItem(rand: () => number): SigItem {
  return retry(() => {
    const stock = [randInt(rand, 2, 3), randInt(rand, 3, 5), randInt(rand, 3, 6)];
    const length = randInt(rand, 6, 8);
    if (stock.every((n) => n >= length)) return null;
    if (stock.reduce((a, b) => a + b, 0) < length + 2) return null;
    const rule =
      rand() < 0.5
        ? ({ kind: "apart", flavour: randInt(rand, 0, 2) } as const)
        : ({ kind: "alternate" } as const);
    const answer = countCookieLines(stock, length, rule);
    if (answer < 20) return null;
    const ruleText =
      rule.kind === "apart"
        ? `no two ${FLAVOURS[rule.flavour]} cookies are next to each other`
        : "no two cookies next to each other are the same flavour";
    return {
      id: "cookies",
      family: "cookies",
      body: [
        `You baked ${stock[0]} ginger, ${stock[1]} lemon and ${stock[2]} oat cookies, and cookies of the same flavour look identical. In how many ways can you lay ${length} of them in a straight line so that ${ruleText}?`,
      ],
      format: "integer",
      answer: String(answer),
      working: `Build the line from left to right, tracking how many of each flavour are left and which flavour was placed last, and count the lines of ${length} that never break the rule or the stock. There are ${answer}. The stock matters: without it the count would be larger.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 11. Greyhounds over two races.
 * ---------------------------------------------------------------------- */

const RANK_WORDS = ["fastest", "second fastest", "third fastest", "slowest"] as const;

export function greyhoundsItem(rand: () => number): SigItem {
  return retry(() => {
    const denominator = pickOne([10, 12, 16, 20], rand);
    const cuts = shuffle(
      Array.from({ length: denominator - 1 }, (_, i) => i + 1),
      rand,
    )
      .slice(0, 3)
      .sort((a, b) => a - b);
    const parts = [cuts[0], cuts[1] - cuts[0], cuts[2] - cuts[1], denominator - cuts[2]].sort(
      (a, b) => b - a,
    );
    if (new Set(parts).size !== 4) return null;
    const p = parts.map((part) => q(part, denominator));
    const lostBoth = rand() < 0.5;
    const weight = (value: Q) =>
      lostBoth ? pow(sub(ONE, value), 2) : mul(q(2), mul(value, sub(ONE, value)));
    const weights = p.map(weight);
    const asked = randInt(rand, 0, 3);
    const answer = div(weights[asked], sum(weights));
    if (answer.d === 1) return null;
    return {
      id: "greyhounds",
      family: "greyhounds",
      body: [
        `Four greyhounds run two races. In each race the fastest wins with probability ${stacked(p[0])}, the second fastest with ${stacked(p[1])}, the third fastest with ${stacked(p[2])} and the slowest with ${stacked(p[3])}, independently of the other race.`,
        `Before the races you picked one of the four uniformly at random to back, and it ${lostBoth ? "lost both races" : "won exactly one of the two races"}.`,
        `What is the probability that you picked the ${RANK_WORDS[asked]}?`,
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `Each dog was equally likely to be picked, so the posterior is proportional to the chance of what happened: ${lostBoth ? "(1 - p)²" : "2p(1 - p)"}, which is ${weights.map(fracText).join(", ")} for the four. The ${RANK_WORDS[asked]} has ${fracText(weights[asked])} of the ${fracText(sum(weights))}, which is ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 12. A spinner until k different regions.
 * ---------------------------------------------------------------------- */

const SPINNER_PROBABILITIES: ReadonlyArray<readonly [number, number][]> = [
  [
    [1, 2],
    [1, 4],
    [1, 8],
    [1, 8],
  ],
  [
    [1, 3],
    [1, 3],
    [1, 6],
    [1, 6],
  ],
  [
    [2, 5],
    [3, 10],
    [1, 5],
    [1, 10],
  ],
  [
    [1, 2],
    [1, 6],
    [1, 6],
    [1, 6],
  ],
  [
    [3, 8],
    [3, 8],
    [1, 8],
    [1, 8],
  ],
  [
    [1, 3],
    [1, 4],
    [1, 4],
    [1, 6],
  ],
  [
    [2, 5],
    [1, 5],
    [1, 5],
    [1, 5],
  ],
];

/** Expected spins until `target` different regions have come up, by a recursion over the regions seen. */
export function spinsUntilDistinct(p: readonly Q[], target: number): Q {
  const memo = new Map<number, Q>();
  const expect = (seen: number): Q => {
    const size = p.filter((_, i) => seen & (1 << i)).length;
    if (size >= target) return ZERO;
    const cached = memo.get(seen);
    if (cached) return cached;
    let stay = ZERO;
    let onward = ONE;
    p.forEach((value, i) => {
      if (seen & (1 << i)) stay = add(stay, value);
      else onward = add(onward, mul(value, expect(seen | (1 << i))));
    });
    const result = div(onward, sub(ONE, stay));
    memo.set(seen, result);
    return result;
  };
  return expect(0);
}

const SPINNER_COLOURS = ["red", "blue", "green", "yellow"] as const;

export function spinnerItem(rand: () => number): SigItem {
  return retry(() => {
    const probabilities = shuffle(pickOne(SPINNER_PROBABILITIES, rand), rand).map(([n, d]) =>
      q(n, d),
    );
    const target = pickOne([2, 3, 3, 4], rand);
    const answer = spinsUntilDistinct(probabilities, target);
    if (answer.d === 1 || answer.d > 9999) return null;
    const regions = SPINNER_COLOURS.map(
      (colour, i) => `${colour} with probability ${stacked(probabilities[i])}`,
    );
    return {
      id: "spinner",
      family: "spinner",
      body: [
        `A spinner has four regions. Each spin lands in ${regions.slice(0, 3).join(", ")} and ${regions[3]}.`,
        `You spin it until it has landed in ${words(target)} different regions. What is the expected number of spins?`,
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `Having seen a set S of regions, each spin finds a new one with probability 1 - P(S), so the wait for it averages 1/(1 - P(S)), and the new region is each unseen one in proportion to its probability. Running that from no regions seen to ${words(target)} gives ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 13. Two flowers with different windows.
 * ---------------------------------------------------------------------- */

/**
 * The probability that [x, x + a] and [y, y + b] overlap for x uniform on
 * [0, t1] and y uniform on [0, t2]. The length of the y interval that
 * overlaps is piecewise linear in x, so integrating it exactly needs only
 * its values at the breakpoints.
 */
export function bloomOverlap(t1: number, t2: number, a: number, b: number): Q {
  const length = (x: Q): Q => {
    const hi = cmpMin(add(x, q(a)), q(t2));
    const loRaw = sub(x, q(b));
    const lo = loRaw.n < 0 ? ZERO : loRaw;
    const span = sub(hi, lo);
    return span.n < 0 ? ZERO : span;
  };
  const points = [0, t1, t2 - a, b, t2 + b]
    .filter((x) => x >= 0 && x <= t1)
    .sort((x, y) => x - y)
    .filter((x, i, all) => i === 0 || x !== all[i - 1]);
  let area = ZERO;
  for (let i = 1; i < points.length; i += 1) {
    const left = q(points[i - 1]);
    const right = q(points[i]);
    area = add(area, mul(sub(right, left), div(add(length(left), length(right)), q(2))));
  }
  return div(area, q(t1 * t2));
}

function cmpMin(a: Q, b: Q): Q {
  return a.n * b.d <= b.n * a.d ? a : b;
}

export function bloomItem(rand: () => number): SigItem {
  return retry(() => {
    const [t1, t2] = shuffle([20, 24, 30, 36, 40, 45, 60], rand).slice(0, 2);
    const a = randInt(rand, 2, 12);
    const b = randInt(rand, 2, 12);
    if (a === b) return null;
    const answer = bloomOverlap(t1, t2, a, b);
    if (answer.d === 1 || answer.d > 9999) return null;
    return {
      id: "bloom",
      family: "bloom",
      body: [
        `A gardener is waiting for two plants to flower. The iris will open at a moment chosen uniformly at random in the next ${t1} days and then stay in flower for exactly ${a} days. Independently, the peony will open at a uniformly random moment in the next ${t2} days and stay in flower for exactly ${b} days.`,
        "What is the probability that both are in flower at the same time at some point?",
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `Let x and y be the days they open. Their flowering overlaps exactly when x - ${b} < y < x + ${a}. That band covers ${fracText(mul(answer, q(t1 * t2)))} of the ${t1} by ${t2} rectangle of equally likely (x, y), so the probability is ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 14. A five by five skyscraper grid.
 * ---------------------------------------------------------------------- */

export function skyscraperItem(rand: () => number): SigItem {
  return retry(() => {
    const drawn = generateSkyscraper(rand);
    if (!drawn) return null;
    const given = drawn.figure.givens.some((value) => value > 0);
    return {
      id: "skyscraper",
      family: "skyscraper",
      body: [
        "Each row and each column of the grid holds five buildings of different heights, from 1 to 5 floors. A number outside the grid says how many buildings can be seen looking along that row or column from that side: a taller building hides every shorter one behind it." +
          (given ? " One building's floors are already filled in." : ""),
        "How many floors do the buildings at A and B have? Answer as a two-digit number: the floors at A, then the floors at B.",
      ],
      figure: drawn.figure,
      format: "integer",
      answer: drawn.answer,
      working: `Work from the extreme clues first: a 1 means the 5 stands first in that line, and a 5 means the line climbs 1 to 5. Every grid that fits all the clues puts ${drawn.answer[0]} floors at A and ${drawn.answer[1]} at B, so the answer is ${drawn.answer}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 15. Exactly two of a rank.
 * ---------------------------------------------------------------------- */

export function ranksItem(rand: () => number): SigItem {
  return retry(() => {
    const copies = pickOne([3, 4], rand);
    const ranks = randInt(rand, 4, 6);
    const deck = copies * ranks;
    const hand = randInt(rand, 4, 7);
    const exactly = pickOne(copies === 4 ? [2, 2, 3] : [2], rand);
    const single = div(
      q(choose(copies, exactly) * choose(deck - copies, hand - exactly)),
      q(choose(deck, hand)),
    );
    const answer = mul(q(ranks), single);
    if (answer.d === 1 || answer.n === 0 || answer.d > 9999) return null;
    return {
      id: "ranks",
      family: "ranks",
      body: [
        `A deck has ${copies} cards of each of ${ranks} ranks, ${deck} cards in all. You are dealt ${hand} cards from it without replacement.`,
        `What is the expected number of ranks of which you hold exactly ${words(exactly)} cards?`,
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `By linearity it is ${ranks} times the chance of holding exactly ${exactly} of one given rank: C(${copies}, ${exactly}) × C(${deck - copies}, ${hand - exactly}) / C(${deck}, ${hand}) = ${fracText(single)}. So the answer is ${ranks} × ${fracText(single)} = ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 16. Bold play.
 * ---------------------------------------------------------------------- */

/** The probability of reaching `target` from each stake under bold play, index = chips. */
export function boldPlay(target: number, p: Q): Q[] {
  const n = target - 1;
  const matrix: Q[][] = [];
  const rhs: Q[] = [];
  for (let k = 1; k <= n; k += 1) {
    const row = new Array<Q>(n).fill(ZERO);
    row[k - 1] = ONE;
    let constant = ZERO;
    const stake = Math.min(k, target - k);
    const win = k + stake;
    const lose = k - stake;
    if (win === target) constant = add(constant, p);
    else row[win - 1] = sub(row[win - 1], p);
    if (lose > 0) row[lose - 1] = sub(row[lose - 1], sub(ONE, p));
    matrix.push(row);
    rhs.push(constant);
  }
  const solved = solveLinear(matrix, rhs);
  if (!solved) throw new RangeError("bold play: singular system");
  return [ZERO, ...solved, ONE];
}

const BOLD_PROBABILITIES: readonly Q[] = [
  q(1, 3),
  q(2, 5),
  q(1, 4),
  q(3, 5),
  q(2, 3),
  q(3, 4),
  q(3, 10),
];

export function boldItem(rand: () => number): SigItem {
  return retry(() => {
    const target = randInt(rand, 6, 10);
    const start = randInt(rand, 2, target - 2);
    const p = pickOne(BOLD_PROBABILITIES, rand);
    const answer = boldPlay(target, p)[start];
    if (answer.d === 1 || answer.d > 999999) return null;
    return {
      id: "bold",
      family: "bold",
      body: [
        `You have ${start} chips and want to reach ${target} before you run out. On every turn you stake as many chips as you can, but never more than you need to reach ${target}. You win the stake with probability ${stacked(p)} and lose it otherwise.`,
        `What is the probability that you reach ${target} chips?`,
      ],
      format: "fraction",
      answer: fracText(answer),
      working: `Write P(k) for the chance from k chips, with P(0) = 0 and P(${target}) = 1. At or below ${target / 2} you stake everything, so P(k) = p·P(2k); above it you stake ${target} - k, so P(k) = p + (1 - p)·P(2k - ${target}). Solving the ${target - 1} equations together gives P(${start}) = ${fracText(answer)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * 17. A frog's paths with no three hops alike and a puddle to avoid.
 * ---------------------------------------------------------------------- */

/** Up-and-right paths to (w, h) with no `run` steps in a row the same way, avoiding `blocked`. */
export function countFrogPaths(
  w: number,
  h: number,
  run: number,
  blocked: { x: number; y: number } | null,
): number {
  // ways[x][y][dir][len]: arrived at (x, y) by a run of len steps in dir (0 right, 1 up).
  const ways = new Map<string, number>();
  const key = (x: number, y: number, dir: number, len: number) => `${x},${y},${dir},${len}`;
  const at = (x: number, y: number, dir: number, len: number) => ways.get(key(x, y, dir, len)) ?? 0;
  const bump = (x: number, y: number, dir: number, len: number, by: number) => {
    if (blocked && blocked.x === x && blocked.y === y) return;
    ways.set(key(x, y, dir, len), at(x, y, dir, len) + by);
  };
  if (w > 0) bump(1, 0, 0, 1, 1);
  if (h > 0) bump(0, 1, 1, 1, 1);
  for (let s = 1; s < w + h; s += 1) {
    for (let x = 0; x <= Math.min(w, s); x += 1) {
      const y = s - x;
      if (y > h) continue;
      for (let dir = 0; dir < 2; dir += 1) {
        for (let len = 1; len < run; len += 1) {
          const count = at(x, y, dir, len);
          if (count === 0) continue;
          if (x < w) {
            if (dir === 0 && len + 1 < run) bump(x + 1, y, 0, len + 1, count);
            if (dir === 1) bump(x + 1, y, 0, 1, count);
          }
          if (y < h) {
            if (dir === 1 && len + 1 < run) bump(x, y + 1, 1, len + 1, count);
            if (dir === 0) bump(x, y + 1, 1, 1, count);
          }
        }
      }
    }
  }
  let total = 0;
  for (let dir = 0; dir < 2; dir += 1) {
    for (let len = 1; len < run; len += 1) total += at(w, h, dir, len);
  }
  return total;
}

export function frogItem(rand: () => number): SigItem {
  return retry(() => {
    const w = randInt(rand, 5, 7);
    const h = randInt(rand, 5, 7);
    if (w === 7 && h === 7) return null;
    const puddle = { x: randInt(rand, 1, w - 1), y: randInt(rand, 1, h - 1) };
    const all = countFrogPaths(w, h, 3, null);
    const answer = countFrogPaths(w, h, 3, puddle);
    if (answer === all || answer < 10) return null;
    return {
      id: "frog",
      family: "frog",
      body: [
        `A frog hops from A(0, 0) to B(${w}, ${h}). Each hop is one unit to the right or one unit up, the frog never makes three hops in a row in the same direction, and it will not land on the puddle at P(${puddle.x}, ${puddle.y}).`,
        "How many different routes can the frog take?",
      ],
      format: "integer",
      answer: String(answer),
      working: `Count routes point by point, keeping the direction of the last hop and whether it was the second in a row that way. Without the puddle there are ${all} routes; ${all - answer} of them land on P(${puddle.x}, ${puddle.y}), which leaves ${answer}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * The paper.
 * ---------------------------------------------------------------------- */

export const SIG_QUANT_GENERATORS: ReadonlyArray<{
  family: string;
  make: (rand: () => number) => SigItem;
}> = [
  { family: "legs", make: legsItem },
  { family: "seating", make: seatingItem },
  { family: "survey", make: surveyItem },
  { family: "mobile", make: mobileItem },
  { family: "factories", make: factoriesItem },
  { family: "dice", make: diceItem },
  { family: "bakery", make: bakeryItem },
  { family: "cats", make: catsItem },
  { family: "river", make: riverItem },
  { family: "cookies", make: cookiesItem },
  { family: "greyhounds", make: greyhoundsItem },
  { family: "spinner", make: spinnerItem },
  { family: "bloom", make: bloomItem },
  { family: "skyscraper", make: skyscraperItem },
  { family: "ranks", make: ranksItem },
  { family: "bold", make: boldItem },
  { family: "frog", make: frogItem },
];

/** One quant sitting: seventeen questions, one from each family, in the paper's order. */
export function generateSigQuantPaper(rand: () => number): SigItem[] {
  return SIG_QUANT_GENERATORS.map(({ make }) => make(rand));
}
