/**
 * The reward stages: four names for where a student's readiness score
 * (readinessFrom in src/lib/journey/weekly.ts, 0 to 100) has got to. Pure
 * data and arithmetic, so the page, the 3D figures and the plain fallback
 * all read the same thresholds.
 */

export type RewardStageId = "over" | "mid" | "cracked" | "goat";

export interface RewardStage {
  id: RewardStageId;
  label: string;
  /** The lowest score that reaches this stage. */
  min: number;
  /** The highest score still in this stage. */
  max: number;
  /** One line on what the stage means. */
  description: string;
  /** A few words for under the stage's name. */
  caption: string;
  /** What reaching the stage gives you, shown in the stage journey. */
  perks: readonly string[];
}

export const REWARD_STAGES: readonly RewardStage[] = [
  {
    id: "over",
    label: "Cooked",
    min: 0,
    max: 24,
    description: "The start. Every drill, CV pass and application moves you off it.",
    caption: "Where everyone starts",
    perks: ["Rusted, cracked stage coin", "Cooked badge in the header"],
  },
  {
    id: "mid",
    label: "Mid",
    min: 25,
    max: 74,
    description: "Moving. The basics are in place and the score is climbing.",
    caption: "Climbing",
    perks: ["Tarnished silver stage coin", "Mid badge in the header"],
  },
  {
    id: "cracked",
    label: "Cracked",
    min: 75,
    max: 94,
    description: "The top quarter. Ready for most application rounds.",
    caption: "Top quarter",
    perks: [
      "Polished gold stage coin",
      "Cracked badge in the header",
      "A place in the top quarter of readiness",
    ],
  },
  {
    id: "goat",
    label: "Goat",
    min: 95,
    max: 100,
    description: "The very top. Every track you chose is close to full marks.",
    caption: "The very top",
    perks: [
      "Platinum coin with a sapphire dumbbell",
      "Goat badge in the header",
      "Proof every track you chose is close to full marks",
    ],
  },
];

/** A score as the stages read it: a whole number from 0 to 100. */
export function clampScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.min(100, Math.max(0, Math.round(score)));
}

/** The stage a readiness score sits in. */
export function stageFor(score: number): RewardStage {
  const value = clampScore(score);
  for (let i = REWARD_STAGES.length - 1; i >= 0; i--) {
    if (value >= REWARD_STAGES[i].min) return REWARD_STAGES[i];
  }
  return REWARD_STAGES[0];
}

/** Where a stage sits in the order, 0 for Cooked to 3 for Goat. */
export function stageIndex(id: RewardStageId): number {
  return REWARD_STAGES.findIndex((stage) => stage.id === id);
}

export interface NextStage {
  stage: RewardStage;
  /** Points still needed to reach it. Always at least 1. */
  points: number;
}

/** The next stage up and how many points it takes, or null at Goat. */
export function nextStageFor(score: number): NextStage | null {
  const current = stageFor(score);
  const next = REWARD_STAGES[stageIndex(current.id) + 1];
  if (!next) return null;
  return { stage: next, points: next.min - clampScore(score) };
}

/** How far through its own stage a score is, 0 to 1 (1 at Goat's top). */
export function progressInStage(score: number): number {
  const value = clampScore(score);
  const stage = stageFor(value);
  const next = REWARD_STAGES[stageIndex(stage.id) + 1];
  const top = next ? next.min : stage.max;
  if (top <= stage.min) return 1;
  return Math.min(1, (value - stage.min) / (top - stage.min));
}
