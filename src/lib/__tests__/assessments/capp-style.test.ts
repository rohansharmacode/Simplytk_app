import { expect } from '@/test-utils/vitest-expect';

import {
  CAPP_BEHAVIOURAL_COUNT,
  CAPP_CONSISTENT_GAP,
  CAPP_DURATION,
  CAPP_FOCUS_SECTIONS,
  CAPP_MAX_SCORE,
  CAPP_MOST_LEAST_BANK,
  CAPP_MOST_LEAST_COUNT,
  CAPP_NUMERICAL_COUNT,
  CAPP_POINTS_PER_ITEM,
  CAPP_RANK_BANK,
  CAPP_RANK_COUNT,
  CAPP_RANK_ROWS,
  CAPP_ROW_MEASURES,
  CAPP_SCORED_COUNT,
  CAPP_SEPARATOR,
  CAPP_SESSION_COUNT,
  CAPP_SITUATIONAL_COUNT,
  CAPP_SLIDER_BANK,
  CAPP_SLIDER_MAX,
  CAPP_TRAITS,
  cappMaxDistance,
  cappRankingDistance,
  cappResponseText,
  cappSection,
  describeLikelihood,
  describePosition,
  generateCappBehaviouralBlock,
  generateCappNumericalBlock,
  generateCappSession,
  generateCappSituationalBlock,
  generateRankRowsItem,
  isCappItem,
  isCappSession,
  isScoredCappItem,
  ordinal,
  parseMostLeast,
  parseSliderValue,
  parseTypedNumber,
  scoreCappAnswer,
  summariseTraits,
  toTypeItem,
  towardPoleA,
  type CappMostLeastItem,
  type CappRankItem,
  type CappSliderItem,
  type CappTypeItem,
} from "../../assessments/capp-style";
import { generateNumericalSession, solveNumerical } from "../../assessments/numerical-reasoning";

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

function join(ids: readonly string[]): string {
  return ids.join(CAPP_SEPARATOR);
}

/** Every ordering of the ids, for the exhaustive scoring checks. */
function permutations(ids: readonly string[]): string[][] {
  if (ids.length <= 1) return [[...ids]];
  const out: string[][] = [];
  ids.forEach((id, index) => {
    const rest = [...ids.slice(0, index), ...ids.slice(index + 1)];
    for (const tail of permutations(rest)) out.push([id, ...tail]);
  });
  return out;
}

const SCENARIOS: readonly (CappRankItem | CappMostLeastItem)[] = [
  ...CAPP_RANK_BANK,
  ...CAPP_MOST_LEAST_BANK,
];

describe("the situational bank", () => {
  it("holds ten ranked and ten most-and-least scenarios with distinct ids", () => {
    expect(CAPP_RANK_BANK.length).toBe(20);
    expect(CAPP_MOST_LEAST_BANK.length).toBe(20);
    expect(new Set(SCENARIOS.map((item) => item.id)).size).toBe(SCENARIOS.length);
    expect(CAPP_RANK_BANK.length + CAPP_MOST_LEAST_BANK.length).toBeGreaterThanOrEqual(
      CAPP_SITUATIONAL_COUNT,
    );
  });

  it("gives every scenario the right number of responses and a permutation for a key", () => {
    for (const item of SCENARIOS) {
      const count = item.kind === "rank" ? CAPP_RANK_COUNT : CAPP_MOST_LEAST_COUNT;
      expect(item.responses.length, item.id).toBe(count);
      const ids = item.responses.map((response) => response.id);
      expect(new Set(ids).size, item.id).toBe(count);
      expect([...item.key].sort(), item.id).toEqual([...ids].sort());
      expect(isCappItem(item), item.id).toBe(true);
      expect(item.section).toBe("situational");
      expect(item.time, item.id).toMatch(/^\d\d:\d\d$/);
    }
  });

  it("carries its answer as the string the client would submit", () => {
    for (const item of CAPP_RANK_BANK) expect(item.answer).toBe(join(item.key));
    for (const item of CAPP_MOST_LEAST_BANK) {
      expect(item.answer).toBe(join([item.key[0], item.key[item.key.length - 1]]));
    }
  });

  it("never authors the responses in the key's order", () => {
    for (const item of SCENARIOS) {
      expect(item.key, item.id).not.toEqual(item.responses.map((response) => response.id));
    }
  });

  it("has non-empty, distinct text with no em dashes", () => {
    for (const item of SCENARIOS) {
      expect(item.scenario.trim().length, item.id).toBeGreaterThan(40);
      expect(item.rationale.trim().length, item.id).toBeGreaterThan(40);
      const texts = item.responses.map((response) => response.text);
      expect(new Set(texts).size, item.id).toBe(texts.length);
      for (const text of texts) expect(text.trim().length, item.id).toBeGreaterThan(10);
      const all = [item.scenario, item.rationale, ...texts].join("\n");
      expect(all.includes("\u2014"), item.id).toBe(false);
    }
  });
});

