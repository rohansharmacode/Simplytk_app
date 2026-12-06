
import {
  describeRank,
  generateSituationalSession,
  isSituationalItem,
  parseRanking,
  RANKING_SEPARATOR,
  rankingDistance,
  RESPONSE_IDS,
  responseText,
  scoreSituationalAnswer,
  SITUATIONAL_BANK,
  SITUATIONAL_DURATION,
  SITUATIONAL_MAX_DISTANCE,
  SITUATIONAL_MAX_SCORE,
  SITUATIONAL_POINTS_PER_ITEM,
  SITUATIONAL_RESPONSE_COUNT,
  SITUATIONAL_SESSION_COUNT,
  type SituationalItem,
} from "../drills/situational-strengths";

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
  return ids.join(RANKING_SEPARATOR);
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

const first = SITUATIONAL_BANK[0];

describe("the bank", () => {
  it("has at least a session's worth of scenarios with distinct ids", () => {
    expect(SITUATIONAL_BANK.length).toBeGreaterThanOrEqual(SITUATIONAL_SESSION_COUNT);
    expect(SITUATIONAL_BANK.length).toBe(60);
    expect(new Set(SITUATIONAL_BANK.map((item) => item.id)).size).toBe(SITUATIONAL_BANK.length);
  });

  it("gives every scenario four responses with distinct ids and a permutation for a key", () => {
    for (const item of SITUATIONAL_BANK) {
      expect(item.responses.length).toBe(SITUATIONAL_RESPONSE_COUNT);
      const ids = item.responses.map((response) => response.id);
      expect(ids).toEqual([...RESPONSE_IDS]);
      expect([...item.key].sort()).toEqual([...ids].sort());
      expect(item.key.length).toBe(ids.length);
      expect(item.answer).toBe(join(item.key));
      expect(isSituationalItem(item)).toBe(true);
    }
  });

  it("has non-empty text everywhere", () => {
    for (const item of SITUATIONAL_BANK) {
      expect(item.scenario.trim().length).toBeGreaterThan(40);
      expect(item.rationale.trim().length).toBeGreaterThan(40);
      for (const response of item.responses) {
        expect(response.text.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it("never authors the responses in the key's order", () => {
    // A bank entry listed most-to-least would leak the key to anyone who saw
    // an unshuffled item; the shuffle hides it on the page, but not in the
    // source, so the authored order has to differ from the key.
    for (const item of SITUATIONAL_BANK) {
      expect(item.key).not.toEqual([...RESPONSE_IDS]);
    }
  });

  it("contains no em dashes", () => {
    for (const item of SITUATIONAL_BANK) {
      const text = [item.scenario, item.rationale, ...item.responses.map((r) => r.text)].join("\n");
      expect(text.includes("\u2014")).toBe(false);
    }
  });

  it("does not repeat a response's text inside a scenario", () => {
    for (const item of SITUATIONAL_BANK) {
      const texts = item.responses.map((response) => response.text);
      expect(new Set(texts).size).toBe(texts.length);
    }
  });
});

describe("scoring", () => {
  it("gives a perfect order the full points", () => {
    expect(scoreSituationalAnswer(first, join(first.key))).toBe(SITUATIONAL_POINTS_PER_ITEM);
    expect(scoreSituationalAnswer(first, first.answer)).toBe(10);
  });

  it("gives the reversed order nothing", () => {
    expect(scoreSituationalAnswer(first, join([...first.key].reverse()))).toBe(0);
  });

  it("charges two points for one adjacent swap", () => {
    const [k0, k1, k2, k3] = first.key;
    expect(scoreSituationalAnswer(first, join([k1, k0, k2, k3]))).toBe(8);
    expect(scoreSituationalAnswer(first, join([k0, k2, k1, k3]))).toBe(8);
    expect(scoreSituationalAnswer(first, join([k0, k1, k3, k2]))).toBe(8);
  });

  it("scores the swap of the top and bottom answers as three", () => {
    const [k0, k1, k2, k3] = first.key;
    // Distance 3 + 3 = 6 of a possible 8: round(10 * 0.25) = 3 (2.5 rounds up).
    expect(scoreSituationalAnswer(first, join([k3, k1, k2, k0]))).toBe(3);
  });

  it("scores every permutation on the 10, 8, 5, 3, 0 ladder", () => {
    for (const item of SITUATIONAL_BANK) {
      for (const order of permutations(item.key)) {
        const distance = rankingDistance(item.key, order);
        expect(distance % 2).toBe(0);
        expect(distance).toBeLessThanOrEqual(SITUATIONAL_MAX_DISTANCE);
        const expected = Math.round(10 * (1 - distance / SITUATIONAL_MAX_DISTANCE));
        expect(scoreSituationalAnswer(item, join(order))).toBe(expected);
        expect([10, 8, 5, 3, 0]).toContain(expected);
      }
    }
  });

  it("scores anything that is not a permutation of the ids as zero", () => {
    const [k0, k1, k2] = first.key;
    expect(scoreSituationalAnswer(first, "")).toBe(0);
    expect(scoreSituationalAnswer(first, "!skip")).toBe(0);
    expect(scoreSituationalAnswer(first, join([k0, k1, k2]))).toBe(0);
    expect(scoreSituationalAnswer(first, join([k0, k0, k1, k2]))).toBe(0);
    expect(scoreSituationalAnswer(first, join([...first.key, k0]))).toBe(0);
    expect(scoreSituationalAnswer(first, "a,b,c,e")).toBe(0);
    expect(scoreSituationalAnswer(first, "a;b;c;d")).toBe(0);
    expect(scoreSituationalAnswer(first, "a,b,c,d".repeat(20))).toBe(0);
    expect(scoreSituationalAnswer(first, undefined as unknown as string)).toBe(0);
    expect(scoreSituationalAnswer(first, 42 as unknown as string)).toBe(0);
  });

  it("forgives whitespace round an id but nothing else", () => {
    const [k0, k1, k2, k3] = first.key;
    expect(parseRanking(first, ` ${k0}, ${k1} ,${k2},${k3} `)).toEqual([k0, k1, k2, k3]);
    expect(parseRanking(first, `${k0} ${k1},${k2},${k3}`)).toBeNull();
    expect(parseRanking(first, null)).toBeNull();
  });

  it("scores against the key, not the display order", () => {
    // Shuffling the responses must not change what any ranking is worth.
    const session = generateSituationalSession(seeded(7));
    for (const item of session) {
      const original = SITUATIONAL_BANK.find((entry) => entry.id === item.id)!;
      for (const order of permutations(item.key)) {
        expect(scoreSituationalAnswer(item, join(order))).toBe(
          scoreSituationalAnswer(original, join(order)),
        );
      }
    }
  });

  it("caps a run at fifteen scenarios of ten", () => {
    expect(SITUATIONAL_MAX_SCORE).toBe(SITUATIONAL_SESSION_COUNT * SITUATIONAL_POINTS_PER_ITEM);
    expect(SITUATIONAL_MAX_SCORE).toBe(150);
    expect(SITUATIONAL_SESSION_COUNT).toBe(15);
    expect(SITUATIONAL_DURATION).toBe(900);
  });
});

describe("sessions", () => {
  it("draws fifteen distinct scenarios from the bank", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const session = generateSituationalSession(seeded(seed));
      expect(session.length).toBe(SITUATIONAL_SESSION_COUNT);
      expect(new Set(session.map((item) => item.id)).size).toBe(
        SITUATIONAL_SESSION_COUNT,
      );
      for (const item of session) {
        expect(isSituationalItem(item)).toBe(true);
        const original = SITUATIONAL_BANK.find((entry) => entry.id === item.id)!;
        expect(item.key).toEqual(original.key);
        expect(item.answer).toBe(original.answer);
        expect(item.rationale).toBe(original.rationale);
        // Same responses, ids still attached to the same text.
        for (const response of item.responses) {
          expect(responseText(original, response.id)).toBe(response.text);
        }
      }
    }
  });

  it("is reproducible from a seed and differs between seeds", () => {
    const a = generateSituationalSession(seeded(42));
    const b = generateSituationalSession(seeded(42));
    expect(a).toEqual(b);
    const c = generateSituationalSession(seeded(43));
    expect(c.map((item) => item.id)).not.toEqual(a.map((item) => item.id));
  });

  it("shuffles the responses rather than serving them in authored order", () => {
    let moved = 0;
    let total = 0;
    for (let seed = 1; seed <= 50; seed += 1) {
      for (const item of generateSituationalSession(seeded(seed))) {
        total += 1;
        if (item.responses.map((r) => r.id).join("") !== RESPONSE_IDS.join("")) moved += 1;
      }
    }
    // One order in twenty-four is the authored one by chance.
    expect(moved / total).toBeGreaterThan(0.85);
  });

  it("draws every scenario in the bank over enough runs", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed += 1) {
      for (const item of generateSituationalSession(seeded(seed))) seen.add(item.id);
    }
    expect(seen.size).toBe(SITUATIONAL_BANK.length);
  });

  it("does not share response objects with the bank", () => {
    const session = generateSituationalSession(seeded(3));
    session[0].responses[0].text = "changed";
    session[0].key[0] = "z";
    const original = SITUATIONAL_BANK.find((entry) => entry.id === session[0].id)!;
    expect(original.responses.every((r) => r.text !== "changed")).toBe(true);
    expect(original.key.includes("z")).toBe(false);
  });
});

describe("shape check", () => {
  const good: SituationalItem = {
    id: "x",
    scenario: "A scenario.",
    responses: [
      { id: "a", text: "A" },
      { id: "b", text: "B" },
      { id: "c", text: "C" },
      { id: "d", text: "D" },
    ],
    key: ["b", "a", "d", "c"],
    answer: "b,a,d,c",
    rationale: "Because.",
  };

  it("accepts a well formed item and rejects broken ones", () => {
    expect(isSituationalItem(good)).toBe(true);
    expect(isSituationalItem(null)).toBe(false);
    expect(isSituationalItem({ ...good, responses: good.responses.slice(0, 3) })).toBe(false);
    expect(isSituationalItem({ ...good, key: ["a", "b", "c"] })).toBe(false);
    expect(isSituationalItem({ ...good, key: ["a", "a", "b", "c"] })).toBe(false);
    expect(isSituationalItem({ ...good, key: ["a", "b", "c", "e"] })).toBe(false);
    expect(
      isSituationalItem({
        ...good,
        responses: [...good.responses.slice(0, 3), { id: "a", text: "dup" }],
      })).toBe(false);
    expect(isSituationalItem({ ...good, rationale: 3 })).toBe(false);
  });
});

describe("words", () => {
  it("names the four ranks", () => {
    expect(describeRank(0)).toBe("Most effective");
    expect(describeRank(3)).toBe("Least effective");
    expect(describeRank(7)).toBe("Rank 8");
  });

  it("finds a response by id", () => {
    expect(responseText(first, "a")).toBe(first.responses[0].text);
    expect(responseText(first, "z")).toBe("");
  });
});
