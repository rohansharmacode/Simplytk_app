/**
 * Pymetrics-Style Games, as on simplytk.com/pymetrics-style-games: nine short games back to
 * back, each explained before it starts. The generators and scoring are the site's own
 * (./site/pymetrics-games.ts); this file holds what the site keeps in its component: each
 * game's brief, the lines shown during play, the readout under each game at the end, and
 * the battery's total. Copy is the site's, with taps for key presses.
 */
import { FACE_EMOTION_LABELS, FACE_EMOTIONS } from './site/faces-bank';
import {
  applyTowerMove,
  CARDS_DRAWS,
  CARDS_START_BALANCE,
  DOTS_MS,
  EASY_HARD_PROBABILITIES,
  EASY_HARD_ROUNDS,
  EASY_TASK,
  FACES_PHOTO_MS,
  FACES_STORY_MS,
  FACES_STORY_TRIALS,
  FACES_TRIALS,
  FRACTIONS_MS,
  HARD_REWARD_MAX,
  HARD_REWARD_MIN,
  HARD_TASK,
  hardChoiceRates,
  KEYPRESSES_REST_SECONDS,
  KEYPRESSES_SECONDS,
  LENGTHS_TRIALS,
  MAGNITUDES_TRIALS,
  MONEY_COMPLETION_POINTS,
  MONEY_ENDOWMENT,
  MONEY_MULTIPLIER,
  PYMETRICS_CEILINGS,
  PYMETRICS_TYPICAL_SECONDS,
  STOP_RED_COUNT,
  STOP_SHOW_MS,
  STOP_TRIALS,
  TOWERS_SECONDS,
  towerStatesEqual,
  type LengthsTrial,
  type MoneyReceiveExchange,
  type MoneySendExchange,
  type PymetricsGameKey,
  type StopTrial,
  type TowerState,
} from './site/pymetrics-games';

