
import { expect } from '@/test-utils/vitest-expect';
import {
  BANK_SIZE,
  HARD_SEQUENCES_PER_SESSION,
  SEQUENCE_BANK,
  SEQUENCE_WARM_UPS,
  SEQUENCES_PER_SESSION,
  bankSliceForUser,
  findAmbiguity,
  frac,
  fracText,
  fVal,
  mergeRamp,
  parseAnswerInput,
  sequenceAnswerMatches,
  sequencePool,
  spreadFamilies,
  type Frac,
} from "../../assessments/sequence-bank";

/** Independent display→value parser: shares no code with the generators. */
function parseDisplay(s: string): Frac {
  let m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (m) return frac(Number(m[1]), Number(m[2]));
  m = /^(-?\d+)\^(\d+)$/.exec(s);
  if (m) return frac(Number(m[1]) ** Number(m[2]));
  m = /^√(\d+)$/.exec(s);
  if (m) {
    const root = Math.sqrt(Number(m[1]));
    if (!Number.isInteger(root)) throw new Error(`non-square root display: ${s}`);
    return frac(root);
  }
  m = /^(-?\d+)$/.exec(s);
  if (m) return frac(Number(m[1]));
  throw new Error(`unparseable display: ${s}`);
}

describe("SEQUENCE_BANK integrity", () => {
  it("holds exactly the advertised number of questions", () => {
    expect(SEQUENCE_BANK).toHaveLength(BANK_SIZE);
    expect(BANK_SIZE).toBe(500);
  });

  it("spreads questions evenly across all pattern families", () => {
    const perFamily = new Map<string, number>();
    for (const q of SEQUENCE_BANK) perFamily.set(q.family, (perFamily.get(q.family) ?? 0) + 1);
    expect(perFamily.size).toBe(20);
    for (const n of perFamily.values()) expect(n).toBe(25);
  });

  it("has no duplicate questions", () => {
    const signatures = new Set(SEQUENCE_BANK.map((q) => q.terms.join(",")));
    expect(signatures.size).toBe(SEQUENCE_BANK.length);
  });

  it("every question is unambiguous: no common alternative rule fits the terms but predicts a different answer", () => {
    for (const q of SEQUENCE_BANK) {
      const values = q.terms.map(parseDisplay);
      const conflict = findAmbiguity(values, q.answer);
      expect(conflict, `#${q.id} [${q.family}] ${q.terms.join(", ")}`).toBeNull();
    }
  });

  it("every question's displays parse, answers are bounded, and the matcher accepts the canonical answer", () => {
    for (const q of SEQUENCE_BANK) {
      expect(() => q.terms.map(parseDisplay)).not.toThrow();
      expect(q.answer.d).toBeGreaterThan(0);
      expect(Math.abs(fVal(q.answer))).toBeLessThanOrEqual(10_000_000);
      expect(fracText(q.answer)).toBe(q.answerText);
      expect(sequenceAnswerMatches(q.answerText, q.answer)).toBe(true);
    }
  });

  it("spot checks: hand-verified fixture questions", () => {
    // These ids were verified by hand against their families' rules.
    const fixtures: [number, string][] = [
      [7, "8"], // 2, 3, 2^2, √25, √36, 35/5 → arithmetic +1
      [130, "76"], // divisors 10,8,6→4; B-track 13,15,17→19; 19×4
      [335, "17/256"], // numerators +2, denominators ×2
      [376, "53"], // every 2nd prime from 7
      [458, "675/2"], // cycle ÷3, ×5, ×3/2
    ];
    for (const [id, expected] of fixtures) {
      expect(SEQUENCE_BANK[id].answerText, `#${id}`).toBe(expected);
    }
  });
});

describe("answer parsing and matching", () => {
  it("accepts equivalent forms", () => {
    expect(sequenceAnswerMatches("36", frac(36))).toBe(true);
    expect(sequenceAnswerMatches("72/2", frac(36))).toBe(true);
    expect(sequenceAnswerMatches("19 3/4", frac(79, 4))).toBe(true);
    expect(sequenceAnswerMatches("19.75", frac(79, 4))).toBe(true);
    expect(sequenceAnswerMatches("12^2", frac(144))).toBe(true);
    expect(sequenceAnswerMatches("1666 2/3", frac(5000, 3))).toBe(true);
    expect(sequenceAnswerMatches("1666.667", frac(5000, 3))).toBe(true);
    expect(sequenceAnswerMatches("27/2048", frac(27, 2048))).toBe(true);
    expect(sequenceAnswerMatches("-5", frac(-5))).toBe(true);
    expect(sequenceAnswerMatches("0.7", frac(7, 10))).toBe(true);
  });

  it("rejects near misses", () => {
    expect(sequenceAnswerMatches("1667", frac(5000, 3))).toBe(false);
    expect(sequenceAnswerMatches("0.013", frac(27, 2048))).toBe(false);
    expect(sequenceAnswerMatches("0.69", frac(7, 10))).toBe(false);
    expect(sequenceAnswerMatches("7/9", frac(7, 10))).toBe(false);
    expect(sequenceAnswerMatches("", frac(1))).toBe(false);
    expect(sequenceAnswerMatches("-", frac(1))).toBe(false);
  });

  it("parses without crashing on junk", () => {
    for (const junk of ["", " ", "/", "^", "1/0", "1/", "^2", "1 2", "1..2", "--3"]) {
      expect(() => parseAnswerInput(junk)).not.toThrow();
    }
    expect(parseAnswerInput("1/0")).toBeNull();
  });
});

