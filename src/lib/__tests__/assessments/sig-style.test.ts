import { expect } from '@/test-utils/vitest-expect';

import { JUDGEMENT_BANK } from "../../assessments/sig-equity-bank";
import {
  isSigItem,
  parseDecimal,
  SIG_MAX_ANSWER_LENGTH,
  sigAnswerCorrect,
  sigAnswerDisplay,
  sigInstruction,
  sigUnreducedFraction,
  type SigBlock,
  type SigItem,
} from "../../assessments/sig-items";
import { gcd } from "../../assessments/sig-maths";
import {
  isSigPaperKey,
  scoreSigPaper,
  SIG_GAME_KEYS,
  SIG_HUB_PATH,
  SIG_PAPER_KEYS,
  SIG_PAPERS,
  sigPaperForGame,
  sigSectionOf,
  sigSectionQuestions,
  type SigPaperKey,
} from "../../assessments/sig-papers";
import { generateSigPaper, isSigPaper, SIG_JUDGEMENT_COUNT } from "../../assessments/sig-style";

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

/** Built from its code point, so this file holds none for the repo's own check to find. */
const EM_DASH = String.fromCharCode(0x2014);

/** Every sitting the tests look at, drawn once. */
const SITTINGS: { key: SigPaperKey; seed: number; items: SigItem[] }[] =
  SIG_PAPER_KEYS.flatMap((key) =>
    SEEDS.map((seed) => ({ key, seed, items: generateSigPaper(key, seeded(seed)) })),
  );

function blockText(block: SigBlock): string {
  return typeof block === "string" ? block : block.list.join(" ");
}

function itemText(item: SigItem): string {
  return [...item.body.map(blockText), ...(item.options ?? []), item.working].join(" ");
}

/** An item with the given format and answer, for the marking checks. */
function itemOf(format: SigItem["format"], answer: string, options?: string[]): SigItem {
  return {
    id: "test",
    family: "test",
    body: ["Question."],
    format,
    answer,
    options,
    working: "Working.",
  };
}

const QUANT_ORDER = [
  "legs",
  "seating",
  "survey",
  "mobile",
  "factories",
  "dice",
  "bakery",
  "cats",
  "river",
  "cookies",
  "greyhounds",
  "spinner",
  "bloom",
  "skyscraper",
  "ranks",
  "bold",
  "frog",
];

/** The families each Equity/Macro section draws from, in order. */
const EQUITY_MACRO_SLOTS = [
  ["tree"],
  ["rate-decision"],
  ["two-tests"],
  ["seating", "cats"],
  ["cookies", "frog"],
  ["information", "right-to-buy", "spread"],
  ["river"],
  ["reroll"],
  ["bloom", "spinner"],
  ["bold", "greyhounds", "factories"],
];

/** The Equity Research paper's order, with "judgement" where a judgement question goes. */
const EQUITY_RESEARCH_ORDER = [
  ["information", "right-to-buy"],
  ["approval"],
  ["dividend"],
  ["tree-two"],
  ["tree"],
  ["survey"],
  ["reroll"],
  ["bills"],
  ["implied-price"],
  ["spread"],
  ["judgement"],
  ["synergy"],
  ["margin"],
  ...Array.from({ length: SIG_JUDGEMENT_COUNT - 1 }, () => ["judgement"]),
];

