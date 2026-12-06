import { expect } from '@/test-utils/vitest-expect';

import {
  describeInterval,
  describeMavenTally,
  emptyMavenTally,
  totalMavenScore,
  generateLetterSequence,
  generateMavenSession,
  intervalAnswer,
  intervalCaptures,
  isMavenItem,
  isMavenSession,
  MAVEN_BREAK_SECONDS,
  MAVEN_DURATION,
  MAVEN_INTERVAL_MAX_RATIO,
  MAVEN_ITEM_COUNT,
  MAVEN_LETTER_COUNT,
  MAVEN_LETTER_FAMILIES,
  MAVEN_MAX_SCORE,
  MAVEN_SECTIONS,
  MAVEN_SITTING_SECONDS,
  MAVEN_SKIP_ALLOWANCE_SECONDS,
  MAVEN_SPECS,
  mavenAnswerText,
  mavenSectionAt,
  mavenSectionStart,
  parseEstimate,
  parseInterval,
  scoreMavenAnswer,
  sequenceCorrect,
  type MavenEstimationItem,
  type MavenSequenceItem,
} from "../../assessments/maven-style";
/** The website marks a skipped item with this answer (oa-sessions.ts). */
const SKIP_ANSWER = "!skip";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const position = (letter: string) => ALPHABET.indexOf(letter);

/**
 * Re-derives a letter sequence's answer from its shown terms with the
 * family's own rule, independently of the generator, so a generator slip
 * cannot teach a wrong next letter.
 */
function expectedLetter(item: MavenSequenceItem): string {
  const p = item.terms.map(position);
  const n = p.length;
  switch (item.family) {
    case "step":
    case "reverse": {
      const step = p[1] - p[0];
      for (let i = 1; i < n; i += 1) expect(p[i] - p[i - 1]).toBe(step);
      return ALPHABET[p[n - 1] + step];
    }
    case "growing": {
      const first = p[1] - p[0];
      for (let i = 1; i < n; i += 1) expect(p[i] - p[i - 1]).toBe(first + i - 1);
      return ALPHABET[p[n - 1] + first + n - 1];
    }
    case "interleave": {
      expect(n).toBe(5);
      const stepA = p[2] - p[0];
      expect(p[4] - p[2]).toBe(stepA);
      const stepB = p[3] - p[1];
      return ALPHABET[p[3] + stepB];
    }
    case "fibonacci": {
      // The gaps run 1, 1, 2, 3, 5, 8 (or from 1, 2 when shown one term in):
      // each gap is the sum of the two before it, wherever the start sits.
      const gaps = p.slice(1).map((v, j) => v - p[j]);
      for (let i = 2; i < gaps.length; i += 1) expect(gaps[i]).toBe(gaps[i - 1] + gaps[i - 2]);
      return ALPHABET[p[n - 1] + gaps[gaps.length - 1] + gaps[gaps.length - 2]];
    }
    case "doubling": {
      let gap = p[1] - p[0];
      for (let i = 2; i < n; i += 1) {
        gap *= 2;
        expect(p[i] - p[i - 1]).toBe(gap);
      }
      return ALPHABET[p[n - 1] + gap * 2];
    }
    default:
      throw new Error(`unknown family ${item.family}`);
  }
}

