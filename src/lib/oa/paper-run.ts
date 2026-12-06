// Copied from the website (simplytk-mentor-hub src/lib/paper-run.ts) so the drill plays the same
// questions and marking on the phone. Keep it in step with the site when the site changes.

/**
 * A run sat as a paper: every statement can be gone back to and its answer
 * changed until the paper is submitted, the way Aon's scales tests work (a
 * numbered grid and arrows beside the statement, per Aon's practice material
 * and a client guide with screenshots; docs/oa-interface-research.md).
 *
 * The ranked statement drills cannot run this way: the server replays their
 * answers in the order the statements were issued, one answer each. So a
 * paper run is marked on the page, from the last answer left on each
 * statement, and stays off the leaderboard.
 */

/** Where a question stands: picked, seen and left, or not reached yet. */
export type ExamQuestionState = "answered" | "skipped" | "unseen";

export interface PaperProblem<A, T> {
  answer: A;
  /** The tab that holds the evidence. */
  tab: T;
}

export interface PaperReviewItem<P, A, T> {
  problem: P;
  /** What was left on the statement, or null when it was left blank. */
  picked: A | null;
  /** The tab open when that answer was given, or null for a blank. */
  openTab: T | null;
}

export interface PaperTally<P, A, T> {
  correct: number;
  wrong: number;
  blank: number;
  /** Answers given with the tab that held the evidence open. */
  onTab: number;
  /** Every statement not answered correctly, in paper order. */
  review: PaperReviewItem<P, A, T>[];
}

/** Marks a paper from the answer left on each statement. */
export function tallyPaper<P extends PaperProblem<A, T>, A, T>(
  problems: readonly P[],
  picks: readonly (A | null)[],
  openTabs: readonly (T | null)[],
): PaperTally<P, A, T> {
  const tally: PaperTally<P, A, T> = { correct: 0, wrong: 0, blank: 0, onTab: 0, review: [] };
  problems.forEach((problem, i) => {
    const picked = picks[i] ?? null;
    const openTab = picked === null ? null : (openTabs[i] ?? null);
    if (picked === null) {
      tally.blank += 1;
      tally.review.push({ problem, picked, openTab });
      return;
    }
    if (openTab === problem.tab) tally.onTab += 1;
    if (picked === problem.answer) {
      tally.correct += 1;
    } else {
      tally.wrong += 1;
      tally.review.push({ problem, picked, openTab });
    }
  });
  return tally;
}

/**
 * Where each statement stands for the numbered grid: answered, seen and left
 * (skipped), or not reached. The one on screen is not "skipped" until it is
 * left without an answer.
 */
export function paperStates(
  picks: readonly unknown[],
  seen: readonly boolean[],
  current: number,
): ExamQuestionState[] {
  return picks.map((pick, i) =>
    pick != null ? "answered" : seen[i] && i !== current ? "skipped" : "unseen",
  );
}
