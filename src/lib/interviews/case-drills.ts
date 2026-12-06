import { CASE_MATHS_POINTS, CASE_MATHS_QUESTIONS, CASE_MATHS_SECONDS, CASE_MATHS_SPEED_BONUS } from './case-maths';
import { CASE_EXHIBIT_SECONDS } from './case-exhibits';

/**
 * The setup choices of the website's Case Maths and Case Exhibits drills
 * (src/routes/case-maths.tsx, case-exhibits.tsx), and the keys the app keeps bests under.
 */
export const CASE_MATHS_QUESTION_CHOICES = [5, 10, 15] as const;
export const CASE_MATHS_SECOND_CHOICES = [30, 40, 60] as const;
export const CASE_EXHIBIT_SECOND_CHOICES = [45, 60, 90] as const;

/** Only the standard setup is ranked on the website: 10 questions at 40 seconds. */
export function isRankedCaseMaths(questions: number, seconds: number): boolean {
  return questions === CASE_MATHS_QUESTIONS && seconds === CASE_MATHS_SECONDS;
}

/** The most a run can score: ten a right answer plus five for speed. */
export function caseMathsMax(questions: number): number {
  return questions * (CASE_MATHS_POINTS + CASE_MATHS_SPEED_BONUS);
}

/** Bests are kept per setup, since a 15-question run can score more than a 5-question one. */
export function caseMathsVariant(questions: number, seconds: number): string {
  return `${questions}q-${seconds}s`;
}

export function isRankedCaseExhibits(seconds: number): boolean {
  return seconds === CASE_EXHIBIT_SECONDS;
}

/** "A", "B", "C", "D" for an option's index. */
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}
