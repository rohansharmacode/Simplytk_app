
import { FERMI_QUESTIONS } from "../oa/fermi-bank";
import { drawFermiQuestions, FERMI_MAX_POINTS, scoreFermiAnswer } from "../oa/fermi-game";

describe("FERMI_QUESTIONS bank", () => {
  it("holds exactly 500 questions", () => {
    expect(FERMI_QUESTIONS).toHaveLength(500);
  });

  it("has no duplicate prompts", () => {
    const prompts = FERMI_QUESTIONS.map((q) => q.prompt.toLowerCase().trim());
    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it("has a positive finite answer and a unit for every question", () => {
    for (const q of FERMI_QUESTIONS) {
      expect(Number.isFinite(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(1);
      expect(q.unit.length).toBeGreaterThan(0);
      expect(q.prompt.length).toBeGreaterThan(10);
    }
  });

  it("spans a wide range of magnitudes", () => {
    const magnitudes = new Set(FERMI_QUESTIONS.map((q) => Math.floor(Math.log10(q.answer))));
    expect(magnitudes.size).toBeGreaterThanOrEqual(10);
  });
});

describe("drawFermiQuestions", () => {
  it("draws the requested number of distinct questions", () => {
    const drawn = drawFermiQuestions(8);
    expect(drawn).toHaveLength(8);
    expect(new Set(drawn.map((q) => q.prompt)).size).toBe(8);
  });

  it("caps the draw at the bank size", () => {
    expect(drawFermiQuestions(10000)).toHaveLength(FERMI_QUESTIONS.length);
  });
});

describe("scoreFermiAnswer", () => {
  const question = FERMI_QUESTIONS[0];

  it("gives full points for an exact interval and zero for a miss", () => {
    expect(scoreFermiAnswer(question, question.answer, question.answer).points).toBe(
      FERMI_MAX_POINTS,
    );
    expect(scoreFermiAnswer(question, question.answer * 10, question.answer * 100).captured).toBe(
      false,
    );
  });
});
