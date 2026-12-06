// From the website (simplytk-mentor-hub src/lib/cognitive-sprint.ts), kept in step with it so the app
// and the site draw and mark the same way.
/* eslint-disable @typescript-eslint/array-type -- the site's style, kept so the copy stays a copy */
/**
 * The 12-Minute Sprint: a speeded mixed-ability test in the shape of the
 * Wonderlic Cognitive Ability Test.
 *
 * 50 questions in 12 minutes, which is about 14 seconds each, so the format
 * is deliberately speeded and almost nobody finishes. The score is simply the
 * number correct, 0 to 50, and difficulty ramps through the paper.
 *
 * Items come from two places, because the two halves have different
 * economics. Numeric, logical and spatial items are generated from seeds, so
 * they never repeat and the bank cannot go stale. Verbal items (analogies,
 * vocabulary, disarranged sentences, proverbs) cannot be generated without
 * producing nonsense, so they are written out in cognitive-sprint-bank.ts and
 * drawn without replacement inside a sitting.
 *
 * No supabase imports: this module is shared by the client (practice mode)
 * and the server (ranked sessions), and is unit-testable on its own.
 */

import {
  SPRINT_VERBAL_BANK,
  type SprintBankItem,
  type SprintDifficulty,
} from "./cognitive-sprint-bank";

export type { SprintDifficulty };

/** Questions in a full sitting, and the seconds allowed for them. */
export const SPRINT_QUESTIONS = 50;
export const SPRINT_SECONDS = 12 * 60;

/**
 * The short form, for the daily challenge and the battery, where a twelve
 * minute sitting does not fit. Same seconds per question as the full test, so
 * it trains the thing the format is actually about.
 */
export const SPRINT_SHORT_QUESTIONS = 15;
export const SPRINT_SHORT_SECONDS = 4 * 60;

export type SprintItemType =
  // Written bank.
  | "analogy"
  | "vocabulary"
  | "disarranged"
  | "proverb"
  // Generated.
  | "arithmetic"
  | "series"
  | "comparison"
  | "dates"
  | "deduction"
  | "spatial";

export interface SprintItem {
  /** Stable within a sitting; bank items keep their bank id. */
  id: string;
  type: SprintItemType;
  /** The question stem. */
  prompt: string;
  /** Four or five options, already in display order. */
  options: string[];
  /** Index into options. */
  answer: number;
  difficulty: SprintDifficulty;
  /** One line shown in the review afterwards. */
  explanation: string;
}

/* -------------------------------------------------------------------------
 * Deterministic randomness, so a seed hands everyone the same paper.
 * ---------------------------------------------------------------------- */

/** mulberry32: small, fast, and good enough for question selection. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rand: () => number, min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Places the key among distractors and returns both.
 *
 * Distractors are deduplicated against the key first, because a repeated
 * option makes two answers defensible and is the one item fault a speeded
 * test cannot survive.
 */
function options(
  key: string,
  distractors: string[],
  rand: () => number,
): { options: string[]; answer: number } {
  const seen = new Set([key]);
  const kept: string[] = [];
  for (const value of distractors) {
    if (seen.has(value)) continue;
    seen.add(value);
    kept.push(value);
  }
  const all = shuffled([key, ...kept], rand);
  return { options: all, answer: all.indexOf(key) };
}

/* -------------------------------------------------------------------------
 * Generated items.
 *
 * Each generator takes a seeded rand and a difficulty, and returns one item.
 * Distractors are derived from real error classes (off-by-one on the last
 * step, the right arithmetic on the wrong pair, sign slips) rather than random
 * numbers, so guessing by plausibility earns nothing.
 * ---------------------------------------------------------------------- */

const NAMES = [
  "Amara",
  "Ben",
  "Chloe",
  "Dev",
  "Ella",
  "Femi",
  "Grace",
  "Hassan",
  "Iris",
  "Jonah",
  "Kira",
  "Liam",
  "Maya",
  "Noor",
  "Omar",
  "Priya",
] as const;

