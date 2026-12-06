import type { ScoreTone } from '@/lib/ai-tools';
import type { CvHistoryPoint, CvRating, CvRatingFeedback, FeedbackVerdict } from '@/lib/site-api';

/**
 * The CV rater's pure logic, kept in step with the site's src/lib/cv-progress.ts so the app
 * and simplytk.com say the same thing about the same rating: where it stands among students,
 * what a re-score means, and whether a change between two ratings is the CV or the read.
 */

/** The site's colours for a CV score: green from 80, amber from 60. A CV that wins offers lands in the mid 70s. */
export function cvScoreTone(score: number): ScoreTone {
  if (score >= 80) return 'green';
  if (score >= 60) return 'amber';
  return 'red';
}

/** The leaderboard name rule the site enforces: 3 to 20 letters, numbers or underscores. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

export function isUsername(name: string): boolean {
  return USERNAME_PATTERN.test(name.trim());
}

/** What a rating needs before it can be sent. */
export function canRate({
  hasFile,
  targetRole,
  needsUsername,
  username,
}: {
  hasFile: boolean;
  targetRole: string;
  needsUsername: boolean;
  username: string;
}): boolean {
  return hasFile && targetRole.trim().length >= 3 && (!needsUsername || isUsername(username));
}

/** Seconds after which a rating still running gets the site's "still reading" line. */
export const SLOW_RATING_SECONDS = 12;

export const SLOW_RATING_NOTE = 'Still reading. A full rating can take a minute or two. If it fails, nothing is used up.';

export const JOB_ADVERT_NOTE = 'The score and fixes are matched to the advert. Advert-matched ratings stay off the leaderboard.';

/** The site's "How to read this score", word for word. */
export const CV_RATER_DISCLAIMER = [
  'An AI score, not a recruiter’s. The scale is hard on purpose: a CV that wins offers lands in the mid 70s, and 95 or more is rare.',
  'It does not predict interviews or offers, and no firm has seen it. simplytk is not affiliated with any company named here.',
];

export const CV_NOTE_LABEL = 'Why this is not 10 out of 10.';

/** "Up 6 on your previous best", "-3 vs your previous best", or null when level or there is none. */
export function deltaLine(score: number, previousBest: number | null | undefined): { text: string; up: boolean } | null {
  if (previousBest == null) return null;
  const delta = score - previousBest;
  if (delta === 0) return null;
  return delta > 0
    ? { text: `Up ${delta} on your previous best`, up: true }
    : { text: `${delta} vs your previous best`, up: false };
}

/**
 * Below this many students the pool is too small for a percentile to mean anything. The pool
 * only counts ratings on the current scale, so it starts again from nothing when the scale changes.
 */
export const CV_SMALL_POOL = 10;

export type CvStanding = { percentile: number; rank: number; totalStudents: number; ranked: boolean };

/** The percentile a rating may show or share, or null while the pool is too small for one. */
export function shownPercentile(standing: Pick<CvStanding, 'percentile' | 'totalStudents'>): number | null {
  return standing.totalStudents < CV_SMALL_POOL ? null : standing.percentile;
}

/** The line under the score that says where the rating stands among students. */
export function standingLine(standing: CvStanding): string {
  const percentile = shownPercentile(standing);
  if (percentile === null) {
    return standing.ranked
      ? `Among the first CVs rated on the current scale. You rank #${standing.rank}.`
      : 'Among the first CVs rated on the current scale. A CV scored against a pasted advert stays off the leaderboard.';
  }
  const pool = `Better than ${percentile}% of the ${standing.totalStudents} students rated on the current scale.`;
  return standing.ranked
    ? `${pool} You rank #${standing.rank}.`
    : `${pool} It would place #${standing.rank}, but a CV scored against a pasted advert stays off the leaderboard.`;
}

/**
 * What a re-scored rating says about its old score. Only a drop is put down to the scale: the
 * checks that made it tougher can only take a top mark away, so a rise is a fresh read.
 */
export function rescoredLine(score: number, rescoredFrom: number | null | undefined): string | null {
  if (rescoredFrom == null || rescoredFrom === score) return null;
  return rescoredFrom > score
    ? `Re-scored on the tougher scale. It was ${rescoredFrom} on the earlier one: the scale moved, not your CV.`
    : `Re-scored on the current scale. It was ${rescoredFrom} before.`;
}

/** The text the share sheet sends, the same words as the site's "Share my score". */
export function shareMessage(score: number, percentile: number | null): string {
  return `I scored ${score}/100 on the simplytk CV Rater${
    percentile != null ? `, better than ${percentile}% of students` : ''
  }. Rate yours free at https://simplytk.com/cv-rater`;
}