export const PYMETRICS = {
  slug: 'pymetrics-style-games',
  /** The best-scores variant: one battery, one best. */
  variant: 'best',
  /** How long a solved or timed out board, or the last card, stays before moving on. */
  revealMs: 900,
  /** How long Easy or Hard shows a round's outcome. */
  outcomeMs: 1400,
  /** How long Lengths shows right or wrong before the next bar. */
  feedbackMs: 650,
  /** The pause after a Magnitudes answer. */
  nextMs: 250,
  /** The blank between one photograph and the next in Faces, so the change registers. */
  facesGapMs: 350,
} as const;

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** "a, b and c", or "a, b or c". */
export function listWith(items: readonly string[], conjunction: 'and' | 'or'): string {
  return items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`;
}

/* ------------------------------------------------------------------ The battery */

export type PymetricsGameSpec = {
  key: PymetricsGameKey;
  name: string;
  /** The rules, shown before the game starts. */
  brief: string;
  /** What the game is believed to measure. */
  measures: string;
  /** The honest advice, from the site's notes. */
  advice: string;
  /** What a strong run scores: the bar's mark at the end, not a bound. */
  maxPoints: number;
  /** The bound no run can pass, clamped when the game reports. */
  ceiling: number;
};

export const PYMETRICS_GAMES: readonly PymetricsGameSpec[] = [
  {
    key: 'towers',
    name: 'Towers',
    brief: `Six Tower of London puzzles. Rearrange the discs on three pegs to match the target in as few moves as you can. The pegs hold 5, 3 and 2 discs, any disc may sit on any disc, and only the top disc of a peg can move. Up to ${TOWERS_SECONDS} seconds a puzzle. Three points for the fewest moves, two for within two extra, one for any solve.`,
    measures: 'Planning: whether you work the route out before the first move or discover it by moving',
    advice: 'Plan before the first move. The clock is generous and the moves are not.',
    maxPoints: 14,
    ceiling: PYMETRICS_CEILINGS.towers,
  },
  {
    key: 'cards',
    name: 'Cards',
    brief: `Four decks, ${CARDS_DRAWS} draws. Every card pays and some also take money away. Two decks pay more per card but lose more over time; two pay less and come out ahead. You start with ${CARDS_START_BALANCE} and the running balance is shown. Points come from where you finish.`,
    measures: 'Learning from outcomes: whether the running balance overrides the size of the wins',
    advice: 'Switch away from a deck after a big loss, and trust the balance over the win size.',
    maxPoints: 25,
    ceiling: PYMETRICS_CEILINGS.cards,
  },
  {
    key: 'keypresses',
    name: 'Keypresses',
    brief: `Tap the panel as many times as you can for ${KEYPRESSES_SECONDS} seconds, rest for ${KEYPRESSES_REST_SECONDS}, then do it again. A point for every four taps.`,
    measures: 'Processing speed and effort: raw motor pace, and whether it holds up in the second round',
    advice: 'Just go. There is nothing to work out.',
    maxPoints: 32,
    ceiling: PYMETRICS_CEILINGS.keypresses,
  },
  {
    key: 'easy_hard',
    name: 'Easy or Hard',
    brief: `${EASY_HARD_ROUNDS} rounds. Each offers an easy task (${EASY_TASK.presses} taps in ${EASY_TASK.seconds} seconds for ${EASY_TASK.reward.toFixed(2)}) or a hard one (${HARD_TASK.presses} taps in ${HARD_TASK.seconds} seconds for between ${HARD_REWARD_MIN.toFixed(2)} and ${HARD_REWARD_MAX.toFixed(2)}, shown). Completing a task only pays if the round's chance comes in, and the chance (${listWith(EASY_HARD_PROBABILITIES.map(pct), 'or')}) is shown before you choose. Two points per unit earned.`,
    measures: 'Effort against reward: whether the chance of payout changes how hard you are willing to work',
    advice: 'Pick hard when the chance is high and the reward is big, easy when the chance is 12%.',
    maxPoints: 32,
    ceiling: PYMETRICS_CEILINGS.easy_hard,
  },
  {
    key: 'lengths',
    name: 'Lengths',
    brief: `${LENGTHS_TRIALS} bars, one at a time. Say whether each is long or short. There is no reference on screen: you learn it from the feedback, which comes after every answer. Some right answers pay a small amount and say so. A point per right answer.`,
    measures: 'Learning from feedback, and whether a reward changes your attention',
    advice: 'Read the feedback. The first few are guesses and the rest are not.',
    maxPoints: 34,
    ceiling: PYMETRICS_CEILINGS.lengths,
  },
  {
    key: 'magnitudes',
    name: 'Magnitudes',
    brief: `${MAGNITUDES_TRIALS} trials in alternating blocks. Dots: two panels of yellow and blue dots, pick the one with the larger share of yellow, ${DOTS_MS / 1000} seconds each. Fractions: two fractions, pick the bigger, ${FRACTIONS_MS / 1000} seconds each. A point per right answer.`,
    measures: 'Number sense: judging quantity at a glance, and comparing fractions without a pen',
    advice: 'On dots judge the share, not the count. On fractions cross multiply if in doubt.',
    maxPoints: 26,
    ceiling: PYMETRICS_CEILINGS.magnitudes,
  },
  {
    key: 'stop',
    name: 'Stop',
    brief: `${STOP_TRIALS} circles, each on screen for ${STOP_SHOW_MS}ms with a jittered gap between. Tap on red, do nothing on green. About three in ten are red. Scored as hits less taps on green, so accuracy beats speed.`,
    measures: 'Impulse control: withholding a response once responding has become the habit',
    advice: 'Accuracy over speed. A tap on green costs a hit.',
    maxPoints: 16,
    ceiling: PYMETRICS_CEILINGS.stop,
  },
  {
    key: 'money_exchange',
    name: 'Money Exchange',
    brief: `Two rounds of the trust game with scripted partners. Round 1: you hold ${MONEY_ENDOWMENT}, choose how much to send, it is tripled, and the partner chooses how much to return. Round 2: the partner sends you a tripled amount and you choose how much to return. ${MONEY_COMPLETION_POINTS} points for completing it. Nothing you send is scored as right or wrong.`,
    measures: 'Trust and fairness, and how you send after a partner keeps most of it',
    advice: 'There is no right answer. Send what you would send.',
    maxPoints: MONEY_COMPLETION_POINTS,
    ceiling: PYMETRICS_CEILINGS.money_exchange,
  },
  {
    key: 'faces',
    name: 'Faces',
    brief: `${FACES_TRIALS} photographs of faces, one at a time, with the same ten words under each: ${listWith(
      FACE_EMOTIONS.map((emotion) => FACE_EMOTION_LABELS[emotion]),
      'and',
    )}. Pick the word that best describes what the person is feeling. ${FACES_STORY_TRIALS} of the photographs come with a short story about the situation, and those give you ${FACES_STORY_MS / 1000} seconds; the rest give you ${FACES_PHOTO_MS / 1000}. No feedback until the end. A point per answer that fits the face, or the story where the two pull apart.`,
    measures:
      'Emotion recognition, and whether you read a feeling from the face or from the situation around it',
    advice:
      'On a photograph alone go with your first read. With a story, pick the word that fits both, and when they disagree notice which one you trust.',
    maxPoints: 12,
    ceiling: PYMETRICS_CEILINGS.faces,
  },
];

