import { expect } from '@/test-utils/vitest-expect';

import {
  SPRINT_QUESTIONS,
  SPRINT_SECONDS,
  SPRINT_SHORT_QUESTIONS,
  buildSprint,
  difficultyAt,
  packSprintScore,
  scoreSprint,
  unpackSprintScore,
} from "../../assessments/cognitive-sprint";
import { SPRINT_VERBAL_BANK, type SprintBankItem } from "../../assessments/cognitive-sprint-bank";

/**
 * What a machine can check about a written question bank.
 *
 * These catch the mechanical faults: a key that also appears as a distractor,
 * a stem written twice, an answer a test-wise student could pick without
 * reading the question. They cannot catch a second defensible answer, which
 * is the fault that actually ruins a verbal item, so the bank is grouped by
 * relation to head that off by construction and the items still want reading
 * before they go live.
 */
describe("the written bank", () => {
  it("has the four types at the sizes the blueprint assumes", () => {
    const counts = new Map<string, number>();
    for (const item of SPRINT_VERBAL_BANK) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    }
    expect(SPRINT_VERBAL_BANK).toHaveLength(400);
    expect(counts.get("analogy")).toBe(120);
    expect(counts.get("vocabulary")).toBe(120);
    expect(counts.get("disarranged")).toBe(100);
    expect(counts.get("proverb")).toBe(60);
  });

  it("gives every item a unique id", () => {
    const ids = SPRINT_VERBAL_BANK.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("never asks the same question twice", () => {
    const stems = SPRINT_VERBAL_BANK.map((item) => item.prompt);
    const seen = new Set<string>();
    const repeats = stems.filter((stem) => (seen.has(stem) ? true : (seen.add(stem), false)));
    expect(repeats).toEqual([]);
  });

  it("has exactly one key per item, never repeated among the distractors", () => {
    for (const item of SPRINT_VERBAL_BANK) {
      expect(item.answer, item.id).toBeGreaterThanOrEqual(0);
      expect(item.answer, item.id).toBeLessThan(item.options.length);
      expect(new Set(item.options).size, `${item.id} repeats an option`).toBe(item.options.length);
    }
  });

  it("offers a real choice and an explanation on every item", () => {
    for (const item of SPRINT_VERBAL_BANK) {
      expect(item.options.length, item.id).toBeGreaterThanOrEqual(2);
      expect(item.explanation.length, item.id).toBeGreaterThan(0);
      expect(item.family.length, item.id).toBeGreaterThan(0);
    }
  });

  it("does not let the longest option give the answer away", () => {
    // A test-wise student picks the longest option when they cannot read the
    // question, so across the bank that has to be near chance rather than a
    // strategy. This started at 97% on the proverbs, where the key was a full
    // sentence and the distractors were phrases.
    const multi = SPRINT_VERBAL_BANK.filter((item) => item.options.length >= 4);
    const longest = multi.filter((item) => {
      const lengths = item.options.map((option) => option.length);
      const max = Math.max(...lengths);
      return lengths[item.answer] === max && lengths.filter((l) => l === max).length === 1;
    });
    expect(longest.length / multi.length).toBeLessThan(0.4);

    // And the cue has to be unusable, not merely uncommon: a key that runs
    // several characters past every distractor is visible at a glance.
    const obvious = multi.filter((item) => {
      const lengths = item.options.map((option) => option.length);
      const others = lengths.filter((_, i) => i !== item.answer);
      return lengths[item.answer] - Math.max(...others) >= 3;
    });
    expect(obvious.length / multi.length).toBeLessThan(0.2);
  });

  it("spreads each type across all three difficulty tiers", () => {
    for (const type of ["analogy", "vocabulary", "disarranged", "proverb"]) {
      const tiers = new Set(
        SPRINT_VERBAL_BANK.filter((item) => item.type === type).map((item) => item.difficulty),
      );
      expect(tiers, `${type} is missing a tier`).toEqual(new Set([1, 2, 3]));
    }
  });

  it("writes analogies by relation rather than freehand", () => {
    // Ten to a relation is what keeps the tail of the bank as varied as its
    // opening, so a relation that has quietly grown or shrunk is a signal.
    const families = new Map<string, number>();
    for (const item of SPRINT_VERBAL_BANK.filter((i) => i.type === "analogy")) {
      families.set(item.family, (families.get(item.family) ?? 0) + 1);
    }
    expect(families.size).toBeGreaterThanOrEqual(10);
    for (const [family, count] of families) {
      expect(count, `${family} has ${count} items`).toBe(10);
    }
  });

  it("uses no comparatives in a disarranged sentence", () => {
    // The item hands over a bag of words, so "A is heavier than B" also
    // reorders into "B is heavier than A", and for a comparative the reversal
    // always carries the opposite answer. A student who reasons correctly off
    // the sentence they built is then marked wrong. Banned outright rather
    // than judged case by case, because every one of them reverses.
    //
    // This is the machine-checkable half of the problem. The same fault hides
    // in plain statements ("The Earth orbits the sun" becomes "The sun orbits
    // the Earth") and no test finds those, which is why the bank's own note
    // sets out how to write around them.
    const offenders = SPRINT_VERBAL_BANK.filter(
      (item) => item.type === "disarranged" && / than /.test(item.explanation),
    ).map((item) => item.id);
    expect(offenders).toEqual([]);
  });

  it("never builds two disarranged items from the same words", () => {
    // Two items with the same bag of words are the same question, and if their
    // answers differ then one of them is unanswerable.
    const bags = SPRINT_VERBAL_BANK.filter((item) => item.type === "disarranged").map((item) =>
      (item.prompt.split("\n")[1] ?? "").split(" ").sort().join(" ").toLowerCase(),
    );
    expect(new Set(bags).size).toBe(bags.length);
  });

  it("never asks the same question in two costumes", () => {
    // Two items with the same key and the same distractors are one question
    // twice, and the draw can put both in a paper because their stems differ.
    // That is what happened when "blueprint is to building" was written into
    // two relations at once.
    const seen = new Map<string, string>();
    // Only where the options carry the content. Every disarranged sentence
    // offers True and False, which is the format rather than a repeat.
    for (const item of SPRINT_VERBAL_BANK.filter((entry) => entry.options.length >= 4)) {
      const shape = `${item.options[item.answer]}::${[...item.options].sort().join("|")}`;
      const first = seen.get(shape);
      expect(first, `${item.id} repeats the options of ${first}`).toBeUndefined();
      seen.set(shape, item.id);
    }
  });

  it("never states one item's answer in another item's question", () => {
    // "Excavate is to discovery as audit is to ?" keys "report", and another
    // stem opened "Audit is to report as survey is to ?", which hands the
    // first one over to anybody who meets them in the same paper.
    const solved = SPRINT_VERBAL_BANK.filter((item) => item.type === "analogy")
      .map((item) => {
        const pair = /as (.+?) is to \?/.exec(item.prompt)?.[1];
        return pair ? { id: item.id, phrase: `${pair} is to ${item.options[item.answer]}` } : null;
      })
      .filter((entry): entry is { id: string; phrase: string } => entry !== null);

    for (const { id, phrase } of solved) {
      const leaks = SPRINT_VERBAL_BANK.filter(
        (other) => other.id !== id && other.prompt.toLowerCase().includes(phrase.toLowerCase()),
      ).map((other) => other.id);
      expect(leaks, `${id} is given away by ${leaks.join(", ")} ("${phrase}")`).toEqual([]);
    }
  });

  it("scrambles every disarranged sentence away from its original order", () => {
    // The whole item is the reordering. A scramble that happens to come back
    // in order is a free mark, and a scramble that loses or gains a word is
    // an unanswerable question.
    const disarranged = SPRINT_VERBAL_BANK.filter((item) => item.type === "disarranged");
    for (const item of disarranged) {
      const shown = item.prompt.split("\n")[1];
      const original = /"(.+?)"/.exec(item.explanation)?.[1] ?? "";
      const words = original.replace(/\.$/, "").split(" ");
      expect(shown.split(" ").slice().sort(), item.id).toEqual(words.slice().sort());
      if (words.length > 1) expect(shown, item.id).not.toBe(words.join(" "));
    }
  });
});

describe("buildSprint", () => {
  it("builds a full paper of the right length", () => {
    expect(buildSprint(1)).toHaveLength(SPRINT_QUESTIONS);
    expect(buildSprint(1, { total: SPRINT_SHORT_QUESTIONS })).toHaveLength(SPRINT_SHORT_QUESTIONS);
  });

  it("hands the same seed the same paper", () => {
    expect(buildSprint(4242)).toEqual(buildSprint(4242));
    expect(buildSprint(4242)).not.toEqual(buildSprint(4243));
  });

  it("never repeats a question inside one sitting", () => {
    const ids = buildSprint(11).map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("ramps difficulty through the paper", () => {
    const tiers = buildSprint(12).map((item) => item.difficulty);
    for (let i = 1; i < tiers.length; i += 1) {
      expect(tiers[i]).toBeGreaterThanOrEqual(tiers[i - 1]);
    }
    expect(tiers[0]).toBe(1);
    expect(tiers[tiers.length - 1]).toBe(3);
  });

  it("keeps the mix of item types the format uses", () => {
    const types = new Map<string, number>();
    for (const item of buildSprint(13)) types.set(item.type, (types.get(item.type) ?? 0) + 1);
    // A little under half verbal, a little under half numerical, the rest
    // logic and spatial.
    const verbal = ["analogy", "vocabulary", "disarranged", "proverb"].reduce(
      (n, t) => n + (types.get(t) ?? 0),
      0,
    );
    expect(verbal).toBeGreaterThanOrEqual(18);
    expect(verbal).toBeLessThanOrEqual(24);
    expect(types.size).toBeGreaterThanOrEqual(9);
  });

  it("skips the bank items a player has already been served", () => {
    const first = buildSprint(1);
    const seen = new Set(first.filter((item) => !item.id.startsWith("gen-")).map((i) => i.id));
    const second = buildSprint(2, { seen });
    expect(second.filter((item) => seen.has(item.id))).toEqual([]);
    expect(second).toHaveLength(SPRINT_QUESTIONS);
  });

  it("still fills a paper once a player has worked through the bank", () => {
    // Everything seen: the draw has to recycle rather than hand back a short
    // paper, because 43 questions out of 50 is a broken sitting.
    const seen = new Set(SPRINT_VERBAL_BANK.map((item: SprintBankItem) => item.id));
    expect(buildSprint(3, { seen })).toHaveLength(SPRINT_QUESTIONS);
  });

  it("moves the key around, so a fixed guess earns nothing", () => {
    // Counted within each option count, because position 4 only exists on a
    // five-option item and pooling them makes an even spread look skewed.
    const byWidth = new Map<number, Map<number, number>>();
    for (let seed = 0; seed < 60; seed += 1) {
      for (const item of buildSprint(seed)) {
        if (item.options.length < 4) continue;
        const positions = byWidth.get(item.options.length) ?? new Map<number, number>();
        positions.set(item.answer, (positions.get(item.answer) ?? 0) + 1);
        byWidth.set(item.options.length, positions);
      }
    }
    for (const [width, positions] of byWidth) {
      expect(positions.size, `${width}-option items never use every position`).toBe(width);
      const total = [...positions.values()].reduce((a, b) => a + b, 0);
      for (const [position, count] of positions) {
        // Near enough to even that no position is worth guessing.
        expect(count / total, `${width} options, position ${position}`).toBeGreaterThan(
          0.5 / width,
        );
        expect(count / total, `${width} options, position ${position}`).toBeLessThan(2 / width);
      }
    }
  });

  it("keys every generated series to the number that actually comes next", () => {
    // The test that was missing. Everything else here checks the shape of an
    // item: a key in range, no repeated option, an even spread of positions.
    // Nothing asked whether the key was the right answer, so an alternating
    // run that ends on an add and then asks for the subtract was keyed to
    // another add. Every one of those was wrong, the true answer sat in the
    // list as a distractor, and anyone who read the run properly was marked
    // down for it.
    //
    // So this re-derives the answer from the numbers on screen, by the shape
    // of the differences, without touching anything the generator computed.
    for (let seed = 0; seed < 200; seed += 1) {
      for (const item of buildSprint(seed)) {
        if (item.type !== "series") continue;
        const shown = (item.prompt.match(/-?\d+/g) ?? []).map(Number);
        expect(shown.length, item.prompt).toBeGreaterThanOrEqual(4);
        const deltas = shown.slice(1).map((term, i) => term - shown[i]);
        const last = shown[shown.length - 1];
        const ratio = shown[1] / shown[0];

        let expected: number;
        if (deltas.every((delta) => delta === deltas[0])) {
          expected = last + deltas[0];
        } else if (shown.slice(1).every((term, i) => term === shown[i] * ratio)) {
          expected = last * ratio;
        } else {
          // Two interleaved steps, so the next one is the one two back.
          expected = last + deltas[deltas.length - 2];
        }
        expect(Number(item.options[item.answer]), `${item.id}: ${item.prompt}`).toBe(expected);
      }
    }
  });

  it("keys every other generated question to the right answer as well", () => {
    // Same lesson as the series above, applied to the rest: re-derive the
    // answer from the question rather than trusting what the generator put in
    // the key. The ids carry the parameters, so each family can be recomputed
    // without reusing the code that produced it.
    const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const compass = ["north", "east", "south", "west"];

    for (let seed = 0; seed < 120; seed += 1) {
      for (const item of buildSprint(seed)) {
        const key = item.options[item.answer];
        const nums = (item.prompt.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
        const where = `${item.id}: ${item.prompt}`;

        if (item.id.startsWith("gen-arith-rate-")) {
          expect(Number(key), where).toBe(Math.round(((nums[0] * nums[1]) / nums[2]) * 10) / 10);
        } else if (item.id.startsWith("gen-arith-disc-")) {
          expect(Number(key), where).toBe(Math.round(nums[0] * (1 - nums[1] / 100)));
        } else if (/^gen-arith-\d/.test(item.id)) {
          expect(Number(key), where).toBe(nums[0] * nums[1]);
        } else if (item.id.startsWith("gen-sp-cube-")) {
          const sides = nums[0];
          expect(Number(key), where).toBe(sides ** 3 - Math.max(0, sides - 2) ** 3);
        } else if (item.id.startsWith("gen-sp-turn-")) {
          const from = compass.findIndex((d) => item.prompt.includes(`facing ${d}`));
          expect(key, where).toBe(compass[(from + nums[1]) % 4]);
        } else if (item.id.startsWith("gen-date-day-")) {
          const from = weekdays.findIndex((d) => item.prompt.includes(`today is ${d}`));
          expect(key, where).toBe(weekdays[(from + nums[0]) % 7]);
        } else if (item.id.startsWith("gen-date-month-")) {
          const from = months.findIndex((m) => item.prompt.includes(`after ${m}`));
          expect(key, where).toBe(months[(from + nums[0]) % 12]);
        } else if (item.id.startsWith("gen-date-weeks-")) {
          // Whole weeks do not move the day, so only the spare days count.
          const from = weekdays.findIndex((d) => item.prompt.includes(`a ${d}`));
          expect(key, where).toBe(weekdays[(from + nums[1]) % 7]);
        }
      }
    }
  });

  it("puts a valid key on every generated item too", () => {
    for (const item of buildSprint(21)) {
      expect(item.answer, item.id).toBeGreaterThanOrEqual(0);
      expect(item.answer, item.id).toBeLessThan(item.options.length);
      expect(new Set(item.options).size, `${item.id} repeats an option`).toBe(item.options.length);
      expect(item.prompt.length, item.id).toBeGreaterThan(0);
      expect(item.explanation.length, item.id).toBeGreaterThan(0);
    }
  });
});

describe("difficultyAt", () => {
  it("opens easy and finishes hard", () => {
    expect(difficultyAt(0, 50)).toBe(1);
    expect(difficultyAt(25, 50)).toBe(2);
    expect(difficultyAt(49, 50)).toBe(3);
  });

  it("ramps the short form the same way", () => {
    expect(difficultyAt(0, 15)).toBe(1);
    expect(difficultyAt(14, 15)).toBe(3);
  });
});

describe("scoreSprint", () => {
  const items = buildSprint(5);

  it("counts the answers that are right", () => {
    const all = items.map((item) => item.answer);
    expect(scoreSprint(items, all)).toBe(items.length);
    expect(
      scoreSprint(
        items,
        items.map(() => null),
      ),
    ).toBe(0);
  });

  it("gives nothing for a skipped question", () => {
    const answers = items.map((item, i) => (i < 10 ? item.answer : null));
    expect(scoreSprint(items, answers)).toBe(10);
  });

  it("gives nothing for a wrong answer", () => {
    const answers = items.map((item) => (item.answer + 1) % item.options.length);
    expect(scoreSprint(items, answers)).toBe(0);
  });
});

describe("packSprintScore", () => {
  it("round-trips the score and the time", () => {
    expect(unpackSprintScore(packSprintScore(43, 700, SPRINT_SECONDS), SPRINT_SECONDS)).toEqual({
      correct: 43,
      secondsUsed: 700,
    });
  });

  it("ranks a better score above a faster one, always", () => {
    // One more right answer has to beat any time saving, or the board starts
    // rewarding people for giving up early.
    const slowAndRight = packSprintScore(44, SPRINT_SECONDS, SPRINT_SECONDS);
    const fastAndWorse = packSprintScore(43, 0, SPRINT_SECONDS);
    expect(slowAndRight).toBeGreaterThan(fastAndWorse);
  });

  it("breaks a tie on time", () => {
    expect(packSprintScore(30, 400, SPRINT_SECONDS)).toBeGreaterThan(
      packSprintScore(30, 500, SPRINT_SECONDS),
    );
  });

  it("survives a clock that overran or came back early", () => {
    expect(packSprintScore(10, SPRINT_SECONDS + 30, SPRINT_SECONDS)).toBe(
      packSprintScore(10, SPRINT_SECONDS, SPRINT_SECONDS),
    );
    const capped = packSprintScore(10, -5, SPRINT_SECONDS);
    expect(unpackSprintScore(capped, SPRINT_SECONDS).correct).toBe(10);
  });
});
