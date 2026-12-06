/**
 * A second, independent route to every generated answer in the SIG-style
 * equity bank (src/lib/sig-equity-bank.ts).
 *
 * Each item is read the way a candidate reads it: the question text (its
 * paragraphs and list lines, stacked fractions written n/d) and the
 * instruction under the answer boxes, nothing else. The numbers are parsed
 * out of that text, the answer is worked out here in exact BigInt fractions by
 * a different route from the generator's (the expected regret for the value of
 * advice, parity for options, odds for Bayes, every ordered draw for the
 * wallet), rounded the way the instruction asks and marked with
 * sigAnswerCorrect. The bank's helpers and the item's working are never used.
 *
 * Every rounded answer must also sit clear of a rounding tie, and where a
 * candidate has to quote a recurring intermediate (a multiple, the value of a
 * reroll) before the last step, quoting it to one more decimal place than the
 * answer must reach the same answer.
 *
 * The hand-written judgement questions have nothing to compute, so for them
 * the test checks structure only.
 */


import { expect } from '@/test-utils/vitest-expect';
import {
  approvalItem,
  billsItem,
  dividendItem,
  impliedPriceItem,
  informationItem,
  JUDGEMENT_BANK,
  judgementItem,
  marginItem,
  rateDecisionItem,
  rerollItem,
  rightToBuyItem,
  spreadItem,
  synergyItem,
  treeItem,
  twoBranchTreeItem,
  twoTestsItem,
} from "../../assessments/sig-equity-bank";
import * as equityBank from "../../assessments/sig-equity-bank";
import {
  isSigItem,
  SIG_MAX_ANSWER_LENGTH,
  sigAnswerCorrect,
  sigInstruction,
  type SigItem,
} from "../../assessments/sig-items";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeds per generator: enough to meet every phrasing and question kind. */
const SEEDS = 300;

/* -------------------------------------------------------------------------
 * Exact arithmetic of our own, in BigInt, so no derivation leans on sig-maths.
 * ---------------------------------------------------------------------- */

/** A fraction in lowest terms with a positive denominator. */
interface Exact {
  n: bigint;
  d: bigint;
}

function gcdOf(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y > 0n) [x, y] = [y, x % y];
  return x;
}

function ex(n: bigint | number, d: bigint | number = 1): Exact {
  let top = BigInt(n);
  let bottom = BigInt(d);
  if (bottom === 0n) throw new Error("division by zero");
  if (bottom < 0n) {
    top = -top;
    bottom = -bottom;
  }
  const g = gcdOf(top, bottom);
  return { n: top / g, d: bottom / g };
}

const ZERO = ex(0);
const ONE = ex(1);
const HUNDRED = ex(100);

const plus = (a: Exact, b: Exact): Exact => ex(a.n * b.d + b.n * a.d, a.d * b.d);
const minus = (a: Exact, b: Exact): Exact => ex(a.n * b.d - b.n * a.d, a.d * b.d);
const times = (a: Exact, b: Exact): Exact => ex(a.n * b.n, a.d * b.d);
const over = (a: Exact, b: Exact): Exact => ex(a.n * b.d, a.d * b.n);
const sign = (a: Exact): number => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0);
const compare = (a: Exact, b: Exact): number => sign(minus(a, b));
const larger = (a: Exact, b: Exact): Exact => (compare(a, b) >= 0 ? a : b);
const smaller = (a: Exact, b: Exact): Exact => (compare(a, b) <= 0 ? a : b);
const magnitude = (a: Exact): Exact => (a.n < 0n ? ex(-a.n, a.d) : a);
const total = (values: readonly Exact[]): Exact => values.reduce(plus, ZERO);

/** "1,200", "40.80" or "12.5" as an exact value. */
function decimal(text: string): Exact {
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text.replace(/,/g, ""));
  if (!match) throw new Error(`"${text}" is not a number`);
  const digits = match[2] ?? "";
  return ex(BigInt(match[1] + digits), 10n ** BigInt(digits.length));
}

/**
 * A dollar amount as printed after its $ sign, exact. It must be stated to
 * the dollar or to the cent, thousands grouped, or the text is not precise
 * enough to work from.
 */
function dollars(text: string): Exact {
  if (!/^(?:0|[1-9]\d{0,2}(?:,\d{3})*)(?:\.\d{2})?$/.test(text)) {
    throw new Error(`"$${text}" is not stated to the dollar or the cent`);
  }
  return decimal(text);
}

/** A whole percentage as printed before its % sign, as a probability. */
const percent = (text: string): Exact => over(decimal(text), HUNDRED);

/** An exact value for a failure message. */
function shown(value: Exact): string {
  if (value.d === 1n) return value.n.toString();
  return `${value.n}/${value.d} (about ${(Number(value.n) / Number(value.d)).toFixed(6)})`;
}

/* -------------------------------------------------------------------------
 * The instruction under the answer boxes, and rounding to it.
 * ---------------------------------------------------------------------- */

type Rule = { kind: "whole" } | { kind: "places"; places: number };