/** Each good with its singular, since "batteries" does not pluralise by adding an s. */
const GOODS = [
  { one: "notebook", many: "notebooks" },
  { one: "pen", many: "pens" },
  { one: "mug", many: "mugs" },
  { one: "ticket", many: "tickets" },
  { one: "battery", many: "batteries" },
  { one: "folder", many: "folders" },
  { one: "cable", many: "cables" },
  { one: "keyring", many: "keyrings" },
] as const;

/** Arithmetic word problems: the numerical core of the format. */
function generateArithmetic(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  const name = pick(NAMES, rand);
  const good = pick(GOODS, rand);

  if (difficulty === 1) {
    const each = randInt(rand, 2, 9);
    const count = randInt(rand, 3, 12);
    const total = each * count;
    return {
      id: `gen-arith-${each}-${count}`,
      type: "arithmetic",
      prompt: `${name} buys ${count} ${good.many} at ${each}p each. What is the total cost in pence?`,
      explanation: `${count} x ${each} = ${total}.`,
      difficulty,
      ...options(
        String(total),
        [String(total - each), String(total + each), String(each + count), String(total - count)],
        rand,
      ),
    };
  }

  if (difficulty === 2) {
    const price = randInt(rand, 4, 40) * 5;
    const cut = pick([10, 20, 25, 50], rand);
    const paid = Math.round(price * (1 - cut / 100));
    return {
      id: `gen-arith-disc-${price}-${cut}`,
      type: "arithmetic",
      prompt: `A ${good.one} costs ${price}p. In a ${cut}% sale, what does it cost?`,
      explanation: `${cut}% off ${price} leaves ${100 - cut}%, which is ${paid}p.`,
      difficulty,
      ...options(
        String(paid),
        [
          String(Math.round((price * cut) / 100)),
          String(price - cut),
          String(paid + cut),
          String(Math.round(price * (1 - cut / 200))),
        ],
        rand,
      ),
    };
  }

  // Rate and ratio, the hardest of the three tiers.
  const workers = randInt(rand, 2, 6);
  const days = randInt(rand, 2, 9);
  const more = workers + randInt(rand, 1, 4);
  const exact = (workers * days) / more;
  const answer = Math.round(exact * 10) / 10;
  return {
    id: `gen-arith-rate-${workers}-${days}-${more}`,
    type: "arithmetic",
    prompt: `${workers} people finish a job in ${days} days. Working at the same rate, how many days would ${more} people take?`,
    explanation: `The work is ${workers} x ${days} = ${workers * days} person-days, shared by ${more} people.`,
    difficulty,
    ...options(
      String(answer),
      [
        String(Math.round(((more * days) / workers) * 10) / 10),
        String(days),
        String(Math.round((days - (more - workers)) * 10) / 10),
        String(Math.round((workers * days) / (more - 1)) || 1),
      ],
      rand,
    ),
  };
}

/** Number series: continue the run. */
function generateSeries(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  const start = randInt(rand, 1, 9);

  if (difficulty === 1) {
    const step = randInt(rand, 2, 9);
    const terms = [0, 1, 2, 3, 4].map((i) => start + step * i);
    const next = start + step * 5;
    return {
      id: `gen-series-add-${start}-${step}`,
      type: "series",
      prompt: `What number comes next? ${terms.join(", ")}, ?`,
      explanation: `Each term adds ${step}.`,
      difficulty,
      ...options(
        String(next),
        [String(next + step), String(next - 1), String(next + 1), String(next - step)],
        rand,
      ),
    };
  }

  if (difficulty === 2) {
    const ratio = randInt(rand, 2, 4);
    const terms = [0, 1, 2, 3].map((i) => start * ratio ** i);
    const next = start * ratio ** 4;
    return {
      id: `gen-series-mul-${start}-${ratio}`,
      type: "series",
      prompt: `What number comes next? ${terms.join(", ")}, ?`,
      explanation: `Each term multiplies by ${ratio}.`,
      difficulty,
      ...options(
        String(next),
        [
          String(next * ratio),
          String(terms[3] + terms[2]),
          String(next - start),
          String(next + terms[3]),
        ],
        rand,
      ),
    };
  }

  // Alternating steps: two interleaved tracks, which is where a speeded
  // reader tends to lock onto the first difference and stop looking.
  const up = randInt(rand, 3, 9);
  const down = randInt(rand, 1, up - 1);
  const terms = [start];
  for (let i = 0; i < 5; i += 1) {
    terms.push(terms[terms.length - 1] + (i % 2 === 0 ? up : -down));
  }
  // The loop above applies five steps and ends on an add, so the step the
  // question is asking for is the subtract. Continuing with the add instead
  // was keying every one of these to the wrong number, and the real answer
  // was sitting in the list as a distractor, so anyone who read the run
  // properly picked it and was marked wrong.
  const last = terms[terms.length - 1];
  const next = last - down;
  return {
    id: `gen-series-alt-${start}-${up}-${down}`,
    type: "series",
    prompt: `What number comes next? ${terms.join(", ")}, ?`,
    explanation: `The run alternates: add ${up}, subtract ${down}. It has just added, so the next step subtracts ${down}.`,
    difficulty,
    ...options(
      String(next),
      [
        // Carrying on adding, which is the mistake the item is built to catch.
        String(last + up),
        String(last - up),
        String(next - 1),
        String(last + up - down),
      ],
      rand,
    ),
  };
}

