/**
 * Cut and bulk timelines.
 *
 * Two things every competing tool gets wrong, both of which make people give up
 * on plans that were never going to work:
 *
 *  1. They hold calories fixed for the whole plan. Maintenance falls as you get
 *    lighter, so a fixed target that produced a 500 kcal deficit in week one
 *    produces a smaller one every week after, and the timeline drifts. The
 *    projection here recalculates maintenance each week from the new weight.
 *  2. They report the whole change as if it were fat. It never is. A cut costs
 *    some lean mass and a bulk adds some fat, and how much depends on how fast
 *    you push it. Splitting the projection is what makes the case for going
 *    slower, far better than a warning label does.
 *
 * The rate cap in ./safeguarding.ts binds here, so the aggressive end of the
 * range is simply not reachable.
 */

import {
  applyCalorieFloor,
  clampWeeklyRatePct,
  type BiologicalSex,
} from "@/lib/fitness/safeguarding";
import { KCAL_PER_KG, round } from "@/lib/fitness/units";

export type TrainingLevel = "novice" | "intermediate" | "advanced";

export const TRAINING_LEVELS: { id: TrainingLevel; label: string; detail: string }[] = [
  {
    id: "novice",
    label: "First year of lifting",
    detail: "Still adding weight to the bar most weeks",
  },
  { id: "intermediate", label: "One to three years", detail: "Progress now comes month to month" },
  { id: "advanced", label: "Three years or more", detail: "Progress is measured over a year" },
];

export interface TimelineInput {
  startWeightKg: number;
  targetWeightKg: number;
  /** Maintenance calories at the starting weight. */
  maintenance: number;
  /** Requested weekly rate as a share of bodyweight. Capped before use. */
  ratePct: number;
  sex: BiologicalSex;
  trainingLevel: TrainingLevel;
}

export interface TimelineWeek {
  week: number;
  weightKg: number;
  calories: number;
  /** Cumulative fat mass change in kg. Negative on a cut. */
  fatChangeKg: number;
  /** Cumulative lean mass change in kg. */
  leanChangeKg: number;
}

export interface TimelineResult {
  direction: "lose" | "gain";
  /** The rate actually used, after the safeguarding cap. */
  ratePct: number;
  /** True when the requested rate was reduced. */
  rateCapped: boolean;
  weeks: TimelineWeek[];
  totalWeeks: number;
  totalChangeKg: number;
  fatChangeKg: number;
  leanChangeKg: number;
  /** True if any week's calorie target hit a safeguarding floor. */
  flooredAnyWeek: boolean;
  /**
   * False when the projection ran out of weeks before reaching the goal, which
   * happens when a floored deficit slows progress to a crawl. Without this the
   * page would report "104 weeks to goal" for a plan that never gets there.
   */
  reachedTarget: boolean;
}

/** Longest plan worth projecting. Past this the estimate is fiction. */
const MAX_WEEKS = 104;

/**
 * Share of weight lost that comes from fat.
 *
 * Slower loss protects lean mass; pushing the rate costs muscle. The slope here
 * is deliberately conservative and assumes the two things that actually protect
 * lean mass on a cut: enough protein and continued resistance training.
 */
function fatShareOnLoss(ratePct: number): number {
  return Math.min(0.95, Math.max(0.6, 0.95 - 0.25 * ratePct));
}

/**
 * Share of weight gained that is lean.
 *
 * Training age dominates: a first-year lifter partitions a surplus far better
 * than someone three years in, which is the real reason "dirty bulking" works
 * for almost nobody past their first year.
 */
function leanShareOnGain(ratePct: number, level: TrainingLevel): number {
  const base = level === "novice" ? 0.65 : level === "intermediate" ? 0.45 : 0.3;
  const penalty = Math.max(0, ratePct - 0.25) * 0.6;
  return Math.min(0.8, Math.max(0.15, base - penalty));
}

/**
 * Project a cut or a bulk week by week.
 *
 * Returns null when the start and target are effectively the same, since there
 * is no plan to draw.
 */