const HALF_UP = String.raw`, rounding half up \(0 to 4 down, 5 to 9 up\)\.$`;

/** The answer format the instruction asks for; an instruction we do not know fails loudly. */
function ruleFor(instruction: string): Rule {
  if (instruction === "Give your answer as a whole number, without units.") {
    return { kind: "whole" };
  }
  if (new RegExp(`^Give your answer in dollars to the nearest cent${HALF_UP}`).test(instruction)) {
    return { kind: "places", places: 2 };
  }
  if (
    new RegExp(`^Give your answer as a percentage to the nearest whole percent${HALF_UP}`).test(
      instruction,
    )
  ) {
    return { kind: "places", places: 0 };
  }
  const decimals = new RegExp(String.raw`^Give your answer to (one|\d+) decimal places?` + HALF_UP);
  const match = decimals.exec(instruction);
  if (match) return { kind: "places", places: match[1] === "one" ? 1 : Number(match[1]) };
  throw new Error(`no known instruction reads "${instruction}"`);
}

/** The value rounded half up to `places` decimals, as the digits a candidate types. */
function roundText(value: Exact, places: number): string {
  const scale = 10n ** BigInt(places);
  const scaled = (value.n < 0n ? -value.n : value.n) * scale;
  const units = scaled / value.d + (2n * (scaled % value.d) >= value.d ? 1n : 0n);
  const digits = units.toString().padStart(places + 1, "0");
  const text = places === 0 ? digits : `${digits.slice(0, -places)}.${digits.slice(-places)}`;
  return value.n < 0n && units > 0n ? `-${text}` : text;
}

/** The value quoted to `places` decimals (half up), kept exact for a later step. */
function quoted(value: Exact, places: number): Exact {
  const text = roundText(value, places);
  return text.startsWith("-") ? minus(ZERO, decimal(text.slice(1))) : decimal(text);
}

/**
 * How far a value sits from a rounding tie at `places` decimals, in units of
 * the last place: a half at most, zero on the tie.
 */
function tieGap(value: Exact, places: number): Exact {
  const scaled = (value.n < 0n ? -value.n : value.n) * 10n ** BigInt(places);
  const twice = 2n * (scaled % value.d) - value.d;
  return ex(twice < 0n ? -twice : twice, 2n * value.d);
}

/**
 * Closer than this to a tie (in units of the last place), the answer turns on
 * precision the text never asks for: a hundredth of a cent on a money answer.
 */
const WHISKER = ex(1, 100);

/* -------------------------------------------------------------------------
 * Reading a question.
 * ---------------------------------------------------------------------- */

/**
 * The question as the candidate reads it: paragraphs and list lines in order,
 * stacked fractions written n/d.
 */
