/**
 * Logical Statements: a few statements about a small group, then one more.
 * Given the statements, is it always true, sometimes true or never true?
 *
 * This is the format of the logical reasoning section of the Suited
 * assessment, which PJT Partners sends to investment banking applicants, as
 * Houlihan Lokey and Guggenheim are reported to (and several law firms send to
 * theirs). Candidates on Wall Street Oasis and the prep sites describe it the
 * same way: two or three premises such as "All analysts work late" and "No
 * one who works late takes the train", then a further statement to judge on a
 * three way scale. It is also the shape of the syllogism items in most
 * graduate reasoning batteries, so the practice carries over.
 *
 * What Suited publishes is the list of sections and a total of about fifteen
 * minutes of timed work plus a behavioural questionnaire. It publishes no item
 * counts, no clock per section and no marking, and says the result is one
 * data point read alongside interviews. Sixteen items in ten minutes, one
 * point each and nothing deducted, is therefore our choice, and the page says
 * so.
 *
 * The answer to every item is computed, never written by hand. An item is
 * built from a small world model: three or four categories (analysts, people
 * who work late, people who own a car...) and premises of the classical
 * forms "All A are B", "No A are B", "Some A are B", "Some A are not B",
 * plus on the harder items a named individual ("Priya is an analyst"). The
 * evaluator then walks every arrangement of the world that satisfies the
 * premises and checks the question in each: true in all of them is
 * "always", true in some is "sometimes", true in none is "never". Items whose
 * premises fit no arrangement, whose question merely repeats or flatly
 * negates a premise, or whose answer depends on a logicians' convention that
 * candidates do not share (see `settledVerdict`) are thrown away.
 *
 * Pure, and rand is injectable, so the server and the page generate the same
 * session from the same seed and the tests can reproduce any item.
 * See docs/logical-statements.md for where the format came from and which
 * parts are reported rather than published.
 */

/** Seconds per run. Suited publishes no clock for the section; ten minutes is ours. */
export const LOGIC_DURATION = 600;

/** Items per run, easiest first. */
export const LOGIC_ITEM_COUNT = 16;

/** One point per correct answer, nothing deducted, so a perfect run is the item count. */
export const LOGIC_MAX_SCORE = LOGIC_ITEM_COUNT;

/** The three verdicts, in the order the buttons show them. */
export type LogicVerdict = "always" | "sometimes" | "never";

export const LOGIC_VERDICTS: readonly LogicVerdict[] = ["always", "sometimes", "never"];

/** The label the client submits for each verdict. */
export const LOGIC_LABELS: Readonly<Record<LogicVerdict, string>> = {
  always: "Always true",
  sometimes: "Sometimes true",
  never: "Never true",
};

/** The three option labels in the fixed order every item shows them. */
export const LOGIC_OPTIONS: readonly string[] = LOGIC_VERDICTS.map((v) => LOGIC_LABELS[v]);

export function verdictForLabel(label: string): LogicVerdict | null {
  return LOGIC_VERDICTS.find((v) => LOGIC_LABELS[v] === label) ?? null;
}

/* -------------------------------------------------------------------------
 * The world: categories, statements and how they read.
 * ---------------------------------------------------------------------- */

/**
 * How one category reads in each position a statement can put it.
 *
 * English refuses to be regular here: "All analysts work late" takes a plural
 * verb, "Everyone who works late is an analyst" a singular one, so each
 * subject phrase says which it needs and each predicate comes in both.
 */
export interface LogicCategory {
  /** "All analysts", "Everyone who works late", "All the red files". */
  all: string;
  allPlural: boolean;
  /** "No analysts", "No one who works late", "No red files". */
  no: string;
  noPlural: boolean;
  /** "Some analysts", "Some people who work late". Always plural. */
  some: string;
  /** "is an analyst" / "are analysts", "works late" / "work late". */
  pred: { one: string; many: string };
  /** "is not an analyst" / "are not analysts", "does not work late" / "do not work late". */
  neg: { one: string; many: string };
}