/** What a strong run across the battery scores. A reference, not a maximum. */
export function pymetricsStrongRun(): number {
  return PYMETRICS_GAMES.reduce((total, game) => total + game.maxPoints, 0);
}

/** "~5 min" on the list before the battery starts. */
export function typicalMinutes(key: PymetricsGameKey): number {
  return Math.round(PYMETRICS_TYPICAL_SECONDS[key] / 60) || 1;
}

export type PymetricsResult = { key: PymetricsGameKey; points: number; readout: string };

/** A game's points as the battery counts them: whole, never below 0, never past its ceiling. */
export function clampPoints(key: PymetricsGameKey, points: number): number {
  const spec = PYMETRICS_GAMES.find((game) => game.key === key);
  const whole = Number.isFinite(points) ? Math.round(points) : 0;
  return Math.max(0, Math.min(whole, spec ? spec.ceiling : whole));
}

export function pymetricsTotal(results: readonly PymetricsResult[]): number {
  return results.reduce((total, result) => total + result.points, 0);
}

export type PymetricsBar = {
  /** Points against the strong run, as a whole percentage. */
  share: number;
  /** Width of the bar's fill, 0 to 1. */
  fill: number;
};

/**
 * The bars under the total. Each fills to its share of the game's strong run; when any game
 * beat its strong run, every bar is scaled so the longest fits, and `mark` is where 100% sits.
 */
export function pymetricsBars(results: readonly PymetricsResult[]): { bars: PymetricsBar[]; mark: number | null } {
  const shares = results.map((result) => {
    const spec = PYMETRICS_GAMES.find((game) => game.key === result.key);
    return spec && spec.maxPoints > 0 ? Math.round((result.points / spec.maxPoints) * 100) : 0;
  });
  const peak = Math.max(100, ...shares);
  return {
    bars: shares.map((share) => ({ share, fill: Math.max(0, share) / peak })),
    mark: peak > 100 ? 100 / peak : null,
  };
}

/* ----------------------------------------------------------------------- Towers */

export type TowerTap =
  | { kind: 'select'; peg: number }
  | { kind: 'deselect' }
  | { kind: 'refused'; message: string }
  | { kind: 'move'; state: TowerState; solved: boolean };

/**
 * A tap on a peg, as on the site: the first tap picks up the top disc, a tap on the same peg
 * puts it back, a tap on another peg drops it there if that peg has room.
 */
