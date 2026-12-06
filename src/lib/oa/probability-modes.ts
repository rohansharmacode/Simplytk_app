// Copied from the website (simplytk-mentor-hub src/lib/probability-modes.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * The two ways the Probability drill runs. Kept out of the component file so
 * the routes can import a mode without importing the drill.
 */

import {
  generateProbabilitySession,
  PROBABILITY_DURATION,
  type ProbabilityNotation,
  type ProbabilityProblem,
} from "./probability-bank";
import {
  generateProbabilityHardSession,
  PROBABILITY_HARD_QUESTIONS,
  PROBABILITY_HARD_SECONDS_PER_QUESTION,
} from "./probability-hard-bank";

/**
 * The two ways the drill runs.
 *
 * The ramped drill is one six minute clock over as many questions as it
 * reaches, with the right option shown after each pick. The hard mode is the
 * format of the real round: a fixed number of questions, each on its own
 * clock that skips the question when it runs out, no feedback until the end,
 * round options far enough apart to estimate between, the closest of them
 * rather than the exact value, and probabilities written as decimals.
 */
export interface ProbabilityMode {
  game: "probability" | "probability_hard";
  event: "probability_game" | "probability_hard_game";
  title: string;
  clock:
    | { kind: "run"; seconds: number }
    | { kind: "question"; seconds: number; questions: number };
  generate: () => ProbabilityProblem[];
  /** Show which option was right after each pick. */
  feedback: boolean;
  /** Offer exam conditions (full screen, tab switches logged). */
  exam: boolean;
  /** The options are round values and the right one is the closest, not the exact answer. */
  closest: boolean;
  /** How probabilities are shown: the real hard round writes them as decimals. */
  notation: ProbabilityNotation;
}

export const PROBABILITY_STANDARD: ProbabilityMode = {
  game: "probability",
  event: "probability_game",
  title: "Probability",
  clock: { kind: "run", seconds: PROBABILITY_DURATION },
  generate: () => generateProbabilitySession(),
  feedback: true,
  exam: false,
  closest: false,
  notation: "percent",
};

export const PROBABILITY_HARD: ProbabilityMode = {
  game: "probability_hard",
  event: "probability_hard_game",
  title: "Probability (Hard)",
  clock: {
    kind: "question",
    seconds: PROBABILITY_HARD_SECONDS_PER_QUESTION,
    questions: PROBABILITY_HARD_QUESTIONS,
  },
  generate: () => generateProbabilityHardSession(),
  feedback: false,
  exam: true,
  closest: true,
  notation: "decimal",
};

/** The whole window a run can take, which is what the session is opened for. */
export function totalSeconds(mode: ProbabilityMode): number {
  return mode.clock.kind === "run" ? mode.clock.seconds : mode.clock.seconds * mode.clock.questions;
}