/** Value comparison: which of these are the same, the classic clerical item. */
function generateComparison(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  const digits = difficulty === 1 ? 5 : difficulty === 2 ? 7 : 9;
  const base = Array.from({ length: digits }, () => randInt(rand, 0, 9)).join("");
  const at = randInt(rand, 0, digits - 1);
  const swapAt = randInt(rand, 0, digits - 2);

  const changed = (() => {
    const chars = base.split("");
    chars[at] = String((Number(chars[at]) + randInt(rand, 1, 8)) % 10);
    return chars.join("");
  })();
  const swapped = (() => {
    const chars = base.split("");
    if (chars[swapAt] === chars[swapAt + 1])
      chars[swapAt] = String((Number(chars[swapAt]) + 1) % 10);
    [chars[swapAt], chars[swapAt + 1]] = [chars[swapAt + 1], chars[swapAt]];
    return chars.join("");
  })();

  const same = rand() < 0.5;
  const left = base;
  const right = same ? base : rand() < 0.5 ? changed : swapped;
  return {
    id: `gen-cmp-${base}-${right}`,
    type: "comparison",
    prompt: `Are these two numbers the same?\n${left}\n${right}`,
    explanation: same ? "Every digit matches." : `They differ: ${left} against ${right}.`,
    difficulty,
    options: ["Same", "Different"],
    answer: same ? 0 : 1,
  };
}

const MONTHS = [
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
] as const;

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** Date and calendar reasoning. */
function generateDates(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  if (difficulty === 1) {
    const from = randInt(rand, 0, 6);
    const days = randInt(rand, 2, 6);
    const to = (from + days) % 7;
    return {
      id: `gen-date-day-${from}-${days}`,
      type: "dates",
      prompt: `If today is ${WEEKDAYS[from]}, what day is it in ${days} days?`,
      explanation: `${WEEKDAYS[from]} plus ${days} days is ${WEEKDAYS[to]}.`,
      difficulty,
      ...options(
        WEEKDAYS[to],
        [WEEKDAYS[(to + 1) % 7], WEEKDAYS[(to + 6) % 7], WEEKDAYS[(from + 7 - days) % 7]],
        rand,
      ),
    };
  }

  if (difficulty === 2) {
    const monthIndex = randInt(rand, 0, 11);
    const ordinal = randInt(rand, 2, 6);
    return {
      id: `gen-date-month-${monthIndex}-${ordinal}`,
      type: "dates",
      prompt: `Which month is ${ordinal} months after ${MONTHS[monthIndex]}?`,
      explanation: `${ordinal} months on from ${MONTHS[monthIndex]} is ${MONTHS[(monthIndex + ordinal) % 12]}.`,
      difficulty,
      ...options(
        MONTHS[(monthIndex + ordinal) % 12],
        [
          MONTHS[(monthIndex + ordinal + 1) % 12],
          MONTHS[(monthIndex + ordinal + 11) % 12],
          MONTHS[(monthIndex + 12 - ordinal) % 12],
        ],
        rand,
      ),
    };
  }

  const weeks = randInt(rand, 3, 9);
  const extra = randInt(rand, 1, 6);
  const from = randInt(rand, 0, 6);
  const to = (from + extra) % 7;
  return {
    id: `gen-date-weeks-${from}-${weeks}-${extra}`,
    type: "dates",
    prompt: `A project starts on a ${WEEKDAYS[from]} and runs for ${weeks} weeks and ${extra} days. What day does it end on?`,
    explanation: `Whole weeks do not move the day, so only the extra ${extra} days count: ${WEEKDAYS[to]}.`,
    difficulty,
    ...options(
      WEEKDAYS[to],
      [WEEKDAYS[(to + 1) % 7], WEEKDAYS[(to + 6) % 7], WEEKDAYS[from], WEEKDAYS[(to + 2) % 7]],
      rand,
    ),
  };
}

