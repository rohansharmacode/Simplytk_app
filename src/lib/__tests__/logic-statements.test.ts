/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/array-type -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  explainLogic,
  generateLogicItem,
  generateLogicSession,
  generateLogicSpecs,
  isLogicItem,
  judgeLogic,
  LOGIC_DURATION,
  LOGIC_ITEM_COUNT,
  LOGIC_LABELS,
  LOGIC_MAX_SCORE,
  LOGIC_OPTIONS,
  LOGIC_PLAN,
  LOGIC_THEMES,
  LOGIC_TIERS,
  LOGIC_VERDICTS,
  negate,
  renderStatement,
  settledVerdict,
  statementKey,
  verdictForLabel,
  type LogicSpec,
  type LogicStatement,
  type LogicVerdict,
  type LogicWorld,
} from "../drills/logic-statements";

/** Seeded PRNG, so a failing case can be reproduced from the seed alone. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

/* -------------------------------------------------------------------------
 * A second evaluator, written from a different picture.
 *
 * The module thinks in bitmasks over kinds of person. This one thinks in
 * people: it decides, kind by kind and by recursion, which kinds of person
 * exist, keeps each person as an array of booleans (one per category), and
 * checks every statement by looping over the people. Nothing is pruned: a
 * model that breaks a premise is built and then rejected. The two agree only
 * if both are right.
 * ---------------------------------------------------------------------- */

interface Tally {
  holds: number;
  fails: number;
}

interface BruteResult {
  /** Every category has at least one member. */
  strict: Tally;
  /** Categories may be empty. */
  loose: Tally;
}

function statementHolds(
  statement: LogicStatement,
  people: readonly boolean[][],
  named: readonly boolean[] | null,
): boolean {
  if (statement.kind === "named") {
    if (!named) throw new Error("named statement with no named person");
    return named[statement.c] === statement.positive;
  }
  const { a, b } = statement;
  switch (statement.q) {
    case "all":
      return people.every((p) => !p[a] || p[b]);
    case "no":
      return people.every((p) => !(p[a] && p[b]));
    case "some":
      return people.some((p) => p[a] && p[b]);
    case "someNot":
      return people.some((p) => p[a] && !p[b]);
  }
}

function bruteForce(
  categoryCount: number,
  premises: readonly LogicStatement[],
  question: LogicStatement,
): BruteResult {
  const kinds: boolean[][] = [];
  for (let kind = 0; kind < 1 << categoryCount; kind += 1) {
    kinds.push(Array.from({ length: categoryCount }, (_, c) => (kind & (1 << c)) !== 0));
  }
  const quantified = premises.filter((p) => p.kind === "quantified");
  const namedPremises = premises.filter((p) => p.kind === "named");
  const needsNamed = namedPremises.length > 0 || question.kind === "named";
  const result: BruteResult = {
    strict: { holds: 0, fails: 0 },
    loose: { holds: 0, fails: 0 },
  };
  const people: boolean[][] = [];

  const settle = (): void => {
    if (people.length === 0) return;
    if (!quantified.every((p) => statementHolds(p, people, null))) return;
    const everyCategoryInhabited = Array.from({ length: categoryCount }, (_, c) => c).every((c) =>
      people.some((p) => p[c]),
    );
    const candidates: Array<boolean[] | null> = needsNamed
      ? people.filter((person) => namedPremises.every((p) => statementHolds(p, people, person)))
      : [null];
    for (const named of candidates) {
      const key = statementHolds(question, people, named) ? "holds" : "fails";
      result.loose[key] += 1;
      if (everyCategoryInhabited) result.strict[key] += 1;
    }
  };

  const recurse = (index: number): void => {
    if (index === kinds.length) {
      settle();
      return;
    }
    recurse(index + 1);
    people.push(kinds[index]);
    recurse(index + 1);
    people.pop();
  };
  recurse(0);
  return result;
}

function verdictOf(tally: Tally): LogicVerdict | null {
  if (tally.holds > 0 && tally.fails > 0) return "sometimes";
  if (tally.holds > 0) return "always";
  if (tally.fails > 0) return "never";
  return null;
}

