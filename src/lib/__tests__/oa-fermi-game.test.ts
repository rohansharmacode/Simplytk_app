
import {
  drawFermiQuestions,
  FERMI_GAME_QUESTIONS,
  FERMI_MAX_POINTS,
  FERMI_QUESTIONS,
  scoreFermiAnswer,
} from "../oa/fermi-game";

describe("drawFermiQuestions", () => {
  it("draws distinct questions from the bank", () => {
    for (let i = 0; i < 50; i += 1) {
      const drawn = drawFermiQuestions(FERMI_GAME_QUESTIONS);
      expect(drawn).toHaveLength(FERMI_GAME_QUESTIONS);
      expect(new Set(drawn.map((q) => q.prompt)).size).toBe(FERMI_GAME_QUESTIONS);
      drawn.forEach((q) => expect(FERMI_QUESTIONS).toContain(q));
    }
  });

  it("caps at the bank size", () => {
    expect(drawFermiQuestions(10_000)).toHaveLength(FERMI_QUESTIONS.length);
  });
});

describe("scoreFermiAnswer", () => {
  const question = { prompt: "test", answer: 1000, unit: "units" };

  it("scores zero when the interval misses", () => {
    expect(scoreFermiAnswer(question, 1, 10)).toEqual({ captured: false, points: 0 });
    expect(scoreFermiAnswer(question, 2000, 5000)).toEqual({ captured: false, points: 0 });
  });

  it("rejects invalid intervals", () => {
    expect(scoreFermiAnswer(question, Number.NaN, Number.NaN).points).toBe(0);
    expect(scoreFermiAnswer(question, -5, 2000).points).toBe(0);
    expect(scoreFermiAnswer(question, 2000, 100).points).toBe(0);
  });

  it("rewards tighter captures more", () => {
    const exact = scoreFermiAnswer(question, 1000, 1000);
    const tight = scoreFermiAnswer(question, 900, 1100);
    const wide = scoreFermiAnswer(question, 100, 10_000);
    expect(exact.points).toBe(FERMI_MAX_POINTS);
    expect(tight.captured).toBe(true);
    expect(tight.points).toBeGreaterThan(wide.points);
    expect(wide.points).toBeGreaterThanOrEqual(5);
  });

  it("floors capture points at 5 for very wide intervals", () => {
    expect(scoreFermiAnswer(question, 1, 1_000_000_000).points).toBe(5);
  });
});
