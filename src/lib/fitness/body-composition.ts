/**
 * Body composition: the US Navy tape method and fat-free mass index.
 *
 * Two things separate this from the calculators it competes with.
 *
 * The first is honesty about error. The Navy method lands within about 3 to 4
 * percentage points of a DEXA scan for most people and drifts further for the
 * very lean, and consumer bioimpedance scales are worse again at 5 to 10
 * points. Reporting "17.3%" from a tape measure implies a precision that does
 * not exist, so everything here returns a band and says what produced it.
 *
 * The second is what gets emphasised. Body fat percentage is the number people
 * fixate on and the least useful one to chase; FFMI is the number that tells a
 * lifter something actionable, because it describes how much muscle they carry
 * for their height and what is realistically left to gain. So FFMI leads, body
 * fat is an input to it, and nothing on this page ever suggests a target body
 * fat to hit. See ./safeguarding.ts for why that rule exists.
 */

import type { BiologicalSex } from "@/lib/fitness/safeguarding";
import { round } from "@/lib/fitness/units";

export interface NavyInput {
  sex: BiologicalSex;
  heightCm: number;
  /** At the navel for men, at the narrowest point for women. */
  waistCm: number;
  /** Just below the larynx. */
  neckCm: number;
  /** At the widest point. Women only. */
  hipCm?: number;
}

export interface BodyFatResult {
  bodyFatPct: number;
  /** The plus or minus 3 to 4 point band the method actually carries. */
  low: number;
  high: number;
  method: "us-navy";
}

/**
 * US Navy circumference method.
 *
 * Returns null when the measurements cannot produce a real answer, which
 * happens when the waist is not larger than the neck. Competing calculators
 * tend to return NaN or a negative percentage here.
 */
export function navyBodyFat(input: NavyInput): BodyFatResult | null {
  const { sex, heightCm, waistCm, neckCm, hipCm } = input;
  if (![heightCm, waistCm, neckCm].every((v) => Number.isFinite(v) && v > 0)) return null;

  let raw: number;
  if (sex === "male") {
    const girth = waistCm - neckCm;
    if (girth <= 0) return null;
    raw = 495 / (1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    if (!Number.isFinite(hipCm) || (hipCm ?? 0) <= 0) return null;
    const girth = waistCm + (hipCm as number) - neckCm;
    if (girth <= 0) return null;
    raw = 495 / (1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(heightCm)) - 450;
  }

  if (!Number.isFinite(raw) || raw <= 0 || raw >= 70) return null;

  const bodyFatPct = round(raw, 1);
  return {
    bodyFatPct,
    low: round(Math.max(0, bodyFatPct - 3.5), 1),
    high: round(bodyFatPct + 3.5, 1),
    method: "us-navy",
  };
}

/* -------------------------------------------------------------------------- */
/* Fat-free mass index                                                         */
/* -------------------------------------------------------------------------- */

export interface FfmiInput {
  weightKg: number;
  heightCm: number;
  bodyFatPct: number;
}

export interface FfmiResult {
  leanMassKg: number;
  ffmi: number;
  /**
   * FFMI adjusted to a standard 1.8 m frame, so tall and short lifters can be
   * compared. This is the figure the research is quoted against and the one
   * most calculators quietly omit.
   */
  normalisedFfmi: number;
  /** Band implied by the error on the body-fat input feeding it. */
  low: number;
  high: number;
}

/** FFMI, plus the height-normalised version and an honest error band. */
export function calculateFfmi(input: FfmiInput): FfmiResult | null {
  const { weightKg, heightCm, bodyFatPct } = input;
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;
  if (!Number.isFinite(heightCm) || heightCm <= 0) return null;
  if (!Number.isFinite(bodyFatPct) || bodyFatPct < 0 || bodyFatPct >= 70) return null;

  const heightM = heightCm / 100;
  const leanMassKg = weightKg * (1 - bodyFatPct / 100);
  const ffmi = leanMassKg / heightM ** 2;
  const normalised = ffmi + 6.1 * (1.8 - heightM);

  // A 3.5 point error on body fat moves FFMI by roughly weight x 0.035 / h^2.
  const swing = (weightKg * 0.035) / heightM ** 2;

  return {
    leanMassKg: round(leanMassKg, 1),
    ffmi: round(ffmi, 1),
    normalisedFfmi: round(normalised, 1),
    low: round(normalised - swing, 1),
    high: round(normalised + swing, 1),
  };
}

export interface FfmiContext {
  label: string;
  detail: string;
}

/**
 * What an FFMI figure means, in words rather than as a rank.
 *
 * The ceiling comes from Kouri et al. (1995), which found drug-free athletes
 * very rarely exceeded a normalised FFMI of 25, and that number has stood as
 * the practical natural limit for men ever since. It is framed here as useful
 * context on how much is left to gain, never as a target to hit, and there is
 * deliberately no percentile or ranking attached.
 *
 * Women's fat-free mass sits lower for the same training age, so the bands
 * differ. They are descriptive, and there is no equivalent to the Kouri ceiling
 * in the literature for women, so none is invented here.
 */
export function describeFfmi(normalisedFfmi: number, sex: BiologicalSex): FfmiContext {
  if (sex === "male") {
    if (normalisedFfmi < 18) {
      return {
        label: "Early days",
        detail:
          "Below where most men land before training. There is a lot of muscle available here, and the first two years of consistent lifting is when it comes fastest.",
      };
    }
    if (normalisedFfmi < 20) {
      return {
        label: "Trained",
        detail:
          "Above average, and visibly so once body fat comes down. A year or two of consistent work usually lands here.",
      };
    }
    if (normalisedFfmi < 22) {
      return {
        label: "Well trained",
        detail:
          "Several years of consistent lifting and eating enough. Progress from here is measured in years rather than months.",
      };
    }
    if (normalisedFfmi < 25) {
      return {
        label: "Advanced",
        detail:
          "Near the top of what the research sees in drug-free athletes. Kouri et al. found natural lifters very rarely pass 25.",
      };
    }
    return {
      label: "Above the drug-free range",
      detail:
        "Past 25, which drug-free athletes very rarely exceed in the research. Worth double checking your body fat input, because a low estimate inflates this number quickly.",
    };
  }

  if (normalisedFfmi < 14) {
    return {
      label: "Early days",
      detail:
        "Below where most women land before training. Lifting adds strength here faster than almost anything else you can do.",
    };
  }
  if (normalisedFfmi < 16) {
    return {
      label: "Trained",
      detail:
        "Above average, and the range most women reach in the first couple of years of lifting.",
    };
  }
  if (normalisedFfmi < 18) {
    return {
      label: "Well trained",
      detail:
        "Several years of consistent lifting. Muscle at this level is hard-won and slow to add.",
    };
  }
  return {
    label: "Advanced",
    detail:
      "Toward the top of what the research reports for drug-free women. Check your body fat input if this looks higher than expected.",
  };
}

/**
 * How much the measurement method itself can be trusted, so the page can say so
 * next to the number rather than in a footnote.
 */
export const METHOD_ACCURACY = [
  {
    method: "DEXA scan",
    error: "1 to 2 points",
    note: "The reference standard. Worth doing once if you want a real baseline.",
  },
  {
    method: "Tape measure (US Navy)",
    error: "3 to 4 points",
    note: "What this page uses. Free, repeatable, and good enough to track a direction over months.",
  },
  {
    method: "Bathroom scale (bioimpedance)",
    error: "5 to 10 points",
    note: "Moves with how hydrated you are. Useful for trends, close to useless for a single reading.",
  },
] as const;
