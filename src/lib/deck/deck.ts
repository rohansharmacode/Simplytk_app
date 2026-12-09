/**
 * The opening deck: a short stack of new openings, one card at a time. Right saves, left
 * skips, up opens the apply link (and saves). Ported from the website's src/lib/deck.ts,
 * so both deal the same cards in the same order; the up swipe is the app's own.
 *
 * Twelve cards, not a feed: judgement worsens after about a dozen swipes, and the
 * website's research found every endless "Tinder for jobs" feed is gone.
 */

export const DECK_SIZE = 12;

/** How far back "new" reaches: a fortnight covers a missed week and a half. */
export const DECK_LOOKBACK_DAYS = 14;

export type DeckDecision = 'saved' | 'skipped';

/** What a swipe asks for. `apply` opens the apply link and saves the opening. */
export type SwipeOutcome = DeckDecision | 'apply';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Enough of a job row to rank it. */
export type DeckCandidate = {
  id: string;
  deadline?: string | null;
  first_seen_at?: string | null;
  status?: string | null;
};

function daysUntil(deadline: string | null | undefined, now: number): number | null {
  if (!deadline) return null;
  const at = Date.parse(deadline);
  if (Number.isNaN(at)) return null;
  return Math.floor((at - now) / DAY_MS);
}

/**
 * The order a deck is dealt in: closing soon first, then the newest. Anything already
 * decided, closed or past its deadline is left out, and the stack is capped.
 */
export function rankDeck<T extends DeckCandidate>(
  jobs: T[],
  options: { now: number; exclude?: Set<string>; size?: number },
): T[] {
  const { now, exclude, size = DECK_SIZE } = options;
  const scored = jobs
    .filter((job) => !exclude?.has(job.id))
    .filter((job) => (job.status ?? 'open') === 'open')
    .map((job) => {
      const days = daysUntil(job.deadline, now);
      const seen = job.first_seen_at ? Date.parse(job.first_seen_at) : NaN;
      const ageDays = Number.isNaN(seen) ? Number.POSITIVE_INFINITY : (now - seen) / DAY_MS;
      let score = 0;
      if (days != null && days <= 7) score += 3;
      else if (days != null && days <= 14) score += 2;
      else if (days != null && days <= 30) score += 1;
      if (ageDays <= 2) score += 2;
      else if (ageDays <= 7) score += 1;
      return { job, days, score, seen: Number.isNaN(seen) ? 0 : seen };
    })
    .filter((entry) => entry.days == null || entry.days >= 0);
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aDays = a.days ?? Number.POSITIVE_INFINITY;
    const bDays = b.days ?? Number.POSITIVE_INFINITY;
    if (aDays !== bDays) return aDays - bDays;
    return b.seen - a.seen;
  });
  return scored.slice(0, size).map((entry) => entry.job);
}

/**
 * Whether a released drag files the card. Sideways needs a third of the card's width or a
 * quick flick away from the start; up needs a quarter of its height or a quick flick up.
 * Anything less springs back, so a brush never files anything. Distances in points,
 * speeds in points per millisecond. Runs on the UI thread.
 */
export function swipeOutcome(input: {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
}): SwipeOutcome | null {
  'worklet';
  const { dx, dy, vx, vy, width, height } = input;
  if (-dy > Math.abs(dx)) {
    const up = Math.max(80, height * 0.25);
    const flick = vy <= -0.6 && dy <= -24;
    return -dy >= up || flick ? 'apply' : null;
  }
  const distance = Math.max(80, width * 0.35);
  const flick = Math.abs(vx) >= 0.6 && Math.abs(dx) >= 24 && Math.sign(vx) === Math.sign(dx);
  if (Math.abs(dx) < distance && !flick) return null;
  return dx > 0 ? 'saved' : 'skipped';
}

/**
 * How far a drag is toward filing the card, 0 to 1: 1 is the distance a release files at
 * without a flick (a third of the width sideways, a quarter of the height up). Drives the
 * stamp's fade and the card behind growing into place. Runs on the UI thread.
 */
export function dragProgress(input: { dx: number; dy: number; width: number; height: number }): number {
  'worklet';
  const { dx, dy, width, height } = input;
  const side = Math.abs(dx) / Math.max(80, width * 0.35);
  const up = Math.max(0, -dy) / Math.max(80, height * 0.25);
  return Math.min(1, Math.max(side, up));
}

/**
 * What a release here would file with no flick, or null: the stamp snaps on and the phone
 * ticks once when this turns from null to an outcome mid-drag. Runs on the UI thread.
 */
export function dragIntent(input: { dx: number; dy: number; width: number; height: number }): SwipeOutcome | null {
  'worklet';
  return swipeOutcome({ ...input, vx: 0, vy: 0 });
}

/** The tilt of a card mid-drag, in degrees; capped so it never reads as spinning. */
export function dragRotation(dx: number, width: number): number {
  'worklet';
  if (width <= 0) return 0;
  return Math.max(-14, Math.min(14, (dx / width) * 24));
}

/** How long a button's fly-out takes, with no finger to match. */
export const FLY_OUT_MS = 220;

/**
 * How long a released card takes to fly off under an ease-out cubic curve, so it leaves at
 * the speed the finger let go of it. That curve starts at three times its average speed, so
 * the duration is three times the remaining distance over the release speed, held between
 * 120 ms and a button tap's 220 ms, so a flick never slows down. `remaining` in points, `speed` in points per millisecond toward where the
 * card is going; a release that is not moving that way takes the tap's time. Runs on the UI thread.
 */
export function flyOutDuration(remaining: number, speed: number): number {
  'worklet';
  const distance = Math.abs(remaining);
  // Never slower than a button tap (220 ms): a flick must not slow down on release.
  if (!(speed > 0) || !Number.isFinite(distance)) return 220;
  return Math.max(120, Math.min(220, (3 * distance) / speed));
}