function questionText(item: SigItem): string {
  return item.body
    .map((block) => (typeof block === "string" ? block : block.list.join(" ")))
    .join(" ")
    .replace(/\{\{(-?\d+)\/(\d+)\}\}/g, "$1/$2")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * An anchored pattern over the whole question, in which `<$>` captures a
 * dollar amount such as $1,200 or $40.80.
 */
function template(source: string): RegExp {
  return new RegExp(`^${source.split("<$>").join(String.raw`\$(\d[\d,]*(?:\.\d+)?)`)}$`);
}

/** The groups of the template the text must match: text that matches no known template fails loudly. */
function read(pattern: RegExp, text: string, family: string): string[] {
  const match = pattern.exec(text);
  if (!match) throw new Error(`the text matches no known ${family} template`);
  return [...match].map((group) => group ?? "");
}

interface Outcome {
  value: Exact;
  chance: Exact;
}

/** `count` outcomes printed as "$v with probability p%", the value at group `first`. */
function outcomesAt(groups: string[], first: number, count: number): Outcome[] {
  return Array.from({ length: count }, (_, i) => ({
    value: dollars(groups[first + 2 * i]),
    chance: percent(groups[first + 2 * i + 1]),
  }));
}

/** The stated chances must cover every case exactly once. */
function mustCoverEverything(chances: readonly Exact[], what: string): void {
  if (chances.some((chance) => sign(chance) < 0 || compare(chance, ONE) > 0)) {
    throw new Error(`a chance of ${what} lies outside 0% to 100%`);
  }
  const sum = total(chances);
  if (compare(sum, ONE) !== 0) {
    throw new Error(`the chances of ${what} add up to ${shown(times(sum, HUNDRED))}%, not 100%`);
  }
}

const mean = (outcomes: readonly Outcome[]): Exact =>
  total(outcomes.map(({ value, chance }) => times(chance, value)));

/** "half", "a third", "a quarter" as likely. */
const AS_LIKELY: Record<string, Exact> = {
  half: ex(1, 2),
  "a third": ex(1, 3),
  "a quarter": ex(1, 4),
};

/** What a candidate can work out from the question text alone. */
interface Reading {
  /** The exact value to type, before the instruction's rounding. */
  value: Exact;
  /** The phrasings and question kinds the text used, so the test can show it met them all. */
  tags: string[];
  /**
   * Other sound working routes (a recurring intermediate quoted to one more
   * decimal place than the answer): each must reach the same answer.
   */
  routes?: { label: string; value: Exact }[];
}

interface Family {
  name: string;
  generate: (rand: () => number) => SigItem;
  /** How the answer is reached here, in a line. */
  route: string;
  derive: (text: string) => Reading;
  /** Every tag the seeds must meet. */
  tags: string[];
}

/* -------------------------------------------------------------------------
 * The value of information, and the right to buy.
 * ---------------------------------------------------------------------- */

const INFORMATION = template(
  String.raw`(.+?) will sell you (.+?) for <$>\. You believe it is worth <$> with probability (\d+)%, <$> with probability (\d+)% and <$> with probability (\d+)%\. Before you decide, you can pay (.+?) to tell you exactly what it is worth\. What is the most you should pay for that advice, in dollars\?`,
);

function deriveInformation(text: string): Reading {
  const g = read(INFORMATION, text, "information");
  const price = dollars(g[3]);
  const outcomes = outcomesAt(g, 4, 3);
  mustCoverEverything(
    outcomes.map((o) => o.chance),
    "the values",
  );
  // Without advice you buy when it is worth more than the price on average,
  // and walk away otherwise. Perfect advice is worth that choice's expected
  // regret: what it loses, on average, in the cases where it proves wrong.
  const buy = compare(mean(outcomes), price) > 0;
  const regret = total(
    outcomes.map(({ value, chance }) =>
      times(chance, larger(buy ? minus(price, value) : minus(value, price), ZERO)),
    ),
  );
  return { value: regret, tags: [buy ? "would buy without advice" : "would pass without advice"] };
}

const RIGHT_TO_BUY = template(
  String.raw`You own (.+?) whose value depends on what (.+?) finds: <$> with probability (\d+)%, <$> with probability (\d+)%, <$> with probability (\d+)%, and nothing otherwise\. What is the fair price, right now, for a contract that gives its holder the right, but not the obligation, to buy it from you for <$> once the findings are known, in dollars\?`,
);

function deriveRightToBuy(text: string): Reading {
  const g = read(RIGHT_TO_BUY, text, "right to buy");
  const listed = outcomesAt(g, 3, 3);
  const otherwise = minus(ONE, total(listed.map((o) => o.chance)));
  const outcomes = [...listed, { value: ZERO, chance: otherwise }];
  mustCoverEverything(
    outcomes.map((o) => o.chance),
    "the findings",
  );
  const strike = dollars(g[9]);
  // Parity in expectation: max(V - K, 0) = V - K + max(K - V, 0), so the
  // right to buy is the mean value less the strike, plus the right to sell.
  const put = total(
    outcomes.map(({ value, chance }) => times(chance, larger(minus(strike, value), ZERO))),
  );
  return { value: plus(minus(mean(outcomes), strike), put), tags: ["right to buy"] };
}

/* -------------------------------------------------------------------------
 * Implied probabilities: the drug approval and the rate decision.
 * ---------------------------------------------------------------------- */

const APPROVAL = template(
  String.raw`A biotech trades at <$> ahead of a regulator's decision on its only drug\. If the drug is approved with a broad label, you expect the stock to trade at <$>; if it is approved with a narrow label, at <$>; and if it is rejected, at <$>\. You believe a narrow label is (half|a third|a quarter) as likely as a broad one, and there are no other outcomes\. What probability of (approval, with either label,|a broad label) does the share price imply\?`,
);

function deriveApproval(text: string): Reading {
  const g = read(APPROVAL, text, "approval");
  const [price, broad, narrow, rejected] = [1, 2, 3, 4].map((i) => dollars(g[i]));
  const k = AS_LIKELY[g[5]];
  // Once approved, the label is broad or narrow in the ratio 1 : k, so an
  // approved stock is worth the weighted average of the two; the price then
  // splits between approval and rejection alone.
  const approved = over(plus(broad, times(k, narrow)), plus(ONE, k));
  const approval = over(minus(price, rejected), minus(approved, rejected));
  const broadChance = over(approval, plus(ONE, k));
  if (sign(broadChance) <= 0 || compare(approval, ONE) > 0) {
    throw new Error(`the price implies an approval chance of ${shown(approval)}`);
  }
  const either = g[6].startsWith("approval");
  return {
    value: times(either ? approval : broadChance, HUNDRED),
    tags: [g[5], either ? "either label" : "broad label"],
  };
}

const RATE_DECISION = template(
  String.raw`A central bank's policy rate is (\d+\.\d{2})%\. At next week's meeting it will either hold, (raise|cut) by 25 basis points or (raise|cut) by 50 basis points\. Futures imply an expected policy rate after the meeting of (\d+\.\d{2})%, and analysts agree a 50 basis point move is (half|a third|a quarter) as likely as a 25 basis point one\. What probability (?:of a (hold)|that the bank (raises|cuts) at all|of a 50 basis point (rise|cut)) does the market imply\?`,
);

function deriveRateDecision(text: string): Reading {
  const g = read(RATE_DECISION, text, "rate decision");
  const verb = g[2];
  const up = verb === "raise";
  if (g[3] !== verb) throw new Error(`the options mix "${verb}" and "${g[3]}"`);
  if (g[7] && g[7] !== (up ? "raises" : "cuts")) throw new Error(`asks about "${g[7]}"`);
  if (g[8] && g[8] !== (up ? "rise" : "cut")) throw new Error(`asks about a 50 point "${g[8]}"`);
  // The futures move in basis points (a hundred to the percentage point), signed.
  const move = times(minus(decimal(g[4]), decimal(g[1])), HUNDRED);
  if (sign(move) !== (up ? 1 : -1)) throw new Error(`futures price a move the other way`);
  const k = AS_LIKELY[g[5]];
  // The expected move is 25 small + 50 big, with big = k small.
  const small = over(magnitude(move), plus(ex(25), times(ex(50), k)));
  const big = times(k, small);
  const hold = minus(ONE, plus(small, big));
  if (sign(hold) < 0) throw new Error(`the futures move is larger than a certain move`);
  const asked = g[6] ? hold : g[7] ? plus(small, big) : big;
  const kind = g[6] ? "hold" : g[7] ? "moves at all" : "50 basis points";
  return { value: times(asked, HUNDRED), tags: [verb, kind, g[5]] };
}

/* -------------------------------------------------------------------------
 * Fair values: the dividends, the two event trees and the implied price.
 * ---------------------------------------------------------------------- */

const DIVIDEND = template(
  String.raw`ABC pays a quarterly dividend of <$> a share, and a takeover that would end the dividend may be coming\. You think there is a (\d+)% chance the takeover completes before the next record date\. If it has not completed by then, there is a (\d+)% chance it completes before the record date after that\. If ABC is still independent at that second record date, there is a (\d+)% chance the board halves the dividend\. Ignoring the time value of money, what is the fair value today of ABC's next two dividends\?`,
);

function deriveDividend(text: string): Reading {
  const g = read(DIVIDEND, text, "dividend");
  const dividend = dollars(g[1]);
  const [early, late, halve] = [2, 3, 4].map((i) => percent(g[i]));
  const survives = times(minus(ONE, early), minus(ONE, late));
  // Every way the two record dates can go, with what a holder collects.
  const paths: Outcome[] = [
    { chance: early, value: ZERO },
    { chance: times(minus(ONE, early), late), value: dividend },
    { chance: times(survives, minus(ONE, halve)), value: times(dividend, ex(2)) },
    { chance: times(survives, halve), value: times(dividend, ex(3, 2)) },
  ];
  mustCoverEverything(
    paths.map((p) => p.chance),
    "the paths",
  );
  return { value: mean(paths), tags: ["two dividends"] };
}

interface Branch {
  chance: Exact;
  high: Exact;
  highChance: Exact;
  low: Exact;
}

/** A tree's value leaf by leaf: each leaf's chance is the product of the chances on its path. */
function leaves(branches: readonly Branch[]): Exact {
  mustCoverEverything(
    branches.map((b) => b.chance),
    "the branches",
  );
  const paths = branches.flatMap((b): Outcome[] => [
    { chance: times(b.chance, b.highChance), value: b.high },
    { chance: times(b.chance, minus(ONE, b.highChance)), value: b.low },
  ]);
  mustCoverEverything(
    paths.map((p) => p.chance),
    "the leaves",
  );
  return mean(paths);
}

const TREE_TWO = template(
  String.raw`DEF Co\. is waiting on a binary regulatory decision\. (\d+)% of the time it is favourable, and then the stock goes to <$> (\d+)% of the time and <$> otherwise\. If it is unfavourable, the stock goes to <$> (\d+)% of the time and <$> otherwise\. What is the fair value of the stock\?`,
);

function deriveTwoBranchTree(text: string): Reading {
  const g = read(TREE_TWO, text, "two-branch tree");
  const favourable = percent(g[1]);
  const value = leaves([
    { chance: favourable, high: dollars(g[2]), highChance: percent(g[3]), low: dollars(g[4]) },
    {
      chance: minus(ONE, favourable),
      high: dollars(g[5]),
      highChance: percent(g[6]),
      low: dollars(g[7]),
    },
  ]);
  return { value, tags: ["four leaves"] };
}

const TREE = template(
  String.raw`XYZ Co\. has an important court ruling due\. You estimate a (\d+)% chance it wins outright, after which the stock goes to <$> (\d+)% of the time and <$> otherwise; a (\d+)% chance it wins in part, after which the stock goes to <$> (\d+)% of the time and <$> otherwise; and a (\d+)% chance it loses, after which the stock goes to <$> (\d+)% of the time and <$> otherwise\. What is the fair value of the stock\?`,
);

function deriveTree(text: string): Reading {
  const g = read(TREE, text, "three-branch tree");
  const value = leaves(
    [1, 5, 9].map((at) => ({
      chance: percent(g[at]),
      high: dollars(g[at + 1]),
      highChance: percent(g[at + 2]),
      low: dollars(g[at + 3]),
    })),
  );
  return { value, tags: ["six leaves"] };
}

const IMPLIED_PRICE = template(
  String.raw`Stock XYZ trades at <$> ahead of a trial verdict tomorrow, and you believe it is fairly priced\. You see a (\d+)% chance of a clean win, after which it trades at <$>, and a (\d+)% chance of a settlement, after which it trades at <$>\. Otherwise XYZ loses\. Where would you expect XYZ to trade if it loses\?`,
);

function deriveImpliedPrice(text: string): Reading {
  const g = read(IMPLIED_PRICE, text, "implied price");
  const price = dollars(g[1]);
  const win = percent(g[2]);
  const settle = percent(g[4]);
  const lose = minus(ONE, plus(win, settle));
  if (sign(lose) <= 0) throw new Error("the win and the settlement leave no chance of a loss");
  // Fairly priced: whatever of the price the win and the settlement do not
  // account for comes from the loss, per unit of its chance.
  const explained = plus(times(win, dollars(g[3])), times(settle, dollars(g[5])));
  const loss = over(minus(price, explained), lose);
  if (sign(loss) <= 0) throw new Error(`a loss would leave the stock at ${shown(loss)}`);
  return { value: loss, tags: ["loss price"] };
}

/* -------------------------------------------------------------------------
 * The dice game and the wallet.
 * ---------------------------------------------------------------------- */

const REROLL = template(
  String.raw`You roll two fair six-sided dice and will be paid the (sum|larger|product) of the two dice, in dollars\. After seeing the roll you may (?:reroll both dice once|pay <$> to reroll both dice once), in which case you are paid on the second roll instead\. Playing to maximise your expected payout(?: less any fee you pay)?, what is the game worth\?`,
);

const PAYOUTS: Record<string, (a: number, b: number) => number> = {
  sum: (a, b) => a + b,
  larger: (a, b) => Math.max(a, b),
  product: (a, b) => a * b,
};

const FACES = [1, 2, 3, 4, 5, 6];
const ROLLS = FACES.flatMap((a) => FACES.map((b) => [a, b] as const));

function deriveReroll(text: string): Reading {
  const g = read(REROLL, text, "reroll");
  const pay = PAYOUTS[g[1]];
  const fee = g[2] ? dollars(g[2]) : ZERO;
  // A reroll is a fresh roll of both dice, paid in full, less the fee,
  // whatever the first roll showed.
  const fresh = ex(
    ROLLS.reduce((sum, [a, b]) => sum + pay(a, b), 0),
    ROLLS.length,
  );
  const reroll = minus(fresh, fee);
  // On each of the 36 first rolls, keep it or reroll, whichever is worth more.
  const game = (rerollWorth: Exact) =>
    over(total(ROLLS.map(([a, b]) => larger(ex(pay(a, b)), rerollWorth))), ex(ROLLS.length));
  return {
    value: game(reroll),
    tags: [g[1], g[2] ? "paid reroll" : "free reroll"],
    routes: [
      { label: "valuing the reroll to a tenth of a cent first", value: game(quoted(reroll, 3)) },
    ],
  };
}

const BILLS = template(
  String.raw`I have (.+?)\. I pull (two|three|four) of them out at random, without replacement\. (?:What is the expected value of the (largest) bill I pull out\?|You are told that at least one of them is a <$> bill\. What is the expected sum of the (two|three|four) bills\?)`,
);

const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4 };

