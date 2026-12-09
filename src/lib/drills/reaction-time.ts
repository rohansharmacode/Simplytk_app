/**
 * Reaction Time, as on simplytk.com/reaction-time: the box turns green after 1.5 to 5
 * seconds, a tap before then restarts the round, and the score is the average of five.
 * Lower is better.
 */
export const REACTION_TIME = {
  rounds: 5,
  minWaitMs: 1500,
  maxWaitMs: 5000,
} as const;

type Random = () => number;

/** How long the box stays red before it turns green. */
export function reactionWait(random: Random = Math.random) {
  return REACTION_TIME.minWaitMs + random() * (REACTION_TIME.maxWaitMs - REACTION_TIME.minWaitMs);
}

export function averageTime(times: readonly number[]) {
  return Math.round(times.reduce((sum, time) => sum + time, 0) / times.length);
}

/** The line under the average: each round, then the benchmark. */
export function reactionSummary(times: readonly number[]) {
  return `${times.join(' · ')} ms. Median is about 270.`;
}
