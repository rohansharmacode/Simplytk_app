import { LOGIC_DURATION, LOGIC_ITEM_COUNT, LOGIC_LABELS, LOGIC_OPTIONS, type LogicItem } from './site/logic-statements';

/** How long the verdict stays lit before the next item (the site's REVEAL_MS). */
export const LOGIC_REVEAL_MS = 650;

/**
 * The example on the setup screen, as on the site: the two premise shape the real section
 * is reported to use, and the verdict people most often get wrong on it.
 */
export const LOGIC_EXAMPLE: LogicItem = {
  premises: ['All analysts work late.', 'No one who works late takes the train.'],
  question: 'Some analysts take the train.',
  options: [...LOGIC_OPTIONS],
  answer: LOGIC_LABELS.never,
  tier: 1,
  explanation:
    'Every analyst works late, and nobody who works late takes the train, so there is no arrangement in which an analyst takes the train.',
};

export const LOGIC_COPY = {
  intro: `${LOGIC_ITEM_COUNT} always, sometimes or never true items, in ${LOGIC_DURATION / 60} minutes.`,
  rules: [
    'A few statements, then one more. Given them, is the last one always, sometimes or never true?',
    `One point for each right answer, out of ${LOGIC_ITEM_COUNT}. Nothing is taken off for a wrong one, so a narrowed-down guess beats a skip.`,
    'Skipped items score nothing and can’t be returned to. Every miss is explained at the end.',
  ],
};

/** The line under a finished run. */
export function logicSummary(wrong: number, skipped: number): string {
  return `${wrong} wrong, ${skipped} skipped`;
}