// ---- Comparing two ratings ------------------------------------------------------------------

/**
 * Category marks come from 0 to 4 criterion marks mapped onto 0, 3, 5, 8 and 10, so one step is
 * at most three points. One step is within what the model does to an unchanged CV on a second
 * read; two steps is not.
 */
export const CV_ONE_STEP_MAX = 3;

export type CategoryVerdict = 'up' | 'down' | 'same' | 'new';

export type CategoryDelta = {
  name: string;
  before: number | null;
  after: number;
  delta: number | null;
  verdict: CategoryVerdict;
  /** A move of more than one step: a change in the CV rather than in the read. */
  clear: boolean;
};

export type RatingComparison = {
  scoreDelta: number;
  categories: CategoryDelta[];
  clearChanges: CategoryDelta[];
  /** The two are on different versions of the scale, so no move is called clear. */
  scaleChanged: boolean;
};

export function onDifferentScales(a: CvHistoryPoint, b: CvHistoryPoint): boolean {
  return a.rubricVersion !== undefined && b.rubricVersion !== undefined && a.rubricVersion !== b.rubricVersion;
}

/** A rating made on a scale older than the one in force. */
export function onEarlierScale(point: CvHistoryPoint, currentVersion: number | undefined): boolean {
  return point.rubricVersion !== undefined && currentVersion !== undefined && point.rubricVersion < currentVersion;
}

export function compareRatings(before: CvHistoryPoint, after: CvHistoryPoint): RatingComparison {
  const scaleChanged = onDifferentScales(before, after);
  const previous = new Map((before.categories ?? []).map((category) => [category.name, category.score]));
  const categories: CategoryDelta[] = (after.categories ?? []).map((category) => {
    const old = previous.get(category.name);
    if (old === undefined) {
      return { name: category.name, before: null, after: category.score, delta: null, verdict: 'new', clear: false };
    }
    const delta = category.score - old;
    return {
      name: category.name,
      before: old,
      after: category.score,
      delta,
      verdict: delta > 0 ? 'up' : delta < 0 ? 'down' : 'same',
      clear: !scaleChanged && Math.abs(delta) > CV_ONE_STEP_MAX,
    };
  });
  const clearChanges = categories.filter((category) => category.clear).sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0));
  return { scoreDelta: after.score - before.score, categories, clearChanges, scaleChanged };
}

/**
 * The earlier rating the latest is compared with by default: the one just before it, unless a
 * nearer one is on the same scale and the same advert footing.
 */
export function defaultBaseline(points: CvHistoryPoint[]): CvHistoryPoint | null {
  if (points.length < 2) return null;
  const latest = points[points.length - 1];
  const earlier = points.slice(0, -1).reverse();
  const sameScale = earlier.filter((point) => !onDifferentScales(point, latest));
  return sameScale.find((point) => point.againstAdvert === latest.againstAdvert) ?? sameScale[0] ?? earlier[0];
}