describe("the behavioural bank", () => {
  it("has two phrasings per trait, on opposite sides, with no em dashes", () => {
    expect(CAPP_TRAITS.length).toBe(10);
    expect(CAPP_SLIDER_BANK.length).toBe(CAPP_BEHAVIOURAL_COUNT);
    expect(new Set(CAPP_SLIDER_BANK.map((item) => item.id)).size).toBe(CAPP_SLIDER_BANK.length);
    for (const trait of CAPP_TRAITS) {
      expect(trait.phrasings.length, trait.key).toBe(2);
      expect(trait.phrasings[0].poleSide, trait.key).not.toBe(trait.phrasings[1].poleSide);
    }
    for (const item of CAPP_SLIDER_BANK) {
      expect(isCappItem(item), item.id).toBe(true);
      expect(item.answer).toBe("");
      expect(isScoredCappItem(item)).toBe(false);
      expect(`${item.left}${item.right}`.includes("\u2014"), item.id).toBe(false);
      expect(item.left, item.id).not.toBe(item.right);
    }
  });

  it("normalises both phrasings onto the first pole", () => {
    const [first, second] = CAPP_SLIDER_BANK.filter((item) => item.trait === "collaboration");
    expect(first.poleSide).toBe("left");
    expect(second.poleSide).toBe("right");
    expect(towardPoleA(first, 20)).toBe(80);
    expect(towardPoleA(second, 80)).toBe(80);
  });

  it("reads out where the player sat and whether the pair agreed", () => {
    const answers = CAPP_SLIDER_BANK.map((item) => ({
      item,
      value: item.trait === "pace" ? (item.poleSide === "left" ? 10 : 60) : 50,
    }));
    const readout = summariseTraits(answers);
    expect(readout.length).toBe(CAPP_TRAITS.length);
    const pace = readout.find((entry) => entry.trait.key === "pace")!;
    // 10 on a left-pole phrasing is 90 toward the pole; 60 on a right-pole one is 60.
    expect(pace.position).toBe(75);
    expect(pace.gap).toBe(30);
    expect(pace.consistent).toBe(false);
    expect(describePosition(pace)).toBe("Toward moves fast");
    const middle = readout.find((entry) => entry.trait.key === "detail")!;
    expect(middle.gap).toBe(0);
    expect(middle.consistent).toBe(true);
    expect(describePosition(middle)).toBe("In the middle");
    expect(CAPP_CONSISTENT_GAP).toBe(20);
  });

  it("describes a lean toward either pole and an unanswered trait", () => {
    const trait = CAPP_TRAITS[0];
    expect(describePosition({ trait, position: null, gap: null, consistent: null })).toBe(
      "Not answered",
    );
    expect(describePosition({ trait, position: 100, gap: 0, consistent: true })).toBe(
      `Strongly toward ${trait.poleA.toLowerCase()}`,
    );
    expect(describePosition({ trait, position: 35, gap: 0, consistent: true })).toBe(
      `Slightly toward ${trait.poleB.toLowerCase()}`,
    );
    expect(describePosition({ trait, position: 0, gap: 0, consistent: true })).toBe(
      `Strongly toward ${trait.poleB.toLowerCase()}`,
    );
  });

  it("accepts only a position on the scale as a slider answer", () => {
    expect(parseSliderValue("0")).toBe(0);
    expect(parseSliderValue("100")).toBe(100);
    expect(parseSliderValue(" 42 ")).toBe(42);
    expect(parseSliderValue("101")).toBeNull();
    expect(parseSliderValue("-1")).toBeNull();
    expect(parseSliderValue("4.5")).toBeNull();
    expect(parseSliderValue(50)).toBeNull();
    expect(CAPP_SLIDER_MAX).toBe(100);
  });
});

