/**
 * Safeguarding rules for every tool that touches bodyweight, calories or body
 * composition.
 *
 * A large share of this site's audience is 16 to 18 years old, and calorie and
 * body-composition calculators are a documented route into disordered eating
 * for exactly that group. Competing calculators handle this with a line of
 * small print under the result, which does nothing, because the number is what
 * people act on.
 *
 * So the rules live here, inside the calculation, and every tool applies them
 * before it returns anything:
 *
 *  * Calorie targets are floored, and the floor is reported alongside the
 *    number so the user can see that a limit was applied rather than silently
 *    receiving a clamped figure.
 *  * Rates of weight change are expressed as a share of bodyweight per week and
 *    capped, so the aggressive end of the range is unreachable rather than
 *    merely discouraged.
 *  * Under-18 inputs switch the tools out of deficit mode entirely. Restricting
 *    during growth is a clinical decision, not something a web page should hand
 *    out, so those users get maintenance and training guidance instead.
 *  * Nothing anywhere outputs an "ideal weight" or a target body fat.
 *
 * Floors follow NHS guidance rather than the 1200/1500 kcal numbers US
 * calculators default to: the NHS weight-loss plan starts adults at roughly
 * 1400 kcal for women and 1900 kcal for men, and treats 500 to 1000 kcal/day as
 * the safe deficit band.
 */

export type BiologicalSex = "male" | "female";

/** UK eating disorder charity, surfaced on every page that touches bodyweight. */
export const BEAT_HELPLINE = {
  name: "Beat",
  description: "the UK's eating disorder charity",
  phone: "0808 801 0677",
  url: "https://www.beateatingdisorders.org.uk/get-information-and-support/get-help-for-myself/",
} as const;

/** Youngest age the calorie tools will produce a deficit for. */
export const ADULT_AGE = 18;

/** Youngest age the tools will accept at all. */
export const MIN_AGE = 13;
export const MAX_AGE = 100;

/**
 * NHS-aligned daily calorie floors. No tool returns a target below these, no
 * matter what the inputs say.
 */
export const CALORIE_FLOOR: Record<BiologicalSex, number> = {
  female: 1400,
  male: 1900,
};

/** Widest deficit the tools will ever apply, from NHS safe-deficit guidance. */
export const MAX_DEFICIT_KCAL = 1000;

/**
 * Weekly rate caps as a share of bodyweight. Losing faster than 1% a week costs
 * lean mass in trained lifters; gaining faster than 0.5% is mostly fat.
 */
export const MAX_LOSS_RATE_PCT = 1.0;
export const MAX_GAIN_RATE_PCT = 0.5;

export interface CalorieFloorResult {
  /** The target after every floor has been applied. */
  calories: number;
  /** True when a floor changed the number, so the UI can explain why. */
  floored: boolean;
  /** The binding floor, for the explanation shown to the user. */
  floorApplied: number;
}

/**
 * Apply the calorie floors to a proposed target.
 *
 * Two floors bind, whichever is higher: the absolute NHS-aligned floor for the
 * user's sex, and maintenance minus the widest safe deficit. The second one
 * matters for larger or very active users, whose maintenance can be high enough
 * that a percentage-based deficit would blow past 1000 kcal while still sitting
 * comfortably above the absolute floor.
 */
export function applyCalorieFloor(
  proposed: number,
  maintenance: number,
  sex: BiologicalSex,
): CalorieFloorResult {
  const floor = Math.max(CALORIE_FLOOR[sex], Math.round(maintenance - MAX_DEFICIT_KCAL));
  if (proposed >= floor) {
    return { calories: Math.round(proposed), floored: false, floorApplied: floor };
  }
  return { calories: floor, floored: true, floorApplied: floor };
}

/** Clamp a weekly rate of change, given as a percentage of bodyweight. */
export function clampWeeklyRatePct(ratePct: number, direction: "lose" | "gain"): number {
  const cap = direction === "lose" ? MAX_LOSS_RATE_PCT : MAX_GAIN_RATE_PCT;
  return Math.min(Math.max(Math.abs(ratePct), 0), cap);
}

export type AgeGate = "adult" | "under-18" | "out-of-range";

/**
 * How a given age changes what the tools are allowed to return.
 *
 * Under 18 is not a refusal. Refusing outright just sends someone to a worse
 * calculator with no floors at all, so the tools still run and still show
 * maintenance and protein, they just will not produce a deficit.
 */
export function ageGate(age: number): AgeGate {
  if (!Number.isFinite(age) || age < MIN_AGE || age > MAX_AGE) return "out-of-range";
  return age < ADULT_AGE ? "under-18" : "adult";
}

/** True when the tools may produce a calorie deficit for this age. */
export function mayCut(age: number): boolean {
  return ageGate(age) === "adult";
}

export const UNDER_18_NOTICE =
  "You are under 18, so this page shows your maintenance calories and protein target only, not a weight-loss target. Your body is still growing, and cutting calories during that is a decision for a GP or a registered dietitian, not a calculator. Everything else here still works: train, eat enough, and the physique follows.";