export function tapTower(state: TowerState, selected: number | null, peg: number, target: TowerState): TowerTap {
  if (selected === null) {
    if (state[peg].length === 0) return { kind: 'refused', message: 'That peg is empty.' };
    return { kind: 'select', peg };
  }
  if (selected === peg) return { kind: 'deselect' };
  const next = applyTowerMove(state, { from: selected, to: peg });
  if (!next) return { kind: 'refused', message: `Peg ${peg + 1} is full.` };
  return { kind: 'move', state: next, solved: towerStatesEqual(next, target) };
}

export function towersMessage(solved: boolean, moves: number, optimal: number, earned: number): string {
  return solved
    ? `Solved in ${moves}. Fewest possible: ${optimal}. ${plural(earned, 'point')}.`
    : `Out of time. Fewest possible was ${optimal}.`;
}

export type TowersResult = { solved: boolean; optimal: boolean; firstMoveMs: number | null };

export function towersReadout(results: readonly TowersResult[], puzzles: number): string {
  const thought = results.flatMap((result) => (result.firstMoveMs == null ? [] : [result.firstMoveMs]));
  const meanThought = thought.length === 0 ? 0 : thought.reduce((a, b) => a + b, 0) / thought.length / 1000;
  return `${results.filter((r) => r.optimal).length} of ${puzzles} in the fewest moves, ${
    results.filter((r) => r.solved).length
  } solved. About ${meanThought.toFixed(1)}s of thinking before the first move.`;
}

/** "Peg 1, holds 5: red, blue on top", bottom to top, so a screen reader hears it as it looks. */
export function describePeg(peg: readonly number[], colours: readonly string[]): string {
  if (peg.length === 0) return 'empty';
  return peg.map((disc, index) => `${colours[disc]}${index === peg.length - 1 ? ' on top' : ''}`).join(', ');
}

/* ------------------------------------------------------------------------ Cards */

export function cardsReadout(finalBalance: number, goodDraws: readonly boolean[]): string {
  const goodIn = (slice: readonly boolean[]) => slice.filter(Boolean).length;
  return `Finished on ${finalBalance} from ${CARDS_START_BALANCE}. Good decks: ${goodIn(
    goodDraws.slice(0, 20),
  )} of the first 20 draws, ${goodIn(goodDraws.slice(-20))} of the last 20.`;
}

/* ------------------------------------------------------------------- Keypresses */

export function keypressesReadout(rounds: readonly number[]): string {
  const [first = 0, second = 0] = rounds;
  const rate = (taps: number) => (taps / KEYPRESSES_SECONDS).toFixed(1);
  return `${first} then ${second} taps (${rate(first)} then ${rate(second)} a second)${
    first > 0 ? `, the second round ${pct(second / first)} of the first` : ''
  }.`;
}

/* ----------------------------------------------------------------- Easy or Hard */

export function easyHardOutcome(completed: boolean, paid: boolean, reward: number): string {
  if (!completed) return 'Not enough taps in time. Nothing this round.';
  return paid ? `Completed, and it paid: +${reward.toFixed(2)}.` : 'Completed, but this one did not pay out.';
}

export function easyHardReadout(
  earned: number,
  choices: readonly { probability: number; hard: boolean }[],
): string {
  const rates = hardChoiceRates(choices).flatMap((entry) =>
    entry.rate == null ? [] : [`${pct(entry.rate)} at ${pct(entry.probability)}`],
  );
  return `Earned ${earned.toFixed(2)}.${rates.length > 0 ? ` Chose hard ${rates.join(', ')}.` : ''}`;
}

/* ---------------------------------------------------------------------- Lengths */

export function lengthsFeedback(trial: LengthsTrial, right: boolean): string {
  if (!right) return `Wrong, that one was ${trial.kind}.`;
  return trial.reward > 0 ? `Right, and it paid ${trial.reward}p.` : 'Right.';
}

