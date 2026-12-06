/**
 * Case maths: the arithmetic a consulting case interview asks for out loud
 * and without a calculator. Each question is one step a candidate meets in
 * a McKinsey, BCG or Bain case: a percentage of a big number, a growth rate,
 * a break-even, a margin, a weighted average, a market-sizing product, a
 * payback period, a perpetuity value. The numbers are generated so the
 * bank never runs out and the same question never comes twice in a row.
 *
 * Pure module: no imports, injectable randomness, shared by the drill, the
 * tests and (one day) the daily challenge.
 */

export type CaseMathsKind =
  | 'percent_of'
  | 'percent_change'
  | 'share'
  | 'growth'
  | 'rule_of_72'
  | 'cagr'
  | 'break_even'
  | 'margin'
  | 'weighted_average'
  | 'sizing'
  | 'payback'
  | 'perpetuity'
  | 'big_multiply'
  | 'big_divide'
  | 'per_year';

export interface CaseMathsQuestion {
  kind: CaseMathsKind;
  /** The question as the interviewer would put it. */
  prompt: string;
  /** What the answer is measured in: "£", "units", "%", "years". */
  unit: string;
  /** The exact answer, in the unit above. */
  answer: number;
  /**
   * How far off a consultant's rounding may land and still be right: an
   * absolute tolerance in the unit of the answer. Exact questions carry 0.
   */
  tolerance: number;
  /** The method a strong candidate says out loud, shown after the answer. */
  method: string;
}

export const CASE_MATHS_KINDS: CaseMathsKind[] = [
  'percent_of',
  'percent_change',
  'share',
  'growth',
  'rule_of_72',
  'cagr',
  'break_even',
  'margin',
  'weighted_average',
  'sizing',
  'payback',
  'perpetuity',
  'big_multiply',
  'big_divide',
  'per_year',
];

export const CASE_MATHS_QUESTIONS = 10;
export const CASE_MATHS_SECONDS = 40;
/** A correct answer, plus a speed bonus for the seconds left on the clock. */
export const CASE_MATHS_POINTS = 10;
export const CASE_MATHS_SPEED_BONUS = 5;
export const CASE_MATHS_MAX_SCORE =
  CASE_MATHS_QUESTIONS * (CASE_MATHS_POINTS + CASE_MATHS_SPEED_BONUS);

const CURRENCIES = ['£', '$', '€', 'S$', 'HK$'] as const;

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)];
}

/** "1,200,000" or "1.2" with a thousands separator where it helps. */
export function formatCaseNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  const rounded = Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 100) / 100;
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 }).format(rounded);
}

/** "3.2m", "£3.2m", "450k", "1,200,000", "12%" all read as the plain number. */
export function parseCaseAnswer(raw: string): number {
  // The unit words the prompts themselves use are stripped, so answering
  // in the unit asked for ("2.5 years", "80,000 units", "12% a year") is
  // never marked wrong. A bare "m" is millions; "months" is a unit word.
  const text = raw
    .trim()
    .toLowerCase()
    .replace(/\b(a|per)\s+year\b|\bp\.?a\.?$/g, '')
    .replace(/\b(years?|yrs?|units?|months?|times|x|cups|stores|customers|people)\b/g, '')
    .replace(/[£$€,\s]/g, '')
    .replace(/^(s|hk)/, '');
  const match = /^(-?\d+(?:\.\d+)?)(k|m|mn|million|b|bn|billion|%)?$/.exec(text);
  if (!match) return Number.NaN;
  const base = Number(match[1]);
  switch (match[2]) {
    case 'k':
      return base * 1_000;
    case 'm':
    case 'mn':
    case 'million':
      return base * 1_000_000;
    case 'b':
    case 'bn':
    case 'billion':
      return base * 1_000_000_000;
    default:
      return base;
  }
}

/** True when the answer lands within the question's tolerance of the truth. */
export function isCaseAnswerCorrect(question: CaseMathsQuestion, answer: number): boolean {
  if (!Number.isFinite(answer)) return false;
  return Math.abs(answer - question.answer) <= question.tolerance + 1e-9;
}

/**
 * Points for one question: the full ten for a correct answer, plus up to
 * five for speed, in proportion to the seconds left on the clock. A wrong
 * answer or a timeout scores nothing.
 */