describe("scoring the situational items", () => {
  const rank = CAPP_RANK_BANK[0];
  const mostLeast = CAPP_MOST_LEAST_BANK[0];

  it("gives the key full marks and its reverse nothing", () => {
    expect(scoreCappAnswer(rank, rank.answer)).toBe(CAPP_POINTS_PER_ITEM);
    expect(scoreCappAnswer(rank, join([...rank.key].reverse()))).toBe(0);
    expect(scoreCappAnswer(mostLeast, mostLeast.answer)).toBe(CAPP_POINTS_PER_ITEM);
    expect(scoreCappAnswer(mostLeast, join([mostLeast.key[3], mostLeast.key[0]]))).toBe(0);
  });

  it("scores a five-way ranking on the 10, 8, 7, 5, 3, 2, 0 ladder", () => {
    expect(cappMaxDistance(5)).toBe(12);
    expect(cappMaxDistance(4)).toBe(8);
    const seen = new Set<number>();
    for (const item of CAPP_RANK_BANK) {
      for (const order of permutations(item.key)) {
        const distance = cappRankingDistance(item.key, order);
        expect(distance % 2).toBe(0);
        const expected = Math.round(10 * (1 - distance / 12));
        expect(scoreCappAnswer(item, join(order))).toBe(expected);
        seen.add(expected);
      }
    }
    expect([...seen].sort((a, b) => b - a)).toEqual([10, 8, 7, 5, 3, 2, 0]);
    const [k0, k1, k2, k3, k4] = rank.key;
    expect(scoreCappAnswer(rank, join([k1, k0, k2, k3, k4]))).toBe(8);
  });

  it("scores each end of a most-and-least pick on the 5, 3, 1, 0 ladder", () => {
    const [k0, k1, k2, k3] = mostLeast.key;
    expect(scoreCappAnswer(mostLeast, join([k0, k3]))).toBe(10);
    expect(scoreCappAnswer(mostLeast, join([k1, k3]))).toBe(8);
    expect(scoreCappAnswer(mostLeast, join([k0, k2]))).toBe(8);
    expect(scoreCappAnswer(mostLeast, join([k1, k2]))).toBe(6);
    expect(scoreCappAnswer(mostLeast, join([k2, k1]))).toBe(2);
    expect(scoreCappAnswer(mostLeast, join([k3, k0]))).toBe(0);
  });

  it("scores anything that is not a valid answer as zero", () => {
    const [k0, k1, k2] = rank.key;
    expect(scoreCappAnswer(rank, "")).toBe(0);
    expect(scoreCappAnswer(rank, "!skip")).toBe(0);
    expect(scoreCappAnswer(rank, join([k0, k1, k2]))).toBe(0);
    expect(scoreCappAnswer(rank, join([k0, k0, k1, k2, k2]))).toBe(0);
    expect(scoreCappAnswer(rank, "a,b,c,d,z")).toBe(0);
    expect(scoreCappAnswer(rank, "a,b,c,d,e".repeat(40))).toBe(0);
    expect(scoreCappAnswer(rank, undefined as unknown as string)).toBe(0);
    expect(scoreCappAnswer(mostLeast, join([k0, k0]))).toBe(0);
    expect(scoreCappAnswer(mostLeast, "a")).toBe(0);
    expect(scoreCappAnswer(mostLeast, "a,b,c")).toBe(0);
    expect(scoreCappAnswer(mostLeast, "a,z")).toBe(0);
    expect(parseMostLeast(mostLeast, "b, a")).toEqual({ most: "b", least: "a" });
    expect(parseMostLeast(mostLeast, 7)).toBeNull();
  });

  it("scores against the key, not the display order", () => {
    const block = generateCappSituationalBlock(seeded(7));
    for (const item of block) {
      const original = SCENARIOS.find((entry) => entry.id === item.id)!;
      for (const order of permutations(item.key)) {
        const answer = item.kind === "rank" ? join(order) : join([order[0], order[3]]);
        expect(scoreCappAnswer(item, answer)).toBe(scoreCappAnswer(original, answer));
      }
    }
  });
});