/** Logical deduction: what must follow from the statements. */
function generateDeduction(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  const [a, b, c] = shuffled(NAMES, rand).slice(0, 3);
  const measure = pick(["taller", "older", "faster", "heavier"] as const, rand);

  if (difficulty === 1) {
    return {
      id: `gen-ded-chain-${a}-${b}-${c}`,
      type: "deduction",
      prompt: `${a} is ${measure} than ${b}. ${b} is ${measure} than ${c}. Therefore ${a} is ${measure} than ${c}.`,
      explanation: "The two statements chain, so the conclusion must hold.",
      difficulty,
      options: ["True", "False", "Not certain"],
      answer: 0,
    };
  }

  if (difficulty === 2) {
    return {
      id: `gen-ded-open-${a}-${b}-${c}`,
      type: "deduction",
      prompt: `${a} is ${measure} than ${b}. ${c} is ${measure} than ${b}. Therefore ${a} is ${measure} than ${c}.`,
      explanation: `Both are ${measure} than ${b}, but nothing orders ${a} against ${c}.`,
      difficulty,
      options: ["True", "False", "Not certain"],
      answer: 2,
    };
  }

  return {
    id: `gen-ded-neg-${a}-${b}-${c}`,
    type: "deduction",
    prompt: `No ${a} is a ${b}. Some ${b} are ${c}. Therefore no ${a} is a ${c}.`,
    explanation: `The ${b} that are ${c} are excluded from ${a}, but other ${c} are not, so the conclusion does not follow.`,
    difficulty,
    options: ["True", "False", "Not certain"],
    answer: 2,
  };
}

const SHAPES = ["square", "circle", "triangle", "hexagon", "star"] as const;

/** Spatial and pattern items, kept text-only so they read on any screen. */
function generateSpatial(rand: () => number, difficulty: SprintDifficulty): SprintItem {
  if (difficulty === 1) {
    const turns = randInt(rand, 1, 3);
    const dirs = ["north", "east", "south", "west"] as const;
    const from = randInt(rand, 0, 3);
    const to = (from + turns) % 4;
    return {
      id: `gen-sp-turn-${from}-${turns}`,
      type: "spatial",
      prompt: `You are facing ${dirs[from]} and turn 90 degrees clockwise ${turns} time${turns === 1 ? "" : "s"}. Which way are you facing?`,
      explanation: `${turns} quarter turn${turns === 1 ? "" : "s"} clockwise from ${dirs[from]} is ${dirs[to]}.`,
      difficulty,
      ...options(dirs[to], [dirs[(to + 1) % 4], dirs[(to + 3) % 4], dirs[(to + 2) % 4]], rand),
    };
  }

  if (difficulty === 2) {
    const shapes = shuffled(SHAPES, rand).slice(0, 3);
    const cycle = [shapes[0], shapes[1], shapes[2], shapes[0], shapes[1]];
    return {
      id: `gen-sp-cycle-${shapes.join("-")}`,
      type: "spatial",
      prompt: `What comes next? ${cycle.join(", ")}, ?`,
      explanation: `The three shapes repeat in order, so ${shapes[2]} follows.`,
      difficulty,
      ...options(shapes[2], [shapes[0], shapes[1], "pentagon"], rand),
    };
  }

  const sides = randInt(rand, 2, 9);
  const cubes = sides ** 3;
  const painted = cubes - (sides - 2) ** 3;
  return {
    id: `gen-sp-cube-${sides}`,
    type: "spatial",
    prompt: `A cube ${sides} units on each side is painted on the outside, then cut into unit cubes. How many unit cubes have at least one painted face?`,
    explanation: `All ${cubes} cubes except the ${(sides - 2) ** 3} hidden inside, so ${painted}.`,
    difficulty,
    ...options(
      String(painted),
      [String(cubes), String((sides - 2) ** 3), String(painted - sides), String(sides * sides * 4)],
      rand,
    ),
  };
}