/** The bills in "one $5 bill, two $10 bills and one $50 bill". */
function walletOf(text: string): number[] {
  const bills: number[] = [];
  for (const part of text.split(/, | and /)) {
    const match = /^(one|two|three|four|\d+) \$(\d+) (bills?)$/.exec(part);
    if (!match) throw new Error(`the wallet part "${part}" matches no known phrasing`);
    const count = COUNT_WORDS[match[1]] ?? Number(match[1]);
    if ((count === 1) !== (match[3] === "bill")) throw new Error(`"${part}" does not agree`);
    for (let i = 0; i < count; i += 1) bills.push(Number(match[2]));
  }
  return bills;
}

/** Every order in which `k` of `n` bills can come out one at a time, each equally likely. */
function orders(n: number, k: number): number[][] {
  if (k === 0) return [[]];
  const positions = Array.from({ length: n }, (_, i) => i);
  return orders(n, k - 1).flatMap((order) =>
    positions.filter((i) => !order.includes(i)).map((i) => [...order, i]),
  );
}

function deriveBills(text: string): Reading {
  const g = read(BILLS, text, "bills");
  const bills = walletOf(g[1]);
  const k = COUNT_WORDS[g[2]];
  if (k > bills.length) throw new Error(`cannot pull ${k} of ${bills.length} bills`);
  const draws = orders(bills.length, k).map((order) => order.map((i) => bills[i]));
  if (g[3]) {
    const sum = draws.reduce((acc, draw) => acc + Math.max(...draw), 0);
    return { value: ex(sum, draws.length), tags: ["largest bill", `pull ${g[2]}`] };
  }
  if (g[5] !== g[2]) throw new Error(`pulls ${g[2]} bills but asks about ${g[5]}`);
  const seen = Number(g[4].replace(/,/g, ""));
  const fits = draws.filter((draw) => draw.includes(seen));
  if (fits.length === 0) throw new Error(`no draw holds a $${seen} bill`);
  const sum = fits.reduce((acc, draw) => acc + draw.reduce((s, bill) => s + bill, 0), 0);
  return { value: ex(sum, fits.length), tags: ["sum given one bill", `pull ${g[2]}`] };
}

