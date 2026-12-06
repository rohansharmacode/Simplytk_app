// From the website (simplytk-mentor-hub src/lib/sig-papers.ts), kept in step with it so the app
// and the site draw and mark the same way.
/**
 * The SIG-style papers' settings: three practice tests in the shape of the
 * online assessments Susquehanna (SIG) sends, each harder than the real one.
 *
 * - Equity/Macro: ten sections in 23 minutes, as the 2027 Europe invitation
 *   sets out ("10 sections", one clock for the whole assessment, free
 *   movement between sections, probability, logic and problem solving). The
 *   invitation does not say what each section holds; one question each is
 *   our reading of SIG's other HackerRank papers.
 * - Quant: the Problem Solving Assessment, 17 questions in 60 minutes in a
 *   single section with typed exact answers, as candidates report it.
 * - Equity Research: the finance paper, 24 questions in 24 minutes,
 *   probability and fair value first, then corporate finance and market
 *   judgement, as the newest candidate report has it.
 *
 * What is copied is how the tests behave: one clock for the paper, free
 * movement between questions, a flag to come back to one later, answers typed
 * into boxes in fixed formats or picked from a list, nothing marked until the
 * end, and a paper you need not finish. The questions are ours (sig-style.ts
 * draws them), and docs/sig-style-assessment.md records the sources.
 *
 * Kept apart from the question banks so the server's score registry and the
 * pages that only link to the papers do not load them.
 */

import { sigAnswerCorrect, type SigItem } from "./sig-items";

export const SIG_PAPER_KEYS = ["equity-macro", "quant", "equity-research"] as const;
export type SigPaperKey = (typeof SIG_PAPER_KEYS)[number];

export interface SigPaperSpec {
  key: SigPaperKey;
  /** The leaderboard and session key. */
  game: string;
  /** The page the paper is sat on. */
  path: string;
  /** The page's name for it. */
  title: string;
  /** Short name for lists and the switcher. */
  short: string;
  /** Seconds on the clock for the whole paper. */
  seconds: number;
  /** Questions on the paper. */
  count: number;
  /** Sections the paper is split into, of equal size. */
  sections: number;
  /** What candidates report of the real test, in a sentence. */
  reported: string;
  /** How ours is harder, in a sentence. */
  harder: string;
  /** What the questions cover, for the page. */
  covers: string;
}

export const SIG_PAPERS: Record<SigPaperKey, SigPaperSpec> = {
  "equity-macro": {
    key: "equity-macro",
    game: "sig_equity_macro",
    path: "/sig-style-assessment/equity-macro",
    title: "SIG-Style Equity/Macro Assessment",
    short: "Equity/Macro",
    seconds: 23 * 60,
    count: 10,
    sections: 10,
    reported:
      "Ten sections on one 23 minute clock for the whole assessment, with free movement between sections, a calculator, pen and paper allowed, and no need to finish every question.",
    harder:
      "Every section is a multi-step question: a three-branch fair value, a rate decision priced from futures, two screens in a row, a logic puzzle where every clue counts, and so on.",
    covers:
      "Fair value around events, market-implied probability, conditional probability, logic, counting, the value of a choice, rates and time, a dice game, geometric probability and sequential bets.",
  },
  quant: {
    key: "quant",
    game: "sig_quant",
    path: "/sig-style-assessment/quant",
    title: "SIG-Style Quant Assessment",
    short: "Quant",
    seconds: 60 * 60,
    count: 17,
    sections: 1,
    reported:
      "The Problem Solving Assessment: 17 questions in 60 minutes in one section, exact answers typed into boxes, free movement between questions, a calculator, pen and paper allowed.",
    harder:
      "The same seventeen topics in the reported order, each a step harder: four animals instead of three, six people at the table instead of five, a five by five grid instead of four by four, two things that can sell out instead of one.",
    covers:
      "Simultaneous equations, seating logic, a survey table with missing entries, a balanced mobile, Bayes, dice payouts, stock-outs, truth-tellers and liars, river current, arrangements, a two-race bet, spinners, overlapping windows, a skyscraper grid, matching pairs, bold play and lattice paths.",
  },
  "equity-research": {
    key: "equity-research",
    game: "sig_equity_research",
    path: "/sig-style-assessment/equity-research",
    title: "SIG-Style Equity Research Assessment",
    short: "Equity Research",
    seconds: 24 * 60,
    count: 24,
    sections: 1,
    reported:
      "The quantitative and finance assessment for equity research: 23 to 24 questions in 24 to 25 minutes, fair value and probability first, then corporate finance, multiples and market judgement.",
    harder:
      "Three-branch event trees, implied probabilities with three outcomes, dividends with two deal dates, a one-off to strip out, net debt in the purchase multiple, and judgement questions that turn on a second-order effect.",
    covers:
      "Fair value of stocks and contracts around events, implied probabilities and prices, dividends, expected values, a survey table, purchase multiples, incremental margins, accounting and cash flow, deals, events and macro.",
  },
};

/** The page that lists the three papers. */
export const SIG_HUB_PATH = "/sig-style-assessment";

export const SIG_GAME_KEYS: readonly string[] = SIG_PAPER_KEYS.map((key) => SIG_PAPERS[key].game);

export function isSigPaperKey(value: unknown): value is SigPaperKey {
  return typeof value === "string" && (SIG_PAPER_KEYS as readonly string[]).includes(value);
}

/** The paper behind a session key, or null. */
export function sigPaperForGame(game: string): SigPaperSpec | null {
  const key = SIG_PAPER_KEYS.find((paper) => SIG_PAPERS[paper].game === game);
  return key ? SIG_PAPERS[key] : null;
}

/** Questions in each section of a paper. */
function perSection(key: SigPaperKey): number {
  const spec = SIG_PAPERS[key];
  return Math.ceil(spec.count / spec.sections);
}

/** The section a question sits in, counted from zero. */
export function sigSectionOf(key: SigPaperKey, index: number): number {
  return Math.floor(index / perSection(key));
}

/** The question indexes in a section, counted from zero. */
export function sigSectionQuestions(key: SigPaperKey, section: number): number[] {
  const size = perSection(key);
  const start = section * size;
  const length = Math.max(0, Math.min(size, SIG_PAPERS[key].count - start));
  return Array.from({ length }, (_, i) => start + i);
}

/** The mark for a paper: one point for each right answer; blanks and wrong answers score nothing. */
export function scoreSigPaper(
  items: readonly SigItem[],
  answers: ReadonlyMap<number, string>,
): { correct: number; attempted: number } {
  let correct = 0;
  let attempted = 0;
  items.forEach((item, index) => {
    const answer = answers.get(index);
    if (answer == null || answer === "") return;
    attempted += 1;
    if (sigAnswerCorrect(item, answer)) correct += 1;
  });
  return { correct, attempted };
}
