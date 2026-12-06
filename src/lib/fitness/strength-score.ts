/**
 * Bodyweight-adjusted strength scores: DOTS, IPF GL and Wilks.
 *
 * These exist to answer one question a raw total cannot: is a 140 kg squat at
 * 62 kg bodyweight better or worse than a 180 kg squat at 95 kg? Every formula
 * here divides a total by a curve fitted to what lifters of that bodyweight
 * actually achieve, so the answer comes out as a single comparable number.
 *
 * Which one to use is a live source of confusion, because the answer changed
 * twice in two years, so the page states it plainly:
 *
 *  * DOTS (Tim Konertz, 2019) replaced Wilks across most non-IPF federations.
 *    USA Powerlifting and the USPA both use it for Best Lifter.
 *  * IPF GL Points became the IPF's official score in May 2020. The IPF did not
 *    adopt DOTS; it ran its own evaluation and landed on GOODLIFT.
 *  * Wilks (Robert Wilks, 1994) is the one everybody has heard of and almost
 *    nobody competes under any more. It is here for comparison with older
 *    results, labelled as legacy rather than presented as current.
 *
 * All coefficients below are the published values, cross-checked against
 * independent sources rather than recalled. The IPF GL worked example in the
 * tests (82.5 kg bodyweight, 550 kg total, 76.37 points) comes from published
 * documentation and pins the implementation to it.
 */

import type { BiologicalSex } from "@/lib/fitness/safeguarding";
import { round } from "@/lib/fitness/units";

export type Equipment = "classic" | "equipped";

/**
 * Bodyweights the formulas were fitted over.
 *
 * Outside this the polynomials do not merely lose accuracy, they turn over and
 * start rising again: the women's DOTS and Wilks curves do it past roughly
 * 155 kg, and men's Wilks past about 203 kg. An unclamped calculator would
 * therefore tell a heavier lifter that the same total scores better, which is
 * the reverse of what the adjustment exists to do.
 *
 * The ceilings below sit under the lowest turning point for each sex across all
 * three formulas, so every curve stays monotonic over the whole usable range.
 * The women's is lower because the women's fits cover a narrower spread of
 * competition bodyweights. Both sit far above any realistic lifter.
 *
 * Inputs are clamped to these bounds and the caller is told when that happened,
 * rather than a nonsense score being reported as if it were meaningful.
 */
export const MIN_BODYWEIGHT = 40;
export const MAX_BODYWEIGHT: Record<BiologicalSex, number> = {
  male: 200,
  female: 150,
};

/* -------------------------------------------------------------------------- */
/* DOTS                                                                        */
/* -------------------------------------------------------------------------- */

/** Polynomial coefficients, lowest order first. */
const DOTS_COEFFICIENTS: Record<BiologicalSex, readonly number[]> = {
  male: [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093],
  female: [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706],
};

/** DOTS = total x 500 / (a + b.bw + c.bw^2 + d.bw^3 + e.bw^4). */
export function dots(total: number, bodyweightKg: number, sex: BiologicalSex): number {
  const bw = clampBodyweight(bodyweightKg, sex);
  const c = DOTS_COEFFICIENTS[sex];
  const denominator = c[0] + c[1] * bw + c[2] * bw ** 2 + c[3] * bw ** 3 + c[4] * bw ** 4;
  if (denominator <= 0) return 0;
  return (total * 500) / denominator;
}

/* -------------------------------------------------------------------------- */
/* IPF GL                                                                      */
/* -------------------------------------------------------------------------- */

interface GlCoefficients {
  a: number;
  b: number;
  c: number;
}

const IPF_GL_COEFFICIENTS: Record<Equipment, Record<BiologicalSex, GlCoefficients>> = {
  classic: {
    male: { a: 1199.72839, b: 1025.18162, c: 0.00921 },
    female: { a: 610.32796, b: 1045.59282, c: 0.03048 },
  },
  equipped: {
    male: { a: 1236.25115, b: 1449.21864, c: 0.01644 },
    female: { a: 758.63878, b: 949.31382, c: 0.02435 },
  },
};

/** IPF GL = total x 100 / (a - b.e^(-c.bw)). */
export function ipfGl(
  total: number,
  bodyweightKg: number,
  sex: BiologicalSex,
  equipment: Equipment,
): number {
  const bw = clampBodyweight(bodyweightKg, sex);
  const { a, b, c } = IPF_GL_COEFFICIENTS[equipment][sex];
  const denominator = a - b * Math.exp(-c * bw);
  if (denominator <= 0) return 0;
  return (total * 100) / denominator;
}

/* -------------------------------------------------------------------------- */
/* Wilks                                                                       */
/* -------------------------------------------------------------------------- */

/** Original 1994 coefficients, lowest order first. */
const WILKS_COEFFICIENTS: Record<BiologicalSex, readonly number[]> = {
  male: [-216.0475144, 16.2606339, -0.002388645, -0.00113732, 0.00000701863, -0.00000001291],
  female: [
    594.31747775582, -27.23842536447, 0.82112226871, -0.00930733913, 0.00004731582, -0.00000009054,
  ],
};

/** Wilks = total x 500 / (a + b.bw + c.bw^2 + d.bw^3 + e.bw^4 + f.bw^5). */
export function wilks(total: number, bodyweightKg: number, sex: BiologicalSex): number {
  const bw = clampBodyweight(bodyweightKg, sex);
  const c = WILKS_COEFFICIENTS[sex];
  const denominator =
    c[0] + c[1] * bw + c[2] * bw ** 2 + c[3] * bw ** 3 + c[4] * bw ** 4 + c[5] * bw ** 5;
  if (denominator <= 0) return 0;
  return (total * 500) / denominator;
}