/* -------------------------------------------------------------------------
 * A hand built world: analysts, people who work late, people who own a car.
 * ---------------------------------------------------------------------- */

function firmWorld(premises: LogicStatement[], question: LogicStatement): LogicWorld {
  const firm = LOGIC_THEMES.find((theme) => theme.key === "firm")!;
  return {
    categories: firm.categories.slice(0, 3),
    name: "Priya",
    oneWho: firm.oneWho,
    theOnly: firm.theOnly,
    premises,
    question,
  };
}

const ANALYST = 0;
const LATE = 1;
const CAR = 2;

function all(a: number, b: number): LogicStatement {
  return { kind: "quantified", q: "all", a, b };
}
function no(a: number, b: number): LogicStatement {
  return { kind: "quantified", q: "no", a, b };
}
function some(a: number, b: number): LogicStatement {
  return { kind: "quantified", q: "some", a, b };
}
function someNot(a: number, b: number): LogicStatement {
  return { kind: "quantified", q: "someNot", a, b };
}
function is(c: number, positive = true): LogicStatement {
  return { kind: "named", c, positive };
}

const NEGATIVE_QUESTION = (statement: LogicStatement): boolean =>
  statement.kind === "named"
    ? !statement.positive
    : statement.q === "no" || statement.q === "someNot";

describe("the format constants match the test being practised", () => {
  it("is sixteen items in ten minutes, one point each", () => {
    expect(LOGIC_DURATION).toBe(600);
    expect(LOGIC_ITEM_COUNT).toBe(16);
    expect(LOGIC_MAX_SCORE).toBe(16);
    expect(LOGIC_PLAN).toHaveLength(LOGIC_ITEM_COUNT);
  });

  it("offers the three verdicts in a fixed order under fixed labels", () => {
    expect(LOGIC_OPTIONS).toEqual(["Always true", "Sometimes true", "Never true"]);
    for (const verdict of LOGIC_VERDICTS) {
      expect(verdictForLabel(LOGIC_LABELS[verdict])).toBe(verdict);
    }
    expect(verdictForLabel("Probably true")).toBeNull();
  });

  it("ramps from two premises to four, ending with a named individual", () => {
    expect(LOGIC_TIERS.map((tier) => tier.premises)).toEqual([2, 3, 4]);
    expect(LOGIC_TIERS[0].namedChance).toBe(0);
    expect(LOGIC_TIERS[2].namedChance).toBe(1);
    expect(LOGIC_TIERS[2].negativeQuestion).toBe(true);
  });
});

describe("the classic syllogisms, through the same evaluator the generator uses", () => {
  it("All analysts work late. Priya is an analyst. Priya works late: always", () => {
    const world = firmWorld([all(ANALYST, LATE), is(ANALYST)], is(LATE));
    expect(world.premises.map((p) => renderStatement(world, p))).toEqual([
      "All analysts work late.",
      "Priya is an analyst.",
    ]);
    expect(renderStatement(world, world.question)).toBe("Priya works late.");
    expect(settledVerdict(3, world.premises, world.question)).toBe("always");
    expect(verdictOf(bruteForce(3, world.premises, world.question).strict)).toBe("always");
  });

  it("Some analysts own a car. Priya is an analyst. Priya owns a car: sometimes", () => {
    const world = firmWorld([some(ANALYST, CAR), is(ANALYST)], is(CAR));
    expect(world.premises.map((p) => renderStatement(world, p))).toEqual([
      "Some analysts own a car.",
      "Priya is an analyst.",
    ]);
    expect(renderStatement(world, world.question)).toBe("Priya owns a car.");
    expect(settledVerdict(3, world.premises, world.question)).toBe("sometimes");
    expect(verdictOf(bruteForce(3, world.premises, world.question).loose)).toBe("sometimes");
  });

  it("No analysts own a car. Priya is an analyst. Priya owns a car: never", () => {
    const world = firmWorld([no(ANALYST, CAR), is(ANALYST)], is(CAR));
    expect(world.premises.map((p) => renderStatement(world, p))).toEqual([
      "No analysts own a car.",
      "Priya is an analyst.",
    ]);
    expect(settledVerdict(3, world.premises, world.question)).toBe("never");
    expect(verdictOf(bruteForce(3, world.premises, world.question).strict)).toBe("never");
  });

  it("does not read the converse into an All: All A are B leaves All B are A open", () => {
    expect(settledVerdict(3, [all(ANALYST, LATE), some(LATE, CAR)], all(LATE, ANALYST))).toBe(
      "sometimes",
    );
  });

  it("reads Some as at least one, saying nothing about the rest", () => {
    // Some analysts own a car does not force some analysts not to.
    expect(settledVerdict(3, [some(ANALYST, CAR), all(CAR, LATE)], someNot(ANALYST, CAR))).toBe(
      "sometimes",
    );
  });

  it("chains two Alls into a third", () => {
    expect(settledVerdict(3, [all(ANALYST, LATE), all(LATE, CAR)], all(ANALYST, CAR))).toBe(
      "always",
    );
  });
});

