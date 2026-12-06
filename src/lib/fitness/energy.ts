/**
 * Calorie and macro maths.
 *
 * Every TDEE calculator on the internet works the same way: pick a resting
 * metabolic rate equation, multiply by one of five vague activity words, print
 * a single confident number. The multiplier is where nearly all of the error
 * lives, and a fixed word like "moderately active" can be several hundred
 * calories out for two people who picked it for completely different reasons.
 *
 * This module does it differently in three ways:
 *
 *  1. Activity is built from things a student can actually answer (roughly how
 *     many steps a day, how many training sessions a week, how long, how hard)
 *     rather than chosen from a dropdown. The resulting multiplier is returned
 *     so the page can show its working instead of hiding it.
 *  2. The output is a range as well as a point. Mifflin-St Jeor lands within
 *     10% of measured resting metabolic rate for roughly 82% of healthy adults,
 *     which is the best of the simple equations and still means about one user
 *     in five is told a materially wrong number. Printing a single figure to
 *     the calorie hides that.
 *  3. Katch-McArdle is only offered when a real body-fat measurement exists.
 *     Fed a guess it is worse than Mifflin-St Jeor, so it is gated rather than
 *     offered as a free choice.
 *
 * The safeguarding floors in ./safeguarding.ts apply to every target this
 * module produces.
 */

import {
  applyCalorieFloor,
  clampWeeklyRatePct,
  mayCut,
  type BiologicalSex,
} from "@/lib/fitness/safeguarding";
import { KCAL_PER_KG, round } from "@/lib/fitness/units";

export type BmrEquation = "mifflin-st-jeor" | "katch-mcardle";

export interface BmrInput {
  sex: BiologicalSex;
  age: number;
  weightKg: number;
  heightCm: number;
  /** Only when actually measured; enables Katch-McArdle. */
  bodyFatPct?: number | null;
}

export interface BmrResult {
  bmr: number;
  equation: BmrEquation;
  /**
   * Why this equation was used, so the page can explain the choice rather than
   * presenting it as arbitrary.
   */
  reason: string;
}

/** Mifflin-St Jeor (1990), the default for anyone without a body-fat number. */
export function mifflinStJeor(input: BmrInput): number {
  const base = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age;
  return input.sex === "male" ? base + 5 : base - 161;
}

/** Katch-McArdle (1996), driven by lean mass rather than total bodyweight. */
export function katchMcArdle(leanMassKg: number): number {
  return 370 + 21.6 * leanMassKg;
}

/**
 * Pick the equation. Katch-McArdle wins for lean or heavily muscled people, but
 * only with a real body-fat measurement behind it, so a guessed percentage
 * never selects it.
 */
export function estimateBmr(input: BmrInput): BmrResult {
  const bodyFat = input.bodyFatPct;
  if (typeof bodyFat === "number" && Number.isFinite(bodyFat) && bodyFat > 0 && bodyFat < 60) {
    const leanMassKg = input.weightKg * (1 - bodyFat / 100);
    return {
      bmr: katchMcArdle(leanMassKg),
      equation: "katch-mcardle",
      reason:
        "Katch-McArdle, because you gave a measured body fat percentage. It works off lean mass, so it handles lean and heavily muscled people better than the height and weight equations.",
    };
  }
  return {
    bmr: mifflinStJeor(input),
    equation: "mifflin-st-jeor",
    reason:
      "Mifflin-St Jeor, the most accurate equation that runs on height and weight alone. Measure your body fat and this page switches to Katch-McArdle, which is better still.",
  };
}

/* -------------------------------------------------------------------------- */
/* Activity                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Daily step bands, mapped to the share of resting metabolic rate that daily
 * living adds on top. This covers everything that is not deliberate training:
 * walking to lectures, standing in a lab, fidgeting, and the thermic effect of
 * food. Deliberate training is added separately below, so nothing is counted
 * twice.
 */
export const STEP_BANDS = [
  { id: "very-low", label: "Under 5,000", detail: "Halls to lectures and back", factor: 1.15 },
  { id: "low", label: "5,000 to 7,500", detail: "Typical campus day", factor: 1.25 },
  { id: "moderate", label: "7,500 to 10,000", detail: "Walking most places", factor: 1.35 },
  { id: "high", label: "10,000 to 12,500", detail: "On your feet a lot", factor: 1.45 },
  {
    id: "very-high",
    label: "Over 12,500",
    detail: "Physical job or long commutes on foot",
    factor: 1.55,
  },
] as const;

export type StepBandId = (typeof STEP_BANDS)[number]["id"];

/**
 * Training intensities as metabolic equivalents. A MET is a multiple of resting
 * energy expenditure, so cost scales with bodyweight, which is why a session
 * cannot be a flat calorie figure.
 *
 * The lifting values are deliberately lower than most calculators assume.
 * Resistance training with real rest periods is not a high-MET activity, and
 * overstating it is a common reason people find they are not losing weight on a
 * number a calculator gave them.
 */