/** "+3", "-2" or "0". */
export function signed(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

/** One line on what the comparison means, for somebody who has just watched their score drop. */
export function summariseComparison(comparison: RatingComparison): string {
  const { scoreDelta, clearChanges } = comparison;
  if (comparison.scaleChanged) {
    return 'These two were scored on different versions of the scale, and the newer one is tougher, so the gap between them says nothing about your CV. Pick an earlier rating made since the change if you have one, or rate again and the next one will compare like for like.';
  }
  if (clearChanges.length === 0) {
    if (Math.abs(scoreDelta) <= CV_ONE_STEP_MAX) {
      return 'Nothing moved by more than a step. These two reads are telling you the same thing about the CV.';
    }
    return scoreDelta > 0
      ? 'The headline is up, but no single category moved by more than a step. Several small nudges added up rather than one big fix landing.'
      : 'The headline is down, but no single category moved by more than a step. That pattern is usually the model reading the same CV a little differently, not the CV getting worse.';
  }
  const down = clearChanges.filter((category) => (category.delta ?? 0) < 0);
  const up = clearChanges.filter((category) => (category.delta ?? 0) > 0);
  const parts: string[] = [];
  if (up.length) parts.push(`Clearly better on ${up.map((category) => category.name.toLowerCase()).join(', ')}.`);
  if (down.length) {
    parts.push(
      `Clearly worse on ${down.map((category) => category.name.toLowerCase()).join(', ')}: that is a real change, so check what you cut or rewrote there.`,
    );
  }
  return parts.join(' ');
}

/** The line at the top of the progress card. Counts from the first rating on the latest one's scale. */
export function progressHeadline(points: CvHistoryPoint[]): string {
  const latest = points[points.length - 1];
  if (!latest) return '';
  const first = (points.find((point) => !onDifferentScales(point, latest)) ?? latest).score;
  return latest.score > first
    ? `Up ${latest.score - first} points since your first upload. Keep fixing and re-scoring.`
    : 'Fix the flagged issues and re-upload to push your score up.';
}

export function shortDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** A rating as the progress card names it, marked when it is on the earlier scale. */
export function pointLabel(point: CvHistoryPoint, currentVersion: number | undefined): string {
  return `${shortDate(point.createdAt)} · ${point.score} · ${point.fileName}${
    onEarlierScale(point, currentVersion) ? ' · earlier scale' : ''
  }`;
}

// ---- Boards ---------------------------------------------------------------------------------

function behind(diff: number, rank: number): string | null {
  if (!(diff > 0)) return null;
  const rounded = Math.round(diff * 100) / 100;
  return `${rounded.toLocaleString('en-GB')} ${rounded === 1 ? 'point' : 'points'} behind #${rank}`;
}

/** Your row's gap to the row directly above it, or null when first, level or not on the list. */
export function gapToRankAbove(entries: { rank: number; isYou: boolean; score: number }[]): string | null {
  const index = entries.findIndex((entry) => entry.isYou);
  if (index <= 0) return null;
  return behind(entries[index - 1].score - entries[index].score, entries[index - 1].rank);
}

/** What it would take a row pinned under the board to appear on it: the gap to the last row shown. */
export function gapToBoard(entries: { rank: number; score: number }[], yourScore: number): string | null {
  const last = entries[entries.length - 1];
  return last ? behind(last.score - yourScore, last.rank) : null;
}

// ---- Feedback on a rating -------------------------------------------------------------------

export const FEEDBACK_COMMENT_MAX = 1000;

/** The site's labels, for when the route's list has not loaded. */
export const VERDICT_LABELS: Record<FeedbackVerdict, string> = {
  too_high: 'Too generous',
  about_right: 'About right',
  too_low: 'Too harsh',
};

/** Flags a criterion one way, or clears it when it already carried that flag. */
export function toggleFlag<F extends string>(flags: Record<string, F>, key: string, flag: F): Record<string, F> {
  const next = { ...flags };
  if (next[key] === flag) delete next[key];
  else next[key] = flag;
  return next;
}

/** The thank you line once feedback is saved. */
export function feedbackThanks(feedback: Pick<CvRatingFeedback, 'verdict' | 'criteria'>, labels = VERDICT_LABELS): string {
  const marked = Object.keys(feedback.criteria ?? {}).length;
  const felt = (labels[feedback.verdict] ?? VERDICT_LABELS[feedback.verdict] ?? '').toLowerCase();
  return `Thanks. You said the score felt ${felt}${
    marked > 0 ? `, with ${marked} ${marked === 1 ? 'criterion' : 'criteria'} marked.` : '.'
  }`;
}

/** What happens next to saved feedback. */
export function feedbackStatusLine(status: CvRatingFeedback['status']): string {
  if (status === 'open') return 'Tanuj checks flagged ratings against the rubric. Your score stays as it is.';
  if (status === 'labelled') return 'Tanuj has checked this rating against the rubric.';
  return 'Noted. Your score stays as it is.';
}

/** "Delete "cv.pdf"? Its file, feedback and score go for good." */
export function deleteQuestion(fileName: string): string {
  return `Delete “${fileName}”? Its file, feedback and score go for good.`;
}

/** The file type a stored CV is shared as, from its name. */
export function cvMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return 'text/plain';
}

// ---- The rating just made -------------------------------------------------------------------

export type FreshRating = { rating: CvRating; targetRole: string; targetCompany: string };

/** The key a fresh rating is held under: its saved id, or "latest" when it came back without one. */
export function freshKey(rating: Pick<CvRating, 'ratingId'>): string {
  return rating.ratingId ?? 'latest';
}

const held = new Map<string, FreshRating>();

/**
 * Holds the rating just made for the result screen it opens, which shows it at once, with the
 * run's tier and what it was rated for, instead of reading it back from the locker. Only the
 * newest is kept.
 */
export function holdRating(fresh: FreshRating): string {
  const key = freshKey(fresh.rating);
  held.clear();
  held.set(key, fresh);
  return key;
}

export function heldRating(key: string | undefined): FreshRating | null {
  return key ? (held.get(key) ?? null) : null;
}
