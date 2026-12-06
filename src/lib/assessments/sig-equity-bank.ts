// From the website (simplytk-mentor-hub src/lib/sig-equity-bank.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * The question families of the SIG-style equity papers (src/lib/sig-style.ts):
 * the Equity Research paper, twenty-four questions in the order candidates
 * report (probability and fair value first, then corporate finance and
 * market judgement), and the Equity/Macro paper's finance-flavoured
 * sections. Each generated family is a harder relative of a reported
 * question, computed exactly; the judgement questions are written here, in
 * our own words, each with the reasoning the review shows.
 *
 * Harder than the reported questions how, in one line each:
 *  - information: the value of learning the price first, not the option alone.
 *  - approval: three outcomes tied by a ratio, not two.
 *  - dividend: two dividends, two deal dates and a possible cut.
 *  - tree: three branches deep, not two.
 *  - reroll: a game with a choice in it, played optimally.
 *  - bills: the largest bill, or a sum given what was seen.
 *  - implied price: three scenarios, not two.
 *  - spread: a call spread or a put over three scenarios.
 *  - synergy: net debt in the price and one decimal place.
 *  - margin: a one-off to strip out first.
 *  - judgement: second-order effects (cash against earnings, supply and
 *    demand around events, beta-adjusted reactions).
 *
 * Pure: shared by the drill, the server and the tests.
 */

import { allRolls, decimalText } from "./sig-quant-bank";
import type { SigBlock, SigItem } from "./sig-items";
import {
  add,
  cmp,
  div,
  fracText,
  mul,
  nearRoundingTie,
  ONE,
  pickOne,
  q,
  randInt,
  retry,
  roundHalfUp,
  shuffle,
  sub,
  sum,
  toNumber,
  ZERO,
  type Q,
} from "./sig-maths";

function dollars(value: Q): string {
  return `$${roundHalfUp(value, 2)}`;
}

function thousands(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}

/* -------------------------------------------------------------------------
 * The value of information: buy now, or pay to learn the value first.
 * ---------------------------------------------------------------------- */

const ASSETS = [
  { thing: "a plot of land", seller: "Its owner", expert: "a surveyor" },
  { thing: "a painting", seller: "A dealer", expert: "an art historian" },
  { thing: "a vintage car", seller: "A collector", expert: "a restorer" },
  { thing: "a small vineyard", seller: "Its owner", expert: "an agronomist" },
] as const;

export function informationItem(rand: () => number): SigItem {
  return retry(() => {
    const asset = pickOne(ASSETS, rand);
    const probabilities = pickOne(
      [
        [60, 30, 10],
        [50, 30, 20],
        [70, 20, 10],
        [40, 45, 15],
        [55, 25, 20],
        [65, 25, 10],
      ],
      rand,
    );
    const values = [randInt(rand, 60, 120), randInt(rand, 25, 55), randInt(rand, 0, 15)].map(
      (v) => v * 10_000,
    );
    const price = randInt(rand, 30, 60) * 10_000;
    const p = probabilities.map((x) => q(x, 100));
    const expected = sum(values.map((v, i) => mul(p[i], q(v))));
    const withoutInfo = cmp(expected, q(price)) > 0 ? sub(expected, q(price)) : ZERO;
    const withInfo = sum(values.map((v, i) => mul(p[i], q(Math.max(0, v - price)))));
    const answer = sub(withInfo, withoutInfo);
    if (answer.d !== 1 || answer.n <= 0) return null;
    if (cmp(expected, q(price)) <= 0) return null;
    const lines = values.map((v, i) => `${thousands(v)} with probability ${probabilities[i]}%`);
    return {
      id: "information",
      family: "information",
      body: [
        `${asset.seller} will sell you ${asset.thing} for ${thousands(price)}. You believe it is worth ${lines[0]}, ${lines[1]} and ${lines[2]}.`,
        `Before you decide, you can pay ${asset.expert} to tell you exactly what it is worth. What is the most you should pay for that advice, in dollars?`,
      ],
      format: "integer",
      answer: String(answer.n),
      working: `Without advice you would buy, since it is worth ${thousands(toNumber(expected))} on average against a price of ${thousands(price)}: a gain of ${thousands(toNumber(withoutInfo))}. With advice you buy only when it is worth more than the price, which gains ${thousands(toNumber(withInfo))} on average. The advice is worth the difference, ${thousands(answer.n)}.`,
    };
  });
}