const GENERATORS: Record<string, (rand: () => number, difficulty: SprintDifficulty) => SprintItem> =
  {
    arithmetic: generateArithmetic,
    series: generateSeries,
    comparison: generateComparison,
    dates: generateDates,
    deduction: generateDeduction,
    spatial: generateSpatial,
  };

/* -------------------------------------------------------------------------
 * Assembling a paper.
 * ---------------------------------------------------------------------- */

/**
 * The mix of item types, as a weighted blueprint.
 *
 * Roughly the proportions the format uses: a little under half verbal, a
 * little under half numerical, the rest logic and spatial. Expressed as the
 * share of a paper rather than fixed counts, so the short form keeps the
 * same character as the full one.
 */
const BLUEPRINT: Array<{ type: SprintItemType; share: number }> = [
  { type: "analogy", share: 0.14 },
  { type: "vocabulary", share: 0.14 },
  { type: "disarranged", share: 0.08 },
  { type: "proverb", share: 0.06 },
  { type: "arithmetic", share: 0.2 },
  { type: "series", share: 0.12 },
  { type: "comparison", share: 0.06 },
  { type: "dates", share: 0.06 },
  { type: "deduction", share: 0.08 },
  { type: "spatial", share: 0.06 },
];

const BANK_TYPES = new Set<SprintItemType>(["analogy", "vocabulary", "disarranged", "proverb"]);

/**
 * The difficulty of question `index` of `total`.
 *
 * The real test ramps, and the ramp is part of what it measures: an easy
 * opening lets everyone start moving, and the tail separates the people who
 * are still accurate when the clock is against them.
 */
export function difficultyAt(index: number, total: number): SprintDifficulty {
  const through = index / Math.max(total - 1, 1);
  if (through < 0.34) return 1;
  if (through < 0.7) return 2;
  return 3;
}

function bankItemToItem(item: SprintBankItem, rand: () => number): SprintItem {
  const { options: shown, answer } = options(
    item.options[item.answer],
    item.options.filter((_, i) => i !== item.answer),
    rand,
  );
  return {
    id: item.id,
    type: item.type,
    prompt: item.prompt,
    options: shown,
    answer,
    difficulty: item.difficulty,
    explanation: item.explanation,
  };
}

export interface SprintOptions {
  /** Questions in the paper. Defaults to the full 50. */
  total?: number;
  /**
   * Bank ids this player has already been served.
   *
   * Without it, the draw is random every sitting, so familiar items surface
   * long before the bank is spent: after three papers a player has seen a
   * fifth of the analogies, and their fourth paper repeats one about seven
   * times in ten. That is the birthday problem rather than a bank that is too
   * small, so a bigger bank barely moves it and excluding what they have seen
   * fixes it outright.
   */
  seen?: ReadonlySet<string>;
}

/**
 * Build one paper.
 *
 * Verbal items are drawn from the bank without replacement, so a sitting
 * never repeats a question, and the draw is seeded so a ranked session can be
 * rebuilt on the server to mark it.
 */