export interface LogicTheme {
  key: string;
  /** Whether a named individual can appear: people can be named, files cannot. */
  named: boolean;
  /** "someone who", "one that": how an unnamed member of the world is introduced. */
  oneWho: string;
  /** "the only people are", "the only files are". */
  theOnly: string;
  categories: LogicCategory[];
}

function person(noun: string, plural: string): LogicCategory {
  return {
    all: `All ${plural}`,
    allPlural: true,
    no: `No ${plural}`,
    noPlural: true,
    some: `Some ${plural}`,
    pred: { one: `is ${noun}`, many: `are ${plural}` },
    neg: { one: `is not ${noun}`, many: `are not ${plural}` },
  };
}

/** A category defined by something its members do: "works late", "keeps bees". */
function doer(one: string, many: string, negOne: string, negMany: string): LogicCategory {
  return {
    all: `Everyone who ${one}`,
    allPlural: false,
    no: `No one who ${one}`,
    noPlural: false,
    some: `Some people who ${many}`,
    pred: { one, many },
    neg: { one: negOne, many: negMany },
  };
}

/**
 * A category of objects: the noun phrase it makes as a subject ("red files",
 * "files marked urgent") and the predicate it makes after "is" ("red",
 * "marked urgent"). The two are given separately because English puts a
 * single adjective before the noun and a longer one after it.
 */
function thing(subject: string, predicate: string): LogicCategory {
  return {
    all: `All the ${subject}`,
    allPlural: true,
    no: `No ${subject}`,
    noPlural: true,
    some: `Some ${subject}`,
    pred: { one: `is ${predicate}`, many: `are ${predicate}` },
    neg: { one: `is not ${predicate}`, many: `are not ${predicate}` },
  };
}

/**
 * The vocabulary. Nothing in any theme entails anything else in the world
 * outside the item (an analyst can take the train or not), because the tip
 * on the page is not to bring outside knowledge in, and a premise set that
 * contradicted what a candidate knows about banks would invite exactly that.
 */
export const LOGIC_THEMES: readonly LogicTheme[] = [
  {
    key: "firm",
    named: true,
    oneWho: "someone who",
    theOnly: "the only people are",
    categories: [
      person("an analyst", "analysts"),
      doer("works late", "work late", "does not work late", "do not work late"),
      doer("owns a car", "own a car", "does not own a car", "do not own a car"),
      doer("takes the train", "take the train", "does not take the train", "do not take the train"),
      doer(
        "sits on the fourth floor",
        "sit on the fourth floor",
        "does not sit on the fourth floor",
        "do not sit on the fourth floor",
      ),
      doer("speaks French", "speak French", "does not speak French", "do not speak French"),
      doer("cycles to work", "cycle to work", "does not cycle to work", "do not cycle to work"),
      doer("drinks coffee", "drink coffee", "does not drink coffee", "do not drink coffee"),
    ],
  },
  {
    key: "village",
    named: true,
    oneWho: "someone who",
    theOnly: "the only people are",
    categories: [
      person("a doctor", "doctors"),
      doer("keeps bees", "keep bees", "does not keep bees", "do not keep bees"),
      doer("plays chess", "play chess", "does not play chess", "do not play chess"),
      doer("owns a boat", "own a boat", "does not own a boat", "do not own a boat"),
      doer(
        "lives by the river",
        "live by the river",
        "does not live by the river",
        "do not live by the river",
      ),
      doer("grows tomatoes", "grow tomatoes", "does not grow tomatoes", "do not grow tomatoes"),
      doer(
        "sings in the choir",
        "sing in the choir",
        "does not sing in the choir",
        "do not sing in the choir",
      ),
      doer("has a dog", "have a dog", "does not have a dog", "do not have a dog"),
    ],
  },
  {
    key: "archive",
    named: false,
    oneWho: "one that",
    theOnly: "the only files are",
    categories: [
      thing("red files", "red"),
      thing("signed files", "signed"),
      thing("files marked urgent", "marked urgent"),
      thing("files older than a year", "older than a year"),
      thing("files from the Paris office", "from the Paris office"),
      thing("files in the top drawer", "in the top drawer"),
    ],
  },
];