/** The right, but not the obligation, to buy at a strike once the value is known (the reported form, four outcomes here). */
export function rightToBuyItem(rand: () => number): SigItem {
  return retry(() => {
    const asset = pickOne(ASSETS, rand);
    const probabilities = pickOne(
      [
        [10, 30, 40, 20],
        [15, 25, 35, 25],
        [5, 35, 40, 20],
        [20, 20, 40, 20],
        [10, 25, 45, 20],
      ],
      rand,
    );
    const values = [
      randInt(rand, 40, 90) * 10_000,
      randInt(rand, 15, 30) * 10_000,
      randInt(rand, 3, 12) * 10_000,
      0,
    ];
    const strike = randInt(rand, 8, 20) * 10_000;
    const value = sum(
      values.map((v, i) => mul(q(probabilities[i], 100), q(Math.max(0, v - strike)))),
    );
    if (value.d !== 1 || value.n <= 0) return null;
    if (values[1] <= strike || values[2] >= strike) return null;
    return {
      id: "right-to-buy",
      family: "right-to-buy",
      body: [
        `You own ${asset.thing} whose value depends on what ${asset.expert} finds: ${thousands(values[0])} with probability ${probabilities[0]}%, ${thousands(values[1])} with probability ${probabilities[1]}%, ${thousands(values[2])} with probability ${probabilities[2]}%, and nothing otherwise.`,
        `What is the fair price, right now, for a contract that gives its holder the right, but not the obligation, to buy it from you for ${thousands(strike)} once the findings are known, in dollars?`,
      ],
      format: "integer",
      answer: String(value.n),
      working: `The holder buys only when the value is above ${thousands(strike)}: ${values
        .map((v, i) => (v > strike ? `${probabilities[i]}% × ${thousands(v - strike)}` : null))
        .filter(Boolean)
        .join(" + ")} = ${thousands(value.n)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Implied probability with three outcomes.
 * ---------------------------------------------------------------------- */

export function approvalItem(rand: () => number): SigItem {
  return retry(() => {
    const ratio = pickOne([2, 3, 4], rand);
    const full = ratio * randInt(rand, Math.ceil(15 / ratio), Math.floor(60 / ratio));
    const partial = full / ratio;
    const reject = 100 - full - partial;
    if (reject < 10) return null;
    const up = randInt(rand, 36, 60);
    const mid = randInt(rand, 26, up - 4);
    const down = randInt(rand, 10, mid - 6);
    const price = q(full * up + partial * mid + reject * down, 100);
    const askAny = rand() < 0.5;
    const answer = askAny ? full + partial : full;
    return {
      id: "approval",
      family: "approval",
      body: [
        `A biotech trades at ${dollars(price)} ahead of a regulator's decision on its only drug. If the drug is approved with a broad label, you expect the stock to trade at $${up}; if it is approved with a narrow label, at $${mid}; and if it is rejected, at $${down}. You believe a narrow label is ${ratio === 2 ? "half" : ratio === 3 ? "a third" : "a quarter"} as likely as a broad one, and there are no other outcomes.`,
        `What probability of ${askAny ? "approval, with either label," : "a broad label"} does the share price imply?`,
      ],
      format: "percent",
      answer: String(answer),
      working: `Write b for the chance of a broad label, so a narrow one has b/${ratio} and rejection 1 - (${fracText(q(ratio + 1, ratio))})b. Then ${roundHalfUp(price, 2)} = ${up}b + ${mid}(b/${ratio}) + ${down}(1 - (${fracText(q(ratio + 1, ratio))})b), which gives b = ${full}%${askAny ? `, a narrow label ${fracText(q(partial))}%, and approval ${answer}%` : ""}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * The fair value of the next two dividends.
 * ---------------------------------------------------------------------- */

export function dividendItem(rand: () => number): SigItem {
  return retry(() => {
    const dividend = q(randInt(rand, 8, 30) * 5, 100);
    const first = pickOne([10, 15, 20, 25, 30], rand);
    const second = pickOne([10, 20, 25, 30, 40], rand);
    const cut = pickOne([20, 25, 30, 40, 50], rand);
    const firstPay = mul(q(100 - first, 100), dividend);
    const survive = mul(q(100 - first, 100), q(100 - second, 100));
    const secondPay = mul(
      survive,
      add(mul(q(100 - cut, 100), dividend), mul(q(cut, 100), div(dividend, q(2)))),
    );
    const value = add(firstPay, secondPay);
    if (nearRoundingTie(value, 2)) return null;
    return {
      id: "dividend",
      family: "dividend",
      body: [
        `ABC pays a quarterly dividend of ${dollars(dividend)} a share, and a takeover that would end the dividend may be coming. You think there is a ${first}% chance the takeover completes before the next record date. If it has not completed by then, there is a ${second}% chance it completes before the record date after that. If ABC is still independent at that second record date, there is a ${cut}% chance the board halves the dividend.`,
        "Ignoring the time value of money, what is the fair value today of ABC's next two dividends?",
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working: `The first is paid unless the deal completes first, ${100 - first}% of the time: ${decimalText(firstPay)}. The second needs both dates to pass without the deal, ${decimalText(mul(survive, q(100)))}% of the time, and then pays ${dollars(dividend)} or half of it: ${decimalText(mul(survive, q(100)))}% × (${100 - cut}% × ${decimalText(dividend)} + ${cut}% × ${decimalText(div(dividend, q(2)))}) = ${decimalText(secondPay)}. Together ${decimalText(value)}, or ${dollars(value)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * A three-branch event tree.
 * ---------------------------------------------------------------------- */

const TREE_SPLITS = [
  [55, 25, 20],
  [50, 30, 20],
  [45, 35, 20],
  [60, 25, 15],
  [40, 35, 25],
  [65, 20, 15],
] as const;

export function treeItem(rand: () => number): SigItem {
  return retry(() => {
    const split = pickOne(TREE_SPLITS, rand);
    const subs = [
      pickOne([60, 70, 75, 80], rand),
      pickOne([40, 50, 60, 70], rand),
      pickOne([50, 60, 75], rand),
    ];
    const cents = (lo: number, hi: number) => randInt(rand, lo, hi) * 5;
    const prices = [
      [cents(150, 200), cents(125, 149)],
      [cents(100, 124), cents(85, 99)],
      [cents(50, 84), cents(30, 49)],
    ].map((pair) => pair.map((c) => q(c, 100)));
    const branch = prices.map((pair, i) =>
      add(mul(q(subs[i], 100), pair[0]), mul(q(100 - subs[i], 100), pair[1])),
    );
    const value = sum(branch.map((v, i) => mul(q(split[i], 100), v)));
    if (nearRoundingTie(value, 2)) return null;
    const names = ["wins outright", "wins in part", "loses"];
    const lines = names.map(
      (name, i) =>
        `a ${split[i]}% chance it ${name}, after which the stock goes to ${dollars(prices[i][0])} ${subs[i]}% of the time and ${dollars(prices[i][1])} otherwise`,
    );
    return {
      id: "tree",
      family: "tree",
      body: [
        `XYZ Co. has an important court ruling due. You estimate ${lines[0]}; ${lines[1]}; and ${lines[2]}.`,
        "What is the fair value of the stock?",
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working: `Value each branch first: ${branch.map((v, i) => `${names[i]} ${decimalText(v)}`).join(", ")}. Weighting them ${split.join("%, ")}% gives ${decimalText(value)}, or ${dollars(value)}.`,
    };
  });
}

/** The reported two-level tree with two branches each, kept as the warm-up before the three-branch one. */
export function twoBranchTreeItem(rand: () => number): SigItem {
  return retry(() => {
    const win = pickOne([60, 65, 70, 75, 80, 85], rand);
    const subs = [pickOne([55, 60, 70, 80], rand), pickOne([40, 50, 60, 75], rand)];
    const prices = [
      [randInt(rand, 110, 160) * 5, randInt(rand, 90, 109) * 5],
      [randInt(rand, 60, 85) * 5, randInt(rand, 30, 59) * 5],
    ].map((pair) => pair.map((c) => q(c, 100)));
    const branch = prices.map((pair, i) =>
      add(mul(q(subs[i], 100), pair[0]), mul(q(100 - subs[i], 100), pair[1])),
    );
    const value = add(mul(q(win, 100), branch[0]), mul(q(100 - win, 100), branch[1]));
    if (nearRoundingTie(value, 2)) return null;
    return {
      id: "tree-two",
      family: "tree-two",
      body: [
        `DEF Co. is waiting on a binary regulatory decision. ${win}% of the time it is favourable, and then the stock goes to ${dollars(prices[0][0])} ${subs[0]}% of the time and ${dollars(prices[0][1])} otherwise. If it is unfavourable, the stock goes to ${dollars(prices[1][0])} ${subs[1]}% of the time and ${dollars(prices[1][1])} otherwise.`,
        "What is the fair value of the stock?",
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working: `Favourable is worth ${decimalText(branch[0])} and unfavourable ${decimalText(branch[1])}; weighting them ${win}% and ${100 - win}% gives ${decimalText(value)}, or ${dollars(value)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * A dice game with one optional reroll.
 * ---------------------------------------------------------------------- */

const REROLL_PAYOUTS = [
  { name: "the sum of the two dice", pay: (roll: number[]) => roll[0] + roll[1] },
  { name: "the larger of the two dice", pay: (roll: number[]) => Math.max(roll[0], roll[1]) },
  { name: "the product of the two dice", pay: (roll: number[]) => roll[0] * roll[1] },
] as const;

export function rerollItem(rand: () => number): SigItem {
  return retry(() => {
    const payout = pickOne(REROLL_PAYOUTS, rand);
    const fee = pickOne([0, 0, 1, 2], rand);
    const rolls = allRolls(2);
    const mean = q(
      rolls.reduce((total, roll) => total + payout.pay(roll), 0),
      36,
    );
    const rerollWorth = sub(mean, q(fee));
    let total = ZERO;
    let kept = 0;
    for (const roll of rolls) {
      const now = q(payout.pay(roll));
      if (cmp(now, rerollWorth) >= 0) {
        total = add(total, now);
        kept += 1;
      } else total = add(total, rerollWorth);
    }
    const value = div(total, q(36));
    if (nearRoundingTie(value, 2)) return null;
    return {
      id: "reroll",
      family: "reroll",
      body: [
        `You roll two fair six-sided dice and will be paid ${payout.name}, in dollars. After seeing the roll you may ${fee === 0 ? "reroll both dice once" : `pay $${fee} to reroll both dice once`}, in which case you are paid on the second roll instead.`,
        fee === 0
          ? "Playing to maximise your expected payout, what is the game worth?"
          : "Playing to maximise your expected payout less any fee you pay, what is the game worth?",
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working: `A reroll is worth the average payout, ${fracText(mean)}${fee ? `, less the $${fee} fee: ${fracText(rerollWorth)}` : ""}. Keep any roll paying at least that (${kept} of the 36) and reroll the rest. The game is worth ${fracText(value)}, or ${dollars(value)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Bills drawn from a wallet.
 * ---------------------------------------------------------------------- */

function combinations(n: number, k: number): number[][] {
  const out: number[][] = [];
  const pick = (start: number, chosen: number[]) => {
    if (chosen.length === k) {
      out.push(chosen);
      return;
    }
    for (let i = start; i < n; i += 1) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);
  return out;
}

const WALLETS = [
  [5, 5, 10, 10, 20, 50],
  [1, 5, 5, 10, 20, 20, 50],
  [10, 10, 20, 20, 50, 100],
  [5, 10, 10, 20, 20, 50],
  [1, 1, 5, 10, 20, 50, 100],
] as const;

function walletText(bills: readonly number[]): string {
  const counts = new Map<number, number>();
  for (const bill of bills) counts.set(bill, (counts.get(bill) ?? 0) + 1);
  const parts = [...counts].map(
    ([bill, n]) =>
      `${n === 1 ? "one" : n === 2 ? "two" : String(n)} $${bill} ${n === 1 ? "bill" : "bills"}`,
  );
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function billsItem(rand: () => number): SigItem {
  return retry(() => {
    const bills = pickOne(WALLETS, rand);
    const k = randInt(rand, 2, 4);
    const draws = combinations(bills.length, k);
    const largest = rand() < 0.5;
    let value: Q;
    let question: string;
    let working: string;
    if (largest) {
      const total = draws.reduce((acc, draw) => acc + Math.max(...draw.map((i) => bills[i])), 0);
      value = q(total, draws.length);
      question = `What is the expected value of the largest bill I pull out?`;
      working = `There are ${draws.length} equally likely sets of ${k} bills. Adding the largest bill in each gives ${total}, so the expected largest bill is ${total}/${draws.length} = ${fracText(value)}, or ${dollars(value)}.`;
    } else {
      const seen = pickOne([...new Set(bills)], rand);
      const fit = draws.filter((draw) => draw.some((i) => bills[i] === seen));
      if (fit.length === draws.length || fit.length === 0) return null;
      const total = fit.reduce((acc, draw) => acc + draw.reduce((s, i) => s + bills[i], 0), 0);
      value = q(total, fit.length);
      question = `You are told that at least one of them is a $${seen} bill. What is the expected sum of the ${k === 2 ? "two" : k === 3 ? "three" : "four"} bills?`;
      working = `Of the ${draws.length} equally likely sets of ${k} bills, ${fit.length} include a $${seen} bill. Their sums add to ${total}, so the expected sum is ${total}/${fit.length} = ${fracText(value)}, or ${dollars(value)}.`;
    }
    if (nearRoundingTie(value, 2)) return null;
    return {
      id: "bills",
      family: "bills",
      body: [
        `I have ${walletText(bills)}. I pull ${k === 2 ? "two" : k === 3 ? "three" : "four"} of them out at random, without replacement.`,
        question,
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working,
    };
  });
}

/* -------------------------------------------------------------------------
 * The price a scenario implies.
 * ---------------------------------------------------------------------- */

export function impliedPriceItem(rand: () => number): SigItem {
  return retry(() => {
    const probabilities = pickOne(
      [
        [50, 30, 20],
        [45, 35, 20],
        [40, 40, 20],
        [55, 25, 20],
        [50, 25, 25],
        [60, 25, 15],
      ],
      rand,
    );
    const up = randInt(rand, 70, 95);
    const mid = randInt(rand, 52, 66);
    const downTarget = randInt(rand, 25, 45);
    // A price a few cents off the round one, so the answer is not a whole dollar.
    const nudge = randInt(rand, -40, 40);
    if (nudge === 0) return null;
    const shown = q(
      probabilities[0] * up + probabilities[1] * mid + probabilities[2] * downTarget + nudge,
      100,
    );
    const down = div(
      sub(shown, add(mul(q(probabilities[0], 100), q(up)), mul(q(probabilities[1], 100), q(mid)))),
      q(probabilities[2], 100),
    );
    if (cmp(down, ZERO) <= 0 || cmp(down, q(mid)) >= 0) return null;
    if (nearRoundingTie(down, 2)) return null;
    return {
      id: "implied-price",
      family: "implied-price",
      body: [
        `Stock XYZ trades at ${dollars(shown)} ahead of a trial verdict tomorrow, and you believe it is fairly priced. You see a ${probabilities[0]}% chance of a clean win, after which it trades at $${up}, and a ${probabilities[1]}% chance of a settlement, after which it trades at $${mid}. Otherwise XYZ loses.`,
        "Where would you expect XYZ to trade if it loses?",
      ],
      format: "money",
      answer: roundHalfUp(down, 2),
      working: `Fair today means ${roundHalfUp(shown, 2)} = ${probabilities[0]}% × ${up} + ${probabilities[1]}% × ${mid} + ${probabilities[2]}% × L. So L = (${roundHalfUp(shown, 2)} - ${decimalText(add(mul(q(probabilities[0], 100), q(up)), mul(q(probabilities[1], 100), q(mid))))}) / ${decimalText(q(probabilities[2], 100))} = ${fracText(down)}, or ${dollars(down)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * A call spread or a put over three scenarios.
 * ---------------------------------------------------------------------- */

export function spreadItem(rand: () => number): SigItem {
  return retry(() => {
    const probabilities = pickOne(
      [
        [50, 30, 20],
        [40, 35, 25],
        [60, 25, 15],
        [45, 30, 25],
        [35, 40, 25],
      ],
      rand,
    );
    const prices = [randInt(rand, 72, 90), randInt(rand, 54, 66), randInt(rand, 30, 46)];
    const kind = pickOne(["call-spread", "put"] as const, rand);
    let pay: (price: number) => number;
    let contract: string;
    if (kind === "call-spread") {
      const low = randInt(rand, prices[1] - 8, prices[1] - 1);
      const high = randInt(rand, prices[1] + 4, prices[0] - 2);
      pay = (price) => Math.max(0, price - low) - Math.max(0, price - high);
      contract = `a contract that pays the amount by which the share price exceeds $${low}, but never more than $${high - low}`;
    } else {
      const strike = randInt(rand, prices[2] + 6, prices[1] + 3);
      pay = (price) => Math.max(0, strike - price);
      contract = `a contract that gives its holder the right, but not the obligation, to sell the stock for $${strike}`;
    }
    const value = sum(prices.map((price, i) => mul(q(probabilities[i], 100), q(pay(price)))));
    if (value.n === 0 || nearRoundingTie(value, 2)) return null;
    return {
      id: "spread",
      family: "spread",
      body: [
        `ABC's earnings come out tomorrow. You think the stock goes to $${prices[0]} with probability ${probabilities[0]}%, to $${prices[1]} with probability ${probabilities[1]}% and to $${prices[2]} with probability ${probabilities[2]}%.`,
        `What is the fair value of ${contract}, settled once the stock has moved?`,
      ],
      format: "money",
      answer: roundHalfUp(value, 2),
      working: `The contract pays ${prices.map((price) => `$${pay(price)}`).join(", ")} in the three cases, so it is worth ${prices.map((price, i) => `${probabilities[i]}% × ${pay(price)}`).join(" + ")} = ${dollars(value)}.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Synergy-adjusted purchase multiple.
 * ---------------------------------------------------------------------- */

/** A value rounded half up to two decimals, kept exact. */
function twoPlaces(value: Q): Q {
  return q(Number(roundHalfUp(value, 2).replace(".", "")), 100);
}

export function synergyItem(rand: () => number): SigItem {
  return retry(() => {
    const equity = q(randInt(rand, 40, 140), 10);
    const debt = q(randInt(rand, 5, 40), 10);
    const ebitda = randInt(rand, 30, 120) * 10;
    const synergies = randInt(rand, 5, 30) * 10;
    const ev = add(equity, debt);
    const headline = div(mul(ev, q(1000)), q(ebitda));
    const adjusted = div(mul(ev, q(1000)), q(ebitda + synergies));
    const gap = sub(headline, adjusted);
    if (toNumber(headline) < 6 || toNumber(headline) > 25) return null;
    if (nearRoundingTie(gap, 1, 0.05)) return null;
    // The working prints each multiple to two decimals, so a candidate who
    // works that way must land on the same tenth as the exact gap.
    const viaWorking = sub(twoPlaces(headline), twoPlaces(adjusted));
    if (roundHalfUp(viaWorking, 1) !== roundHalfUp(gap, 1)) return null;
    return {
      id: "synergy",
      family: "synergy",
      body: [
        `ABC agrees to buy XYZ for $${roundHalfUp(equity, 1)}bn in cash for its shares and will also take on XYZ's $${roundHalfUp(debt, 1)}bn of net debt. XYZ earned $${ebitda.toLocaleString("en-US")}m of EBITDA last year, and ABC expects $${synergies}m of annual cost savings once the two are combined.`,
        "By how many turns of EBITDA is the synergy-adjusted EV/EBITDA purchase multiple lower than the headline multiple?",
      ],
      format: "decimal",
      places: 1,
      answer: roundHalfUp(gap, 1),
      working: `Enterprise value is $${roundHalfUp(equity, 1)}bn + $${roundHalfUp(debt, 1)}bn = $${roundHalfUp(ev, 1)}bn. Headline: ${roundHalfUp(ev, 1)}bn / ${ebitda.toLocaleString("en-US")}m = ${roundHalfUp(headline, 2)}x. With the savings: ${roundHalfUp(ev, 1)}bn / ${(ebitda + synergies).toLocaleString("en-US")}m = ${roundHalfUp(adjusted, 2)}x. The gap is ${roundHalfUp(gap, 3)}, or ${roundHalfUp(gap, 1)} turns.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Incremental margin on underlying EBITDA.
 * ---------------------------------------------------------------------- */

export function marginItem(rand: () => number): SigItem {
  return retry(() => {
    const revenue0 = randInt(rand, 60, 140) * 10;
    const growth = randInt(rand, 8, 25);
    const revenue1 = Math.round((revenue0 * (100 + growth)) / 100 / 5) * 5;
    const margin0 = randInt(rand, 10, 22);
    const ebitda0 = Math.round((revenue0 * margin0) / 100);
    const oneOff = randInt(rand, 4, 20);
    const incremental = randInt(rand, 25, 55);
    const ebitda1 = Math.round(ebitda0 - oneOff + ((revenue1 - revenue0) * incremental) / 100);
    const value = div(q(100 * (ebitda1 - (ebitda0 - oneOff))), q(revenue1 - revenue0));
    if (nearRoundingTie(value, 0, 0.05)) return null;
    if (toNumber(value) <= 0) return null;
    return {
      id: "margin",
      family: "margin",
      body: [
        `DEF Co. reported revenue of $${revenue0.toLocaleString("en-US")} million and EBITDA of $${ebitda0} million for 2026, which included a one-off gain of $${oneOff} million from selling a warehouse. For 2027 management guides to revenue of $${revenue1.toLocaleString("en-US")} million and EBITDA of $${ebitda1} million, with no one-off items.`,
        "What incremental EBITDA margin on the additional revenue does the guidance imply, measured against underlying 2026 EBITDA?",
      ],
      format: "percent",
      answer: roundHalfUp(value, 0),
      working: `Underlying 2026 EBITDA is ${ebitda0} - ${oneOff} = ${ebitda0 - oneOff}. Guidance adds ${ebitda1 - (ebitda0 - oneOff)} of EBITDA on ${revenue1 - revenue0} of extra revenue: ${roundHalfUp(value, 2)}%, which rounds to ${roundHalfUp(value, 0)}%.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Macro: the probability a rate decision implies.
 * ---------------------------------------------------------------------- */

export function rateDecisionItem(rand: () => number): SigItem {
  return retry(() => {
    const base = pickOne([350, 375, 400, 425, 450, 475], rand);
    const hike = rand() < 0.3;
    const big = pickOne([2, 3, 4], rand);
    const smallP = randInt(rand, 20, 50);
    const bigP = smallP / big;
    if (!Number.isInteger(bigP)) return null;
    const holdP = 100 - smallP - bigP;
    if (holdP < 15) return null;
    // Whole basis points, so the expected rate is quoted to two decimal places.
    if ((smallP + 2 * bigP) % 4 !== 0) return null;
    const step = hike ? 25 : -25;
    const expected = q(base * 100 + step * smallP + 2 * step * bigP, 100);
    const ask = pickOne(["hold", "move", "big"] as const, rand);
    const answer = ask === "hold" ? holdP : ask === "move" ? smallP + bigP : bigP;
    const verb = hike ? "raise" : "cut";
    const pct = (bp: Q) => `${roundHalfUp(div(bp, q(100)), 2)}%`;
    return {
      id: "rate-decision",
      family: "rate-decision",
      body: [
        `A central bank's policy rate is ${pct(q(base))}. At next week's meeting it will either hold, ${verb} by 25 basis points or ${verb} by 50 basis points. Futures imply an expected policy rate after the meeting of ${pct(expected)}, and analysts agree a 50 basis point move is ${big === 2 ? "half" : big === 3 ? "a third" : "a quarter"} as likely as a 25 basis point one.`,
        ask === "hold"
          ? "What probability of a hold does the market imply?"
          : ask === "move"
            ? `What probability that the bank ${verb}s at all does the market imply?`
            : `What probability of a 50 basis point ${hike ? "rise" : "cut"} does the market imply?`,
      ],
      format: "percent",
      answer: String(answer),
      working: `Write s for the chance of a 25 basis point move; a 50 basis point move then has s/${big}. The expected change is ${fracText(sub(expected, q(base)))} basis points = ${step}s ${step < 0 ? "-" : "+"} ${Math.abs(2 * step)}(s/${big}), so s = ${smallP}%, a 50 basis point move ${bigP}% and a hold ${holdP}%.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * Two positive tests.
 * ---------------------------------------------------------------------- */

const SCREENS = [
  {
    setting: "A credit analyst screens companies for accounting fraud",
    prevalence: "of the companies screened are frauds",
    hit: "flags a fraud",
    miss: "wrongly flags an honest company",
    one: "a company",
    has: "is a fraud",
  },
  {
    setting: "A factory tests circuit boards for a hidden defect",
    prevalence: "of the boards are defective",
    hit: "flags a defective board",
    miss: "wrongly flags a sound board",
    one: "a board",
    has: "is defective",
  },
  {
    setting: "A bank screens payments for money laundering",
    prevalence: "of the payments are illicit",
    hit: "flags an illicit payment",
    miss: "wrongly flags a legitimate payment",
    one: "a payment",
    has: "is illicit",
  },
] as const;

export function twoTestsItem(rand: () => number): SigItem {
  return retry(() => {
    const screen = pickOne(SCREENS, rand);
    const base = pickOne([1, 2, 4, 5], rand);
    const hit = pickOne([80, 85, 90, 95], rand);
    const falsePositive = pickOne([5, 8, 10, 15, 20], rand);
    const twice = rand() < 0.6;
    const prior = q(base, 100);
    const likeYes = twice ? mul(q(hit, 100), q(hit, 100)) : mul(q(hit, 100), q(100 - hit, 100));
    const likeNo = twice
      ? mul(q(falsePositive, 100), q(falsePositive, 100))
      : mul(q(falsePositive, 100), q(100 - falsePositive, 100));
    const yes = mul(prior, likeYes);
    const no = mul(sub(ONE, prior), likeNo);
    const posterior = div(yes, add(yes, no));
    const percent = mul(posterior, q(100));
    if (nearRoundingTie(percent, 0, 0.05)) return null;
    if (toNumber(percent) < 2) return null;
    return {
      id: "two-tests",
      family: "two-tests",
      body: [
        `${screen.setting}. ${base}% ${screen.prevalence}. Each check ${screen.hit} with probability ${hit}% and ${screen.miss} with probability ${falsePositive}%, and two checks on the same item are independent.`,
        twice
          ? `${screen.one[0].toUpperCase()}${screen.one.slice(1)} is flagged by both checks. What is the probability that it ${screen.has}?`
          : `${screen.one[0].toUpperCase()}${screen.one.slice(1)} is flagged by the first check and cleared by the second. What is the probability that it ${screen.has}?`,
      ],
      format: "percent",
      answer: roundHalfUp(percent, 0),
      working: `Of every 10,000 items, ${base * 100} are bad and ${(10_000 - base * 100).toLocaleString("en-US")} are not. The checks give this result with probability ${decimalText(likeYes)} for a bad item and ${decimalText(likeNo)} for a good one, so the probability is ${decimalText(yes)} / (${decimalText(yes)} + ${decimalText(no)}) = ${roundHalfUp(percent, 2)}%, which rounds to ${roundHalfUp(percent, 0)}%.`,
    };
  });
}

/* -------------------------------------------------------------------------
 * The judgement questions.
 * ---------------------------------------------------------------------- */

interface Judgement {
  id: string;
  body: SigBlock[];
  options: string[];
  answer: string;
  working: string;
}

const MOVE = ["Increase", "No impact", "Decrease"];

export const JUDGEMENT_BANK: readonly Judgement[] = [
  {
    id: "lifo-switch",
    body: [
      "During a period of rising input costs, a manufacturer switches its inventory method from FIFO to LIFO, for both its accounts and its taxes. All else equal, what happens to cash flow from operations in the year of the switch?",
    ],
    options: MOVE,
    answer: "Increase",
    working:
      "LIFO charges the newer, dearer stock to cost of goods sold, so reported profit and the tax bill both fall. The stock was bought either way, so the only cash difference is the lower tax, and operating cash flow rises.",
  },
  {
    id: "capitalised-development",
    body: [
      "A software company starts capitalising development costs it used to expense, with no change to what it spends or pays in tax. In the first year, what happens to cash flow from operations and to free cash flow (operating cash flow less capital expenditure, capitalised development included)?",
    ],
    options: [
      "Both rise",
      "Operating cash flow rises; free cash flow is unchanged",
      "Operating cash flow is unchanged; free cash flow falls",
      "Both are unchanged",
    ],
    answer: "Operating cash flow rises; free cash flow is unchanged",
    working:
      "The same cash leaves the business, but it now sits in investing activities as capital expenditure. Operating cash flow rises by the amount capitalised, and free cash flow, which subtracts capex, does not change.",
  },
  {
    id: "stock-compensation",
    body: [
      "A company replaces $40m of annual cash bonuses with grants of shares of the same value that vest at once, so the whole cost is expensed in the year. All else equal, what happens to EBITDA, before any add-back for stock compensation, and to cash flow from operations?",
    ],
    options: [
      "EBITDA rises; operating cash flow is unchanged",
      "EBITDA is unchanged; operating cash flow rises",
      "Both rise",
      "Both are unchanged",
    ],
    answer: "EBITDA is unchanged; operating cash flow rises",
    working:
      "Stock compensation is still an operating expense, so reported EBITDA does not change. It is not paid in cash, so it is added back in the cash flow statement: operating cash flow rises, and the cost moves to shareholders as dilution.",
  },
  {
    id: "supplier-terms",
    body: [
      "A retailer persuades its suppliers to accept payment 30 days later than before, starting this year. All else equal, what is the effect on this year's EBITDA and operating cash flow?",
    ],
    options: [
      "EBITDA is unchanged; operating cash flow rises",
      "Both rise",
      "EBITDA rises; operating cash flow is unchanged",
      "Both are unchanged",
    ],
    answer: "EBITDA is unchanged; operating cash flow rises",
    working:
      "Payment terms change when cash leaves, not what is expensed. Payables rise, which is a source of cash, so operating cash flow increases this year while EBITDA does not move.",
  },
  {
    id: "lease-accounting",
    body: [
      "Two otherwise identical retailers rent all their stores. One reports under IFRS 16, which puts leases on the balance sheet; the other keeps its leases off the balance sheet and expenses its rent as an operating cost. Which statement is true?",
    ],
    options: [
      "The IFRS 16 reporter shows higher EBITDA and more debt-like liabilities",
      "The IFRS 16 reporter shows higher EBITDA and the same liabilities",
      "Both show the same EBITDA",
      "The IFRS 16 reporter shows lower EBITDA",
    ],
    answer: "The IFRS 16 reporter shows higher EBITDA and more debt-like liabilities",
    working:
      "Under IFRS 16 rent becomes depreciation and interest, both below EBITDA, so EBITDA is higher, and the lease liability sits on the balance sheet like debt. Comparing their EV/EBITDA without adjusting would mislead.",
  },
  {
    id: "goodwill-impairment",
    body: [
      "A company writes off $1.2bn of goodwill from an old acquisition; the write-off brings no tax deduction. All else equal, what is the effect on this year's cash flow from operations?",
    ],
    options: MOVE,
    answer: "No impact",
    working:
      "An impairment is a non-cash charge: it lowers net income and is added straight back in the cash flow statement. With no tax deduction, no cash moves at all.",
  },
  {
    id: "buyback-ev",
    body: [
      "A company with no debt spends $500m of its cash buying back its own shares at the market price. All else equal, what happens to its enterprise value?",
    ],
    options: ["It rises by $500m", "It is unchanged", "It falls by $500m"],
    answer: "It is unchanged",
    working:
      "Equity value falls by the $500m paid out, and cash falls by the same amount. Enterprise value is equity value plus debt less cash, so the two changes cancel.",
  },
  {
    id: "levered-buyback",
    body: [
      "A company trading on 20 times earnings borrows at 6% before tax, with a 25% tax rate, to buy back its shares at the market price. All else equal, is the buyback accretive or dilutive to earnings per share?",
    ],
    options: ["Accretive", "Neither", "Dilutive", "It depends on the share count"],
    answer: "Accretive",
    working:
      "Each dollar of shares retired carries 1/20 = 5% of earnings, while each dollar borrowed costs 6% × (1 - 25%) = 4.5% after tax. Retiring earnings yielding 5% with money costing 4.5% raises earnings per share.",
  },
  {
    id: "all-stock-deal",
    body: [
      "An acquirer trading on 14 times earnings buys a target on 22 times earnings, paying entirely in new shares at market prices, with no cost savings. What happens to the acquirer's earnings per share?",
    ],
    options: ["It rises", "It is unchanged", "It falls"],
    answer: "It falls",
    working:
      "The acquirer issues shares worth 22 times the earnings it gains, and each new share carries 1/14 of its own earnings. Buying earnings at a higher multiple than your own shares trade on dilutes earnings per share.",
  },
  {
    id: "capex-intensity",
    body: [
      "Two companies trade on the same EV/EBITDA multiple. Company A spends 60% of its EBITDA on capital expenditure each year; company B spends 15%. On EV/(EBITDA - capex), which looks more expensive?",
    ],
    options: ["Company A", "Company B", "They look the same"],
    answer: "Company A",
    working:
      "A keeps 40% of its EBITDA after capex and B keeps 85%. With the same EV for each unit of EBITDA, A's EV for each unit of EBITDA less capex is more than twice B's.",
  },
  {
    id: "finite-contract",
    body: [
      "XYZ trades at 12 times EBITDA. It wins a contract that will add $20m of EBITDA a year for exactly three years and then end, with no chance of renewal. By how much would you expect XYZ's value to rise?",
    ],
    options: ["$240m", "More than $240m", "Less than $240m"],
    answer: "Less than $240m",
    working:
      "A multiple of 12 prices earnings that persist and grow. Three years of $20m is at most $60m before discounting, far below 12 × $20m.",
  },
  {
    id: "arb-probability",
    body: [
      "A target traded at $40 before a $60 cash bid. It now trades at $54, and you think it would fall back to $38 if the deal broke. Ignoring the time value of money, which completion probability does the market imply?",
    ],
    options: ["65%", "73%", "80%", "90%"],
    answer: "73%",
    working: "54 = p × 60 + (1 - p) × 38, so p = 16/22, about 72.7%: closest to 73%.",
  },
  {
    id: "spread-widens",
    body: [
      "The spread on an agreed all-cash takeover widens from 3% to 12% in a week while the market is flat. Which is the most likely reason?",
    ],
    options: [
      "Investors see a greater risk the deal fails, such as a regulatory challenge",
      "The bidder's shares have fallen",
      "Interest rates have fallen",
      "The target has reported strong results",
    ],
    answer: "Investors see a greater risk the deal fails, such as a regulatory challenge",
    working:
      "In a cash deal the payout does not depend on the bidder's shares, lower rates would narrow the spread, and strong results matter little when the price is fixed. A wider spread is the market marking up the chance of failure.",
  },
  {
    id: "stock-deal-spread",
    body: [
      "In an all-stock takeover the target's holders will receive 0.5 bidder shares for each of their shares. The bidder trades at $80 and the target at $36. How would an arbitrageur capture the spread?",
    ],
    options: [
      "Buy the target and short half a bidder share for each target share",
      "Buy the target and buy the bidder",
      "Short the target and buy the bidder",
      "There is no spread to capture",
    ],
    answer: "Buy the target and short half a bidder share for each target share",
    working:
      "The offer is worth 0.5 × $80 = $40, which is $4 above $36. Buying the target and shorting half a bidder share locks in that $4 whatever the bidder's price does, as long as the deal completes.",
  },
  {
    id: "index-inclusion",
    body: [
      "A stock is announced as a new member of a major index, effective at the rebalance in three weeks. Which price pattern has historically been most typical?",
    ],
    options: [
      "A rise on the announcement, with part of it often given back after the rebalance",
      "No move until the effective date, then a rise",
      "A fall on the announcement as active managers sell",
      "A rise that keeps building for months after inclusion",
    ],
    answer: "A rise on the announcement, with part of it often given back after the rebalance",
    working:
      "Index funds must buy at the rebalance, so traders buy ahead of them on the announcement. Once the forced buying is done, part of the move tends to reverse.",
  },
  {
    id: "spin-off-selling",
    body: [
      "In the weeks after a spin-off, the new company's shares often fall even when its business is sound. What is the most common reason?",
    ],
    options: [
      "Holders of the parent who cannot or do not want to own the new company sell it",
      "The parent's managers buy the new shares",
      "Analysts start covering it with buy ratings",
      "The new company pays a special dividend",
    ],
    answer: "Holders of the parent who cannot or do not want to own the new company sell it",
    working:
      "The shares land in portfolios that never chose them: index funds tracking the parent's index and funds whose mandates exclude a smaller or different business. Their selling weighs on the price for a while, whatever the value.",
  },
  {
    id: "convertible-issue",
    body: [
      "A company announces a convertible bond issue. Which share price reaction on the day is most typical, and why?",
    ],
    options: [
      "A fall, partly because hedge funds that buy the bonds short the shares against them",
      "A rise, because convertibles cost less interest than ordinary debt",
      "No change, because no shares are issued until conversion",
      "A rise, because the conversion price is above the share price",
    ],
    answer: "A fall, partly because hedge funds that buy the bonds short the shares against them",
    working:
      "Convertible arbitrage funds buy the bonds and sell the shares short to hedge, and the market prices in future dilution. Both push the shares down on the day.",
  },
  {
    id: "founder-placing",
    body: [
      "A founder who owns 20% of a company sells a third of the stake overnight in a placing at a 6% discount to the last close. What is the most likely reaction the next morning?",
    ],
    options: [
      "The shares trade down towards the placing price",
      "The shares rise, as the founder keeps most of the stake",
      "The shares are unaffected, as no new shares are created",
      "The shares rise, as more shares are free to trade",
    ],
    answer: "The shares trade down towards the placing price",
    working:
      "New supply has just cleared at a 6% discount, so the shares tend to open near the placing price, and an insider selling reads as a signal. A wider free float helps liquidity over time but rarely outweighs that on the day.",
  },
  {
    id: "beta-reaction",
    body: [
      "XYZ has a beta of 1.4 to its sector. It reports earnings before the open, and by noon it is up 2.1% while the sector is up 3.0%. What is the most reasonable inference?",
    ],
    options: [
      "The results were better than expected",
      "The results were roughly in line with expectations",
      "The results were worse than expected",
      "Nothing can be inferred",
    ],
    answer: "The results were worse than expected",
    working:
      "With a beta of 1.4, the sector's move alone predicts +4.2%. Being up only 2.1% is a 2.1% underperformance on results day, which points to results below expectations.",
  },
  {
    id: "seasonal-quarter",
    body: [
      "A toy retailer reports fourth-quarter sales 45% above its third quarter, and the shares fall 9%. Which is the most likely explanation?",
    ],
    options: [
      "Its sales are unpredictable",
      "Higher sales always bring higher costs",
      "The fourth quarter is its strongest season, and the rise fell short of what investors expected",
      "Retail shares always fall after the holidays",
    ],
    answer:
      "The fourth quarter is its strongest season, and the rise fell short of what investors expected",
    working:
      "For a toy retailer a large fourth-quarter jump is the normal seasonal pattern, so investors judge it against the usual uplift. A fall on a 45% rise means the uplift was smaller than expected.",
  },
  {
    id: "customer-cut",
    body: [
      "A supplier earns 35% of its revenue from one customer, which says it will cut purchases from all its suppliers by 20% next year. To estimate the effect on the supplier's operating profit, which of these do you need?",
      {
        list: [
          "The share of the supplier's revenue that comes from this customer",
          "The supplier's margin on the revenue it loses",
          "The customer's share price reaction",
        ],
      },
    ],
    options: ["I only", "I and II", "I and III", "I, II and III"],
    answer: "I and II",
    working:
      "The lost revenue is 35% × 20% = 7% of sales, and its effect on operating profit depends on the margin that goes with it (fixed costs stay). The customer's share price says nothing about the supplier's earnings.",
  },
  {
    id: "steel-tariff",
    body: [
      "Country X puts a 25% tariff on imported steel. Which pair trade is most directly positioned to profit?",
    ],
    options: [
      "Long X's steel producers, short X's carmakers",
      "Long foreign steel exporters to X, short X's steel producers",
      "Long X's carmakers, short X's steel producers",
      "Long every steel producer worldwide",
    ],
    answer: "Long X's steel producers, short X's carmakers",
    working:
      "The tariff lets domestic producers raise prices behind it, while domestic buyers of steel such as carmakers pay more. Foreign exporters lose access to X, so they are on the wrong side.",
  },
  {
    id: "rates-duration",
    body: [
      "Long-term bond yields jump by a percentage point while near-term earnings forecasts are unchanged. Which shares would you expect to fall most, all else equal?",
    ],
    options: [
      "Fast-growing companies whose profits lie mostly in the distant future",
      "Banks that earn more on their loans as rates rise",
      "Companies holding large cash balances",
      "Companies whose profits are mostly earned this year",
    ],
    answer: "Fast-growing companies whose profits lie mostly in the distant future",
    working:
      "A higher discount rate cuts the present value of distant cash flows the most, so long-duration growth shares fall furthest. Banks can gain from higher rates, cash earns more, and near-term profits are discounted least.",
  },
  {
    id: "dollar-weakens",
    body: [
      "A company reporting in euros makes 60% of its sales in dollars, but almost all its costs are in euros. The dollar falls 10% against the euro. All else equal, what happens to its reported results?",
    ],
    options: [
      "Lower revenue in euros and a lower margin",
      "Lower revenue in euros and an unchanged margin",
      "Higher revenue in euros and a higher margin",
      "No change, since exchange rates are not part of operations",
    ],
    answer: "Lower revenue in euros and a lower margin",
    working:
      "Dollar sales are worth fewer euros while euro costs do not move, so revenue falls and the margin falls with it. Only costs in dollars would have hedged it.",
  },
  {
    id: "oil-falls",
    body: [
      "The oil price falls 30% in a month on rising supply, with no change in the economic outlook. Which sector would you expect to benefit most directly?",
    ],
    options: [
      "Airlines",
      "Oil producers",
      "Oilfield services",
      "Banks that lend to energy companies",
    ],
    answer: "Airlines",
    working:
      "Fuel is one of an airline's largest costs, so cheaper oil goes straight into margins. Producers and their suppliers earn less, and lenders to energy companies take on more credit risk.",
  },
  {
    id: "call-inputs",
    body: [
      "Which of these would raise the value of a call option on XYZ, all else equal?",
      {
        list: [
          "Higher expected volatility of XYZ",
          "A larger dividend paid before the option expires",
          "Higher interest rates",
        ],
      },
    ],
    options: ["I only", "I and II", "I and III", "I, II and III"],
    answer: "I and III",
    working:
      "Volatility raises the value of any option. A dividend lowers the share price on the ex-date, which hurts a call. Higher rates raise a call's value, because buying through the call puts off paying the strike.",
  },
  {
    id: "volatility-crush",
    body: [
      "XYZ reports earnings after tomorrow's close. Once the results are out, what typically happens to the implied volatility of its options expiring next week?",
    ],
    options: [
      "It falls sharply, whichever way the shares move",
      "It rises if the shares fall and falls if they rise",
      "It stays where it was",
      "It rises, because the shares have just moved",
    ],
    answer: "It falls sharply, whichever way the shares move",
    working:
      "Before the release, short-dated options price in the jump expected on results day. Once it has happened that event risk is gone, and implied volatility drops: the volatility crush.",
  },
  {
    id: "deal-call",
    body: [
      "XYZ agreed to be bought for $60 a share in cash. It traded at $40 before the deal, and the market has fallen 2% since, which you think would have taken XYZ down 2% too. You see a 70% chance the deal closes before June options expire, and otherwise it breaks. Which is closest to the value of the June $55 call?",
    ],
    options: ["$2.00", "$3.50", "$5.00", "$14.00"],
    answer: "$3.50",
    working:
      "If the deal closes the call pays $60 - $55 = $5; if not, XYZ goes back to about $40 × 0.98 = $39.20 and the call expires worthless. 0.7 × $5 = $3.50.",
  },
  {
    id: "channel-stuffing",
    body: [
      "A short seller alleges that a company books revenue when it ships goods to distributors who may return whatever they cannot sell. Which figure would you check first?",
    ],
    options: [
      "Receivables growing faster than revenue",
      "The dividend payout ratio",
      "The number of shares outstanding",
      "Capital expenditure as a share of sales",
    ],
    answer: "Receivables growing faster than revenue",
    working:
      "Revenue booked on goods that are not truly sold leaves receivables that are slow to be collected, so receivables outgrow revenue and days sales outstanding rise. The other figures say nothing about how revenue is recognised.",
  },
  {
    id: "short-severity",
    body: [
      "Which short thesis would you expect to hurt a stock most quickly and severely if the market found it credible?",
    ],
    options: [
      "Evidence that reported revenue includes sales that never happened",
      "A valuation far above its peers'",
      "Slower growth next year than consensus expects",
      "A chief executive who once ran a failed company",
    ],
    answer: "Evidence that reported revenue includes sales that never happened",
    working:
      "Invented revenue undermines every reported number at once and brings in auditors and regulators, so holders sell first and ask later. A rich valuation or a soft year can persist for a long time.",
  },
  {
    id: "bookings-beat",
    body: [
      "A subscription software company reports revenue in line with expectations, but new bookings, which turn into revenue over the next two years, beat expectations by 15%. The shares rise 10%. Why?",
    ],
    options: [
      "Bookings lead revenue, so the beat raises expectations for later quarters",
      "Revenue in line always lifts the shares",
      "Bookings are counted as cash received",
      "Investors had expected revenue to miss",
    ],
    answer: "Bookings lead revenue, so the beat raises expectations for later quarters",
    working:
      "Bookings signed now become revenue later, so a bookings beat lifts forecasts for coming quarters even when this quarter's revenue is merely in line. The price moves on the change in future expectations.",
  },
  {
    id: "conglomerate-discount",
    body: [
      "A group has three divisions that listed peers value at 6, 10 and 18 times EBITDA, while the group's shares trade at 8 times group EBITDA. Which announcement is most likely to narrow the gap?",
    ],
    options: [
      "A plan to list the 18 times division as a separate company",
      "An acquisition of another business valued at 6 times",
      "A higher dividend",
      "Reporting the three divisions as a single segment",
    ],
    answer: "A plan to list the 18 times division as a separate company",
    working:
      "Separating the highest-multiple business lets the market value it on its peers' multiple, which is the sum-of-the-parts discount closing. More low-multiple earnings or less disclosure would widen the gap.",
  },
];

/** A judgement question as a paper item. */
export function judgementItem(entry: Judgement): SigItem {
  return {
    id: `judgement-${entry.id}`,
    family: "judgement",
    body: entry.body,
    format: "choice",
    options: entry.options,
    answer: entry.answer,
    working: entry.working,
  };
}

/**
 * Twelve judgement questions for an Equity Research sitting, freshest first
 * for the player (see bank-rotation.ts) when `ordered` is given.
 */
export function drawJudgements(
  count: number,
  rand: () => number,
  ordered?: readonly Judgement[],
): SigItem[] {
  const pool = ordered ?? shuffle(JUDGEMENT_BANK, rand);
  return pool.slice(0, count).map(judgementItem);
}

export type { Judgement };
