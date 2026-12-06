/**
 * One-rep max estimation.
 *
 * Most calculators pick a single formula, or average all of them equally, and
 * print one number to the kilo. Both are wrong in the same way: the formulas
 * disagree, and which one is closest depends on how many reps you did. Epley
 * and Wathen track measured maxes best off low reps; Brzycki and Mayhew do
 * better in the six to ten range. Averaging them flat throws that away.
 *
 * So this module weights the formulas by rep range, returns a range rather than
 * a point, and stops entirely past twelve reps, where every one of these
 * equations falls apart. Brzycki in particular has 37 minus reps in the
 * denominator, so it heads for infinity as reps approach 37, which is how you
 * end up with calculators cheerfully reporting a 300 kg max off a set of 25.
 *
 * It also supports the input serious lifters actually use, and which almost no
 * free calculator offers: weight, reps and RPE. See RPE_CHART below.
 */

import { round, roundToIncrement } from "@/lib/fitness/units";

/** Past this, the equations are not worth reporting. */
export const MAX_REPS = 12;

export interface FormulaEstimate {
  name: string;
  value: number;
  /** How heavily this formula counted toward the headline number. */
  weight: number;
}

export type Confidence = "high" | "moderate" | "low";

export interface OneRepMaxResult {
  /** The weighted headline estimate. */
  estimate: number;
  /** The honest spread, from the confidence band for this rep count. */
  low: number;
  high: number;
  confidence: Confidence;
  /** Plain sentence for the UI, explaining the band. */
  confidenceNote: string;
  /** Every formula's answer, so the disagreement is visible rather than hidden. */
  formulas: FormulaEstimate[];
  /** Widest gap between any two formulas, as a percentage of the estimate. */
  spreadPct: number;
}

/* -------------------------------------------------------------------------- */
/* The formulas                                                                */
/* -------------------------------------------------------------------------- */

