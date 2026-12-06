// Copied from the website (simplytk-mentor-hub src/lib/fermi-game.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * Fermi estimation game for OA prep. Players answer order-of-magnitude
 * questions with a 90% confidence interval: tight when they know, wide when
 * they don't. Scoring rewards capturing the true value with the tightest
 * interval, on a log scale, so calibration beats blind guessing.
 *
 * The questions live in fermi-bank.ts: a 500-question bank modelled on the
 * estimation questions trading interviews use.
 */

import { FERMI_QUESTIONS, type FermiQuestion } from "./fermi-bank";

export { FERMI_QUESTIONS, type FermiQuestion };

export const FERMI_GAME_QUESTIONS = 8;
export const FERMI_QUESTION_SECONDS = 45;
/** Maximum points per question; game max = questions x this. */
export const FERMI_MAX_POINTS = 100;

/** Draw `count` distinct random questions. */
export function drawFermiQuestions(count: number): FermiQuestion[] {
  const pool = [...FERMI_QUESTIONS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export interface FermiScore {
  captured: boolean;
  points: number;
}

/**
 * Score a 90% confidence interval [low, high]. Missing the true value scores
 * zero. Capturing it scores on how tight the interval is, on a log scale:
 * a 1x interval (low = high = answer) scores 100, each order of magnitude of
 * width costs 25 points, floored at 5 for any capture.
 */
export function scoreFermiAnswer(question: FermiQuestion, low: number, high: number): FermiScore {
  if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high < low) {
    return { captured: false, points: 0 };
  }
  const captured = question.answer >= low && question.answer <= high;
  if (!captured) return { captured: false, points: 0 };
  const width = Math.log10(high / low);
  const points = Math.max(5, Math.round(FERMI_MAX_POINTS - 25 * width));
  return { captured: true, points };
}