describe("the numerical block", () => {
  it("serves twelve items in three styles with the answer worth full marks", () => {
    const kinds: Record<string, number> = {};
    for (let seed = 1; seed <= 40; seed += 1) {
      const block = generateCappNumericalBlock(seeded(seed));
      expect(block.length, `seed ${seed}`).toBe(CAPP_NUMERICAL_COUNT);
      expect(new Set(block.map((item) => item.id)).size).toBe(block.length);
      for (const item of block) {
        kinds[item.kind] = (kinds[item.kind] ?? 0) + 1;
        expect(item.section).toBe("numerical");
        expect(isCappItem(item), `${seed} ${item.id}`).toBe(true);
        expect(scoreCappAnswer(item, item.answer), `${seed} ${item.id}`).toBe(CAPP_POINTS_PER_ITEM);
        if (item.kind === "pick") {
          expect(item.problem.options.length).toBe(5);
          expect(scoreCappAnswer(item, "not an option")).toBe(0);
          expect(item.problem.options).toContain(item.answer);
        }
      }
    }
    expect(kinds.pick).toBeGreaterThan(0);
    expect(kinds.type).toBeGreaterThan(0);
    expect(kinds.rankRows).toBe(40 * 3);
    // Every other item is a chart, the rank tables aside.
    const charts = generateCappNumericalBlock(seeded(3)).filter(
      (item) => (item.kind === "pick" || item.kind === "type") && item.presentation === "chart",
    );
    expect(charts.length).toBeGreaterThan(0);
  });

  it("accepts a typed answer that rounds to the option and rejects one that does not", () => {
    let checked = 0;
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const problem of generateNumericalSession(seeded(seed))) {
        const item = toTypeItem(problem, 0, "table");
        const solution = solveNumerical(problem.table, problem.family, problem.params);
        if (!solution || solution.kind !== "number") {
          expect(item).toBeNull();
          continue;
        }
        expect(item, problem.answer).not.toBeNull();
        const typed = item as CappTypeItem;
        checked += 1;
        expect(scoreCappAnswer(typed, String(typed.number))).toBe(CAPP_POINTS_PER_ITEM);
        expect(scoreCappAnswer(typed, String(typed.number + typed.step * 0.4))).toBe(
          CAPP_POINTS_PER_ITEM,
        );
        expect(scoreCappAnswer(typed, String(typed.number + typed.step * 0.6))).toBe(0);
        expect(scoreCappAnswer(typed, `${typed.prefix}${typed.answer}`)).toBe(CAPP_POINTS_PER_ITEM);
        expect(scoreCappAnswer(typed, "")).toBe(0);
        expect(scoreCappAnswer(typed, "abc")).toBe(0);
        expect(["", "£", "$", "€"]).toContain(typed.prefix);
        expect(["", "%", "m"]).toContain(typed.suffix);
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it("reads typed numbers with symbols, commas and spaces ignored", () => {
    expect(parseTypedNumber("£33,200")).toBe(33200);
    expect(parseTypedNumber(" 24.0 % ")).toBe(24);
    expect(parseTypedNumber("-4.5")).toBe(-4.5);
    expect(parseTypedNumber("+12.3")).toBe(12.3);
    expect(parseTypedNumber("12.3m")).toBe(12.3);
    expect(parseTypedNumber(".5")).toBe(0.5);
    expect(parseTypedNumber("1e5")).toBeNull();
    expect(parseTypedNumber("twelve")).toBeNull();
    expect(parseTypedNumber("")).toBeNull();
    expect(parseTypedNumber(12)).toBeNull();
  });

  it("builds rank-the-rows items whose order is clear and recomputed from the table", () => {
    for (const measure of CAPP_ROW_MEASURES) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const item = generateRankRowsItem(seeded(seed), measure, seed);
        expect(item, `${measure} ${seed}`).not.toBeNull();
        if (!item) continue;
        expect(item.table.rows.length).toBe(CAPP_RANK_ROWS);
        expect(item.key.length).toBe(CAPP_RANK_ROWS);
        const values = item.table.rows.map((row) => {
          const { prior, current, cost, count } = row.values;
          const value =
            measure === "profit"
              ? current - cost
              : measure === "growth"
                ? ((current - prior) / prior) * 100
                : measure === "margin"
                  ? ((current - cost) / current) * 100
                  : current / count;
          return { label: row.label, value };
        });
        const slow = [...values].sort((a, b) => b.value - a.value).map((entry) => entry.label);
        expect(item.key, `${measure} ${seed}`).toEqual(slow);
        for (let i = 1; i < values.length; i += 1) {
          const a = values.find((v) => v.label === item.key[i - 1])!.value;
          const b = values.find((v) => v.label === item.key[i])!.value;
          if (measure === "growth" || measure === "margin") expect(a - b).toBeGreaterThanOrEqual(2);
          else expect(a - b).toBeGreaterThanOrEqual(0.04 * Math.max(a, b, 1) - 1e-9);
        }
        expect(item.question).toContain(item.table.rowLabel.toLowerCase());
        for (const label of item.key) expect(item.figures[label]).toBeTruthy();
        expect(scoreCappAnswer(item, item.answer)).toBe(10);
        expect(scoreCappAnswer(item, join([...item.key].reverse()))).toBe(0);
        const [r0, r1, r2, r3] = item.key;
        expect(scoreCappAnswer(item, join([r1, r0, r2, r3]))).toBe(8);
        expect(scoreCappAnswer(item, join([r0, r1, r2]))).toBe(0);
      }
    }
  });
});

