import { fractionAnswer, timeAnswer, type SigItem } from '@/lib/assessments/sig-items';
import { isSigPaperKey, scoreSigPaper, type SigPaperKey } from '@/lib/assessments/sig-papers';

/**
 * The app's side of the SIG-style papers (the papers themselves are the site's code in
 * src/lib/assessments/sig-*.ts): what a question's boxes amount to as an answer, the marks
 * for a handed-in paper, and the paper a link asks for.
 */

/** What a question's boxes hold, as the site reads it: empty while every box is. */
export function joinSigAnswer(item: Pick<SigItem, 'format'>, parts: readonly string[] = []): string {
  const [first = '', second = ''] = parts;
  switch (item.format) {
    case 'fraction':
      return first.trim() || second.trim() ? fractionAnswer(first, second) : '';
    case 'time':
      return first.trim() || second.trim() ? timeAnswer(first, second) : '';
    case 'choice':
      return first;
    default:
      return first.trim();
  }
}

/** Every standing answer of a paper by question, blanks left out. */
export function standingSigAnswers(items: readonly SigItem[], drafts: Readonly<Record<number, readonly string[]>>): Map<number, string> {
  const answers = new Map<number, string>();
  items.forEach((item, at) => {
    const answer = joinSigAnswer(item, drafts[at]);
    if (answer !== '') answers.set(at, answer);
  });
  return answers;
}

/** The mark for a handed-in paper: right answers, and how many were answered at all. */
export function markSigPaper(items: readonly SigItem[], drafts: Readonly<Record<number, readonly string[]>>) {
  const answers = standingSigAnswers(items, drafts);
  return { ...scoreSigPaper(items, answers), answers };
}

/** The paper a link or a param names, as in simplytk.com/sig-style-assessment/quant. */
export function sigPaperFromParam(value: unknown): SigPaperKey | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return isSigPaperKey(raw) ? raw : null;
}
