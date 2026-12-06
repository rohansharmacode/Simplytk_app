/**
 * Digit Match: a string of digits at the top, five near copies below, pick
 * the one that is identical before the clock runs out. Candidates report it
 * in trading game batteries (as Code Compare or Comparisons), with a clock
 * that shortens as the game goes on.
 *
 * Pure so the page stays a thin shell and the tests can check every round
 * has exactly one right answer.
 */

export const DIGIT_MATCH_ROUNDS = 30;
export const DIGIT_MATCH_LENGTH = 7;
export const DIGIT_MATCH_OPTIONS = 5;
/** Seconds on the first code and on the last; the ones between sit on the line. */
export const DIGIT_MATCH_FIRST_SECONDS = 5;
export const DIGIT_MATCH_LAST_SECONDS = 3;

export const DIGIT_MATCH_CORRECT_POINTS = 10;
export const DIGIT_MATCH_SPEED_POINTS = 10;
export const DIGIT_MATCH_WRONG_COST = 5;
export const DIGIT_MATCH_MAX_SCORE =
  DIGIT_MATCH_ROUNDS * (DIGIT_MATCH_CORRECT_POINTS + DIGIT_MATCH_SPEED_POINTS);

export interface DigitMatchRound {
  code: string;
  /** Five candidates, exactly one identical to `code`. */
  options: string[];
}

/** Digits a quick eye confuses, so a swap between them is the hard kind of wrong. */
const LOOKALIKES: Record<string, string[]> = {
  "0": ["8", "6"],
  "1": ["7"],
  "2": ["7", "5"],
  "3": ["8"],
  "4": ["9"],
  "5": ["6", "3"],
  "6": ["5", "9"],
  "7": ["1"],
  "8": ["3", "0"],
  "9": ["6", "4"],
};

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/** One near copy: two neighbours swapped, or one digit turned into another. */
function nearCopy(code: string, random: () => number): string {
  const position = Math.floor(random() * code.length);
  if (random() < 0.4 && position < code.length - 1 && code[position] !== code[position + 1]) {
    return code.slice(0, position) + code[position + 1] + code[position] + code.slice(position + 2);
  }
  const replacement =
    random() < 0.7
      ? pick(LOOKALIKES[code[position]], random)
      : pick(
          [..."0123456789"].filter((digit) => digit !== code[position]),
          random,
        );
  return code.slice(0, position) + replacement + code.slice(position + 1);
}

export function generateDigitMatch(random: () => number = Math.random): DigitMatchRound {
  const code = Array.from({ length: DIGIT_MATCH_LENGTH }, () =>
    String(Math.floor(random() * 10)),
  ).join("");
  const wrong = new Set<string>();
  while (wrong.size < DIGIT_MATCH_OPTIONS - 1) {
    const copy = nearCopy(code, random);
    if (copy !== code) wrong.add(copy);
  }
  const options = [code, ...wrong];
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { code, options };
}

/** Seconds allowed on a round, counted from zero: five on the first, three on the last. */
export function roundSeconds(round: number): number {
  const share = Math.min(1, Math.max(0, round / (DIGIT_MATCH_ROUNDS - 1)));
  return DIGIT_MATCH_FIRST_SECONDS - (DIGIT_MATCH_FIRST_SECONDS - DIGIT_MATCH_LAST_SECONDS) * share;
}

export type DigitMatchOutcome = "right" | "wrong" | "timeout";

/**
 * Points for one round: ten for the right one plus up to ten for the share
 * of the clock left, five off for a wrong pick so guessing one in five does
 * not pay, and nothing for letting the clock run out.
 */
export function roundPoints(outcome: DigitMatchOutcome, shareLeft: number): number {
  if (outcome === "timeout") return 0;
  if (outcome === "wrong") return -DIGIT_MATCH_WRONG_COST;
  const share = Math.min(1, Math.max(0, shareLeft));
  return DIGIT_MATCH_CORRECT_POINTS + Math.round(DIGIT_MATCH_SPEED_POINTS * share);
}

/* -------------------------------------------------------------------------
 * App only: the result line, as the site's page words it.
 * ---------------------------------------------------------------------- */

export interface DigitMatchRoundResult {
  outcome: DigitMatchOutcome;
  /** Seconds taken, for a round that was answered. */
  taken: number | null;
  points: number;
}

/** The run's total (never below zero), the counts line and the site's one line of advice. */
export function digitMatchSummary(results: readonly DigitMatchRoundResult[]): { total: number; detail: string } {
  const total = Math.max(
    0,
    results.reduce((sum, item) => sum + item.points, 0),
  );
  const right = results.filter((item) => item.outcome === "right");
  const wrong = results.filter((item) => item.outcome === "wrong").length;
  const timeouts = results.filter((item) => item.outcome === "timeout").length;
  const average =
    right.length > 0 ? right.reduce((sum, item) => sum + (item.taken ?? 0), 0) / right.length : null;
  const counts = `${right.length} right, ${wrong} wrong, ${timeouts} timed out${
    average != null ? `, ${average.toFixed(1)}s per right answer` : ""
  }.`;
  const advice =
    wrong > timeouts
      ? "Check before you tap."
      : timeouts > 3
        ? "Check the code in two chunks."
        : "Accurate. Now push the speed.";
  return { total, detail: `${counts} ${advice}` };
}