/* -------------------------------------------------------------------------
 * The option contracts.
 * ---------------------------------------------------------------------- */

const SPREAD = template(
  String.raw`ABC's earnings come out tomorrow\. You think the stock goes to <$> with probability (\d+)%, to <$> with probability (\d+)% and to <$> with probability (\d+)%\. What is the fair value of (?:a contract that pays the amount by which the share price exceeds <$>, but never more than <$>|a contract that gives its holder the right, but not the obligation, to sell the stock for <$>), settled once the stock has moved\?`,
);

function deriveSpread(text: string): Reading {
  const g = read(SPREAD, text, "spread");
  const outcomes = outcomesAt(g, 1, 3);
  mustCoverEverything(
    outcomes.map((o) => o.chance),
    "the moves",
  );
  if (g[7]) {
    const floor = dollars(g[7]);
    const cap = dollars(g[8]);
    // The excess over the floor in each scenario, clamped to the cap.
    const value = total(
      outcomes.map(({ value: price, chance }) =>
        times(chance, smaller(larger(minus(price, floor), ZERO), cap)),
      ),
    );
    return { value, tags: ["capped excess"] };
  }
  const strike = dollars(g[9]);
  // Parity in expectation: max(K - S, 0) = K - S + max(S - K, 0).
  const call = total(
    outcomes.map(({ value: price, chance }) => times(chance, larger(minus(price, strike), ZERO))),
  );
  return { value: plus(minus(strike, mean(outcomes)), call), tags: ["put"] };
}

