import { expect } from '@/test-utils/vitest-expect';

import {
  CAPP_BEHAVIOURAL_COUNT,
  CAPP_MOST_LEAST_BANK,
  CAPP_MOST_LEAST_COUNT,
  CAPP_NUMERICAL_COUNT,
  CAPP_RANK_BANK,
  CAPP_RANK_COUNT,
  CAPP_SEPARATOR,
  CAPP_SESSION_COUNT,
  CAPP_SITUATIONAL_COUNT,
  CAPP_SLIDER_MAX,
  CAPP_TRAITS,
  cappSection,
  isCappItem,
  isCappSession,
  scoreCappAnswer,
  summariseTraits,
  towardPoleA,
  type CappMostLeastItem,
  type CappRankItem,
  type CappSliderItem,
} from "../../assessments/capp-style";
import {
  EY_FIRM,
  EY_MOST_LEAST_BANK,
  EY_RANK_BANK,
  EY_SKILLS,
  EY_SLIDER_BANK,
  EY_TRAITS,
  EY_VARIANT,
  generateEySession,
} from "../../assessments/ey-style";

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCENARIOS: readonly (CappRankItem | CappMostLeastItem)[] = [
  ...EY_RANK_BANK,
  ...EY_MOST_LEAST_BANK,
];

const join = (ids: readonly string[]) => ids.join(CAPP_SEPARATOR);

describe("the EY situational bank", () => {
  it("holds ten ranked and ten most-and-least scenarios with distinct ids", () => {
    expect(EY_RANK_BANK.length).toBe(20);
    expect(EY_MOST_LEAST_BANK.length).toBe(20);
    expect(new Set(SCENARIOS.map((item) => item.id)).size).toBe(SCENARIOS.length);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(CAPP_SITUATIONAL_COUNT);
  });

  it("shares no scenario with the Capp bank", () => {
    const capp = new Set([...CAPP_RANK_BANK, ...CAPP_MOST_LEAST_BANK].map((item) => item.id));
    for (const item of SCENARIOS) expect(capp.has(item.id), item.id).toBe(false);
    const cappText = new Set(
      [...CAPP_RANK_BANK, ...CAPP_MOST_LEAST_BANK].map((item) => item.scenario),
    );
    for (const item of SCENARIOS) expect(cappText.has(item.scenario), item.id).toBe(false);
  });

  it("gives every scenario the right number of responses and a permutation for a key", () => {
    for (const item of SCENARIOS) {
      const count = item.kind === "rank" ? CAPP_RANK_COUNT : CAPP_MOST_LEAST_COUNT;
      expect(item.responses.length, item.id).toBe(count);
      const ids = item.responses.map((response) => response.id);
      expect(new Set(ids).size, item.id).toBe(count);
      expect([...item.key].sort(), item.id).toEqual([...ids].sort());
      expect(isCappItem(item), item.id).toBe(true);
      expect(cappSection(item)).toBe("situational");
      expect(item.time, item.id).toMatch(/^\d\d:\d\d$/);
    }
  });

  it("carries its answer as the string the client would submit, worth full marks", () => {
    for (const item of EY_RANK_BANK) {
      expect(item.answer).toBe(join(item.key));
      expect(scoreCappAnswer(item, item.answer)).toBe(10);
    }
    for (const item of EY_MOST_LEAST_BANK) {
      expect(item.answer).toBe(join([item.key[0], item.key[item.key.length - 1]]));
      expect(scoreCappAnswer(item, item.answer)).toBe(10);
    }
  });

  it("never authors the responses in the key's order", () => {
    for (const item of SCENARIOS) {
      expect(item.key, item.id).not.toEqual(item.responses.map((response) => response.id));
    }
  });

  it("has non-empty, distinct text with no em dashes and no real firm", () => {
    for (const item of SCENARIOS) {
      expect(item.scenario.trim().length, item.id).toBeGreaterThan(40);
      expect(item.rationale.trim().length, item.id).toBeGreaterThan(40);
      const texts = item.responses.map((response) => response.text);
      expect(new Set(texts).size, item.id).toBe(texts.length);
      for (const text of texts) expect(text.trim().length, item.id).toBeGreaterThan(10);
      const all = [item.scenario, item.rationale, ...texts].join("\n");
      expect(all.includes("\u2014"), item.id).toBe(false);
      // The scenarios are set at the fictional firm, never at EY itself; a
      // rationale may name EY's skills.
      expect(/\bEY\b/.test([item.scenario, ...texts].join("\n")), item.id).toBe(false);
    }
    expect(EY_FIRM).not.toMatch(/EY|Ernst/);
  });
});