describe("settledVerdict", () => {
  it("refuses an item whose answer depends on whether All promises anyone exists", () => {
    // All A are B, all B are C, so some A are C: always if there are any A,
    // sometimes if there need not be. No candidate should lose a mark to that.
    const premises = [all(ANALYST, LATE), all(LATE, CAR)];
    const question = some(ANALYST, CAR);
    expect(judgeLogic(3, premises, question, true).verdict).toBe("always");
    expect(judgeLogic(3, premises, question, false).verdict).toBe("sometimes");
    expect(settledVerdict(3, premises, question)).toBeNull();
    const brute = bruteForce(3, premises, question);
    expect(verdictOf(brute.strict)).toBe("always");
    expect(verdictOf(brute.loose)).toBe("sometimes");
  });

  it("refuses premises that fit no arrangement", () => {
    const premises = [all(ANALYST, LATE), no(ANALYST, LATE), is(ANALYST)];
    expect(judgeLogic(3, premises, is(CAR), true).verdict).toBeNull();
    expect(judgeLogic(3, premises, is(CAR), false).verdict).toBeNull();
    expect(settledVerdict(3, premises, is(CAR))).toBeNull();
    expect(bruteForce(3, premises, is(CAR)).loose).toEqual({ holds: 0, fails: 0 });
  });

  it("refuses more categories than the bitmask can hold", () => {
    expect(judgeLogic(5, [all(0, 1)], all(1, 0), true).verdict).toBeNull();
  });
});

describe("statement keys", () => {
  it("collide for the two orders of No and Some, and not for All", () => {
    expect(statementKey(no(ANALYST, CAR))).toBe(statementKey(no(CAR, ANALYST)));
    expect(statementKey(some(ANALYST, CAR))).toBe(statementKey(some(CAR, ANALYST)));
    expect(statementKey(all(ANALYST, CAR))).not.toBe(statementKey(all(CAR, ANALYST)));
  });

  it("negate flips All against Some not, No against Some, and a named claim", () => {
    expect(negate(all(ANALYST, CAR))).toEqual(someNot(ANALYST, CAR));
    expect(negate(someNot(ANALYST, CAR))).toEqual(all(ANALYST, CAR));
    expect(negate(no(ANALYST, CAR))).toEqual(some(ANALYST, CAR));
    expect(negate(is(CAR))).toEqual(is(CAR, false));
  });
});

describe("renderStatement", () => {
  it("agrees the verb with the subject", () => {
    const world = firmWorld([], all(LATE, ANALYST));
    expect(renderStatement(world, all(LATE, ANALYST))).toBe(
      "Everyone who works late is an analyst.",
    );
    expect(renderStatement(world, no(LATE, CAR))).toBe("No one who works late owns a car.");
    expect(renderStatement(world, someNot(LATE, ANALYST))).toBe(
      "Some people who work late are not analysts.",
    );
    expect(renderStatement(world, all(ANALYST, CAR))).toBe("All analysts own a car.");
    expect(renderStatement(world, is(CAR, false))).toBe("Priya does not own a car.");
  });

  it("keeps a long property after the noun on the object theme", () => {
    const archive = LOGIC_THEMES.find((theme) => theme.key === "archive")!;
    const world: LogicWorld = {
      categories: archive.categories.slice(0, 3),
      name: null,
      oneWho: archive.oneWho,
      theOnly: archive.theOnly,
      premises: [],
      question: all(0, 1),
    };
    expect(renderStatement(world, all(2, 0))).toBe("All the files marked urgent are red.");
    expect(renderStatement(world, someNot(0, 1))).toBe("Some red files are not signed.");
    expect(renderStatement(world, no(1, 2))).toBe("No signed files are marked urgent.");
  });
});