/* -------------------------------------------------------------------------
 * Corporate finance: the synergy multiple and the incremental margin.
 * ---------------------------------------------------------------------- */

const SYNERGY = template(
  String.raw`ABC agrees to buy XYZ for \$(\d+(?:\.\d)?)bn in cash for its shares and will also take on XYZ's \$(\d+(?:\.\d)?)bn of net debt\. XYZ earned \$(\d[\d,]*)m of EBITDA last year, and ABC expects \$(\d[\d,]*)m of annual cost savings once the two are combined\. By how many turns of EBITDA is the synergy-adjusted EV/EBITDA purchase multiple lower than the headline multiple\?`,
);

function deriveSynergy(text: string): Reading {
  const g = read(SYNERGY, text, "synergy");
  // Enterprise value in $m: the equity bought plus the net debt taken on.
  const ev = times(plus(decimal(g[1]), decimal(g[2])), ex(1000));
  const ebitda = dollars(g[3]);
  const savings = dollars(g[4]);
  const combined = plus(ebitda, savings);
  // EV/E - EV/(E + S) = EV x S / (E x (E + S)): the gap in one step.
  const gap = over(times(ev, savings), times(ebitda, combined));
  const twoPlaces = minus(quoted(over(ev, ebitda), 2), quoted(over(ev, combined), 2));
  return {
    value: gap,
    tags: ["synergy gap"],
    routes: [{ label: "working each multiple to two decimals and subtracting", value: twoPlaces }],
  };
}

const MARGIN = template(
  String.raw`DEF Co\. reported revenue of <$> million and EBITDA of <$> million for (\d{4}), which included a one-off gain of <$> million from selling a warehouse\. For (\d{4}) management guides to revenue of <$> million and EBITDA of <$> million, with no one-off items\. What incremental EBITDA margin on the additional revenue does the guidance imply, measured against underlying (\d{4}) EBITDA\?`,
);

function deriveMargin(text: string): Reading {
  const g = read(MARGIN, text, "margin");
  const year = Number(g[3]);
  if (Number(g[5]) !== year + 1 || Number(g[8]) !== year) {
    throw new Error(`the years ${g[3]}, ${g[5]} and ${g[8]} do not line up`);
  }
  // The gain from the warehouse will not recur, so the base leaves it out.
  const underlying = minus(dollars(g[2]), dollars(g[4]));
  const extraRevenue = minus(dollars(g[6]), dollars(g[1]));
  if (sign(extraRevenue) <= 0) throw new Error("the guidance adds no revenue");
  const extraEbitda = minus(dollars(g[7]), underlying);
  return { value: times(over(extraEbitda, extraRevenue), HUNDRED), tags: ["one-off stripped"] };
}

/* -------------------------------------------------------------------------
 * Two checks on one item.
 * ---------------------------------------------------------------------- */

const TWO_TESTS = template(
  String.raw`(.+?)\. (\d+)% of the (.+?) are (.+?)\. Each check flags (.+?) with probability (\d+)% and wrongly flags (.+?) with probability (\d+)%, and two checks on the same item are independent\. (?:A|An) (.+?) is flagged (by both checks|by the first check and cleared by the second)\. What is the probability that it (.+?)\?`,
);

