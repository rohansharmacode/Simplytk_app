/**
 * Fermi Estimation, as on simplytk.com/fermi: give bounds you are 90% sure contain the answer.
 * A miss scores 0; a capture scores on how tight the interval is, on a log scale. The bank and
 * the scoring are the site's fermi-game.ts and fermi-bank.ts, vendored in src/lib/drills/site.
 * This file holds the setup choices and reading and showing the big numbers on a phone.
 */
import { FERMI_GAME_QUESTIONS, FERMI_QUESTION_SECONDS } from './site/fermi-game';

export const FERMI_QUESTION_CHOICES = [5, 8, 12] as const;
export const FERMI_SECOND_CHOICES = [30, 45, 60] as const;

/** The site ranks 8 questions at 45 seconds. */
export const FERMI_RANKED = { questions: FERMI_GAME_QUESTIONS, seconds: FERMI_QUESTION_SECONDS } as const;

/** Where a setup's best is kept: each length and time is its own game. */
export function fermiVariant(questions: number, seconds: number): string {
  return `${questions}q-${seconds}s`;
}

/**
 * A typed bound: spaces and thousands commas dropped. Empty or anything not a number is NaN,
 * which the site's scoring reads as a miss.
 */
export function parseBound(text: string): number {
  const cleaned = text.replace(/[\s,]/g, '');
  if (!/^\d*\.?\d*$/.test(cleaned) || !/\d/.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}

/** Digits grouped in threes, as en-GB writes them: 2,500,000. Decimals kept as typed. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  const [whole, fraction] = String(value).split('.');
  // Very large or very small numbers come out of String() in exponent form; leave those be.
  if (/e/i.test(whole)) return String(value);
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction ? `${grouped}.${fraction}` : grouped;
}

const SCALES: [number, string][] = [
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
  [1e3, 'thousand'],
];

/**
 * A big number in words, so a long run of zeros can be checked at a glance: 2500000000 reads
 * "2.5 billion". Under a thousand there's nothing to add, so it's empty.
 */
export function inWords(value: number): string {
  if (!Number.isFinite(value) || value < 1000) return '';
  const index = SCALES.findIndex(([size]) => value >= size);
  const [size, word] = SCALES[index];
  const scaled = value / size;
  const shown = scaled >= 100 ? Math.round(scaled) : Math.round(scaled * 100) / 100;
  // 999,999 rounds to "1000 thousand": say "1 million" instead.
  if (shown >= 1000 && index > 0) return `${Math.round((value / SCALES[index - 1][0]) * 100) / 100} ${SCALES[index - 1][1]}`;
  return `${shown} ${word}`;
}

/** The line under the final score, as on the site. */
export function fermiSummary(captures: number, questions: number): string {
  return `Captured ${captures}/${questions}. Calibrated intervals catch about 9 in 10.`;
}
