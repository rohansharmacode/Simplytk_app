import type { Step } from '@/lib/onboarding/answers';

/**
 * Rep, the app's guide: the logo's dumbbell stood on end, with a gold sweatband. Rep shows up
 * for moments, never as chrome: the first-launch questions, empty states and celebrations,
 * and a missed streak. This file decides which pose and which short line go with each moment,
 * so the screens only draw what it returns. Everything here is pure.
 *
 * The lines are plain UK English, short and kind: Rep encourages, never scolds.
 */

export type RepPose = 'wave' | 'point' | 'celebrate' | 'sad';

/** A pose and the line that goes with it. */
export type RepCue = { pose: RepPose; line: string };

/**
 * What an empty state is about:
 * - `start`: nothing made or saved yet (Rep points the way);
 * - `search`: a search or filter that matches nothing (Rep points);
 * - `caught-up`: nothing left to do (Rep celebrates);
 * - `unavailable`: a page that isn't open yet, or something gone (no Rep);
 * - `error`: a load that failed (no Rep: an error stays plain).
 */
export type EmptyKind = 'start' | 'search' | 'caught-up' | 'unavailable' | 'error';

/** The smallest and largest Rep, in points. Below 48 the face stops reading. */
export const REP_MIN = 48;
export const REP_MAX = 240;

/** Rep's sizes by place: beside a line, in an empty state, on a result, on onboarding. */
export const RepSize = {
  note: 56,
  empty: 96,
  result: 112,
  onboarding: 120,
} as const;

export function repSize(size: number): number {
  if (!Number.isFinite(size)) return RepSize.empty;
  return Math.min(REP_MAX, Math.max(REP_MIN, Math.round(size)));
}

/**
 * Rep's motion, in ms. Every move is under 300 ms and eases out; a loop rests between moves
 * and stops after `loops` rounds, so Rep settles rather than fidgets. Under Reduce Motion
 * none of it plays and Rep shows the finished pose.
 */
export const REP_MOTION = {
  /** The pop as Rep appears: from 0.92 and transparent. */
  enterMs: 180,
  enterFrom: 0.92,
  /** One swing of the waving arm, out or back. */
  waveMs: 240,
  waveDeg: 12,
  /** The pointing arm's nudge forward and back. */
  nudgeMs: 240,
  nudgeDeg: 6,
  /** The celebrate hop, up or down, with the sparkles twinkling. */
  hopMs: 260,
  hop: 10,
  twinkleMs: 280,
  /** The sad head's tilt as it appears. */
  tiltMs: 220,
  tiltDeg: -5,
  /** A blink: eyes close and open, half each way. */
  blinkMs: 120,
  /** The rest between moves in a loop. */
  restMs: 2600,
  blinkRestMs: 3400,
  /** Rounds of a loop before Rep settles still. */
  loops: 4,
} as const;

/** Each move's duration, for checking the under-300 ms rule. */
export const REP_MOVES_MS = [
  REP_MOTION.enterMs,
  REP_MOTION.waveMs,
  REP_MOTION.nudgeMs,
  REP_MOTION.hopMs,
  REP_MOTION.twinkleMs,
  REP_MOTION.tiltMs,
  REP_MOTION.blinkMs,
];

/** The first-launch questions: a wave to start, pointing through the questions, a cheer at the end. */
export function onboardingCue(step: Step, options: { redo?: boolean } = {}): RepCue {
  switch (step) {
    case 'aims':
      return options.redo
        ? { pose: 'wave', line: 'Good to see you again. Change anything you like.' }
        : { pose: 'wave', line: 'Hi, I’m Rep, your spotter. Let’s set up your app.' };
    case 'sectors':
      return { pose: 'point', line: 'Pick your sectors and I’ll put them first.' };
    case 'year':
      return { pose: 'point', line: 'Nearly there. Your year decides what’s open to you.' };
    case 'home':
      return { pose: 'celebrate', line: 'Looking good. This is your Home.' };
  }
}

/**
 * Which kind an empty state is, from its title: a failed load ("Couldn’t load…") and a page
 * that isn't there ("Coming to the app soon", "Opening not found") stay plain; a filter that
 * matches nothing is a search; anything else is a start.
 */
export function emptyKindFor(title: string): EmptyKind {
  const t = title.trim().toLowerCase().replace(/’/g, "'");
  if (t.startsWith("couldn't")) return 'error';
  if (/not found|gone|not here yet|n't here|coming to the app|n't open|not in your tracker|no public profile/.test(t)) {
    return 'unavailable';
  }
  if (/^nothing matches|^no results|^no matches/.test(t)) return 'search';
  return 'start';
}

/** Rep for an empty state, or null where Rep stays away (errors, pages that aren't there). */
export function emptyCue(kind: EmptyKind): RepCue | null {
  switch (kind) {
    case 'start':
      return { pose: 'point', line: 'Nothing here yet. Start one and it shows up here.' };
    case 'search':
      return { pose: 'point', line: 'Nothing matches. Try fewer filters.' };
    case 'caught-up':
      return { pose: 'celebrate', line: 'All caught up. Nothing needs you right now.' };
    case 'unavailable':
    case 'error':
      return null;
  }
}

/** A drill's new personal best. */
export function newBestCue(): RepCue {
  return { pose: 'celebrate', line: 'Your best yet. That one counts.' };
}

/**
 * The streak, as Rep sees it: kept today (a cheer), missed (sad but kind: a fresh start is
 * one game away), or nothing to say (no streak yet, or today still to play).
 */
export function streakCue(streak: { current: number; best: number; playedToday: boolean }): RepCue | null {
  if (streak.playedToday && streak.current > 0) {
    return {
      pose: 'celebrate',
      line: streak.current === 1 ? 'Day one. A new streak starts here.' : `Day ${streak.current}. Streak kept, see you tomorrow.`,
    };
  }
  if (streak.current === 0 && streak.best > 0 && !streak.playedToday) {
    return { pose: 'sad', line: 'Missed a day? It happens. Play today and start a fresh streak.' };
  }
  return null;
}

/** The daily challenge, done: a cheer that grows with the score, and a friendly wave for a tough day. */
export function dailyDoneCue(score: number, total: number): RepCue {
  const share = total > 0 ? score / total : 0;
  if (total > 0 && score >= total) return { pose: 'celebrate', line: 'Full marks. Brilliant work.' };
  if (share >= 0.7) return { pose: 'celebrate', line: 'Strong set. Same time tomorrow?' };
  if (share >= 0.4) return { pose: 'celebrate', line: 'Good work. The review shows where the rest went.' };
  return { pose: 'wave', line: 'Every set makes the next one easier. Have a look at the review.' };
}

/** The first application in the tracker gets a cheer; after that, the list speaks for itself. */
export function firstApplicationCue(count: number): RepCue | null {
  return count === 1 ? { pose: 'celebrate', line: 'Your first application is in. The first one is the hardest.' } : null;
}

/**
 * Home's Needs attention, when nothing does and today's challenge is played: a small cheer in
 * place of the empty section. Null while anything needs attention or today is still to play.
 */
export function caughtUpCue(attention: number, playedToday: boolean): RepCue | null {
  return attention === 0 && playedToday ? emptyCue('caught-up') : null;
}
