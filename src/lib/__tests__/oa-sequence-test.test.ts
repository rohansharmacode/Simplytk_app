
import { parseAnswerInput, SEQUENCE_BANK, seededRng } from "../oa/sequence-bank";
import {
  buildOptions,
  buildSequenceTest,
  guessValue,
  scoreSequenceTest,
  SEQUENCE_TEST,
} from "../oa/sequence-test";

const value = (text: string): number => {
  const parsed = parseAnswerInput(text);
  if (!parsed) throw new Error(`unreadable option ${text}`);
  return parsed.value.n / parsed.value.d;
};

describe("sequence test format", () => {
  it("gives every bank question five different options with exactly one right", () => {
    const rng = seededRng("options");
    for (const question of SEQUENCE_BANK) {
      for (let round = 0; round < 4; round += 1) {
        const { options, correctIndex } = buildOptions(question, rng);
        expect(options).toHaveLength(5);
        expect(new Set(options).size).toBe(5);
        expect(options[correctIndex]).toBe(question.answerText);
        expect(options.filter((option) => option === question.answerText)).toHaveLength(1);
        const values = options.map(value);
        for (let i = 1; i < values.length; i += 1) {
          expect(values[i]).toBeGreaterThan(values[i - 1]);
        }
        // A whole-number answer among fractions, or a negative among
        // positives, would be picked out without reading the sequence.
        if (question.answer.d === 1 && question.terms.every((term) => !term.includes("/"))) {
          for (const option of options) expect(option).toMatch(/^-?\d+$/);
        }
        if (question.answer.n > 0) {
          for (const option of values) expect(option).toBeGreaterThan(0);
        }
      }
    }
  });

  it("does not give the answer away by where it sits in the order", () => {
    const rng = seededRng("positions");
    const counts = [0, 0, 0, 0, 0];
    let total = 0;
    for (let round = 0; round < 6; round += 1) {
      for (const question of SEQUENCE_BANK) {
        counts[buildOptions(question, rng).correctIndex] += 1;
        total += 1;
      }
    }
    for (const count of counts) {
      expect(count / total).toBeGreaterThan(0.14);
      expect(count / total).toBeLessThan(0.26);
    }
  });

  it("builds a paper of 26 that ramps from easy to hard without repeats", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const paper = buildSequenceTest(SEQUENCE_TEST, seededRng(`paper-${seed}`));
      expect(paper).toHaveLength(SEQUENCE_TEST.questions);
      expect(new Set(paper.map((question) => question.id)).size).toBe(paper.length);
      const difficulties = paper.map((question) => question.difficulty);
      expect(difficulties).toEqual([...difficulties].sort((a, b) => a - b));
      expect(difficulties.filter((d) => d === 3)).toHaveLength(SEQUENCE_TEST.ramp.hard);
      for (let i = 1; i < paper.length; i += 1) {
        expect(paper[i].family).not.toBe(paper[i - 1].family);
      }
      for (const question of paper) {
        expect(question.terms.length).toBeGreaterThanOrEqual(5);
        expect(question.options[question.correctIndex]).toBe(SEQUENCE_BANK[question.id].answerText);
      }
    }
  });

  it("asks for as many questions as its ramp adds up to", () => {
    const { easy, standard, hard } = SEQUENCE_TEST.ramp;
    expect(easy + standard + hard).toBe(SEQUENCE_TEST.questions);
  });

  it("takes a point off for a wrong answer and nothing for a blank", () => {
    const paper = buildSequenceTest(SEQUENCE_TEST, seededRng("score"));
    const picks = paper.map((question, i) => {
      if (i < 10) return question.correctIndex;
      if (i < 14) return (question.correctIndex + 1) % 5;
      return null;
    });
    const result = scoreSequenceTest(paper, picks);
    expect(result.correct).toBe(10);
    expect(result.wrong).toBe(4);
    expect(result.blank).toBe(12);
    expect(result.net).toBe(6);
    expect(result.guessingCost).toBe(4);
    expect(result.byTier.map((tier) => tier.asked)).toEqual([4, 10, 12]);
    expect(result.byTier.reduce((sum, tier) => sum + tier.correct, 0)).toBe(10);
  });

  it("prices a guess: a loss blind, break even between two", () => {
    expect(guessValue(0)).toBeCloseTo(-0.6);
    expect(guessValue(3)).toBeCloseTo(0);
    expect(guessValue(4)).toBe(1);
  });
});