describe("sessions", () => {
  it("runs the three blocks in the real order with the stated counts", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const session = generateCappSession(seeded(seed));
      expect(session.length, `seed ${seed}`).toBe(CAPP_SESSION_COUNT);
      expect(isCappSession(session)).toBe(true);
      expect(new Set(session.map((item) => item.id)).size).toBe(session.length);
      const sections = session.map(cappSection);
      expect(sections.slice(0, CAPP_SITUATIONAL_COUNT).every((s) => s === "situational")).toBe(
        true,
      );
      expect(
        sections
          .slice(CAPP_SITUATIONAL_COUNT, CAPP_SITUATIONAL_COUNT + CAPP_BEHAVIOURAL_COUNT)
          .every((s) => s === "behavioural"),
      ).toBe(true);
      expect(sections.slice(-CAPP_NUMERICAL_COUNT).every((s) => s === "numerical")).toBe(true);
      const ranked = session.filter((item) => item.kind === "rank").length;
      const mostLeast = session.filter((item) => item.kind === "mostLeast").length;
      expect(ranked).toBe(CAPP_SITUATIONAL_COUNT / 2);
      expect(mostLeast).toBe(CAPP_SITUATIONAL_COUNT / 2);
      let max = 0;
      for (const item of session) max += scoreCappAnswer(item, item.answer);
      expect(max).toBe(CAPP_MAX_SCORE);
    }
    expect(CAPP_SESSION_COUNT).toBe(44);
    expect(CAPP_SCORED_COUNT).toBe(24);
    expect(CAPP_MAX_SCORE).toBe(240);
    expect(CAPP_DURATION).toBe(2400);
  });

  it("keeps the two phrasings of a trait apart", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const block = generateCappBehaviouralBlock(seeded(seed));
      expect(block.length).toBe(CAPP_BEHAVIOURAL_COUNT);
      const lastSeen = new Map<string, number>();
      block.forEach((item, index) => {
        const previous = lastSeen.get(item.trait);
        if (previous !== undefined)
          expect(index - previous, `seed ${seed}`).toBeGreaterThanOrEqual(3);
        lastSeen.set(item.trait, index);
      });
    }
  });

  it("shuffles the responses and draws every scenario over enough runs", () => {
    let moved = 0;
    let total = 0;
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) {
      for (const item of generateCappSituationalBlock(seeded(seed))) {
        total += 1;
        seen.add(item.id);
        const original = SCENARIOS.find((entry) => entry.id === item.id)!;
        expect(item.key).toEqual(original.key);
        expect(item.answer).toBe(original.answer);
        for (const response of item.responses) {
          expect(cappResponseText(original, response.id)).toBe(response.text);
        }
        if (
          item.responses.map((r) => r.id).join("") !== original.responses.map((r) => r.id).join("")
        ) {
          moved += 1;
        }
      }
    }
    expect(moved / total).toBeGreaterThan(0.85);
    expect(seen.size).toBe(SCENARIOS.length);
  });

  it("weights a focused run toward its section alone", () => {
    const situational = generateCappSession(seeded(4), "situational");
    expect(situational.length).toBe(Math.min(CAPP_SITUATIONAL_COUNT * 2, SCENARIOS.length));
    expect(new Set(situational.map((item) => item.id)).size).toBe(situational.length);
    expect(situational.every((item) => item.section === "situational")).toBe(true);
    const numerical = generateCappSession(seeded(4), "numerical");
    expect(numerical.length).toBe(CAPP_NUMERICAL_COUNT * 2);
    expect(numerical.every((item) => item.section === "numerical")).toBe(true);
    expect(new Set(numerical.map((item) => item.id)).size).toBe(numerical.length);
    expect(CAPP_FOCUS_SECTIONS).toEqual(["situational", "numerical"]);
  });

  it("is reproducible from a seed and differs between seeds", () => {
    const a = generateCappSession(seeded(42));
    const b = generateCappSession(seeded(42));
    expect(a).toEqual(b);
    const c = generateCappSession(seeded(43));
    expect(c.map((item) => item.id)).not.toEqual(a.map((item) => item.id));
  });

  it("does not share response objects with the bank", () => {
    const session = generateCappSituationalBlock(seeded(3));
    session[0].responses[0].text = "changed";
    session[0].key[0] = "z";
    const original = SCENARIOS.find((entry) => entry.id === session[0].id)!;
    expect(original.responses.every((r) => r.text !== "changed")).toBe(true);
    expect(original.key.includes("z")).toBe(false);
  });
});

