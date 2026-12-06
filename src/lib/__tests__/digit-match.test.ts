/* eslint-disable @typescript-eslint/no-unused-vars -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  DIGIT_MATCH_LENGTH,
  DIGIT_MATCH_MAX_SCORE,
  DIGIT_MATCH_OPTIONS,
  DIGIT_MATCH_ROUNDS,
  generateDigitMatch,
  roundPoints,
  roundSeconds,
} from "../drills/digit-match";

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe("digit match", () => {
  it("gives five different options with exactly one identical to the code", () => {
    const random = seeded(7);
    for (let i = 0; i < 2000; i += 1) {
      const round = generateDigitMatch(random);
      expect(round.code).toMatch(new RegExp(`^\\d{${DIGIT_MATCH_LENGTH}}$`));
      expect(round.options).toHaveLength(DIGIT_MATCH_OPTIONS);
      expect(new Set(round.options).size).toBe(DIGIT_MATCH_OPTIONS);
      expect(round.options.filter((option) => option === round.code)).toHaveLength(1);
      for (const option of round.options) {
        expect(option).toMatch(new RegExp(`^\\d{${DIGIT_MATCH_LENGTH}}$`));
      }
    }
  });

  it("shortens the clock from five seconds to three", () => {
    expect(roundSeconds(0)).toBe(5);
    expect(roundSeconds(DIGIT_MATCH_ROUNDS - 1)).toBe(3);
    for (let round = 1; round < DIGIT_MATCH_ROUNDS; round += 1) {
      expect(roundSeconds(round)).toBeLessThan(roundSeconds(round - 1));
    }
  });

  it("pays for the right one, charges a wrong pick and ignores a timeout", () => {
    expect(roundPoints("right", 1)).toBe(20);
    expect(roundPoints("right", 0.5)).toBe(15);
    expect(roundPoints("right", 0)).toBe(10);
    expect(roundPoints("wrong", 0.9)).toBe(-5);
    expect(roundPoints("timeout", 0)).toBe(0);
  });

});