/** A spread of seeds, including one ("z") whose fifth window holds easy questions from one family only. */
const USERS = [
  "user-a",
  "user-b",
  "user-c",
  "tanuj",
  "z",
  "8f1c2a9e-0d3b-4c7e-9a1f-2b3c4d5e6f70",
  ...Array.from({ length: 24 }, (_, i) => `seed-${i}`),
];
const SESSIONS = 8;

/**
 * Asserts no two neighbours share a family from `from` on, except where every
 * question from the pair onward is that family (a run of one family at the
 * very end of a window, which no order can spread and no player reaches).
 */
function expectFamiliesSpread(slice: { family: string }[], label: string, from = 1) {
  for (let i = Math.max(1, from); i < slice.length; i += 1) {
    if (slice[i].family !== slice[i - 1].family) continue;
    const tail = slice.slice(i);
    expect(
      tail.every((q) => q.family === slice[i].family),
      `${label} at ${i}: ${slice[i].family} twice running`,
    ).toBe(true);
  }
}

describe("bankSliceForUser ordering", () => {
  it("opens with easy warm-ups, then never sorts strictly by difficulty", () => {
    for (const user of USERS) {
      for (let n = 0; n < SESSIONS; n += 1) {
        const slice = bankSliceForUser(user, n);
        expect(slice).toHaveLength(SEQUENCES_PER_SESSION);
        for (const q of slice.slice(0, SEQUENCE_WARM_UPS)) {
          expect(q.difficulty, `${user} session ${n}`).toBe(1);
        }
        // The old sort put every easy question first and every hard one
        // last, so the first thing anyone saw was a dozen questions from two
        // families and nobody reached the hard tier inside the clock.
        const firstHard = slice.findIndex((q) => q.difficulty === 3);
        expect(firstHard, `${user} session ${n}`).toBeGreaterThanOrEqual(SEQUENCE_WARM_UPS);
        expect(firstHard, `${user} session ${n}`).toBeLessThan(12);
      }
    }
  });

  it("shows several families in the stretch a player actually reaches", () => {
    for (const user of USERS) {
      for (let n = 0; n < SESSIONS; n += 1) {
        const first15 = bankSliceForUser(user, n).slice(0, 15);
        const families = new Set(first15.map((q) => q.family));
        expect(families.size, `${user} session ${n}`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it("keeps the opening stretch mostly standard, so normal mode stays normal", () => {
    // The ramp puts the odd hard question early and the bulk late: in the
    // first twenty after the warm-ups, hard questions should be a minority
    // but present.
    for (const user of USERS) {
      for (let n = 0; n < SESSIONS; n += 1) {
        const mix = bankSliceForUser(user, n).slice(SEQUENCE_WARM_UPS, SEQUENCE_WARM_UPS + 20);
        const hard = mix.filter((q) => q.difficulty === 3).length;
        expect(hard, `${user} session ${n}`).toBeLessThanOrEqual(7);
        expect(hard, `${user} session ${n}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("mergeRamp uses every item exactly once and front-loads the standard ones", () => {
    const standard = Array.from({ length: 77 }, (_, i) => `s${i}`);
    const hard = Array.from({ length: 71 }, (_, i) => `h${i}`);
    const merged = mergeRamp(standard, hard);
    expect(merged).toHaveLength(148);
    expect(new Set(merged).size).toBe(148);
    const hardIn = (from: number, to: number) =>
      merged.slice(from, to).filter((x) => x.startsWith("h")).length;
    expect(hardIn(0, 20)).toBeGreaterThanOrEqual(2);
    expect(hardIn(0, 20)).toBeLessThanOrEqual(6);
    expect(hardIn(128, 148)).toBeGreaterThanOrEqual(14);
    // Relative order within each tier is preserved.
    const s = merged.filter((x) => x.startsWith("s"));
    expect(s).toEqual(standard);
    expect(mergeRamp([], [])).toEqual([]);
    expect(mergeRamp(["a"], [])).toEqual(["a"]);
    expect(mergeRamp([], ["b"])).toEqual(["b"]);
  });

  it("grows the hard share through the window", () => {
    for (const user of USERS) {
      const slice = bankSliceForUser(user, 0).slice(SEQUENCE_WARM_UPS);
      const third = Math.floor(slice.length / 3);
      const hardIn = (from: number, to: number) =>
        slice.slice(from, to).filter((q) => q.difficulty === 3).length;
      const early = hardIn(0, third);
      const late = hardIn(2 * third, slice.length);
      expect(late, user).toBeGreaterThan(early);
    }
  });

  it("never serves two of the same family back to back once the mix starts", () => {
    // The two warm-ups may share a family when the window's easy questions
    // all come from one; from the first mixed question on, never.
    let sameFamilyWarmUps = 0;
    for (const user of USERS) {
      for (let n = 0; n < SESSIONS; n += 1) {
        const slice = bankSliceForUser(user, n);
        expectFamiliesSpread(slice, `${user} session ${n}`, SEQUENCE_WARM_UPS);
        if (slice[0].family === slice[1].family) sameFamilyWarmUps += 1;
      }
    }
    // The seed set is chosen to exercise that fallback at least once.
    expect(sameFamilyWarmUps).toBeGreaterThan(0);
  });

  it("spreadFamilies keeps every item and only leaves a pair when nothing later differs", () => {
    const items = ["a", "a", "b", "b", "c", "a"].map((family, i) => ({ family, i }));
    const spread = spreadFamilies(items);
    expect(spread.map((x) => x.i).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    for (let i = 1; i < spread.length; i += 1) {
      expect(spread[i].family).not.toBe(spread[i - 1].family);
    }
    const stuck = spreadFamilies(["a", "b", "b"].map((family, i) => ({ family, i })));
    expect(stuck.map((x) => x.family)).toEqual(["a", "b", "b"]);
    // A start index protects the items before it and still fixes the seam.
    const seam = spreadFamilies(
      ["a", "a", "a", "b", "c"].map((family, i) => ({ family, i })),
      2,
    );
    expect(seam.map((x) => x.family)).toEqual(["a", "a", "b", "a", "c"]);
  });
});

describe("hard mode slices", () => {
  it("draws only from the hard tier, which is a good share of the bank", () => {
    const pool = sequencePool("hard");
    expect(pool.every((q) => q.difficulty === 3)).toBe(true);
    expect(pool.length).toBeGreaterThan(200);
    for (const user of USERS) {
      const slice = bankSliceForUser(user, 0, "hard");
      expect(slice).toHaveLength(HARD_SEQUENCES_PER_SESSION);
      expect(slice.every((q) => q.difficulty === 3)).toBe(true);
      expectFamiliesSpread(slice, `${user} hard`);
    }
  });

  it("cycles through the whole hard tier before repeating", () => {
    const pool = sequencePool("hard");
    const seen = new Set<number>();
    const sessionsToCover = Math.ceil(pool.length / HARD_SEQUENCES_PER_SESSION);
    for (let n = 0; n < sessionsToCover; n += 1) {
      for (const q of bankSliceForUser("user-a", n, "hard")) seen.add(q.id);
    }
    expect(seen.size).toBe(pool.length);
  });

  it("orders the hard pool independently of the normal one", () => {
    const normalHard = bankSliceForUser("user-a", 0)
      .filter((q) => q.difficulty === 3)
      .map((q) => q.id);
    const hard = bankSliceForUser("user-a", 0, "hard").map((q) => q.id);
    expect(hard).not.toEqual(normalHard.slice(0, hard.length));
  });
});

describe("bankSliceForUser cycling", () => {
  it("cycles through the whole bank before repeating", () => {
    const seen = new Set<number>();
    const sessionsToCover = Math.ceil(BANK_SIZE / SEQUENCES_PER_SESSION);
    for (let n = 0; n < sessionsToCover; n += 1) {
      for (const q of bankSliceForUser("user-a", n)) seen.add(q.id);
    }
    expect(seen.size).toBe(BANK_SIZE);
  });

  it("is deterministic per user and differs between users", () => {
    const a1 = bankSliceForUser("user-a", 0).map((q) => q.id);
    const a2 = bankSliceForUser("user-a", 0).map((q) => q.id);
    const b = bankSliceForUser("user-b", 0).map((q) => q.id);
    expect(a1).toEqual(a2);
    expect(a1).not.toEqual(b);
  });
});