/* -------------------------------------------------------------------------- */
/* Combined                                                                    */
/* -------------------------------------------------------------------------- */

function clampBodyweight(bodyweightKg: number, sex: BiologicalSex): number {
  return Math.min(MAX_BODYWEIGHT[sex], Math.max(MIN_BODYWEIGHT, bodyweightKg));
}

export interface ScoreInput {
  /** Squat plus bench plus deadlift, in kg. */
  total: number;
  bodyweightKg: number;
  sex: BiologicalSex;
  equipment: Equipment;
}

export interface StrengthScores {
  dots: number;
  ipfGl: number;
  wilks: number;
  /** True when bodyweight sat outside the range the formulas were fitted on. */
  bodyweightClamped: boolean;
  /** The bodyweight actually used, after clamping. */
  bodyweightUsed: number;
}

export function calculateScores(input: ScoreInput): StrengthScores | null {
  const { total, bodyweightKg, sex, equipment } = input;
  if (!Number.isFinite(total) || total <= 0) return null;
  if (!Number.isFinite(bodyweightKg) || bodyweightKg <= 0) return null;

  const bodyweightUsed = clampBodyweight(bodyweightKg, sex);
  return {
    dots: round(dots(total, bodyweightKg, sex), 2),
    ipfGl: round(ipfGl(total, bodyweightKg, sex, equipment), 2),
    wilks: round(wilks(total, bodyweightKg, sex), 2),
    bodyweightClamped: bodyweightUsed !== bodyweightKg,
    bodyweightUsed,
  };
}

/* -------------------------------------------------------------------------- */
/* Comparison                                                                  */
/* -------------------------------------------------------------------------- */

export type ScoreSystem = "dots" | "ipfGl" | "wilks";

export const SCORE_SYSTEMS: {
  id: ScoreSystem;
  name: string;
  used: string;
  since: string;
}[] = [
  {
    id: "dots",
    name: "DOTS",
    used: "Most non-IPF federations, including USA Powerlifting and the USPA for Best Lifter",
    since: "2019",
  },
  {
    id: "ipfGl",
    name: "IPF GL",
    used: "The IPF and its affiliated national federations, including British Powerlifting",
    since: "May 2020",
  },
  {
    id: "wilks",
    name: "Wilks",
    used: "Largely retired. Still the number most gyms and old results quote",
    since: "1994",
  },
];

export interface Lifter {
  name: string;
  total: number;
  bodyweightKg: number;
  sex: BiologicalSex;
}

export interface ComparisonRow {
  lifter: Lifter;
  score: number;
  /** Rank on the chosen system, 1 being best. */
  rank: number;
  /** Difference from the top score, as a percentage. */
  behindPct: number;
}

/**
 * Rank lifters against each other on one scoring system.
 *
 * This is the question the scores exist for and the one almost no calculator
 * answers: two people of different bodyweights want to know who lifted better,
 * and comparing totals cannot tell them.
 */
export function compareLifters(
  lifters: Lifter[],
  system: ScoreSystem,
  equipment: Equipment,
): ComparisonRow[] {
  const scored = lifters
    .filter((lifter) => lifter.total > 0 && lifter.bodyweightKg > 0)
    .map((lifter) => {
      const scores = calculateScores({
        total: lifter.total,
        bodyweightKg: lifter.bodyweightKg,
        sex: lifter.sex,
        equipment,
      });
      return { lifter, score: scores ? scores[system] : 0 };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0]?.score ?? 0;
  return scored.map((entry, index) => ({
    lifter: entry.lifter,
    score: entry.score,
    rank: index + 1,
    behindPct: best > 0 ? round(((best - entry.score) / best) * 100, 1) : 0,
  }));
}

/**
 * The total needed to hit a target score at a given bodyweight.
 *
 * Every score here is linear in the total, so this inverts exactly rather than
 * by searching: work out what one kilo of total is worth, then divide.
 */
export function totalForScore(
  targetScore: number,
  bodyweightKg: number,
  sex: BiologicalSex,
  equipment: Equipment,
  system: ScoreSystem,
): number | null {
  if (!Number.isFinite(targetScore) || targetScore <= 0) return null;
  if (!Number.isFinite(bodyweightKg) || bodyweightKg <= 0) return null;
  // Take the per-kilo rate from the raw formulas, not from calculateScores.
  // That rounds to two decimals, and for a one-kilo total the score is small
  // enough that rounding it throws the inverse off by several kilos.
  const rate =
    system === "dots"
      ? dots(1, bodyweightKg, sex)
      : system === "ipfGl"
        ? ipfGl(1, bodyweightKg, sex, equipment)
        : wilks(1, bodyweightKg, sex);
  if (!Number.isFinite(rate) || rate <= 0) return null;
  return round(targetScore / rate, 1);
}

/**
 * What the same total scores across a range of bodyweights.
 *
 * Plotting this is the clearest way to show what these formulas actually do:
 * the curve falls away steeply at the light end and flattens at the heavy end,
 * which is the diminishing-returns adjustment the whole exercise is about.
 */
export function scoreCurve(
  total: number,
  sex: BiologicalSex,
  equipment: Equipment,
  system: ScoreSystem,
  step = 10,
): { bodyweightKg: number; score: number }[] {
  const points: { bodyweightKg: number; score: number }[] = [];
  for (let bw = 50; bw <= 150; bw += step) {
    const scores = calculateScores({ total, bodyweightKg: bw, sex, equipment });
    if (scores) points.push({ bodyweightKg: bw, score: scores[system] });
  }
  return points;
}