export const TRAINING_TYPES = [
  { id: "lifting", label: "Lifting", detail: "Weights, normal rest between sets", met: 5.0 },
  { id: "lifting-hard", label: "Lifting, minimal rest", detail: "Supersets, circuits", met: 6.5 },
  { id: "cardio-easy", label: "Easy cardio", detail: "Walking pace, steady bike", met: 5.5 },
  {
    id: "cardio-moderate",
    label: "Moderate cardio",
    detail: "Jogging, rowing, football",
    met: 8.5,
  },
  {
    id: "cardio-hard",
    label: "Hard cardio",
    detail: "Running, HIIT, competitive sport",
    met: 11.0,
  },
] as const;

export type TrainingTypeId = (typeof TRAINING_TYPES)[number]["id"];

export interface TrainingSession {
  type: TrainingTypeId;
  /** Sessions of this type per week. */
  perWeek: number;
  /** Minutes per session. */
  minutes: number;
}

/**
 * Energy cost of one minute of activity, from the standard MET equation:
 * kcal/min = MET x 3.5 x bodyweight(kg) / 200.
 */
export function metKcalPerMinute(met: number, weightKg: number): number {
  return (met * 3.5 * weightKg) / 200;
}

/** Average daily calories from deliberate training, across a whole week. */
export function trainingKcalPerDay(sessions: TrainingSession[], weightKg: number): number {
  const weekly = sessions.reduce((total, session) => {
    const met = TRAINING_TYPES.find((t) => t.id === session.type)?.met;
    if (!met || session.perWeek <= 0 || session.minutes <= 0) return total;
    return total + metKcalPerMinute(met, weightKg) * session.minutes * session.perWeek;
  }, 0);
  return weekly / 7;
}

export interface ActivityInput {
  stepBand: StepBandId;
  sessions: TrainingSession[];
}

export interface TdeeInput extends BmrInput {
  activity: ActivityInput;
}

export interface TdeeResult {
  bmr: number;
  equation: BmrEquation;
  equationReason: string;
  /** Everyday living on top of resting, excluding deliberate training. */
  baselineKcal: number;
  /** Deliberate training, averaged over the week. */
  trainingKcal: number;
  maintenance: number;
  /**
   * The classic single multiplier this works out to, shown so people can sanity
   * check it against calculators that only offer a dropdown.
   */
  effectiveMultiplier: number;
  /** Plus or minus 10%, the honest spread on any equation-based estimate. */
  range: { low: number; high: number };
}

export function calculateTdee(input: TdeeInput): TdeeResult {
  const { bmr, equation, reason } = estimateBmr(input);
  const band = STEP_BANDS.find((b) => b.id === input.activity.stepBand) ?? STEP_BANDS[1];
  const baseline = bmr * band.factor;
  const training = trainingKcalPerDay(input.activity.sessions, input.weightKg);
  const maintenance = baseline + training;
  // The band is derived from the rounded figure, not the raw one, so the three
  // numbers the page prints agree with each other. Taking 10% of the unrounded
  // value can land a kilocalorie away from 10% of the number on screen, which
  // looks like a bug to anyone who checks it with a calculator.
  const rounded = Math.round(maintenance);
  return {
    bmr: Math.round(bmr),
    equation,
    equationReason: reason,
    baselineKcal: Math.round(baseline),
    trainingKcal: Math.round(training),
    maintenance: rounded,
    effectiveMultiplier: round(maintenance / bmr, 2),
    range: { low: Math.round(rounded * 0.9), high: Math.round(rounded * 1.1) },
  };
}

/* -------------------------------------------------------------------------- */
/* Goals                                                                       */
/* -------------------------------------------------------------------------- */

export type Goal = "cut" | "maintain" | "lean-gain";

export interface GoalTarget {
  goal: Goal;
  label: string;
  calories: number;
  /** Expected weekly change in kg. Negative for a cut. */
  weeklyChangeKg: number;
  /** The same rate as a share of bodyweight, which is how it is capped. */
  weeklyChangePct: number;
  /** True when a safeguarding floor moved this number. */
  floored: boolean;
  /** Set when the goal is unavailable, e.g. a cut for an under-18. */
  blockedReason?: string;
}

export interface GoalInput {
  maintenance: number;
  weightKg: number;
  age: number;
  sex: BiologicalSex;
  /** Desired loss rate as a share of bodyweight per week, before capping. */
  cutRatePct?: number;
  /** Desired gain rate as a share of bodyweight per week, before capping. */
  gainRatePct?: number;
}

/**
 * The three calorie targets, each with the floors already applied.
 *
 * Default rates are 0.5% of bodyweight per week to lose (fast enough to see
 * progress, slow enough to keep lean mass) and 0.25% to gain (fast enough to
 * add muscle, slow enough that most of it is not fat).
 */