describe("the EY behavioural bank", () => {
  it("has two phrasings per trait, on opposite sides, with no em dashes", () => {
    expect(EY_TRAITS.length).toBe(10);
    expect(new Set(EY_TRAITS.map((trait) => trait.key)).size).toBe(EY_TRAITS.length);
    for (const trait of EY_TRAITS) {
      expect(trait.phrasings.length, trait.key).toBe(2);
      expect(trait.phrasings[0].poleSide, trait.key).not.toBe(trait.phrasings[1].poleSide);
      const all = [
        trait.poleA,
        trait.poleB,
        ...trait.phrasings.flatMap((phrasing) => [phrasing.left, phrasing.right]),
      ];
      for (const text of all) {
        expect(text.trim().length, trait.key).toBeGreaterThan(3);
        expect(text.includes("\u2014"), trait.key).toBe(false);
      }
      expect(new Set(all).size, trait.key).toBe(all.length);
    }
    expect(EY_SLIDER_BANK.length).toBe(CAPP_BEHAVIOURAL_COUNT);
    for (const item of EY_SLIDER_BANK) {
      expect(isCappItem(item), item.id).toBe(true);
      expect(scoreCappAnswer(item, "70")).toBe(0);
    }
  });

  it("normalises both phrasings onto the first pole and reads out the EY traits", () => {
    const [first, second] = EY_SLIDER_BANK.filter((item) => item.trait === EY_TRAITS[0].key);
    const fully = (item: CappSliderItem) =>
      towardPoleA(item, item.poleSide === "left" ? 0 : CAPP_SLIDER_MAX);
    expect(fully(first)).toBe(CAPP_SLIDER_MAX);
    expect(fully(second)).toBe(CAPP_SLIDER_MAX);
    const readouts = summariseTraits(
      [
        { item: first, value: first.poleSide === "left" ? 10 : 90 },
        { item: second, value: second.poleSide === "left" ? 10 : 90 },
      ],
      EY_TRAITS,
    );
    expect(readouts.map((readout) => readout.trait.key)).toEqual(EY_TRAITS.map((t) => t.key));
    expect(readouts[0].consistent).toBe(true);
    expect(readouts[0].position).toBe(90);
    // The Capp traits are not what the EY sitting reads out.
    expect(EY_TRAITS.map((t) => t.key)).not.toEqual(CAPP_TRAITS.map((t) => t.key));
  });
});

describe("EY sessions", () => {
  it("runs the three blocks in the real order from the EY banks", () => {
    const items = generateEySession(seeded(7));
    expect(items.length).toBe(CAPP_SESSION_COUNT);
    expect(isCappSession(items)).toBe(true);
    const sections = items.map(cappSection);
    expect(sections.slice(0, CAPP_SITUATIONAL_COUNT).every((s) => s === "situational")).toBe(true);
    expect(
      sections
        .slice(CAPP_SITUATIONAL_COUNT, CAPP_SITUATIONAL_COUNT + CAPP_BEHAVIOURAL_COUNT)
        .every((s) => s === "behavioural"),
    ).toBe(true);
    expect(sections.slice(-CAPP_NUMERICAL_COUNT).every((s) => s === "numerical")).toBe(true);
    const eyIds = new Set([...SCENARIOS, ...EY_SLIDER_BANK].map((item) => item.id));
    for (const item of items) {
      if (cappSection(item) !== "numerical") expect(eyIds.has(item.id), item.id).toBe(true);
    }
    const ranked = items.filter((item) => item.kind === "rank").length;
    const mostLeast = items.filter((item) => item.kind === "mostLeast").length;
    expect(ranked + mostLeast).toBe(CAPP_SITUATIONAL_COUNT);
    expect(ranked).toBe(Math.ceil(CAPP_SITUATIONAL_COUNT / 2));
  });

  it("weights a focused run toward its section alone", () => {
    // Double the count: twenty four of the bank's forty scenarios.
    const situational = generateEySession(seeded(3), "situational");
    expect(situational.length).toBe(Math.min(CAPP_SITUATIONAL_COUNT * 2, SCENARIOS.length));
    expect(situational.every((item) => cappSection(item) === "situational")).toBe(true);
    const numerical = generateEySession(seeded(3), "numerical");
    expect(numerical.length).toBe(CAPP_NUMERICAL_COUNT * 2);
    expect(numerical.every((item) => cappSection(item) === "numerical")).toBe(true);
  });

  it("is reproducible from a seed and differs between seeds", () => {
    const ids = (seed: number) => generateEySession(seeded(seed)).map((item) => item.id);
    expect(ids(11)).toEqual(ids(11));
    expect(ids(11)).not.toEqual(ids(12));
  });

  it("does not share response objects with the bank", () => {
    const items = generateEySession(seeded(5));
    for (const item of items) {
      if (item.kind !== "rank" && item.kind !== "mostLeast") continue;
      const source = SCENARIOS.find((entry) => entry.id === item.id)!;
      expect(item.responses).not.toBe(source.responses);
      expect(item.key).not.toBe(source.key);
      expect([...item.key].sort()).toEqual([...source.key].sort());
    }
  });
});

describe("the EY variant and catalog", () => {
  it("argues the key from EY's eight skills and says so in the readout", () => {
    expect(EY_SKILLS.length).toBe(8);
    for (const skill of EY_SKILLS) expect(EY_VARIANT.looksFor).toContain(skill);
    expect(EY_VARIANT.looksFor.includes("\u2014")).toBe(false);
  });
});
