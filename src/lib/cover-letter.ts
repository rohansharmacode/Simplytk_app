import type { ScoreTone } from '@/lib/ai-tools';
import { countWords } from '@/lib/ai-tools';
import type { ClicheRule, LengthBand, LetterReview, LetterTarget } from '@/lib/site-api';

/**
 * The cover letter tool's pure logic, in step with the site's src/lib/cover-letter.ts: the word
 * band a letter is held to, the stock phrases flagged as the student types, and what the form
 * needs before a draft or a review can run.
 */

/** The site's colours for a letter's score: green from 75, amber from 55. */
export function letterScoreTone(score: number): ScoreTone {
  if (score >= 75) return 'green';
  if (score >= 55) return 'amber';
  return 'red';
}

/** The band most sectors use, for when the site's list has not loaded. */
export const STANDARD_BAND: LengthBand = { hardMin: 150, min: 250, ideal: 330, max: 400, hardMax: 550 };

export function bandFor(bands: Record<string, LengthBand> | undefined, sector: string): LengthBand {
  return bands?.[sector] ?? STANDARD_BAND;
}

/**
 * The live word count against the band this kind of application expects, not one number: an
 * academic letter at 900 words is right and a civil service statement at 600 is right.
 */
export function wordCountLine(text: string, band: LengthBand): { text: string; warn: boolean } {
  const words = countWords(text);
  if (words > band.max) return { text: `${words} words (over ${band.max}, cut it back)`, warn: true };
  if (words > 0 && words < band.min) {
    return { text: `${words} words (under ${band.min}, too thin for this kind of application)`, warn: true };
  }
  return { text: `${words} ${words === 1 ? 'word' : 'words'}`, warn: false };
}

export type CompiledCliche = { pattern: RegExp; phrase: string; kind: 'cliche' | 'ai'; fix: string };

/**
 * The site's stock phrase list, rebuilt from the patterns it sends. A pattern this engine cannot
 * read is skipped rather than allowed to break the form, and stateful flags are dropped so a
 * second test of the same text gives the same answer.
 */
export function compileCliches(rules: ClicheRule[] | undefined): CompiledCliche[] {
  const compiled: CompiledCliche[] = [];
  for (const rule of rules ?? []) {
    if (!rule || typeof rule.pattern !== 'string' || !rule.pattern) continue;
    try {
      const flags = (rule.flags ?? '').replace(/[gy]/g, '');
      compiled.push({ pattern: new RegExp(rule.pattern, flags), phrase: rule.phrase, kind: rule.kind, fix: rule.fix });
    } catch {
      // An unreadable pattern only loses its own warning.
    }
  }
  return compiled;
}

/** Every stock phrase in the letter, in the order the site lists them. */
export function findCliches(text: string, cliches: CompiledCliche[]): { phrase: string; kind: 'cliche' | 'ai'; fix: string }[] {
  if (!text.trim()) return [];
  return cliches.filter((cliche) => cliche.pattern.test(text)).map(({ phrase, kind, fix }) => ({ phrase, kind, fix }));
}

/** "3 stock phrases to cut". */
export function clicheHeading(count: number): string {
  return `${count} stock ${count === 1 ? 'phrase' : 'phrases'} to cut`;
}

/** The fewest words the site will review. */
export const MIN_REVIEW_WORDS = 60;

export function targetReady(target: Pick<LetterTarget, 'company' | 'role'>): boolean {
  return target.company.trim().length >= 2 && target.role.trim().length >= 3;
}

export function canDraft(target: Pick<LetterTarget, 'company' | 'role'>, hasCv: boolean): boolean {
  return targetReady(target) && hasCv;
}

/** A review joins the public board, so it needs a name, as well as a real letter. */
export function canReview(
  target: Pick<LetterTarget, 'company' | 'role'>,
  letter: string,
  named: boolean,
): boolean {
  return targetReady(target) && countWords(letter) >= MIN_REVIEW_WORDS && named;
}

/** "#4 of 120 letters reviewed, better than 80 per cent of them.", or null for a pool of one. */
export function rankLine(review: Pick<LetterReview, 'rank' | 'totalReviewed' | 'percentile'>): string | null {
  if (!(review.totalReviewed > 1) || !(review.rank > 0)) return null;
  return `#${review.rank} of ${review.totalReviewed} letters reviewed, better than ${review.percentile} per cent of them.`;
}

/** The line under the categories: what the review was weighted for, and the band it expects. */
export function weightingLine(sectorLabel: string, levelLabel: string | null, band: LengthBand): string {
  const stage = levelLabel ? ` at ${levelLabel.toLowerCase()} stage` : '';
  return `Weighted for ${sectorLabel.toLowerCase()}${stage}, where a strong letter runs ${band.min} to ${band.max} words.`;
}

/** The exported letter's file name, as the site names it: "jane-street-cover-letter.txt". */
export function letterFileName(company: string): string {
  const name = company
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .toLowerCase();
  return name ? `${name}-cover-letter.txt` : 'cover-letter.txt';
}

/** The working draft the site keeps: the form and the letter. */
export type WorkingDraft = LetterTarget & { notes: string; letter: string };

/** The draft as the autosave compares it, so an unchanged form is never sent again. */
export function draftKey(draft: WorkingDraft): string {
  return JSON.stringify([
    draft.company,
    draft.role,
    draft.sector,
    draft.level,
    draft.jobDescription,
    draft.notes,
    draft.letter,
  ]);
}

/** How long typing has to pause before the draft is saved, as on the site. */
export const AUTOSAVE_DELAY_MS = 1200;

/** "Reviewed" or "Drafted", for a saved letter. */
export function lockerVerb(kind: 'draft' | 'review'): string {
  return kind === 'review' ? 'Reviewed' : 'Drafted';
}