/** Names for the individual on the harder items. Short, unambiguous, mixed. */
export const LOGIC_NAMES: readonly string[] = [
  "Priya",
  "Tom",
  "Amara",
  "Jonas",
  "Mei",
  "Sofia",
  "Daniel",
  "Farah",
  "Luca",
  "Hannah",
];

export type Quantifier = "all" | "no" | "some" | "someNot";

/** "All a are b", "No a are b", "Some a are b", "Some a are not b", over category indices. */
export interface QuantifiedStatement {
  kind: "quantified";
  q: Quantifier;
  a: number;
  b: number;
}

/** "Priya is c" or "Priya is not c". */
export interface NamedStatement {
  kind: "named";
  c: number;
  positive: boolean;
}

export type LogicStatement = QuantifiedStatement | NamedStatement;

/** Everything an item was built from: what the tests recompute the answer over. */
export interface LogicWorld {
  /** The categories in play, in the order statements index them. */
  categories: LogicCategory[];
  /** The named individual, when one appears in the premises. */
  name: string | null;
  oneWho: string;
  theOnly: string;
  premises: LogicStatement[];
  question: LogicStatement;
}

/** One issued problem. The client submits the chosen label as the answer. */
export interface LogicItem {
  premises: string[];
  question: string;
  /** The three labels, always in the same order. */
  options: string[];
  /** One of the labels in `options`. */
  answer: string;
  /** 1-based difficulty tier. */
  tier: number;
  /** Why, shown in the review after the run. */
  explanation: string;
}

export interface LogicSpec {
  item: LogicItem;
  world: LogicWorld;
}

/** "All analysts work late." */
export function renderStatement(world: LogicWorld, statement: LogicStatement): string {
  if (statement.kind === "named") {
    const c = world.categories[statement.c];
    return `${world.name ?? "Someone"} ${statement.positive ? c.pred.one : c.neg.one}.`;
  }
  const a = world.categories[statement.a];
  const b = world.categories[statement.b];
  switch (statement.q) {
    case "all":
      return `${a.all} ${a.allPlural ? b.pred.many : b.pred.one}.`;
    case "no":
      return `${a.no} ${a.noPlural ? b.pred.many : b.pred.one}.`;
    case "some":
      return `${a.some} ${b.pred.many}.`;
    case "someNot":
      return `${a.some} ${b.neg.many}.`;
  }
}

/* -------------------------------------------------------------------------
 * Evaluating: every arrangement of the world that fits the premises.
 * ---------------------------------------------------------------------- */

/**
 * The evaluator's picture of the world is a set of people, each belonging to
 * some subset of the categories. Two people in exactly the same categories
 * are interchangeable as far as any statement here can tell, so an
 * arrangement is fully described by which kinds of person exist, where a
 * kind is a subset of the categories. With k categories there are 2^k kinds,
 * and an arrangement is a non-empty set of them: a bitmask with one bit per
 * kind, which for k up to four fits in sixteen bits. Walking every bitmask
 * is walking every arrangement, with as many hypothetical people as the item
 * could ever need.
 *
 * A named individual is one of the people in the arrangement, so a model is
 * the set of kinds plus which kind the named person is.
 */
export const LOGIC_MAX_CATEGORIES = 4;

interface Compiled {
  /** Number of kinds: 2^k. */
  kinds: number;
  /** Bitmask over kinds: the kinds that belong to category c. */
  category: number[];
  /** Kinds no universal premise allows to exist. */
  forbidden: number;
  /** For each "some" premise, the kinds that would witness it. */
  witnesses: number[];
  /** Kinds the named individual may be, given the named premises. */
  namedKinds: number;
  /** Whether any statement, premise or question, mentions the named individual. */
  hasNamed: boolean;
}