describe("SIG-style paper settings", () => {
  it("hold the reported counts and clocks", () => {
    expect(SIG_PAPERS["equity-macro"]).toMatchObject({ count: 10, sections: 10, seconds: 23 * 60 });
    expect(SIG_PAPERS.quant).toMatchObject({ count: 17, sections: 1, seconds: 60 * 60 });
    expect(SIG_PAPERS["equity-research"]).toMatchObject({
      count: 24,
      sections: 1,
      seconds: 24 * 60,
    });
    expect(EQUITY_RESEARCH_ORDER).toHaveLength(SIG_PAPERS["equity-research"].count);
  });

  it("give each paper its own key, game, path and title", () => {
    for (const key of SIG_PAPER_KEYS) {
      const spec = SIG_PAPERS[key];
      expect(spec.key).toBe(key);
      expect(spec.path).toBe(`${SIG_HUB_PATH}/${key}`);
      expect(sigPaperForGame(spec.game)).toBe(spec);
      expect(isSigPaperKey(key)).toBe(true);
    }
    expect(new Set(SIG_GAME_KEYS).size).toBe(SIG_PAPER_KEYS.length);
    expect(new Set(SIG_PAPER_KEYS.map((key) => SIG_PAPERS[key].title)).size).toBe(3);
    expect(sigPaperForGame("maven_style")).toBeNull();
    expect(isSigPaperKey("macro")).toBe(false);
  });

  it("splits a paper into sections of equal size", () => {
    expect(sigSectionQuestions("equity-macro", 0)).toEqual([0]);
    expect(sigSectionQuestions("equity-macro", 9)).toEqual([9]);
    expect(sigSectionQuestions("equity-macro", 10)).toEqual([]);
    expect(sigSectionOf("equity-macro", 7)).toBe(7);
    expect(sigSectionQuestions("quant", 0)).toEqual(Array.from({ length: 17 }, (_, i) => i));
    expect(sigSectionOf("quant", 16)).toBe(0);
    expect(sigSectionQuestions("equity-research", 0)).toHaveLength(24);
    expect(sigSectionQuestions("equity-research", 1)).toEqual([]);
  });
});