export function scoreCaseAnswer(
  question: CaseMathsQuestion,
  answer: number,
  secondsLeft: number,
  secondsPerQuestion: number,
): number {
  if (!isCaseAnswerCorrect(question, answer)) return 0;
  const fraction = secondsPerQuestion > 0 ? Math.max(0, secondsLeft) / secondsPerQuestion : 0;
  return CASE_MATHS_POINTS + Math.floor(CASE_MATHS_SPEED_BONUS * fraction);
}

const ROUND_BIG = [
  1_200_000, 1_500_000, 2_400_000, 3_600_000, 4_800_000, 6_000_000, 7_500_000, 8_400_000,
  12_000_000, 15_000_000, 18_000_000, 24_000_000, 36_000_000, 45_000_000, 60_000_000, 72_000_000,
  90_000_000, 120_000_000, 150_000_000, 240_000_000,
];

function generateOne(kind: CaseMathsKind, rand: () => number): CaseMathsQuestion {
  const cur = pick(rand, CURRENCIES);
  switch (kind) {
    case 'percent_of': {
      const pct = pick(rand, [5, 8, 12, 15, 18, 22, 25, 30, 35, 40, 45, 55, 60, 65, 75]);
      const base = pick(rand, ROUND_BIG);
      return {
        kind,
        prompt: `A client's revenue is ${cur}${formatCaseNumber(base)}. ${pct}% of it comes from one product. How much is that?`,
        unit: cur,
        answer: (base * pct) / 100,
        tolerance: 0,
        method: `Take 10% (${cur}${formatCaseNumber(base / 10)}) and build ${pct}% from tens, fives and ones.`,
      };
    }
    case 'percent_change': {
      const from = pick(rand, [200, 250, 320, 400, 480, 500, 640, 750, 800, 960, 1200, 1500]);
      const pct = pick(
        rand,
        [-25, -20, -15, -12, -10, -8, -5, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50],
      );
      const to = Math.round(from * (1 + pct / 100));
      const change = ((to - from) / from) * 100;
      return {
        kind,
        prompt: `Revenue moved from ${cur}${from}k last year to ${cur}${to}k this year. What was the percentage change?`,
        unit: '%',
        answer: Math.round(change * 10) / 10,
        tolerance: 0.5,
        method: `Change of ${cur}${to - from}k on a base of ${cur}${from}k: ${to - from} / ${from}.`,
      };
    }
    case 'share': {
      const total = pick(
        rand,
        [2_000_000, 2_400_000, 3_000_000, 4_000_000, 5_000_000, 8_000_000, 12_000_000, 20_000_000],
      );
      const pct = pick(rand, [4, 5, 8, 10, 12, 15, 20, 24, 25, 30, 35, 40]);
      const part = (total * pct) / 100;
      return {
        kind,
        prompt: `The market is ${formatCaseNumber(total)} units a year. Our client sells ${formatCaseNumber(part)}. What is the client's market share?`,
        unit: '%',
        answer: pct,
        tolerance: 0.5,
        method: `${formatCaseNumber(part)} / ${formatCaseNumber(total)}: scale both until the division is easy.`,
      };
    }
    case 'growth': {
      const base = pick(rand, [50, 80, 100, 120, 200, 250, 400, 500]);
      const rate = pick(rand, [5, 8, 10, 12, 15, 20]);
      const years = pick(rand, [2, 3]);
      const exact = base * (1 + rate / 100) ** years;
      return {
        kind,
        prompt: `A ${cur}${base}m market grows ${rate}% a year for ${years} years. How big is it at the end?`,
        unit: `${cur}m`,
        answer: Math.round(exact * 10) / 10,
        tolerance: Math.max(1, Math.round(exact * 0.02 * 10) / 10),
        method: `Compound year by year, or approximate with ${rate}% x ${years} = ${rate * years}% plus a little for compounding (within 2% is fine).`,
      };
    }
    case 'rule_of_72': {
      const rate = pick(rand, [3, 4, 6, 8, 9, 12, 18, 24]);
      return {
        kind,
        prompt: `A business grows ${rate}% a year. Roughly how many years until it doubles in size?`,
        unit: 'years',
        answer: 72 / rate,
        tolerance: 1,
        method: `Rule of 72: 72 / ${rate} = ${72 / rate} years.`,
      };
    }
    case 'cagr': {
      const years = pick(rand, [2, 3, 4, 5]);
      const rate = pick(rand, [5, 8, 10, 12, 15, 20]);
      const from = pick(rand, [100, 200, 400, 500]);
      const to = Math.round(from * (1 + rate / 100) ** years);
      const exact = ((to / from) ** (1 / years) - 1) * 100;
      return {
        kind,
        prompt: `Revenue grew from ${cur}${from}m to ${cur}${to}m over ${years} years. Roughly what was the annual growth rate (CAGR)?`,
        unit: '% a year',
        answer: Math.round(exact * 10) / 10,
        tolerance: 1.5,
        method: `Total growth is ${Math.round(((to - from) / from) * 100)}%; divide by ${years} and shave a little for compounding.`,
      };
    }
    case 'break_even': {
      // Built from the answer up, so fixed costs always divide exactly by
      // the contribution per unit and the question has a typeable answer.
      const price = pick(rand, [20, 25, 30, 40, 50, 60, 80, 100]);
      const margin = pick(
        rand,
        [5, 8, 10, 12, 15, 20, 25].filter((m) => m < price),
      );
      const units = pick(
        rand,
        [20_000, 40_000, 50_000, 60_000, 80_000, 100_000, 120_000, 150_000, 200_000, 250_000],
      );
      const fixed = margin * units;
      const variable = price - margin;
      return {
        kind,
        prompt: `Fixed costs are ${cur}${formatCaseNumber(fixed)} a year. Each unit sells for ${cur}${price} and costs ${cur}${variable} to make. How many units a year to break even?`,
        unit: 'units',
        answer: units,
        tolerance: 0,
        method: `Contribution per unit is ${cur}${price} minus ${cur}${variable} = ${cur}${margin}; fixed costs / contribution.`,
      };
    }
    case 'margin': {
      const revenue = pick(
        rand,
        [
          4_000_000, 5_000_000, 8_000_000, 10_000_000, 12_000_000, 16_000_000, 20_000_000,
          25_000_000,
        ],
      );
      const pct = pick(rand, [5, 8, 10, 12, 15, 18, 20, 22, 25, 30, 35]);
      const costs = revenue - (revenue * pct) / 100;
      return {
        kind,
        prompt: `Revenue is ${cur}${formatCaseNumber(revenue)} and total costs are ${cur}${formatCaseNumber(costs)}. What is the profit margin?`,
        unit: '%',
        answer: pct,
        tolerance: 0.5,
        method: `Profit is ${cur}${formatCaseNumber(revenue - costs)}; divide by revenue.`,
      };
    }
    case 'weighted_average': {
      const share = pick(rand, [20, 25, 30, 40, 50, 60, 70, 75, 80]);
      const priceA = pick(rand, [10, 12, 15, 20, 25, 30, 40, 50]);
      const priceB = priceA + pick(rand, [5, 10, 15, 20, 30]);
      const answer = (share * priceA + (100 - share) * priceB) / 100;
      return {
        kind,
        prompt: `${share}% of customers pay ${cur}${priceA} and the rest pay ${cur}${priceB}. What is the average price paid?`,
        unit: cur,
        answer: Math.round(answer * 100) / 100,
        tolerance: 0.01,
        method: `Weight each price by its share: ${share}% x ${priceA} + ${100 - share}% x ${priceB}.`,
      };
    }
    case 'sizing': {
      const households = pick(rand, [2, 5, 8, 10, 20, 25, 28, 30]);
      const penetration = pick(rand, [10, 20, 25, 30, 40, 50, 60]);
      const frequency = pick(rand, [2, 3, 4, 6, 12]);
      const spend = pick(rand, [5, 8, 10, 15, 20, 25, 40, 50]);
      const answer = households * 1_000_000 * (penetration / 100) * frequency * spend;
      return {
        kind,
        prompt: `${households} million households, ${penetration}% buy the product, ${frequency} times a year, at ${cur}${spend} each. What is the market worth a year?`,
        unit: cur,
        answer,
        tolerance: 0,
        method: `Multiply the chain: ${households}m x ${penetration}% x ${frequency} x ${spend}. Do the percentages first to keep the numbers small.`,
      };
    }
    case 'payback': {
      const investment = pick(
        rand,
        [1_200_000, 2_000_000, 2_400_000, 3_000_000, 4_500_000, 6_000_000, 9_000_000],
      );
      const years = pick(rand, [2, 2.5, 3, 4, 5, 6]);
      const cash = investment / years;
      return {
        kind,
        prompt: `A project costs ${cur}${formatCaseNumber(investment)} up front and returns ${cur}${formatCaseNumber(cash)} a year. What is the payback period?`,
        unit: 'years',
        answer: years,
        tolerance: 0.1,
        method: `Investment / annual cash flow.`,
      };
    }
    case 'perpetuity': {
      const cash = pick(rand, [1, 2, 3, 5, 8, 10, 12, 20]);
      const rate = pick(rand, [5, 8, 10, 12.5, 20, 25]);
      return {
        kind,
        prompt: `A business throws off ${cur}${cash}m a year forever, with no growth, and the discount rate is ${rate}%. Roughly what is it worth?`,
        unit: `${cur}m`,
        answer: Math.round((cash / (rate / 100)) * 10) / 10,
        tolerance: 0.5,
        method: `A perpetuity is cash flow / rate: ${cash} / ${rate}%.`,
      };
    }
    case 'big_multiply': {
      const a = pick(rand, [12, 15, 18, 24, 25, 32, 35, 45, 48, 55, 64, 75, 85, 95, 125]);
      const b = pick(
        rand,
        [
          1_200, 1_500, 2_400, 3_200, 4_500, 6_000, 7_500, 8_000, 12_000, 15_000, 24_000, 36_000,
          48_000,
        ],
      );
      return {
        kind,
        prompt: `${formatCaseNumber(b)} customers each spend ${cur}${a} a month. What is monthly revenue?`,
        unit: cur,
        answer: a * b,
        tolerance: 0,
        method: `Split ${a} into easy parts (${Math.floor(a / 10) * 10} + ${a % 10}) and multiply each by ${formatCaseNumber(b)}.`,
      };
    }
    case 'big_divide': {
      const divisor = pick(rand, [12, 15, 16, 24, 25, 32, 40, 48, 60, 75, 80, 120, 150, 240, 250]);
      const quotient = pick(
        rand,
        [
          1_500, 2_000, 2_500, 3_000, 4_000, 5_000, 6_000, 7_500, 8_000, 12_000, 15_000, 20_000,
          25_000, 40_000,
        ],
      );
      const total = divisor * quotient;
      return {
        kind,
        prompt: `Total costs of ${cur}${formatCaseNumber(total)} are spread evenly across ${divisor} stores. What does each store cost?`,
        unit: cur,
        answer: quotient,
        tolerance: 0,
        method: `Strip the zeros, then divide: ${formatCaseNumber(total)} / ${divisor}.`,
      };
    }
    case 'per_year': {
      const daily = pick(
        rand,
        [250, 400, 500, 800, 1_000, 1_200, 1_500, 2_000, 2_500, 3_000, 4_000, 5_000],
      );
      const days = pick(rand, [300, 350, 360, 365]);
      return {
        kind,
        prompt: `A store takes ${cur}${formatCaseNumber(daily)} a day and trades ${days} days a year. What is annual revenue?`,
        unit: cur,
        answer: daily * days,
        tolerance: 0,
        method: `${days} is ${days === 365 ? "360 plus 5" : `${days} even`}: multiply in parts.`,
      };
    }
  }
}