export function calculateGoals(input: GoalInput): GoalTarget[] {
  const { maintenance, weightKg, age, sex } = input;
  const targets: GoalTarget[] = [];

  const cutRate = clampWeeklyRatePct(input.cutRatePct ?? 0.5, "lose");
  const cutKgPerWeek = (weightKg * cutRate) / 100;
  const cutDeficit = (cutKgPerWeek * KCAL_PER_KG) / 7;
  if (mayCut(age)) {
    const floored = applyCalorieFloor(maintenance - cutDeficit, maintenance, sex);
    const actualDeficit = maintenance - floored.calories;
    const actualKgPerWeek = (actualDeficit * 7) / KCAL_PER_KG;
    targets.push({
      goal: "cut",
      label: "Lose fat",
      calories: floored.calories,
      weeklyChangeKg: -round(actualKgPerWeek, 2),
      weeklyChangePct: weightKg > 0 ? round((actualKgPerWeek / weightKg) * 100, 2) : 0,
      floored: floored.floored,
    });
  } else {
    targets.push({
      goal: "cut",
      label: "Lose fat",
      calories: Math.round(maintenance),
      weeklyChangeKg: 0,
      weeklyChangePct: 0,
      floored: false,
      blockedReason:
        "Not shown under 18. Cutting calories while you are still growing is a decision for a GP or a dietitian.",
    });
  }

  targets.push({
    goal: "maintain",
    label: "Maintain",
    calories: Math.round(maintenance),
    weeklyChangeKg: 0,
    weeklyChangePct: 0,
    floored: false,
  });

  const gainRate = clampWeeklyRatePct(input.gainRatePct ?? 0.25, "gain");
  const gainKgPerWeek = (weightKg * gainRate) / 100;
  const surplus = (gainKgPerWeek * KCAL_PER_KG) / 7;
  targets.push({
    goal: "lean-gain",
    label: "Build muscle",
    calories: Math.round(maintenance + surplus),
    weeklyChangeKg: round(gainKgPerWeek, 2),
    weeklyChangePct: round(gainRate, 2),
    floored: false,
  });

  return targets;
}

/* -------------------------------------------------------------------------- */
/* Macros                                                                      */
/* -------------------------------------------------------------------------- */

export interface MacroInput {
  calories: number;
  weightKg: number;
  goal: Goal;
  /** When known, protein is set from lean mass instead of bodyweight. */
  bodyFatPct?: number | null;
}

export interface MacroSplit {
  proteinG: number;
  fatG: number;
  carbG: number;
  /** The per-kg figure used, so the page can show where protein came from. */
  proteinPerKg: number;
  proteinBasis: "lean mass" | "bodyweight";
}

/**
 * Protein, fat and carbs for a calorie target.
 *
 * Protein follows the ISSN position stand: 1.4 to 2.0 g/kg/day covers most
 * trainees, and the top of that range or above is worth holding while in a
 * deficit, where protein is what protects lean mass. When body fat is known the
 * figure is set per kg of lean mass instead, which stops the number running
 * away for heavier users.
 *
 * Fat is floored at 0.6 g/kg for hormonal health rather than being left as a
 * free percentage, and carbs take whatever calories remain, because carbs are
 * the lever that should absorb the difference between a cut and a bulk.
 */
export function calculateMacros(input: MacroInput): MacroSplit {
  const { calories, weightKg, goal, bodyFatPct } = input;
  const hasBodyFat =
    typeof bodyFatPct === "number" &&
    Number.isFinite(bodyFatPct) &&
    bodyFatPct > 0 &&
    bodyFatPct < 60;
  const leanMassKg = hasBodyFat ? weightKg * (1 - bodyFatPct / 100) : weightKg;

  const proteinPerKg = hasBodyFat ? (goal === "cut" ? 2.4 : 2.0) : goal === "cut" ? 2.0 : 1.7;

  const proteinG = Math.round(proteinPerKg * leanMassKg);
  const fatG = Math.max(Math.round((calories * 0.25) / 9), Math.round(0.6 * weightKg));
  const remaining = calories - proteinG * 4 - fatG * 9;
  const carbG = Math.max(0, Math.round(remaining / 4));

  return {
    proteinG,
    fatG,
    carbG,
    proteinPerKg,
    proteinBasis: hasBodyFat ? "lean mass" : "bodyweight",
  };
}

/* -------------------------------------------------------------------------- */
/* Self-correction                                                             */
/* -------------------------------------------------------------------------- */

export interface AdjustmentInput {
  /** Average weekly change actually observed, in kg. Negative for loss. */
  observedKgPerWeek: number;
  /** Weekly change the plan expected, in kg. Negative for loss. */
  targetKgPerWeek: number;
}

/**
 * How many calories to add or remove after two to three weeks of real data.
 *
 * This is the step almost no calculator includes, and it is the one that
 * actually fixes the estimate. Any equation is a starting point; the scale is
 * the measurement. Two weeks minimum, because water weight swamps anything
 * shorter.
 */
export function calorieAdjustment(input: AdjustmentInput): number {
  const gap = input.targetKgPerWeek - input.observedKgPerWeek;
  return Math.round((gap * KCAL_PER_KG) / 7);
}