/** The rare class each screen counts, and how the question asks after one member of it. */
const ONE_OF: Record<string, string> = {
  frauds: "is a fraud",
  defective: "is defective",
  illicit: "is illicit",
};

function deriveTwoTests(text: string): Reading {
  const g = read(TWO_TESTS, text, "two tests");
  const kind = g[4];
  if (!ONE_OF[kind]) throw new Error(`no known screen counts items that are ${kind}`);
  if (ONE_OF[kind] !== g[11]) throw new Error(`asks whether it ${g[11]}, not one of the ${kind}`);
  const prior = percent(g[2]);
  const hit = percent(g[6]);
  const falseAlarm = percent(g[8]);
  // Bayes in odds form: the prior odds times one likelihood ratio per check.
  const flagged = over(hit, falseAlarm);
  const cleared = over(minus(ONE, hit), minus(ONE, falseAlarm));
  const twice = g[10] === "by both checks";
  const odds = times(times(over(prior, minus(ONE, prior)), flagged), twice ? flagged : cleared);
  return {
    value: times(over(odds, plus(ONE, odds)), HUNDRED),
    tags: [kind, twice ? "flagged twice" : "flagged then cleared"],
  };
}

/* -------------------------------------------------------------------------
 * The generated families.
 * ---------------------------------------------------------------------- */

const FAMILIES: Family[] = [
  {
    name: "informationItem",
    generate: informationItem,
    route: "the advice is worth the expected regret of the choice made without it",
    derive: deriveInformation,
    tags: ["would buy without advice"],
  },
  {
    name: "rightToBuyItem",
    generate: rightToBuyItem,
    route: "the mean value less the strike plus the right to sell (parity)",
    derive: deriveRightToBuy,
    tags: ["right to buy"],
  },
  {
    name: "approvalItem",
    generate: approvalItem,
    route: "approval against the label-weighted approved price, then split by the ratio",
    derive: deriveApproval,
    tags: ["half", "a third", "a quarter", "either label", "broad label"],
  },
  {
    name: "dividendItem",
    generate: dividendItem,
    route: "every path through the two record dates, weighted by its chance",
    derive: deriveDividend,
    tags: ["two dividends"],
  },
  {
    name: "twoBranchTreeItem",
    generate: twoBranchTreeItem,
    route: "the four leaves, each weighted by the product of the chances on its path",
    derive: deriveTwoBranchTree,
    tags: ["four leaves"],
  },
  {
    name: "treeItem",
    generate: treeItem,
    route: "the six leaves, each weighted by the product of the chances on its path",
    derive: deriveTree,
    tags: ["six leaves"],
  },
  {
    name: "rerollItem",
    generate: rerollItem,
    route: "keep or reroll on each of the 36 first rolls against a fresh roll less the fee",
    derive: deriveReroll,
    tags: ["sum", "larger", "product", "free reroll", "paid reroll"],
  },
  {
    name: "billsItem",
    generate: billsItem,
    route: "every ordered draw of the bills, one at a time",
    derive: deriveBills,
    tags: ["largest bill", "sum given one bill", "pull two", "pull three", "pull four"],
  },
  {
    name: "impliedPriceItem",
    generate: impliedPriceItem,
    route: "the price the win and the settlement leave unexplained, per unit of loss chance",
    derive: deriveImpliedPrice,
    tags: ["loss price"],
  },
  {
    name: "spreadItem",
    generate: spreadItem,
    route: "the clamped excess in each scenario, or the put through parity with a call",
    derive: deriveSpread,
    tags: ["capped excess", "put"],
  },
  {
    name: "synergyItem",
    generate: synergyItem,
    route: "the gap in one step, EV times savings over EBITDA times combined EBITDA",
    derive: deriveSynergy,
    tags: ["synergy gap"],
  },
  {
    name: "marginItem",
    generate: marginItem,
    route: "extra EBITDA over the base without the one-off, per dollar of extra revenue",
    derive: deriveMargin,
    tags: ["one-off stripped"],
  },
  {
    name: "rateDecisionItem",
    generate: rateDecisionItem,
    route: "the futures move split between 25 and 50 basis points in the stated ratio",
    derive: deriveRateDecision,
    tags: [
      "raise",
      "cut",
      "hold",
      "moves at all",
      "50 basis points",
      "half",
      "a third",
      "a quarter",
    ],
  },
  {
    name: "twoTestsItem",
    generate: twoTestsItem,
    route: "Bayes in odds form, one likelihood ratio per check",
    derive: deriveTwoTests,
    tags: ["frauds", "defective", "illicit", "flagged twice", "flagged then cleared"],
  },
];

