import { expect } from '@/test-utils/vitest-expect';

import { FERMI_QUESTIONS } from "../../assessments/fermi-bank";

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
      expect(Number.isFinite(q.answer), q.prompt).toBe(true);
      expect(q.answer, q.prompt).toBeGreaterThanOrEqual(1);
      expect(q.unit.length, q.prompt).toBeGreaterThan(0);
      expect(q.prompt.length, q.prompt).toBeGreaterThan(10);
    }
  });

  it("spans a wide range of magnitudes", () => {
    const magnitudes = new Set(FERMI_QUESTIONS.map((q) => Math.floor(Math.log10(q.answer))));
    expect(magnitudes.size).toBeGreaterThanOrEqual(10);
  });
});