describe("explainLogic", () => {
  it("names the premises that force an always", () => {
    const world = firmWorld([all(ANALYST, LATE), is(ANALYST)], is(LATE));
    const text = explainLogic(world, "always");
    expect(text).toContain('Follows from "All analysts work late" and "Priya is an analyst"');
  });

  it("names the clash behind a never and drops the premise that played no part", () => {
    const world = firmWorld([no(ANALYST, CAR), some(LATE, CAR), is(ANALYST)], is(CAR));
    const text = explainLogic(world, "never");
    expect(text).toContain(
      'Cannot be squared with "No analysts own a car" and "Priya is an analyst"',
    );
    expect(text).not.toContain("Some people who work late");
  });

  it("describes one arrangement each way for a sometimes", () => {
    const world = firmWorld([some(ANALYST, CAR), is(ANALYST)], is(CAR));
    const text = explainLogic(world, "sometimes");
    expect(text).toMatch(/^True if the only people are Priya, who /);
    expect(text).toContain(". False if the only people are Priya, who ");
  });
});

describe("generateLogicSpecs", () => {
  const sessions = SEEDS.map((seed) => ({ seed, specs: generateLogicSpecs(seeded(seed)) }));

  it("serves a full run at the planned tiers without falling back", () => {
    for (const { seed, specs } of sessions) {
      expect(specs).toHaveLength(LOGIC_ITEM_COUNT);
      expect(
        specs.map((spec) => spec.item.tier)).toEqual([...LOGIC_PLAN]);
    }
  });

  // The brute force prunes nothing, which is the point of it, so the four
  // category items each walk 65,536 arrangements; a thousand items take a
  // few seconds, well past the default timeout.
  it("agrees with an independent brute force under both readings of All", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { world, item } = spec;
        const brute = bruteForce(world.categories.length, world.premises, world.question);
        const label = `seed ${seed} item ${index}: ${item.premises.join(" ")} ${item.question}`;
        // Consistent: at least one arrangement fits the premises, either way.
        expect(brute.strict.holds + brute.strict.fails).toBeGreaterThan(0);
        expect(brute.loose.holds + brute.loose.fails).toBeGreaterThan(0);
        const expected = verdictForLabel(item.answer);
        expect(verdictOf(brute.strict)).toBe(expected);
        expect(verdictOf(brute.loose)).toBe(expected);
      });
    }
  }, 60_000);

  it("issues items in the shape the page and the verifier read", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { item } = spec;
        const label = `seed ${seed} item ${index}`;
        expect(isLogicItem(item)).toBe(true);
        expect(item.options).toEqual([...LOGIC_OPTIONS]);
        expect(item.options).toContain(item.answer);
        expect(item.premises).toHaveLength(LOGIC_TIERS[item.tier - 1].premises);
        expect(item.explanation.length).toBeGreaterThan(20);
        expect(item.explanation).not.toContain("\u2014");
        for (const sentence of [...item.premises, item.question]) {
          expect(sentence).toMatch(/^[A-Z].*\.$/);
          expect(sentence).not.toContain("\u2014");
        }
      });
    }
  });

  it("never asks a question that repeats or flatly denies a premise", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { world, item } = spec;
        const label = `seed ${seed} item ${index}`;
        const keys = new Set(world.premises.map(statementKey));
        expect(keys.has(statementKey(world.question))).toBe(false);
        expect(keys.has(statementKey(negate(world.question)))).toBe(false);
        expect(item.premises).not.toContain(item.question);
      });
    }
  });

  it("uses every category, at most one premise per pair, and asks about what was said", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { world } = spec;
        const label = `seed ${seed} item ${index}`;
        const used = new Set<number>();
        const pairs = new Set<string>();
        for (const premise of world.premises) {
          if (premise.kind === "named") {
            used.add(premise.c);
            continue;
          }
          const pair = [premise.a, premise.b].sort().join(":");
          expect(pairs.has(pair)).toBe(false);
          pairs.add(pair);
          used.add(premise.a);
          used.add(premise.b);
        }
        expect(used.size).toBe(world.categories.length);
        const asked =
          world.question.kind === "named"
            ? [world.question.c]
            : [world.question.a, world.question.b];
        for (const c of asked) expect(used.has(c)).toBe(true);
      });
    }
  });

  it("follows the ramp: three categories and no names first, a named individual and a negative question last", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { world, item } = spec;
        const label = `seed ${seed} item ${index}`;
        const named = world.premises.some((p) => p.kind === "named");
        if (item.tier === 1) {
          expect(world.categories).toHaveLength(3);
          expect(named).toBe(false);
          expect(world.name).toBeNull();
        }
        if (item.tier === 3) {
          expect(world.categories).toHaveLength(4);
          expect(named).toBe(true);
          expect(world.name).not.toBeNull();
          expect(NEGATIVE_QUESTION(world.question)).toBe(true);
        }
        if (named) {
          expect(
            item.premises.some((p) => p.startsWith(`${world.name} `))).toBe(true);
        } else {
          expect(world.question.kind).toBe("quantified");
        }
      });
    }
  });

  it("deals all three answers into every run, so no verdict can be ignored", () => {
    for (const { seed, specs } of sessions) {
      for (const verdict of LOGIC_VERDICTS) {
        const count = specs.filter((spec) => spec.item.answer === LOGIC_LABELS[verdict]).length;
        expect(count).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("explains in the register the review shows", () => {
    for (const { seed, specs } of sessions) {
      specs.forEach((spec, index) => {
        const { item } = spec;
        const label = `seed ${seed} item ${index}`;
        const stripped = item.premises.map((p) => p.replace(/\.$/, ""));
        if (item.answer === LOGIC_LABELS.sometimes) {
          expect(item.explanation).toMatch(/^True if the only (people|files) are /);
          expect(item.explanation).toMatch(/\. False if the only (people|files) are /);
        } else {
          expect(item.explanation).toMatch(/^(Follows from|Cannot be squared with) "/);
          // Every quoted sentence is one of the premises, word for word.
          for (const match of item.explanation.matchAll(/"([^"]+)"/g)) {
            expect(stripped).toContain(match[1]);
          }
        }
      });
    }
  });

  it("is reproducible from a seed and differs between seeds", () => {
    expect(generateLogicSession(seeded(11))).toEqual(generateLogicSession(seeded(11)));
    expect(generateLogicSession(seeded(11))).not.toEqual(generateLogicSession(seeded(12)));
    expect(generateLogicSpecs(seeded(11)).map((spec: LogicSpec) => spec.item)).toEqual(
      generateLogicSession(seeded(11)),
    );
  });
});

describe("generateLogicItem", () => {
  it("hits the verdict it is asked for at every tier, almost every time", () => {
    for (let tier = 1; tier <= LOGIC_TIERS.length; tier += 1) {
      for (const verdict of LOGIC_VERDICTS) {
        let hits = 0;
        for (const seed of SEEDS) {
          const spec = generateLogicItem(tier, seeded(seed * 7 + tier), verdict);
          expect(spec).not.toBeNull();
          if (spec!.item.answer === LOGIC_LABELS[verdict]) hits += 1;
        }
        expect(hits).toBeGreaterThanOrEqual(SEEDS.length * 0.9);
      }
    }
  });
});

describe("isLogicItem", () => {
  it("accepts an issued item and refuses a malformed row", () => {
    const item = generateLogicSession(seeded(3))[0];
    expect(isLogicItem(item)).toBe(true);
    expect(isLogicItem(null)).toBe(false);
    expect(isLogicItem({ ...item, answer: "Probably true" })).toBe(false);
    expect(isLogicItem({ ...item, premises: "All analysts work late." })).toBe(false);
  });
});