export function projectTimeline(input: TimelineInput): TimelineResult | null {
  const { startWeightKg, targetWeightKg, maintenance, sex, trainingLevel } = input;
  if (![startWeightKg, targetWeightKg, maintenance].every((v) => Number.isFinite(v) && v > 0)) {
    return null;
  }
  const delta = targetWeightKg - startWeightKg;
  if (Math.abs(delta) < 0.5) return null;

  const direction: "lose" | "gain" = delta < 0 ? "lose" : "gain";
  const requested = Math.abs(input.ratePct);
  const ratePct = clampWeeklyRatePct(requested, direction);
  const rateCapped = ratePct < requested - 1e-9;

  // Maintenance tracks bodyweight, so hold the per-kg figure and recompute the
  // target each week rather than freezing week one's number for the whole plan.
  const kcalPerKg = maintenance / startWeightKg;

  const weeks: TimelineWeek[] = [];
  let weight = startWeightKg;
  let fatChange = 0;
  let leanChange = 0;
  let flooredAnyWeek = false;
  let reachedTarget = false;

  for (let week = 1; week <= MAX_WEEKS; week += 1) {
    const weekMaintenance = weight * kcalPerKg;
    const changeKg = (weight * ratePct) / 100;
    const dailySwing = (changeKg * KCAL_PER_KG) / 7;

    let calories: number;
    if (direction === "lose") {
      const floored = applyCalorieFloor(weekMaintenance - dailySwing, weekMaintenance, sex);
      calories = floored.calories;
      if (floored.floored) flooredAnyWeek = true;
    } else {
      calories = Math.round(weekMaintenance + dailySwing);
    }

    // Work the actual change back out of the calorie target, so a floored week
    // shows the slower progress it really produces instead of the plan's wish.
    const actualDaily = calories - weekMaintenance;
    const actualChangeKg = (actualDaily * 7) / KCAL_PER_KG;

    if (Math.abs(actualChangeKg) < 0.001) break;

    const nextWeight = weight + actualChangeKg;
    const overshoot =
      direction === "lose" ? nextWeight <= targetWeightKg : nextWeight >= targetWeightKg;

    // Never draw a final week that sails past the target: clip it to land on it.
    const appliedChange = overshoot ? targetWeightKg - weight : actualChangeKg;

    if (direction === "lose") {
      const fatShare = fatShareOnLoss(ratePct);
      fatChange += appliedChange * fatShare;
      leanChange += appliedChange * (1 - fatShare);
    } else {
      const leanShare = leanShareOnGain(ratePct, trainingLevel);
      leanChange += appliedChange * leanShare;
      fatChange += appliedChange * (1 - leanShare);
    }

    weight += appliedChange;
    weeks.push({
      week,
      weightKg: round(weight, 1),
      calories,
      fatChangeKg: round(fatChange, 2),
      leanChangeKg: round(leanChange, 2),
    });

    if (overshoot) {
      reachedTarget = true;
      break;
    }
  }

  if (weeks.length === 0) return null;

  return {
    direction,
    ratePct: round(ratePct, 2),
    rateCapped,
    weeks,
    totalWeeks: weeks.length,
    totalChangeKg: round(weight - startWeightKg, 1),
    fatChangeKg: round(fatChange, 1),
    leanChangeKg: round(leanChange, 1),
    flooredAnyWeek,
    reachedTarget,
  };
}

/**
 * Sparse view of a long plan: every week for the first month, then monthly.
 *
 * A 40-row table is not a plan anyone reads, but hiding the early weeks removes
 * exactly the part people check most.
 */
export function summariseTimeline(weeks: TimelineWeek[]): TimelineWeek[] {
  if (weeks.length <= 8) return weeks;
  const picked = weeks.filter((w, index) => index < 4 || w.week % 4 === 0);
  const last = weeks[weeks.length - 1];
  if (picked[picked.length - 1]?.week !== last.week) picked.push(last);
  return picked;
}