/** The kinds a statement forbids (universal forms) or is witnessed by (existential forms). */
function kindsOf(compiled: Compiled, statement: QuantifiedStatement): number {
  const a = compiled.category[statement.a];
  const b = compiled.category[statement.b];
  const all = (1 << compiled.kinds) - 1;
  switch (statement.q) {
    case "all":
      return a & ~b & all;
    case "no":
      return a & b;
    case "some":
      return a & b;
    case "someNot":
      return a & ~b & all;
  }
}

function compile(
  categoryCount: number,
  premises: readonly LogicStatement[],
  question: LogicStatement,
): Compiled {
  const kinds = 1 << categoryCount;
  const all = (1 << kinds) - 1;
  const category: number[] = [];
  for (let c = 0; c < categoryCount; c += 1) {
    let mask = 0;
    for (let kind = 0; kind < kinds; kind += 1) {
      if (kind & (1 << c)) mask |= 1 << kind;
    }
    category.push(mask);
  }
  const compiled: Compiled = {
    kinds,
    category,
    forbidden: 0,
    witnesses: [],
    namedKinds: all,
    hasNamed: question.kind === "named",
  };
  for (const premise of premises) {
    if (premise.kind === "named") {
      compiled.hasNamed = true;
      const mask = category[premise.c];
      compiled.namedKinds &= premise.positive ? mask : ~mask & all;
      continue;
    }
    const mask = kindsOf(compiled, premise);
    if (premise.q === "all" || premise.q === "no") compiled.forbidden |= mask;
    else compiled.witnesses.push(mask);
  }
  return compiled;
}

/** Whether the question holds in one model. */
function holds(
  compiled: Compiled,
  question: LogicStatement,
  model: number,
  named: number,
): boolean {
  if (question.kind === "named") {
    const inCategory = (compiled.category[question.c] & (1 << named)) !== 0;
    return inCategory === question.positive;
  }
  const mask = kindsOf(compiled, question);
  if (question.q === "all" || question.q === "no") return (model & mask) === 0;
  return (model & mask) !== 0;
}

/**
 * Calls `visit` for every model consistent with the premises, and stops early
 * when it returns false.
 *
 * Kinds a universal premise forbids are dropped before the walk rather than
 * inside it, since no model containing one can be consistent; that turns a
 * walk over 2^16 arrangements into one over 2^12 or fewer for most items.
 *
 * `requireImport` is the convention question. "All analysts work late" is
 * read by most people as also promising that there are analysts, which
 * formal logic does not: with no analysts at all the sentence is vacuously
 * true. Under the convention every category has at least one member in every
 * model; without it a category may be empty. `settledVerdict` runs both and
 * serves only items on which they agree.
 */
function forEachModel(
  compiled: Compiled,
  requireImport: boolean,
  visit: (model: number, named: number) => boolean,
): void {
  const allowed = ((1 << compiled.kinds) - 1) & ~compiled.forbidden;
  // Walk every submask of the allowed kinds, largest first, ending at zero.
  for (let model = allowed; ; model = (model - 1) & allowed) {
    if (model !== 0) {
      let ok = true;
      if (requireImport) {
        for (const mask of compiled.category) {
          if ((model & mask) === 0) {
            ok = false;
            break;
          }
        }
      }
      if (ok) {
        for (const mask of compiled.witnesses) {
          if ((model & mask) === 0) {
            ok = false;
            break;
          }
        }
      }
      if (ok) {
        if (!compiled.hasNamed) {
          if (!visit(model, -1)) return;
        } else {
          const candidates = model & compiled.namedKinds;
          for (let kind = 0; kind < compiled.kinds; kind += 1) {
            if (candidates & (1 << kind)) {
              if (!visit(model, kind)) return;
            }
          }
        }
      }
    }
    if (model === 0) return;
  }
}

export interface LogicJudgement {
  /** Null when the premises fit no arrangement at all. */
  verdict: LogicVerdict | null;
}