/**
 * A run of questions, every kind at most once before any repeats, in a
 * shuffled order so the run never opens the same way twice. `rand` is
 * injectable so a 1v1 or a daily can hand two players the same run.
 */
export function drawCaseMathsQuestions(
  count: number = CASE_MATHS_QUESTIONS,
  rand: () => number = Math.random,
): CaseMathsQuestion[] {
  const out: CaseMathsQuestion[] = [];
  let pool: CaseMathsKind[] = [];
  while (out.length < count) {
    if (pool.length === 0) {
      pool = [...CASE_MATHS_KINDS];
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }
    out.push(generateOne(pool.pop() as CaseMathsKind, rand));
  }
  return out;
}

/** The kinds, in the student's words, for the drill's explainer. */
export const CASE_MATHS_KIND_LABELS: Record<CaseMathsKind, string> = {
  percent_of: 'Percentages of big numbers',
  percent_change: 'Percentage change',
  share: 'Market share',
  growth: 'Compound growth',
  rule_of_72: 'Rule of 72',
  cagr: 'CAGR estimates',
  break_even: 'Break-even volume',
  margin: 'Profit margin',
  weighted_average: 'Weighted averages',
  sizing: 'Market-sizing chains',
  payback: 'Payback period',
  perpetuity: 'Perpetuity value',
  big_multiply: 'Big multiplication',
  big_divide: 'Big division',
  per_year: 'Daily to annual',
};