export function lengthsReadout(results: readonly boolean[]): string {
  const correct = results.filter(Boolean).length;
  const share = (slice: readonly boolean[]) =>
    slice.length === 0 ? '0%' : pct(slice.filter(Boolean).length / slice.length);
  return `${correct} of ${results.length}. ${share(results.slice(0, 10))} right in the first ten, ${share(
    results.slice(-10),
  )} in the last ten.`;
}

/* ------------------------------------------------------------------- Magnitudes */

/** Right and seen, per subtest, and how many ran out of time. */
export type MagnitudesTally = { dots: [number, number]; fractions: [number, number]; late: number };

export function emptyMagnitudesTally(): MagnitudesTally {
  return { dots: [0, 0], fractions: [0, 0], late: 0 };
}

export function magnitudesPoints(tally: MagnitudesTally): number {
  return tally.dots[0] + tally.fractions[0];
}

export function magnitudesReadout(tally: MagnitudesTally): string {
  return `Dots ${tally.dots[0]} of ${tally.dots[1]}, fractions ${tally.fractions[0]} of ${tally.fractions[1]}${
    tally.late > 0 ? `, ${tally.late} timed out` : ''
  }.`;
}

/* ------------------------------------------------------------------------- Stop */

export function stopReadout(
  trials: readonly StopTrial[],
  responded: readonly boolean[],
  reactions: readonly number[],
): string {
  const hits = trials.filter((trial, i) => trial.red && responded[i]).length;
  const falseAlarms = trials.filter((trial, i) => !trial.red && responded[i]).length;
  const mean = reactions.length === 0 ? null : Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length);
  return `${hits} of ${STOP_RED_COUNT} reds hit, ${plural(falseAlarms, 'tap')} on green${
    mean != null ? `, ${mean}ms to react` : ''
  }.`;
}

/* --------------------------------------------------------------- Money Exchange */

/** Where the amount starts for each exchange: half of what you could send. */
export function moneyStartAmount(round: 1 | 2, receive: readonly MoneyReceiveExchange[], index: number): number {
  return round === 1
    ? Math.round(MONEY_ENDOWMENT / 2)
    : Math.round(((receive[index]?.sent ?? 0) * MONEY_MULTIPLIER) / 2);
}

export function moneySendResult(amount: number, back: number): string {
  return `You sent ${amount}, which became ${amount * MONEY_MULTIPLIER}. Your partner sent back ${back}. You end this exchange with ${
    MONEY_ENDOWMENT - amount + back
  }, they end with ${amount * MONEY_MULTIPLIER - back}.`;
}

export function moneyReturnResult(partnerSent: number, amount: number): string {
  const received = partnerSent * MONEY_MULTIPLIER;
  return `You returned ${amount} of the ${received}. You end this exchange with ${
    MONEY_ENDOWMENT + received - amount
  }, your partner with ${MONEY_ENDOWMENT - partnerSent + amount}.`;
}

export function moneyReadout(
  send: readonly MoneySendExchange[],
  sent: readonly number[],
  returned: readonly { received: number; returned: number }[],
): string {
  const stingyAt = send.findIndex((exchange) => exchange.keepsMost);
  const before = sent.slice(0, stingyAt + 1);
  const after = sent.slice(stingyAt + 1);
  const meanOf = (values: readonly number[]) =>
    values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
  const returnedShare = meanOf(returned.map((entry) => (entry.received === 0 ? 0 : entry.returned / entry.received)));
  const afterMean = meanOf(after);
  return `Sent ${pct((meanOf(before) ?? 0) / MONEY_ENDOWMENT)} of your ten on average up to the partner who kept most${
    afterMean != null ? `, ${pct(afterMean / MONEY_ENDOWMENT)} after` : ''
  }. Returned ${pct(returnedShare ?? 0)} of what you were sent.`;
}