describe("shape check", () => {
  const rank = CAPP_RANK_BANK[0];
  const slider: CappSliderItem = CAPP_SLIDER_BANK[0];

  it("accepts issued items and rejects broken ones", () => {
    const session = generateCappSession(seeded(9));
    for (const item of session) expect(isCappItem(item)).toBe(true);
    expect(isCappItem(null)).toBe(false);
    expect(isCappItem({ ...rank, responses: rank.responses.slice(0, 4) })).toBe(false);
    expect(isCappItem({ ...rank, key: ["a", "b", "c", "d"] })).toBe(false);
    expect(isCappItem({ ...rank, key: ["a", "a", "b", "c", "d"] })).toBe(false);
    expect(isCappItem({ ...rank, section: "numerical" })).toBe(false);
    expect(isCappItem({ ...rank, kind: "mostLeast" })).toBe(false);
    expect(isCappItem({ ...slider, poleSide: "middle" })).toBe(false);
    expect(isCappItem({ ...slider, section: "situational" })).toBe(false);
    const pick = session.find((item) => item.kind === "pick")!;
    expect(isCappItem({ ...pick, problem: { ...pick.problem, options: [] } })).toBe(false);
    const type = session.find((item) => item.kind === "type") as CappTypeItem | undefined;
    if (type) {
      expect(isCappItem({ ...type, step: 0 })).toBe(false);
      expect(isCappItem({ ...type, number: "12" })).toBe(false);
    }
    const rows = session.find((item) => item.kind === "rankRows")!;
    expect(isCappItem({ ...rows, key: rows.key.slice(1) })).toBe(false);
    expect(isCappItem({ ...rows, measure: "size" })).toBe(false);
    expect(isCappItem({ kind: "video", id: "x", section: "numerical", answer: "" })).toBe(false);
    expect(isCappSession([])).toBe(false);
    expect(isCappSession([rank, {}])).toBe(false);
  });
});

describe("words and catalog", () => {
  it("names the ranks and ordinals", () => {
    expect(describeLikelihood(0, 5)).toBe("Most likely");
    expect(describeLikelihood(4, 5)).toBe("Least likely");
    expect(describeLikelihood(2, 5)).toBe("Third");
    expect(describeLikelihood(3, 4)).toBe("Least likely");
    expect(ordinal(1)).toBe("1st");
    expect(ordinal(2)).toBe("2nd");
    expect(ordinal(3)).toBe("3rd");
    expect(ordinal(4)).toBe("4th");
    expect(cappResponseText(rank(), "zz")).toBe("");
  });

});

function rank(): CappRankItem {
  return CAPP_RANK_BANK[0];
}