export function epley(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

export function brzycki(weight: number, reps: number): number {
  return (weight * 36) / (37 - reps);
}

export function lombardi(weight: number, reps: number): number {
  return weight * reps ** 0.1;
}

export function oconner(weight: number, reps: number): number {
  return weight * (1 + 0.025 * reps);
}

export function wathen(weight: number, reps: number): number {
  return (100 * weight) / (48.8 + 53.8 * Math.exp(-0.075 * reps));
}

export function mayhew(weight: number, reps: number): number {
  return (100 * weight) / (52.2 + 41.9 * Math.exp(-0.055 * reps));
}

interface Formula {
  name: string;
  fn: (weight: number, reps: number) => number;
  /** Weight applied for sets of 2 to 5 reps. */
  lowRep: number;
  /** Weight applied for sets of 6 or more. */
  highRep: number;
}

/**
 * Weights follow where each equation was validated and where it holds up.
 * Epley and Wathen lead at low reps, Brzycki and Mayhew at moderate reps,
 * Lombardi and O'Conner stay in as minority voices because they fail in
 * different directions, which widens the spread honestly rather than producing
 * false agreement.
 */
const FORMULAS: Formula[] = [
  { name: "Epley", fn: epley, lowRep: 3, highRep: 1 },
  { name: "Brzycki", fn: brzycki, lowRep: 1, highRep: 3 },
  { name: "Wathen", fn: wathen, lowRep: 3, highRep: 2 },
  { name: "Mayhew", fn: mayhew, lowRep: 1, highRep: 3 },
  { name: "Lombardi", fn: lombardi, lowRep: 1, highRep: 1 },
  { name: "O'Conner", fn: oconner, lowRep: 1, highRep: 1 },
];

/**
 * Error bands by rep count, from validation studies reporting roughly 2 to 10%
 * error against tested maxes, tightest at low reps.
 */
function bandFor(reps: number): { pct: number; confidence: Confidence; note: string } {
  if (reps <= 1) {
    return { pct: 0, confidence: "high", note: "This is a tested max, not an estimate." };
  }
  if (reps <= 5) {
    return {
      pct: 3,
      confidence: "high",
      note: "Sets of two to five reps are where these equations are most accurate, typically within about 3%.",
    };
  }
  if (reps <= 10) {
    return {
      pct: 5,
      confidence: "moderate",
      note: "Sets of six to ten reps are still reliable, usually within about 5%, but fatigue and technique start to matter more than the maths.",
    };
  }
  return {
    pct: 9,
    confidence: "low",
    note: "Past ten reps this is an educated guess. Endurance, not strength, decides how many reps you get, and every one of these formulas drifts high. Retest with a heavier set of five if the number matters.",
  };
}

/**
 * Estimate a one-rep max from a completed set.
 *
 * Returns null past MAX_REPS rather than producing a number the maths cannot
 * support, which is the single most common failure in competing calculators.
 */
export function estimateOneRepMax(weight: number, reps: number): OneRepMaxResult | null {
  if (!Number.isFinite(weight) || weight <= 0) return null;
  if (!Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) return null;

  if (reps === 1) {
    return {
      estimate: round(weight, 1),
      low: round(weight, 1),
      high: round(weight, 1),
      confidence: "high",
      confidenceNote: bandFor(1).note,
      formulas: [],
      spreadPct: 0,
    };
  }

  const useLowRep = reps <= 5;
  const estimates = FORMULAS.map((formula) => ({
    name: formula.name,
    value: round(formula.fn(weight, reps), 1),
    weight: useLowRep ? formula.lowRep : formula.highRep,
  }));

  const totalWeight = estimates.reduce((sum, e) => sum + e.weight, 0);
  const weighted = estimates.reduce((sum, e) => sum + e.value * e.weight, 0) / totalWeight;

  const values = estimates.map((e) => e.value);
  const spreadPct = round(((Math.max(...values) - Math.min(...values)) / weighted) * 100, 1);

  const band = bandFor(reps);
  return {
    estimate: round(weighted, 1),
    low: round(weighted * (1 - band.pct / 100), 1),
    high: round(weighted * (1 + band.pct / 100), 1),
    confidence: band.confidence,
    confidenceNote: band.note,
    formulas: estimates.sort((a, b) => b.value - a.value),
    spreadPct,
  };
}

/* -------------------------------------------------------------------------- */
/* RPE                                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Percentage of one-rep max, indexed by how many reps you could have done: the
 * reps you actually did, plus the reps you left in reserve.
 *
 * This is the Reactive Training Systems chart, stored as the single sequence it
 * actually is rather than as a grid. RPE 8 for 5 reps and RPE 9 for 6 reps both
 * describe a set with the same number of reps left, so both must resolve to the
 * same percentage, and holding one array guarantees that instead of hoping a
 * hand-typed grid stays consistent.
 *
 * Index is in half-rep steps from 1.0, so entry i covers 1 + i/2 reps to
 * failure.
 */
const RPE_PERCENTAGES = [
  100.0, 97.8, 95.5, 93.9, 92.2, 90.7, 89.2, 87.8, 86.3, 85.0, 83.7, 82.4, 81.1, 79.9, 78.6, 77.4,
  76.2, 75.1, 73.9, 72.3, 70.7, 69.4, 68.0, 66.7, 65.3, 64.0, 62.6, 61.3, 59.9, 58.6, 57.4,
] as const;

/** RPE values the chart is defined for. Below 6 the rating is not meaningful. */
export const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;
export type RpeValue = (typeof RPE_VALUES)[number];

/**
 * Percentage of one-rep max for a set of `reps` at a given RPE, or null when
 * the combination falls outside the chart.
 */
export function rpePercentage(reps: number, rpe: number): number | null {
  if (!Number.isInteger(reps) || reps < 1) return null;
  if (!RPE_VALUES.includes(rpe as RpeValue)) return null;
  const repsToFailure = reps + (10 - rpe);
  const index = Math.round((repsToFailure - 1) * 2);
  if (index < 0 || index >= RPE_PERCENTAGES.length) return null;
  return RPE_PERCENTAGES[index];
}

export interface RpeResult {
  estimate: number;
  percentage: number;
  repsInReserve: number;
  /** What that same RPE means at this rep count, in plain words. */
  description: string;
}

/**
 * Estimate a one-rep max from weight, reps and RPE.
 *
 * More trustworthy than the rep-only formulas at any rep count, because it uses
 * information they do not have: how close the set actually was to failure. A
 * set of five that felt easy and a set of five that nearly buried you imply
 * very different maxes, and a formula that only sees "5" cannot tell them apart.
 */
export function estimateFromRpe(weight: number, reps: number, rpe: number): RpeResult | null {
  if (!Number.isFinite(weight) || weight <= 0) return null;
  const percentage = rpePercentage(reps, rpe);
  if (percentage === null) return null;
  const repsInReserve = 10 - rpe;
  return {
    estimate: round(weight / (percentage / 100), 1),
    percentage,
    repsInReserve,
    description:
      repsInReserve === 0
        ? "Nothing left, the last rep was a grind"
        : repsInReserve === 0.5
          ? "Maybe half a rep left"
          : `About ${repsInReserve} more rep${repsInReserve === 1 ? "" : "s"} left in the tank`,
  };
}

/* -------------------------------------------------------------------------- */
/* Tables                                                                      */
/* -------------------------------------------------------------------------- */

export interface RepMaxRow {
  reps: number;
  percentage: number;
  weight: number;
}

/**
 * The rep-max table: what you should be able to lift for one through twelve
 * reps. Derived from the same RPE chart at RPE 10, so a lifter reading both
 * tables never sees two different answers for the same thing.
 */
export function repMaxTable(oneRepMax: number, increment = 2.5): RepMaxRow[] {
  const rows: RepMaxRow[] = [];
  for (let reps = 1; reps <= MAX_REPS; reps += 1) {
    const percentage = rpePercentage(reps, 10);
    if (percentage === null) continue;
    rows.push({
      reps,
      percentage,
      weight: roundToIncrement((oneRepMax * percentage) / 100, increment),
    });
  }
  return rows;
}

export interface LoadingRow {
  percentage: number;
  weight: number;
  /** Typical use for this intensity, so the table is a plan not just numbers. */
  use: string;
}

/** Percentage loading chart, the thing a lifter actually programmes from. */
export function loadingTable(oneRepMax: number, increment = 2.5): LoadingRow[] {
  const uses: Record<number, string> = {
    95: "Singles, peaking",
    90: "Heavy doubles and triples",
    85: "Strength work, sets of 3 to 5",
    80: "Sets of 5, the bread and butter",
    75: "Sets of 6 to 8, volume",
    70: "Sets of 8 to 10, hypertrophy",
    65: "Higher reps, technique work",
    60: "Speed work and back-off sets",
    50: "Warm-ups and deloads",
  };
  return Object.keys(uses)
    .map(Number)
    .sort((a, b) => b - a)
    .map((percentage) => ({
      percentage,
      weight: roundToIncrement((oneRepMax * percentage) / 100, increment),
      use: uses[percentage],
    }));
}
