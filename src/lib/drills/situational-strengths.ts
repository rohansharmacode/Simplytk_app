/**
 * Situational Strengths, as on simplytk.com/situational-strengths: fifteen work scenarios,
 * four responses each, ranked most to least effective by tapping them in order. 10 points
 * for the key's order, less the further off it is; skips score nothing. The run is capped at
 * fifteen minutes and ends when the last scenario is ranked or skipped. The bank, the key and
 * the scoring are the site's own (src/lib/drills/site/situational-strengths.ts); this file
 * holds the ranking taps, the words, and the recent-runs list that keeps runs fresh.
 */
import { idsInSession, RECENT_SESSIONS_READ } from './site/bank-rotation';
import {
  SITUATIONAL_DURATION,
  SITUATIONAL_POINTS_PER_ITEM,
  SITUATIONAL_RESPONSE_COUNT,
  type SituationalItem,
} from './site/situational-strengths';

/**
 * A tap on a response: an unranked one takes the next rank, a ranked one gives its rank up
 * and the ones below move up. Nothing past the fourth.
 */
export function toggleRank(order: readonly string[], id: string): string[] {
  if (order.includes(id)) return order.filter((other) => other !== id);
  if (order.length >= SITUATIONAL_RESPONSE_COUNT) return [...order];
  return [...order, id];
}

/** The line over the cards, from how many are ranked so far. */
export function rankPrompt(ranked: number): string {
  if (ranked >= SITUATIONAL_RESPONSE_COUNT) return 'All ranked. Confirm, or tap to change.';
  if (ranked === 0) return 'Tap the most effective.';
  return `Tap number ${ranked + 1} of ${SITUATIONAL_RESPONSE_COUNT}.`;
}

/** 1 as "1st", 2 as "2nd", and so on. */
export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** The review's line on one scenario. */
export function reviewLine(points: number | null, seconds: number): string {
  return points === null
    ? `Skipped after ${seconds}s.`
    : `${points} of ${SITUATIONAL_POINTS_PER_ITEM}, ${seconds}s.`;
}

/** The line under the final score, as on the site. */
export function situationalSummary(exact: number, skipped: number): string {
  return `${exact} exact ${exact === 1 ? 'match' : 'matches'}, ${skipped} skipped`;
}

/** The setup card's cap line. */
export const SITUATIONAL_CAP_NOTE = `The run is capped at ${SITUATIONAL_DURATION / 60} minutes, a minute a scenario, and ends as soon as the last one is ranked.`;

/** The worked example on the ready screen, the site's own, shown in the key's order. */
export const SITUATIONAL_EXAMPLE: SituationalItem = {
  id: 'example',
  scenario:
    'An analyst asks you to check a slide before it goes to the associate. You find a figure that does not match the source, and the analyst has gone to lunch.',
  responses: [
    {
      id: 'a',
      text: 'Send the analyst a message with the slide, the figure and the source, and hold the slide until they reply.',
    },
    {
      id: 'b',
      text: 'Correct the figure and send the slide on, mentioning the change to the analyst when they are back.',
    },
    {
      id: 'c',
      text: 'Send the slide on unchanged; checking was the job, and the analyst can decide about the figure.',
    },
    { id: 'd', text: 'Wait until the analyst is back and say nothing until then.' },
  ],
  key: ['a', 'b', 'd', 'c'],
  answer: 'a,b,d,c',
  rationale: '',
};

export const SITUATIONAL_EXAMPLE_ANSWER = 'Telling the analyst is best. Sending a slide you know is wrong is worst.';

/**
 * The recent runs kept on the phone, most recent first, from what storage held: anything
 * that is not a list of lists of ids reads as no runs.
 */
export function parseRecentRuns(raw: string | null): string[][] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((run): run is unknown[] => Array.isArray(run))
      .map((run) => run.filter((id): id is string => typeof id === 'string'))
      .slice(0, RECENT_SESSIONS_READ);
  } catch {
    return [];
  }
}

/** The recent runs with a new run's items in front, or unchanged when it issued none. */
export function withRecentRun(items: unknown, recent: readonly string[][]): string[][] {
  const ids = idsInSession(items);
  if (ids.length === 0) return recent.slice(0, RECENT_SESSIONS_READ);
  return [ids, ...recent].slice(0, RECENT_SESSIONS_READ);
}