/** Re-derives every seed's answer and gathers each disagreement with the seed and the full text. */
function checkFamily(family: Family): void {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    const item = family.generate(seeded(seed));
    const text = questionText(item);
    const instruction = sigInstruction(item);
    const where = `${family.name} seed ${seed}\n  question: ${text}\n  instruction: ${instruction}\n  bank answer: ${item.answer}`;
    try {
      if (item.figure) {
        throw new Error("the item has a figure, which this derivation does not read");
      }
      const rule = ruleFor(instruction);
      const reading = family.derive(text);
      for (const tag of reading.tags) seen.add(tag);
      if (rule.kind === "whole") {
        if (reading.value.d !== 1n) {
          throw new Error(`a whole number is asked for, but the answer is ${shown(reading.value)}`);
        }
        const derived = reading.value.n.toString();
        if (!sigAnswerCorrect(item, derived)) problems.push(`${where}\n  derived: ${derived}`);
        continue;
      }
      const derived = roundText(reading.value, rule.places);
      if (!sigAnswerCorrect(item, derived)) {
        problems.push(`${where}\n  derived: ${derived}, from ${shown(reading.value)}`);
      }
      const gap = tieGap(reading.value, rule.places);
      if (compare(gap, WHISKER) < 0) {
        problems.push(
          `${where}\n  ${shown(reading.value)} is ${shown(gap)} of a unit from a rounding tie`,
        );
      }
      for (const route of reading.routes ?? []) {
        const other = roundText(route.value, rule.places);
        if (other !== derived) {
          problems.push(
            `${where}\n  derived: ${derived}, from ${shown(reading.value)}; but ${route.label} gives ${other}, from ${shown(route.value)}`,
          );
        }
      }
    } catch (error) {
      problems.push(`${where}\n  ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  // The first dozen are plenty to diagnose; the count says how many more.
  expect(problems.slice(0, 12), `${problems.length} of ${SEEDS} seeds disagree`).toEqual([]);
  expect(
    family.tags.filter((tag) => !seen.has(tag)),
    "phrasings or question kinds never met",
  ).toEqual([]);
}

describe("SIG equity bank: every answer re-derived from the question as shown", () => {
  for (const family of FAMILIES) {
    it(`${family.name}: ${family.route}`, () => checkFamily(family));
  }

  it("has a derivation for every generator the bank exports", () => {
    const generators = Object.entries(equityBank)
      .filter(([name, value]) => typeof value === "function" && /Item$/.test(name))
      .map(([name]) => name)
      .filter((name) => name !== "judgementItem");
    expect(FAMILIES.map((family) => family.name).sort()).toEqual(generators.sort());
  });
});

/* -------------------------------------------------------------------------
 * The judgement questions: structure only.
 * ---------------------------------------------------------------------- */

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
const ROMAN_OPTION = /^((?:III|II|IV|I|V)(?:(?:, | and )(?:III|II|IV|I|V))*)(?: only)?$/;

/** Text compared without case, spacing or closing punctuation. */
const normalise = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.?!:;,]+$/, "");

describe("SIG equity bank: judgement questions", () => {
  const items = JUDGEMENT_BANK.map(judgementItem);

  it("gives every question its own id", () => {
    const ids = JUDGEMENT_BANK.map((entry) => entry.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
  });

  it("keys each answer to one of its options, with no option twice and none too long", () => {
    const problems: string[] = [];
    for (const entry of JUDGEMENT_BANK) {
      if (entry.options.length < 2) problems.push(`${entry.id}: fewer than two options`);
      if (!entry.options.includes(entry.answer)) problems.push(`${entry.id}: answer not an option`);
      if (new Set(entry.options.map(normalise)).size !== entry.options.length) {
        problems.push(`${entry.id}: an option appears twice`);
      }
      for (const text of [...entry.options, entry.answer]) {
        if (text.length > SIG_MAX_ANSWER_LENGTH) {
          problems.push(`${entry.id}: "${text}" is ${text.length} characters`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("marks the keyed option right and every other option wrong", () => {
    for (const item of items) {
      expect(isSigItem(item), item.id).toBe(true);
      expect(item.format, item.id).toBe("choice");
      for (const option of item.options ?? []) {
        expect(sigAnswerCorrect(item, option), `${item.id}: ${option}`).toBe(
          option === item.answer,
        );
      }
    }
  });

  it("never offers an option that repeats the question", () => {
    const problems: string[] = [];
    for (const entry of JUDGEMENT_BANK) {
      const blocks = entry.body.flatMap((block) =>
        typeof block === "string" ? [block] : block.list,
      );
      const sentences = blocks.flatMap((block) => block.split(/(?<=[.?!:])\s+/));
      const question = new Set([blocks.join(" "), ...blocks, ...sentences].map(normalise));
      for (const option of entry.options) {
        if (question.has(normalise(option))) problems.push(`${entry.id}: "${option}"`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("cites only list conditions the question numbers", () => {
    const problems: string[] = [];
    for (const entry of JUDGEMENT_BANK) {
      const listed = entry.body.reduce(
        (count, block) => count + (typeof block === "string" ? 0 : block.list.length),
        0,
      );
      for (const option of entry.options) {
        const cited = ROMAN_OPTION.exec(option);
        if (!cited) continue;
        for (const numeral of cited[1].split(/, | and /)) {
          if (ROMAN[numeral] > listed) problems.push(`${entry.id}: "${option}" cites ${numeral}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
