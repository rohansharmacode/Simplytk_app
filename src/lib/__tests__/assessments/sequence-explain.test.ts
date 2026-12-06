import { expect } from '@/test-utils/vitest-expect';

import {
  deriveSequenceRule,
  explainSequence,
  FAMILY_HINTS,
  parseTerm,
} from "../../assessments/sequence-explain";
import { frac, SEQUENCE_BANK } from "../../assessments/sequence-bank";

const ints = (...n: number[]) => n.map((v) => frac(v));

describe("parseTerm", () => {
  it("reads the bank's notations", () => {
    expect(parseTerm("17/3")).toEqual(frac(17, 3));
    expect(parseTerm("2^3")).toEqual(frac(8));
    expect(parseTerm("√16")).toEqual(frac(4));
    expect(parseTerm("-4")).toEqual(frac(-4));
    expect(parseTerm("√15")).toBeNull();
  });
});

describe("deriveSequenceRule", () => {
  it("names a constant gap", () => {
    expect(deriveSequenceRule(ints(3, 7, 11, 15), frac(19))).toMatch(/adds 4/);
  });
  it("names a constant ratio", () => {
    expect(deriveSequenceRule(ints(2, 6, 18, 54), frac(162))).toMatch(/multiplies by 3/);
  });
  it("names growing gaps", () => {
    expect(deriveSequenceRule(ints(1, 2, 4, 7, 11), frac(16))).toMatch(/gaps are 1, 2, 3, 4/);
  });
  it("names a fibonacci-like rule", () => {
    expect(deriveSequenceRule(ints(2, 3, 5, 8, 13), frac(21))).toMatch(/sum of the two before/);
  });
  it("names two interleaved tracks", () => {
    expect(deriveSequenceRule(ints(1, 10, 3, 20, 5, 40), frac(7))).toMatch(/take turns/);
  });
  it("names an alternating operation", () => {
    expect(deriveSequenceRule(ints(2, 5, 10, 13, 26), frac(29))).toMatch(/alternates/);
  });
  it("names an affine recurrence", () => {
    expect(deriveSequenceRule(ints(1, 3, 7, 15), frac(31))).toMatch(/2 × the previous plus 1/);
  });
  it("gives up quietly on noise", () => {
    expect(deriveSequenceRule(ints(1, 4, 2, 9, 3), frac(100))).toBeNull();
  });
});

describe("explainSequence over the bank", () => {
  it("has a hint for every family the bank uses", () => {
    const families = new Set(SEQUENCE_BANK.map((q) => q.family));
    for (const family of families) expect(FAMILY_HINTS[family], family).toBeTruthy();
  });

  it("explains every bank question one way or the other", () => {
    let derived = 0;
    for (const q of SEQUENCE_BANK) {
      const text = explainSequence({ terms: q.terms, answer: q.answer, id: q.id });
      expect(text, `question ${q.id} (${q.family})`).toBeTruthy();
      if (text && !Object.values(FAMILY_HINTS).includes(text)) derived += 1;
    }
    // Most of the bank should get a derived rule, not just the family hint.
    expect(derived).toBeGreaterThan(SEQUENCE_BANK.length * 0.4);
  });

  it("never derives a rule that contradicts the bank's answer", () => {
    for (const q of SEQUENCE_BANK) {
      const text = explainSequence({ terms: q.terms, answer: q.answer, id: q.id });
      if (text && /= (-?[\d/]+)\.$/.test(text)) {
        const stated = /= (-?[\d/]+)\.$/.exec(text)![1];
        expect(stated, `question ${q.id}`).toBe(q.answerText);
      }
    }
  });
});
