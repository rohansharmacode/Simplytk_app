/**
 * Exam conditions for the OA drills.
 *
 * Employers retest online scores in person and find that people who aced a
 * test with a second screen, a calculator tab and a pause button fail when
 * those go. This mode takes them away: the drill runs full screen, there is
 * no pause (there never was), and every time the tab is hidden, the window
 * loses focus or full screen is left, the moment is logged and sent with the
 * answers. The server verifies the run exactly as it verifies any other, so
 * an exam run still ranks; the flag exists so the result can show the gap
 * between the player's open-book and closed-book bests.
 */

export type DistractionType = "hidden" | "blur" | "fullscreen_exit";

export interface DistractionEvent {
  type: DistractionType;
  /** Milliseconds from the start of the run. */
  t: number;
}

export interface DistractionSummary {
  hidden: number;
  blur: number;
  fullscreenExit: number;
  total: number;
}

/** Most events kept per run; a stuck focus loop must not grow the payload. */
export const MAX_DISTRACTION_EVENTS = 200;

/** Drills that offer exam conditions, by server game key, with their page. */
export const EXAM_GAMES: Record<string, string> = {
  sequences: "/sequences",
  sequences_hard: "/sequences-hard",
  probability_hard: "/probability-hard",
  fast_fractions: "/fast-fractions",
  numerical_reasoning: "/numerical-reasoning",
  data_statements: "/data-statements",
  verbal_statements: "/verbal-statements",
  logic_statements: "/logical-statements",
  tmua_logic: "/tmua-logic",
  cognitive_sprint: "/wonderlic-style-test",
  maven_style: "/maven-style-assessment",
  sig_equity_macro: "/sig-style-assessment/equity-macro",
  sig_quant: "/sig-style-assessment/quant",
  sig_equity_research: "/sig-style-assessment/equity-research",
};

export function supportsExamConditions(game: string): boolean {
  return Object.prototype.hasOwnProperty.call(EXAM_GAMES, game);
}

/** The exam game behind a drill page path, or null. */
export function examGameForPath(path: string): string | null {
  for (const [game, gamePath] of Object.entries(EXAM_GAMES)) {
    if (gamePath === path) return game;
  }
  return null;
}

/** Reads ?exam=1 (or true) from a route's search params. */
export function examFromSearch(search: Record<string, unknown>): boolean {
  const value = search.exam;
  return value === true || value === "1" || value === "true";
}

export function summariseDistractions(events: DistractionEvent[]): DistractionSummary {
  const summary: DistractionSummary = { hidden: 0, blur: 0, fullscreenExit: 0, total: 0 };
  for (const event of events) {
    if (event.type === "hidden") summary.hidden += 1;
    else if (event.type === "blur") summary.blur += 1;
    else if (event.type === "fullscreen_exit") summary.fullscreenExit += 1;
    summary.total += 1;
  }
  return summary;
}

/**
 * Validates a distraction log sent by a client. Anything that is not a list
 * of known events with sane times is dropped rather than refused: the log is
 * a record of the player's own run, never a gate on the score.
 */
export function normaliseDistractions(raw: unknown): DistractionEvent[] {
  if (!Array.isArray(raw)) return [];
  const out: DistractionEvent[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { type, t } = item as { type?: unknown; t?: unknown };
    if (type !== "hidden" && type !== "blur" && type !== "fullscreen_exit") continue;
    if (typeof t !== "number" || !Number.isFinite(t) || t < 0) continue;
    out.push({ type, t: Math.round(t) });
    if (out.length >= MAX_DISTRACTION_EVENTS) break;
  }
  return out;
}

/**
 * A hidden tab and the blur that comes with it are one event to a human.
 * Blur events within a second of a hidden event are folded into it, so the
 * count the player sees is the number of times they left, not the number of
 * browser callbacks that fired.
 */
export function countDepartures(events: DistractionEvent[]): number {
  const sorted = [...events].sort((a, b) => a.t - b.t);
  let count = 0;
  let lastAt = -Infinity;
  for (const event of sorted) {
    if (event.t - lastAt <= 1000) continue;
    count += 1;
    lastAt = event.t;
  }
  return count;
}

export interface ExamGap {
  /** Best score under exam conditions, or null before any such run. */
  examBest: number | null;
  /** Best score in ordinary runs, or null. */
  openBest: number | null;
  examRuns: number;
  openRuns: number;
}

/**
 * The sentence under an exam result. The gap is the open-book best over the
 * closed-book best, which is the number an in-person retest will expose.
 */
export function examGapText(gap: ExamGap): string | null {
  if (gap.examBest == null) return null;
  if (gap.openBest == null) {
    return `Closed-book best: ${gap.examBest}. Play an ordinary run too and this line will show the gap between the two.`;
  }
  if (gap.openBest <= 0) return null;
  const drop = gap.openBest - gap.examBest;
  if (drop <= 0) {
    return `Closed-book best ${gap.examBest}, open-book best ${gap.openBest}. No gap: your score holds up without help, which is what an in-person retest checks.`;
  }
  const pct = Math.round((drop / gap.openBest) * 100);
  return `Closed-book best ${gap.examBest} against an open-book best of ${gap.openBest}: a ${pct}% gap. The closed-book number is the one to trust, because it is the one a retest reproduces.`;
}

export function departureText(departures: number): string {
  if (departures === 0) return "You stayed on the test the whole way through.";
  if (departures === 1) return "You left the test once. In a proctored sitting that is a flag.";
  return `You left the test ${departures} times. In a proctored sitting each one is a flag.`;
}
