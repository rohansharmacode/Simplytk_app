import { seededRandom } from '../assessments/cognitive-sprint';
import { generateSigPaper } from '../assessments/sig-style';
import { joinSigAnswer, markSigPaper, sigPaperFromParam, standingSigAnswers } from '../sig-sitting';

describe('joinSigAnswer', () => {
  it('joins fraction and time boxes, and is empty while every box is', () => {
    expect(joinSigAnswer({ format: 'fraction' }, ['3', '5'])).toBe('3/5');
    expect(joinSigAnswer({ format: 'fraction' }, [' ', ''])).toBe('');
    expect(joinSigAnswer({ format: 'time' }, ['8', '20'])).toBe('8:20');
    expect(joinSigAnswer({ format: 'integer' }, [' 56 '])).toBe('56');
    expect(joinSigAnswer({ format: 'choice' }, ['Buy'])).toBe('Buy');
    expect(joinSigAnswer({ format: 'money' })).toBe('');
  });
});

describe('marking a paper', () => {
  it('marks the standing answers: every key right, blanks left out', () => {
    for (const key of ['quant', 'equity-macro', 'equity-research'] as const) {
      const items = generateSigPaper(key, seededRandom(42));
      const drafts: Record<number, string[]> = {};
      items.forEach((item, at) => {
        if (at % 2 === 1) return;
        if (item.format === 'fraction') drafts[at] = item.answer.split('/');
        else if (item.format === 'time') drafts[at] = item.answer.split(':');
        else drafts[at] = [item.answer];
      });
      const answered = Math.ceil(items.length / 2);
      expect(standingSigAnswers(items, drafts).size).toBe(answered);
      const { correct, attempted } = markSigPaper(items, drafts);
      expect(attempted).toBe(answered);
      expect(correct).toBe(answered);
    }
  });

  it('marks a fraction not in lowest terms wrong', () => {
    const items = generateSigPaper('quant', seededRandom(3));
    const at = items.findIndex((item) => item.format === 'fraction');
    expect(at).toBeGreaterThanOrEqual(0);
    const [n, d] = items[at].answer.split('/').map(Number);
    expect(markSigPaper(items, { [at]: [String(n * 2), String(d * 2)] }).correct).toBe(0);
  });
});

describe('sigPaperFromParam', () => {
  it('reads the three papers and nothing else', () => {
    expect(sigPaperFromParam('quant')).toBe('quant');
    expect(sigPaperFromParam(['equity-macro'])).toBe('equity-macro');
    expect(sigPaperFromParam('nope')).toBeNull();
    expect(sigPaperFromParam(undefined)).toBeNull();
  });
});