/**
 * Always, sometimes or never, by walking every consistent model and checking
 * the question in each. Stops as soon as it has seen the question both hold
 * and fail, since that is "sometimes" whatever the rest say.
 */
export function judgeLogic(
  categoryCount: number,
  premises: readonly LogicStatement[],
  question: LogicStatement,
  requireImport: boolean,
): LogicJudgement {
  if (categoryCount < 1 || categoryCount > LOGIC_MAX_CATEGORIES) return { verdict: null };
  const compiled = compile(categoryCount, premises, question);
  let seenTrue = false;
  let seenFalse = false;
  forEachModel(compiled, requireImport, (model, named) => {
    if (holds(compiled, question, model, named)) seenTrue = true;
    else seenFalse = true;
    return !(seenTrue && seenFalse);
  });
  if (seenTrue && seenFalse) return { verdict: "sometimes" };
  if (seenTrue) return { verdict: "always" };
  if (seenFalse) return { verdict: "never" };
  return { verdict: null };
}

/**
 * The verdict an item can be served with, or null when it has none.
 *
 * This is the ambiguity check. An item is only safe when the two readings of
 * "all" (with and without the promise that the category is inhabited) give
 * the same answer, and when the premises are consistent under both. "All A
 * are B, all B are C, so some A are C" is the classic casualty: always under
 * one reading, sometimes under the other, and no candidate should be marked
 * wrong for holding the reading their logic teacher taught them.
 */
export function settledVerdict(
  categoryCount: number,
  premises: readonly LogicStatement[],
  question: LogicStatement,
): LogicVerdict | null {
  const strict = judgeLogic(categoryCount, premises, question, true).verdict;
  if (!strict) return null;
  const loose = judgeLogic(categoryCount, premises, question, false).verdict;
  return loose === strict ? strict : null;
}

/* -------------------------------------------------------------------------
 * Explaining.
 * ---------------------------------------------------------------------- */

function popcount(mask: number): number {
  let n = 0;
  for (let m = mask; m !== 0; m &= m - 1) n += 1;
  return n;
}

