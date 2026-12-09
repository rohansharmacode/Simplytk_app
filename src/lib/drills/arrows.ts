/**
 * The Arrow Game, as on simplytk.com/arrows: answer the centre of five arrows and ignore
 * the flankers; on red rounds answer the opposite. 60 seconds, +1 right, -1 wrong, and the
 * score never ends below zero.
 */
export const ARROWS = {
  durations: [60] as const,
  /** About a third of rounds are red. */
  reversedShare: 0.35,
  /** How long a right or wrong answer tints the arrows. */
  flashMs: 150,
} as const;

export type ArrowDirection = 'left' | 'right';

export type ArrowTrial = {
  /** The five arrows; index 2 is the centre. */
  arrows: ArrowDirection[];
  /** Red: answer the opposite of the centre arrow. */
  reversed: boolean;
  answer: ArrowDirection;
};

type Random = () => number;

const opposite = (direction: ArrowDirection): ArrowDirection => (direction === 'left' ? 'right' : 'left');

export function arrowTrial(random: Random = Math.random): ArrowTrial {
  const centre: ArrowDirection = random() < 0.5 ? 'left' : 'right';
  const flanker = random() < 0.5 ? centre : opposite(centre);
  const reversed = random() < ARROWS.reversedShare;
  return {
    arrows: [flanker, flanker, centre, flanker, flanker],
    reversed,
    answer: reversed ? opposite(centre) : centre,
  };
}

/** The line under the final score: answers, accuracy and the benchmark. */
export function arrowsSummary(right: number, wrong: number) {
  const answers = right + wrong;
  const accuracy = answers > 0 ? Math.round((right / answers) * 100) : 0;
  return `${answers} answers, ${accuracy}% correct. Strong is 60+ at 95%.`;
}