describe("SIG-style sittings", () => {
  it("are whole papers the page can show and mark, before and after the trip through JSON", () => {
    for (const { key, items } of SITTINGS) {
      expect(isSigPaper(items, key)).toBe(true);
      expect(isSigPaper(JSON.parse(JSON.stringify(items)), key)).toBe(true);
    }
    expect(isSigPaper(SITTINGS[0].items.slice(1), SITTINGS[0].key)).toBe(false);
    expect(isSigPaper("not a paper", "quant")).toBe(false);
  });

  it("set the quant families in the reported order", () => {
    for (const { key, items } of SITTINGS) {
      if (key !== "quant") continue;
      expect(items.map((item) => item.family)).toEqual(QUANT_ORDER);
    }
  });

  it("draw each Equity/Macro section from its families, and use every family across sittings", () => {
    const seen = EQUITY_MACRO_SLOTS.map(() => new Set<string>());
    for (const { key, items } of SITTINGS) {
      if (key !== "equity-macro") continue;
      items.forEach((item, index) => {
        expect(EQUITY_MACRO_SLOTS[index], `section ${index + 1}`).toContain(item.family);
        seen[index].add(item.family);
      });
    }
    seen.forEach((families, index) => {
      expect([...families].sort(), `section ${index + 1}`).toEqual(
        [...EQUITY_MACRO_SLOTS[index]].sort(),
      );
    });
  });

  it("run the Equity Research paper in the reported order with twelve different judgement questions", () => {
    for (const { key, items } of SITTINGS) {
      if (key !== "equity-research") continue;
      items.forEach((item, index) => {
        expect(EQUITY_RESEARCH_ORDER[index], `question ${index + 1}`).toContain(item.family);
      });
      const judgements = items.filter((item) => item.family === "judgement");
      expect(judgements).toHaveLength(SIG_JUDGEMENT_COUNT);
      expect(new Set(judgements.map((item) => item.id)).size).toBe(SIG_JUDGEMENT_COUNT);
    }
  });

  it("brings round the judgement questions met longest ago", () => {
    const first = generateSigPaper("equity-research", seeded(7));
    const seen = first.filter((item) => item.family === "judgement").map((item) => item.id);
    const second = generateSigPaper("equity-research", seeded(8), [first.map((item) => item.id)]);
    const repeats = second.filter((item) => item.family === "judgement" && seen.includes(item.id));
    const fresh = JUDGEMENT_BANK.length - SIG_JUDGEMENT_COUNT;
    expect(repeats).toHaveLength(Math.max(0, SIG_JUDGEMENT_COUNT - fresh));
  });

  it("differ from one sitting to the next", () => {
    for (const key of SIG_PAPER_KEYS) {
      const a = JSON.stringify(generateSigPaper(key, seeded(101)));
      const b = JSON.stringify(generateSigPaper(key, seeded(202)));
      expect(a).not.toBe(b);
    }
  });

  it("key every question with an answer its own boxes accept", () => {
    for (const { key, seed, items } of SITTINGS) {
      for (const item of items) {
        const where = `${key} seed ${seed} ${item.id}`;
        expect(isSigItem(item), where).toBe(true);
        expect(sigAnswerCorrect(item, item.answer), where).toBe(true);
        expect(item.answer.length, where).toBeLessThanOrEqual(SIG_MAX_ANSWER_LENGTH);
        expect(item.answer.startsWith("-"), `${where}: no box takes a minus sign`).toBe(false);
        switch (item.format) {
          case "integer":
            expect(item.answer, where).toMatch(/^\d+$/);
            break;
          case "fraction": {
            const match = /^(\d+)\/(\d+)$/.exec(item.answer);
            expect(match, where).not.toBeNull();
            const [n, d] = [Number(match?.[1]), Number(match?.[2])];
            expect(gcd(n, d), `${where}: lowest terms`).toBe(1);
            expect(d, `${where}: a fraction, not a whole number`).toBeGreaterThan(1);
            break;
          }
          case "money":
            expect(item.answer, where).toMatch(/^\d+\.\d\d$/);
            break;
          case "percent":
            expect(item.answer, where).toMatch(/^\d+$/);
            break;
          case "decimal":
            expect(item.answer, where).toMatch(new RegExp(`^\\d+\\.\\d{${item.places ?? 1}}$`));
            break;
          case "time":
            expect(item.answer, where).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
            break;
          case "choice": {
            const options = item.options ?? [];
            expect(new Set(options).size, `${where}: options differ`).toBe(options.length);
            expect(options, where).toContain(item.answer);
            for (const option of options) {
              expect(option.length, where).toBeLessThanOrEqual(SIG_MAX_ANSWER_LENGTH);
            }
            break;
          }
        }
        if (item.format !== "choice") expect(item.options, where).toBeUndefined();
        expect(sigInstruction(item), where).not.toBe("");
      }
    }
  });

  it("print no unfilled or broken text", () => {
    for (const { key, seed, items } of SITTINGS) {
      for (const item of items) {
        const where = `${key} seed ${seed} ${item.id}`;
        const text = itemText(item);
        expect(text, where).not.toMatch(/undefined|NaN|Infinity|\[object|null\b|\$\{/);
        expect(text.includes(EM_DASH), `${where}: an em dash`).toBe(false);
        // Every {{ opens a stacked fraction the renderer can set, and nothing else.
        const rest = text.replace(/\{\{-?\d+\/\d+\}\}/g, "");
        expect(rest, where).not.toMatch(/\{\{|\}\}/);
        expect(text, `${where}: doubled spaces`).not.toMatch(/ {2}/);
        for (const block of item.body) {
          for (const line of typeof block === "string" ? [block] : block.list) {
            expect(line.trim(), where).not.toBe("");
          }
        }
      }
    }
  });

  it("keep the hand-written judgement bank tidy", () => {
    const ids = JUDGEMENT_BANK.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(JUDGEMENT_BANK.length).toBeGreaterThanOrEqual(SIG_JUDGEMENT_COUNT * 2);
    for (const entry of JUDGEMENT_BANK) {
      expect(entry.options, entry.id).toContain(entry.answer);
      expect(new Set(entry.options).size, entry.id).toBe(entry.options.length);
      expect(entry.working.length, entry.id).toBeGreaterThan(40);
    }
  });
});

describe("SIG-style marking", () => {
  it("wants a fraction in lowest terms, and says so when the value was right", () => {
    const item = itemOf("fraction", "3/4");
    expect(sigAnswerCorrect(item, "3/4")).toBe(true);
    expect(sigAnswerCorrect(item, " 3 / 4 ")).toBe(true);
    expect(sigAnswerCorrect(item, "6/8")).toBe(false);
    expect(sigUnreducedFraction(item, "6/8")).toBe(true);
    expect(sigUnreducedFraction(item, "5/8")).toBe(false);
    expect(sigAnswerCorrect(item, "0.75")).toBe(false);
    expect(sigAnswerCorrect(item, "3/")).toBe(false);
  });

  it("reads money, percentages and decimals by value", () => {
    const money = itemOf("money", "5.40");
    expect(sigAnswerCorrect(money, "5.40")).toBe(true);
    expect(sigAnswerCorrect(money, "5.4")).toBe(true);
    expect(sigAnswerCorrect(money, "$5.40")).toBe(true);
    expect(sigAnswerCorrect(money, "5.41")).toBe(false);
    expect(sigAnswerCorrect(money, "5.395")).toBe(false);
    expect(sigAnswerDisplay(money)).toBe("$5.40");
    const percent = itemOf("percent", "75");
    expect(sigAnswerCorrect(percent, "75")).toBe(true);
    expect(sigAnswerCorrect(percent, "75%")).toBe(true);
    expect(sigAnswerCorrect(percent, "0.75")).toBe(false);
    expect(sigAnswerDisplay(percent)).toBe("75%");
    const decimal = { ...itemOf("decimal", "0.89"), places: 2 };
    expect(sigAnswerCorrect(decimal, "0.89")).toBe(true);
    expect(sigAnswerCorrect(decimal, ".89")).toBe(true);
    expect(sigAnswerCorrect(decimal, "0.9")).toBe(false);
    expect(parseDecimal("5.")).toEqual({ n: 5, d: 1 });
    expect(parseDecimal(".")).toBeNull();
    expect(parseDecimal("-")).toBeNull();
    expect(parseDecimal("1,200")).toEqual({ n: 1200, d: 1 });
  });

  it("reads whole numbers, times and picks", () => {
    const whole = itemOf("integer", "1200");
    expect(sigAnswerCorrect(whole, "1,200")).toBe(true);
    expect(sigAnswerCorrect(whole, "1200.5")).toBe(false);
    const time = itemOf("time", "06:30");
    expect(sigAnswerCorrect(time, "6:30")).toBe(true);
    expect(sigAnswerCorrect(time, "06:30")).toBe(true);
    expect(sigAnswerCorrect(time, "18:30")).toBe(false);
    expect(sigAnswerCorrect(time, "24:00")).toBe(false);
    const choice = itemOf("choice", "Increase", ["Increase", "No impact", "Decrease"]);
    expect(sigAnswerCorrect(choice, "Increase")).toBe(true);
    expect(sigAnswerCorrect(choice, "increase")).toBe(false);
  });

  it("marks a blank or over-long answer wrong", () => {
    const item = itemOf("integer", "7");
    expect(sigAnswerCorrect(item, "")).toBe(false);
    expect(sigAnswerCorrect(item, `${"0".repeat(SIG_MAX_ANSWER_LENGTH)}7`)).toBe(false);
  });

  it("scores a point a right answer and nothing for a blank or a wrong one", () => {
    const items = [itemOf("integer", "1"), itemOf("integer", "2"), itemOf("integer", "3")];
    const answers = new Map([
      [0, "1"],
      [1, "5"],
      [2, ""],
    ]);
    expect(scoreSigPaper(items, answers)).toEqual({ correct: 1, attempted: 2 });
    expect(scoreSigPaper(items, new Map())).toEqual({ correct: 0, attempted: 0 });
  });
});
