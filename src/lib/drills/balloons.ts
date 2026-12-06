/**
 * Balloons, as on simplytk.com/balloons: the pymetrics balloon game. 39 balloons in three
 * colours, 5 cents a pump, collect to bank it, a burst loses that balloon's money. No clock.
 * The run generator, burst ranges and summary are the site's own
 * (src/lib/drills/site/balloons.ts); this file holds the words and the drawing scale.
 */
import {
  BALLOONS_CENTS_PER_PUMP,
  BALLOONS_COUNT,
  BALLOONS_OPTIMAL_MEAN_CENTS,
  formatCents,
  type BalloonsColour,
  type BalloonsColourSummary,
  type BalloonsOutcome,
  type BalloonsTrial,
} from './site/balloons';

/** How long a burst stays on screen before the next balloon, as on the site. */
export const BALLOONS_BURST_HOLD_MS = 700;

/** The balloons are game content, filled as on the site (Tailwind orange, yellow and blue). */
export const BALLOON_FILLS: Readonly<Record<BalloonsColour, string>> = {
  orange: '#F97316',
  yellow: '#FACC15',
  blue: '#3B82F6',
};

/** The largest a balloon is ever drawn, as a multiple of its starting size. */
export const BALLOON_MAX_SCALE = 3.4;

/**
 * How big a balloon is drawn after `pumps` pumps: linear at first, then easing, so a blue one
 * at a hundred pumps still fits. A cue, never a measurement, as on the site.
 */
export function balloonScale(pumps: number): number {
  return 1 + 2.4 * (1 - Math.exp(-Math.max(0, pumps) / 40));
}

export function pumpsLabel(pumps: number): string {
  return `${pumps} ${pumps === 1 ? 'pump' : 'pumps'}`;
}

/** The line after a burst: on which pump, and what the balloon held. */
export function burstMessage(trial: BalloonsTrial, pumpsBefore: number): string {
  return `The ${trial.colour} balloon burst on pump ${pumpsBefore + 1}. ${formatCents(
    pumpsBefore * BALLOONS_CENTS_PER_PUMP,
  )} lost.`;
}

export function collectMessage(outcome: BalloonsOutcome): string {
  return `Collected ${formatCents(outcome.cents)} from the ${outcome.colour} balloon.`;
}

/** The line under the result, as on the site. */
export function balloonsDetail(outcomes: readonly BalloonsOutcome[]): string {
  const collected = outcomes.filter((outcome) => !outcome.burst).length;
  return `${collected} collected, ${BALLOONS_COUNT - collected} burst. Typical $17, best about ${formatCents(
    BALLOONS_OPTIMAL_MEAN_CENTS,
  )}.`;
}

/** One colour's line in the readout: "4 of 13 burst, 12.5 pumps on average when collected." */
export function colourLine(row: BalloonsColourSummary): string {
  const pumps =
    row.adjustedPumps !== null
      ? `, ${row.adjustedPumps.toFixed(1)} pumps on average when collected`
      : ', never collected';
  return `${row.bursts} of ${row.played} burst${pumps}.`;
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