function joinWithAnd(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** "is an analyst, works late and does not own a car": one kind of person, every category. */
function describeKind(world: LogicWorld, kind: number): string {
  return joinWithAnd(
    world.categories.map((c, index) => (kind & (1 << index) ? c.pred.one : c.neg.one)),
  );
}

/**
 * One arrangement in words: "Priya, who is an analyst and works late; and
 * someone who is not an analyst and does not work late". Semicolons, because
 * every person's description already carries commas.
 */
function describeModel(world: LogicWorld, model: number, named: number): string {
  const parts: string[] = [];
  if (named >= 0) parts.push(`${world.name ?? "someone"}, who ${describeKind(world, named)}`);
  const kinds = 1 << world.categories.length;
  for (let kind = 0; kind < kinds; kind += 1) {
    if (kind === named || !(model & (1 << kind))) continue;
    parts.push(`${world.oneWho} ${describeKind(world, kind)}`);
  }
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join("; ")}; and ${parts[parts.length - 1]}`;
}

/** The premise sentences as a quoted list, without their full stops. */
function quoteList(sentences: readonly string[]): string {
  return joinWithAnd(sentences.map((s) => `"${s.replace(/\.$/, "")}"`));
}

/**
 * A subset of the premises that still forces the verdict, found by dropping
 * each premise in turn and keeping it only when the verdict changes without
 * it. Minimal rather than minimum, which is enough: it names the chain for an
 * "always" and the clash for a "never", and leaves out the premise that was
 * only there to make the item look harder.
 *
 * "Still forces" is judged with `settledVerdict`, under both readings of
 * "all", so the list never leans on the convention the item was checked not
 * to depend on. "Everyone who keeps bees sings in the choir" forces "some
 * choir singers keep bees" only if someone keeps bees, and the premise that
 * says someone does has to stay in the explanation.
 */
function forcingPremises(world: LogicWorld, verdict: LogicVerdict): LogicStatement[] {
  const kept = [...world.premises];
  for (let index = kept.length - 1; index >= 0; index -= 1) {
    const without = kept.filter((_, i) => i !== index);
    if (settledVerdict(world.categories.length, without, world.question) === verdict) {
      kept.splice(index, 1);
    }
  }
  return kept;
}

/**
 * One or two sentences on why the verdict is what it is: the premises that
 * force an "always" or rule out a "never", and for a "sometimes" the
 * smallest arrangement in which the question holds and the smallest in which
 * it fails, both in words.
 */
export function explainLogic(world: LogicWorld, verdict: LogicVerdict): string {
  const k = world.categories.length;
  if (verdict !== "sometimes") {
    const forcing = forcingPremises(world, verdict);
    const list = quoteList(forcing.map((p) => renderStatement(world, p)));
    const those = forcing.length > 1 ? "those" : "that";
    return verdict === "always"
      ? `Follows from ${list}. Any arrangement that fits ${those} makes it true.`
      : `Cannot be squared with ${list}. Any arrangement that fits ${those} makes it false.`;
  }
  const compiled = compile(k, world.premises, world.question);
  const best: Record<"true" | "false", { model: number; named: number; size: number } | null> = {
    true: null,
    false: null,
  };
  forEachModel(compiled, true, (model, named) => {
    const polarity = holds(compiled, world.question, model, named) ? "true" : "false";
    const size = popcount(model);
    const current = best[polarity];
    if (!current || size < current.size) best[polarity] = { model, named, size };
    return true;
  });
  const yes = best.true;
  const no = best.false;
  if (!yes || !no) return "The statements leave it open.";
  return `True if ${world.theOnly} ${describeModel(world, yes.model, yes.named)}. False if ${
    world.theOnly
  } ${describeModel(world, no.model, no.named)}.`;
}

/* -------------------------------------------------------------------------
 * Generating.
 * ---------------------------------------------------------------------- */

export interface LogicTier {
  /** Categories in play; a two element range is drawn from inclusively. */
  categories: [number, number];
  /** Premises, counting the named one when there is one. */
  premises: number;
  /** Chance of a named individual premise. */
  namedChance: number;
  /** Whether the question has to be a negative form. */
  negativeQuestion: boolean;
}

/**
 * The difficulty ramp: two premises over three categories, then three
 * premises and possibly a named individual, then four premises with a named
 * individual and a question in one of the negative forms. Candidate reports
 * describe the real section as two or three premises throughout; the fourth
 * is here because ten minutes is long enough to end somewhere harder than
 * the test starts.
 */
export const LOGIC_TIERS: readonly LogicTier[] = [
  { categories: [3, 3], premises: 2, namedChance: 0, negativeQuestion: false },
  { categories: [3, 4], premises: 3, namedChance: 0.4, negativeQuestion: false },
  { categories: [4, 4], premises: 4, namedChance: 1, negativeQuestion: true },
];

/** Which tier each item in a run is drawn from: five, six, five. */
export const LOGIC_PLAN: readonly number[] = [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3];

const QUANTIFIERS: readonly Quantifier[] = ["all", "no", "some", "someNot"];

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[randInt(rand, items.length)];
}

function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A key under which two statements that say the same thing collide. "No A
 * are B" and "No B are A" are the same claim, as are the two orders of "Some
 * A are B"; "All" and "Some ... not" are not symmetric.
 */
export function statementKey(statement: LogicStatement): string {
  if (statement.kind === "named") return `named:${statement.c}:${statement.positive}`;
  const symmetric = statement.q === "no" || statement.q === "some";
  const [a, b] = symmetric
    ? [Math.min(statement.a, statement.b), Math.max(statement.a, statement.b)]
    : [statement.a, statement.b];
  return `${statement.q}:${a}:${b}`;
}

/** The statement that flatly denies this one: "All A are B" against "Some A are not B". */
export function negate(statement: LogicStatement): LogicStatement {
  if (statement.kind === "named") return { ...statement, positive: !statement.positive };
  const flipped: Record<Quantifier, Quantifier> = {
    all: "someNot",
    someNot: "all",
    no: "some",
    some: "no",
  };
  return { ...statement, q: flipped[statement.q] };
}

/** The unordered pair of categories a quantified statement is about. */
function pairKey(statement: QuantifiedStatement): string {
  return `${Math.min(statement.a, statement.b)}:${Math.max(statement.a, statement.b)}`;
}

/** How many random draws to make for one item before giving up on the tier. */
const MAX_DRAWS = 300;

/**
 * Draws one candidate world at a tier, or null when the draw fell foul of a
 * shape rule. Shape rules, before any logic is run:
 *
 * - at most one quantified premise per pair of categories, so the premises
 *   never repeat, contradict or restate one another;
 * - every category appears in some premise, so with two premises over three
 *   categories the premises share a middle term, which is the syllogism;
 * - the question's categories appear in the premises, or it is trivially
 *   "sometimes";
 * - the question neither repeats a premise nor flatly denies one.
 */
function drawWorld(spec: LogicTier, rand: () => number): LogicWorld | null {
  const wantNamed = rand() < spec.namedChance;
  const themes = LOGIC_THEMES.filter((theme) => !wantNamed || theme.named);
  const theme = pick(themes, rand);
  const named = wantNamed && theme.named;
  const k = spec.categories[0] + randInt(rand, spec.categories[1] - spec.categories[0] + 1);
  const categories = shuffle(theme.categories, rand).slice(0, k);

  const premises: LogicStatement[] = [];
  const keys = new Set<string>();
  const pairs = new Set<string>();
  const used = new Set<number>();
  const quantified = spec.premises - (named ? 1 : 0);
  for (let n = 0; n < quantified; n += 1) {
    const a = randInt(rand, k);
    let b = randInt(rand, k - 1);
    if (b >= a) b += 1;
    const statement: QuantifiedStatement = { kind: "quantified", q: pick(QUANTIFIERS, rand), a, b };
    if (pairs.has(pairKey(statement))) return null;
    pairs.add(pairKey(statement));
    keys.add(statementKey(statement));
    used.add(a);
    used.add(b);
    premises.push(statement);
  }
  if (named) {
    const statement: NamedStatement = {
      kind: "named",
      c: randInt(rand, k),
      positive: rand() < 0.75,
    };
    keys.add(statementKey(statement));
    used.add(statement.c);
    premises.push(statement);
  }
  if (used.size < k) return null;

  let question: LogicStatement;
  const askNamed = named && rand() < (spec.negativeQuestion ? 0.6 : 0.35);
  if (askNamed) {
    question = {
      kind: "named",
      c: randInt(rand, k),
      positive: spec.negativeQuestion ? false : rand() < 0.5,
    };
  } else {
    const forms: readonly Quantifier[] = spec.negativeQuestion ? ["no", "someNot"] : QUANTIFIERS;
    const a = randInt(rand, k);
    let b = randInt(rand, k - 1);
    if (b >= a) b += 1;
    question = { kind: "quantified", q: pick(forms, rand), a, b };
  }
  if (keys.has(statementKey(question)) || keys.has(statementKey(negate(question)))) return null;

  // The named premise goes wherever it fell, so the individual is not always
  // introduced last; the quantified premises keep their draw order.
  return {
    categories,
    name: named ? pick(LOGIC_NAMES, rand) : null,
    oneWho: theme.oneWho,
    theOnly: theme.theOnly,
    premises: named ? shuffle(premises, rand) : premises,
    question,
  };
}

function buildItem(world: LogicWorld, verdict: LogicVerdict, tier: number): LogicItem {
  return {
    premises: world.premises.map((p) => renderStatement(world, p)),
    question: renderStatement(world, world.question),
    options: [...LOGIC_OPTIONS],
    answer: LOGIC_LABELS[verdict],
    tier,
    explanation: explainLogic(world, verdict),
  };
}

/**
 * One item at a tier, or null when no draw inside the budget passed the
 * checks. With a `target` verdict it keeps drawing for an item with that
 * answer and falls back to the first valid item it saw, so a run always has
 * all three answers in it and never has a hole.
 */
export function generateLogicItem(
  tier: number,
  rand: () => number,
  target: LogicVerdict | null = null,
): LogicSpec | null {
  const spec = LOGIC_TIERS[Math.min(Math.max(tier, 1), LOGIC_TIERS.length) - 1];
  let fallback: LogicSpec | null = null;
  for (let draw = 0; draw < MAX_DRAWS; draw += 1) {
    const world = drawWorld(spec, rand);
    if (!world) continue;
    const verdict = settledVerdict(world.categories.length, world.premises, world.question);
    if (!verdict) continue;
    if (target && verdict !== target) {
      if (!fallback) fallback = { item: buildItem(world, verdict, tier), world };
      continue;
    }
    return { item: buildItem(world, verdict, tier), world };
  }
  return fallback;
}

/**
 * The answer each slot in a run aims for: within each tier the three verdicts
 * are dealt out in turn from a random start and then shuffled, so every tier
 * has all three and the order gives nothing away.
 */
function sessionTargets(rand: () => number): LogicVerdict[] {
  const out: LogicVerdict[] = [];
  let index = 0;
  while (index < LOGIC_PLAN.length) {
    const tier = LOGIC_PLAN[index];
    let end = index;
    while (end < LOGIC_PLAN.length && LOGIC_PLAN[end] === tier) end += 1;
    const offset = randInt(rand, LOGIC_VERDICTS.length);
    const targets: LogicVerdict[] = [];
    for (let slot = index; slot < end; slot += 1) {
      targets.push(LOGIC_VERDICTS[(slot - index + offset) % LOGIC_VERDICTS.length]);
    }
    out.push(...shuffle(targets, rand));
    index = end;
  }
  return out;
}

/**
 * A whole run with its worlds, easiest first. A tier that cannot be drawn
 * inside its budget falls back to the tier below it rather than serving a
 * short run; the tests are what keep that fallback from being used.
 */
export function generateLogicSpecs(
  rand: () => number = Math.random,
  focus: LogicVerdict | null = null,
): LogicSpec[] {
  const targets = sessionTargets(rand);
  if (focus && LOGIC_VERDICTS.includes(focus)) {
    // Focused practice: every other item aims for the verdict the player is
    // weak on. A tier that cannot reach that verdict falls back to whatever
    // it can build, so the run is never short.
    for (let index = 0; index < targets.length; index += 2) targets[index] = focus;
  }
  const out: LogicSpec[] = [];
  LOGIC_PLAN.forEach((tier, index) => {
    let spec: LogicSpec | null = null;
    for (let fallback = tier; fallback >= 1 && !spec; fallback -= 1) {
      spec = generateLogicItem(fallback, rand, targets[index]);
    }
    if (spec) out.push(spec);
  });
  return out;
}

/** A whole run's worth of items: what the server stores and the page shows. */
export function generateLogicSession(
  rand: () => number = Math.random,
  focus: LogicVerdict | null = null,
): LogicItem[] {
  return generateLogicSpecs(rand, focus).map((spec) => spec.item);
}

/**
 * Whether a stored problem is an item this drill can score. Sessions are
 * written by the server, so this is a shape check rather than a proof, but a
 * verifier that read a malformed row would score garbage rather than zero.
 */
export function isLogicItem(value: unknown): value is LogicItem {
  const item = value as LogicItem | null;
  if (!item || typeof item !== "object") return false;
  if (!Array.isArray(item.premises) || !item.premises.every((p) => typeof p === "string")) {
    return false;
  }
  if (typeof item.question !== "string") return false;
  if (!Array.isArray(item.options) || !item.options.every((o) => typeof o === "string")) {
    return false;
  }
  return typeof item.answer === "string" && item.options.includes(item.answer);
}