export function buildSprint(seed: number, options: SprintOptions = {}): SprintItem[] {
  const { total = SPRINT_QUESTIONS, seen } = options;
  const rand = seededRandom(seed);

  // How many of each type this paper wants.
  const counts = new Map<SprintItemType, number>();
  let assigned = 0;
  for (const { type, share } of BLUEPRINT) {
    const n = Math.floor(share * total);
    counts.set(type, n);
    assigned += n;
  }
  // Hand the rounding remainder to the largest shares first, so a short paper
  // still looks like the format rather than dropping its biggest category.
  const byShare = [...BLUEPRINT].sort((a, b) => b.share - a.share);
  for (let i = 0; assigned < total; i += 1, assigned += 1) {
    const { type } = byShare[i % byShare.length];
    counts.set(type, (counts.get(type) ?? 0) + 1);
  }

  // Slots in difficulty order, then filled type by type.
  const wanted: SprintItemType[] = [];
  for (const [type, n] of counts) for (let i = 0; i < n; i += 1) wanted.push(type);
  const order = shuffled(wanted, rand);

  const usedBankIds = new Set<string>();
  const usedIds = new Set<string>();
  const items: SprintItem[] = [];
  for (let index = 0; index < order.length; index += 1) {
    const type = order[index];
    const difficulty = difficultyAt(index, total);
    if (BANK_TYPES.has(type)) {
      const free = SPRINT_VERBAL_BANK.filter(
        (item) => item.type === type && !usedBankIds.has(item.id),
      );
      // Preferences in order, each falling through only when it is empty: an
      // unseen item at the right difficulty, an unseen item of the type, the
      // right difficulty even if seen, and finally anything of the type. A
      // paper with 49 questions is a broken paper, so the last arm never
      // leaves a hole once the player has worked through the bank.
      const atDifficulty = free.filter((item) => item.difficulty === difficulty);
      const source =
        atDifficulty.filter((item) => !seen?.has(item.id)).length > 0
          ? atDifficulty.filter((item) => !seen?.has(item.id))
          : free.filter((item) => !seen?.has(item.id)).length > 0
            ? free.filter((item) => !seen?.has(item.id))
            : atDifficulty.length > 0
              ? atDifficulty
              : free;
      if (source.length === 0) continue;
      const chosen = source[Math.floor(rand() * source.length)];
      usedBankIds.add(chosen.id);
      items.push(bankItemToItem(chosen, rand));
      usedIds.add(chosen.id);
    } else {
      // Generated ids are derived from the item's own parameters, so two
      // draws can land on the same question. The narrow generators are the
      // ones that collide (there are only so many painted-cube sizes), and a
      // paper that asks the same question twice is worse than one that took a
      // few extra draws to build.
      let item = GENERATORS[type](rand, difficulty);
      for (let attempt = 0; usedIds.has(item.id) && attempt < 25; attempt += 1) {
        item = GENERATORS[type](rand, difficulty);
      }
      items.push(item);
      usedIds.add(item.id);
    }
  }
  return items;
}

/** The score of a finished paper: the number correct, as the format does it. */
export function scoreSprint(items: SprintItem[], answers: ReadonlyArray<number | null>): number {
  let correct = 0;
  for (let i = 0; i < items.length; i += 1) {
    if (answers[i] != null && answers[i] === items[i].answer) correct += 1;
  }
  return correct;
}

/**
 * The single integer the leaderboard stores.
 *
 * The board shows the 0-50 the format is known for, but only 51 values across
 * every player leaves the ranks stacked, and a board where four hundred people
 * are level says nothing to any of them. Packing the seconds saved underneath
 * breaks those ties on speed, which is the other half of what the test
 * measures anyway. Correct answers always outrank speed: one more right
 * answer is worth more than any time saving.
 */
export function packSprintScore(correct: number, secondsUsed: number, limit: number): number {
  const saved = Math.max(0, Math.min(limit, Math.round(limit - secondsUsed)));
  return correct * (limit + 1) + saved;
}

/** The 0-50 to show, back out of a packed score. */
export function unpackSprintScore(
  packed: number,
  limit: number,
): { correct: number; secondsUsed: number } {
  const correct = Math.floor(packed / (limit + 1));
  const saved = packed - correct * (limit + 1);
  return { correct, secondsUsed: limit - saved };
}