describe("Maven-style sitting", () => {
  it("adds up to the reported counts and clocks", () => {
    expect(MAVEN_SECTIONS).toEqual(["maths", "sequences", "probability", "estimation"]);
    expect(MAVEN_SPECS.maths).toMatchObject({ count: 50, seconds: 300, penalty: 0 });
    expect(MAVEN_SPECS.sequences).toMatchObject({ count: 30, seconds: 360, penalty: 0 });
    expect(MAVEN_SPECS.probability).toMatchObject({ count: 18, seconds: 1800, penalty: -1 });
    expect(MAVEN_SPECS.estimation).toMatchObject({ count: 1, seconds: 120, penalty: 0 });
    expect(MAVEN_ITEM_COUNT).toBe(99);
    expect(MAVEN_MAX_SCORE).toBe(99);
    expect(MAVEN_SITTING_SECONDS).toBe(300 + 360 + 1800 + 120 + 4 * MAVEN_BREAK_SECONDS);
    expect(MAVEN_DURATION).toBe(MAVEN_SITTING_SECONDS + MAVEN_SKIP_ALLOWANCE_SECONDS);
    expect(mavenSectionStart("maths")).toBe(0);
    expect(mavenSectionStart("sequences")).toBe(50);
    expect(mavenSectionStart("probability")).toBe(80);
    expect(mavenSectionStart("estimation")).toBe(98);
    expect(mavenSectionAt(0)).toBe("maths");
    expect(mavenSectionAt(49)).toBe("maths");
    expect(mavenSectionAt(50)).toBe("sequences");
    expect(mavenSectionAt(79)).toBe("sequences");
    expect(mavenSectionAt(80)).toBe("probability");
    expect(mavenSectionAt(98)).toBe("estimation");
  });

  it("issues the sections in order, each of the right length and shape", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const items = generateMavenSession(seeded(seed));
      expect(items).toHaveLength(MAVEN_ITEM_COUNT);
      expect(isMavenSession(items)).toBe(true);
      items.forEach((item, index) => {
        expect(item.section).toBe(mavenSectionAt(index));
        expect(isMavenItem(item)).toBe(true);
      });
      const sequences = items.filter(
        (item): item is MavenSequenceItem => item.section === "sequences",
      );
      const letters = sequences.filter((item) => item.letters);
      expect(letters).toHaveLength(MAVEN_LETTER_COUNT);
      expect(new Set(letters.map((item) => item.terms.join(","))).size).toBe(letters.length);
      const numberIds = sequences
        .filter((item) => !item.letters)
        .map((item) => item.terms.join("|"));
      expect(new Set(numberIds).size).toBe(numberIds.length);
      for (const item of items) {
        if (item.section === "probability") {
          expect(item.options).toHaveLength(5);
          expect(item.options).toContain(item.answerLabel);
        }
        if (item.section === "maths") {
          expect(scoreMavenAnswer(item, item.display)).toBe(1);
          // Typed on a phone keypad: never a sign to type.
          expect(item.display.startsWith("-")).toBe(false);
        }
      }
    }
  });

  it("builds letter sequences whose next letter follows from the rule and stays inside A to Z", () => {
    const rand = seeded(7);
    for (const family of MAVEN_LETTER_FAMILIES) {
      for (let i = 0; i < 200; i += 1) {
        const item = generateLetterSequence(rand, family);
        expect(item.letters).toBe(true);
        expect(item.family).toBe(family);
        for (const term of item.terms) expect(term).toMatch(/^[A-Z]$/);
        expect(item.answerText).toMatch(/^[A-Z]$/);
        expect(expectedLetter(item)).toBe(item.answerText);
        expect(item.explanation).toContain(item.answerText);
        expect(sequenceCorrect(item, item.answerText.toLowerCase())).toBe(true);
        expect(sequenceCorrect(item, ` ${item.answerText} `)).toBe(true);
        expect(sequenceCorrect(item, ALPHABET[(position(item.answerText) + 1) % 26])).toBe(false);
      }
    }
  });

  it("never offers a letter sequence that a simpler rule also fits", () => {
    // A constant-step reading of a growing or doubling sequence would give a
    // different next letter, so the shown terms must rule it out: their gaps
    // are never all equal on those families.
    const rand = seeded(11);
    for (const family of ["growing", "doubling", "fibonacci", "interleave"] as const) {
      for (let i = 0; i < 100; i += 1) {
        const item = generateLetterSequence(rand, family);
        const p = item.terms.map(position);
        const gaps = p.slice(1).map((v, j) => v - p[j]);
        expect(new Set(gaps).size, item.terms.join(",")).toBeGreaterThan(1);
        if (family === "interleave") {
          expect(new Set([...p, position(item.answerText)]).size, item.terms.join(",")).toBe(
            p.length + 1,
          );
        }
      }
    }
  });

  it("scores typed maths and number sequences by value, with nothing deducted", () => {
    const items = generateMavenSession(seeded(3));
    const maths = items.find((item) => item.section === "maths")!;
    expect(scoreMavenAnswer(maths, "nonsense")).toBe(0);
    expect(scoreMavenAnswer(maths, "")).toBe(0);
    const numbers = items.find(
      (item): item is MavenSequenceItem => item.section === "sequences" && !item.letters,
    )!;
    expect(scoreMavenAnswer(numbers, numbers.answerText)).toBe(1);
    expect(scoreMavenAnswer(numbers, "999999")).toBe(0);
  });

  it("deducts a point for a wrong probability pick and floors the section at zero", () => {
    const items = generateMavenSession(seeded(5));
    const problem = items.find((item) => item.section === "probability")!;
    if (problem.section !== "probability") throw new Error("unreachable");
    expect(scoreMavenAnswer(problem, problem.answerLabel)).toBe(1);
    const wrong = problem.options.find((option) => option !== problem.answerLabel)!;
    expect(scoreMavenAnswer(problem, wrong)).toBe(-1);
    // Every probability question wrong, everything else skipped: zero, not minus eighteen.
    const answers = items.map((item, i) => ({
      i,
      a:
        item.section === "probability"
          ? item.options.find((option) => option !== item.answerLabel)!
          : SKIP_ANSWER,
      t: 1000 + i * 1000,
    }));
    // The app has no server replay (the site's verifyMavenRun): the tallies the drill keeps
    // must come to the same zero.
    const tallies = {
      maths: emptyMavenTally(),
      sequences: emptyMavenTally(),
      probability: emptyMavenTally(),
      estimation: emptyMavenTally(),
    };
    for (const { i, a } of answers) {
      if (a !== SKIP_ANSWER) tallies[items[i].section].points += scoreMavenAnswer(items[i], a);
    }
    expect(totalMavenScore(tallies)).toBe(0);
  });

  it("parses estimates with shorthand and judges intervals on capture and width", () => {
    expect(parseEstimate("2.5k")).toBe(2500);
    expect(parseEstimate("40m")).toBe(40_000_000);
    expect(parseEstimate("1.2bn")).toBe(1_200_000_000);
    expect(parseEstimate("1.2b")).toBe(1_200_000_000);
    expect(parseEstimate("68,000,000")).toBe(68_000_000);
    expect(parseEstimate(" 310 ")).toBe(310);
    expect(parseEstimate("0")).toBeNull();
    expect(parseEstimate("-5")).toBeNull();
    expect(parseEstimate("ten")).toBeNull();
    expect(parseInterval("5,2")).toBeNull();
    expect(parseInterval("5")).toBeNull();
    expect(parseInterval(intervalAnswer(2000, 20000))).toEqual({ low: 2000, high: 20000 });
    expect(describeInterval(intervalAnswer(68_000_000, 100_000_000))).toBe(
      "68,000,000 to 100,000,000",
    );
    expect(describeInterval("garbage")).toBe("garbage");

    const item: MavenEstimationItem = {
      section: "estimation",
      prompt: "Height of the Shard in London",
      answer: 310,
      unit: "metres",
    };
    expect(intervalCaptures(item, intervalAnswer(200, 400))).toBe(true);
    expect(intervalCaptures(item, intervalAnswer(310, 310))).toBe(true);
    expect(intervalCaptures(item, intervalAnswer(320, 400))).toBe(false);
    expect(intervalCaptures(item, intervalAnswer(100, 1000))).toBe(true);
    expect(intervalCaptures(item, intervalAnswer(100, 1001))).toBe(false);
    expect(intervalCaptures(item, intervalAnswer(1, 1_000_000))).toBe(false);
    expect(MAVEN_INTERVAL_MAX_RATIO).toBe(10);
    expect(scoreMavenAnswer(item, intervalAnswer(250, 350))).toBe(1);
    expect(scoreMavenAnswer(item, "garbage")).toBe(0);
    expect(mavenAnswerText(item)).toBe("about 310 metres");
  });

  it("describes a section tally plainly", () => {
    const tally = { ...emptyMavenTally(), points: 41, correct: 41, wrong: 3, skipped: 2 };
    tally.answered = 46;
    expect(describeMavenTally("maths", tally)).toBe("41 of 50, 3 wrong, 2 skipped, 4 not reached");
    const prob = { ...emptyMavenTally(), points: 6, correct: 9, wrong: 3, answered: 12 };
    expect(describeMavenTally("probability", prob)).toBe(
      "6 of 18, 3 wrong, deducted, 6 not reached",
    );
    const below = { ...emptyMavenTally(), points: -4, correct: 1, wrong: 5, answered: 18 };
    below.skipped = 12;
    expect(describeMavenTally("probability", below)).toBe("0 of 18, 5 wrong, deducted, 12 skipped");
    const missed = { ...emptyMavenTally(), points: 0, wrong: 1, answered: 1 };
    expect(describeMavenTally("estimation", missed)).toBe("0 of 1, missed");
  });

});
