/**
 * Figure Series: four figures in a row, which one comes fifth.
 *
 * This is the shape of SHL's Verify inductive reasoning test ("which figure
 * comes next in the sequence", five options), which Barclays sends as part of
 * Verify Interactive G+ and Deutsche Bank and Jefferies send in SHL's older
 * form. It is also the shape of the Korn Ferry Talent Q Elements logical test
 * reported at Citi and Macquarie, and of the problem solving sections in
 * Plum's Discovery Survey, Citi's skills discovery survey ("select the missing piece in
 * the sequence"). The dressings differ, dominoes here and grids there, but
 * the task is the same everywhere: read a few rules off a strip of figures
 * and apply them one step further.
 *
 * A figure on the first three tiers is a panel described by five independent
 * attributes, each following its own rule from a small family: the shape
 * drawn, how many of it, whether it is solid or hollow, its colour, and a
 * small dot that sits in one corner of the panel and walks round it. Tier 1
 * moves one attribute, tier 2 two, and tier 3 three or more with the dot
 * always among them.
 *
 * That ramp stops well short of the real tests. A candidate's account of
 * SHL's inductive test at Deutsche Bank describes figures holding up to nine
 * different shapes, with colours changing, shapes appearing and the number of
 * shapes shifting from one figure to the next, and nothing as easy to spot as
 * a rotation. Tiers 4 and 5 are that: a three by three grid where every cell
 * is its own shape running its own rule (see "Grid figures" below).
 *
 * The thing that makes an item fair is not the rule, it is that the four
 * figures shown pin the rule down. "Circle, triangle, square, circle" is only
 * a question if nothing else in the family also fits those four and predicts
 * a different fifth. So every attribute family is enumerated in full below,
 * every rule consistent with the four shown panels is collected, and the
 * item is thrown away unless all of them agree on the fifth value. The answer
 * is read off that agreement rather than off the rule the generator picked,
 * and because every attribute of the answer is determined, any option that
 * differs from it in any attribute is wrong, which is what makes the
 * distractors safe to build by perturbation.
 *
 * Pure, with an injectable rand, so the server and the tests generate the
 * same session from the same seed. See docs/figure-series.md for what is
 * published about the formats and which figures are reported.
 */

import {
  TILE_COLOURS,
  TILE_SHAPES,
  type TileColour,
  type TileFill,
  type TileShape,
} from "./inductive-reasoning";
import { shapePoints, TILE_LAYOUTS, type TileSlot } from "./inductive-tiles";

/**
 * Seconds per run: 18 minutes, which is the ceiling SHL publishes for Verify
 * Interactive's inductive test (up to 15 items in 18 minutes, adaptive). The
 * classic Verify inductive is 24 in 25, Talent Q Elements logical is 12 items
 * at about 75 seconds each, and Plum's is untimed with speed recorded. Ours
 * is the Interactive figure because Barclays is the firm most spring week
 * applicants meet this format at.
 */
export const FIGURE_SERIES_DURATION = 1080;

/** Items per run, easiest first. Fixed rather than adaptive: see the docs. */
export const FIGURE_SERIES_ITEM_COUNT = 15;

/** One point per item, nothing deducted, so a perfect run is the item count. */
export const FIGURE_SERIES_MAX_SCORE = FIGURE_SERIES_ITEM_COUNT;

/** Figures shown before the gap. */
export const FIGURE_SERIES_SHOWN = 4;

/** Panels in the whole series, the answer included. */
const SERIES_LENGTH = FIGURE_SERIES_SHOWN + 1;

/** Options per item: the answer and four distractors. */
export const FIGURE_SERIES_OPTION_COUNT = 5;

/**
 * Option ids, assigned after the shuffle. Answers are submitted and checked
 * as these rather than as positions, so a client that lays the options out
 * differently is still scored correctly.
 */
export const OPTION_IDS = ["a", "b", "c", "d", "e"] as const;
export type OptionId = (typeof OPTION_IDS)[number];

/**
 * Shapes per panel run from one to five rather than the tile drill's four.
 * A "count goes up by one" rule over five panels needs five values, and a
 * count that wrapped from four back to one would be a rule nobody could be
 * expected to read. The five shape layout lives in FIGURE_LAYOUTS below.
 */
export const MIN_COUNT = 1;
export const MAX_COUNT = 5;

/** Corners the dot can sit in, numbered clockwise from the top left. */
export type Corner = 0 | 1 | 2 | 3;
export const CORNERS: readonly Corner[] = [0, 1, 2, 3];
export const CORNER_NAMES: Record<Corner, string> = {
  0: "top left",
  1: "top right",
  2: "bottom right",
  3: "bottom left",
};

export interface Panel {
  shape: TileShape;
  count: number;
  fill: TileFill;
  colour: TileColour;
  /** Which corner the dot is in, or null when the panel has no dot. */
  marker: Corner | null;
}

export type PanelKey = keyof Panel;

/** The attributes, in the order the review and the descriptions use. */
export const PANEL_KEYS: readonly PanelKey[] = ["shape", "count", "fill", "colour", "marker"];

/** Shapes a grid cell can hold. Its own set: see "Grid figures" below. */
export const GRID_SHAPES = ["circle", "triangle", "square", "diamond", "star", "cross"] as const;
export type GridShape = (typeof GRID_SHAPES)[number];

/** One shape in a grid figure. Always drawn solid. */
export interface GridCell {
  shape: GridShape;
  colour: TileColour;
}

/** Cells in a grid figure: three rows of three, read left to right, top down. */
export const GRID_CELL_COUNT = 9;

/** A tier 4 or 5 figure: nine cells, each holding one shape or nothing. */
export interface GridPanel {
  cells: (GridCell | null)[];
}

/** Either kind of figure. An item is all one kind, strip and options alike. */
export type Figure = Panel | GridPanel;

export function isGridPanel(figure: unknown): figure is GridPanel {
  return (
    typeof figure === "object" && figure !== null && Array.isArray((figure as GridPanel).cells)
  );
}

export interface FigureOption {
  id: OptionId;
  panel: Figure;
}

export interface FigureSeriesProblem {
  /** The four figures shown, in order. */
  panels: Figure[];
  /** Five candidates for the fifth, shuffled. Exactly one is right. */
  options: FigureOption[];
  /** The id of the right option. What the client submits, and what is checked. */
  answer: OptionId;
  /** 1-based difficulty tier. */
  tier: number;
  /** The rules in words, for the review shown after the clock stops. */
  ruleText: string;
  /**
   * The attributes that change across the series, for the weak-spot readout.
   * Optional because sessions issued before it existed do not carry it, and
   * because grid items have cells rather than attributes: the readout places
   * those by their figures being grids.
   */
  moving?: PanelKey[];
}

/* -------------------------------------------------------------------------
 * Rule families.
 *
 * A rule is a function from a panel's position in the series to the value of
 * one attribute, plus the words for it. A family is the finite list of every
 * rule an attribute is allowed to follow. The families are what a solver is
 * implicitly told to search, so they have to be small enough to search in a
 * minute and free of pairs that agree on four panels and disagree on the
 * fifth; the check in `predictedValues` is what proves the second property
 * for every item served, and the tests prove it over many seeds.
 * ---------------------------------------------------------------------- */

export interface AttributeRule<V> {
  /** Stable identity, for tests and for telling two rules apart. */
  key: string;
  /** The rule in words, as one clause: "Shape repeats circle, triangle, square". */
  text: string;
  /** Whether the value differs somewhere along the series. */
  changes: boolean;
  /** The attribute's value at position `i` in the series, from 0. */
  value: (i: number) => V;
}

const COUNT_WORDS = ["zero", "one", "two", "three", "four", "five"] as const;

function joinList(items: readonly string[]): string {
  return items.join(", ");
}

/**
 * Cyclic families for shape and colour: the value repeats with a period of
 * one, two or three over distinct values.
 *
 * A period of four is deliberately not in the family: four panels show one
 * cycle and say nothing about whether the fifth starts it again or continues
 * to something new. And "walk a fixed list with a step of two" is not a
 * separate rule, because from the solver's side a step of two through
 * circle, triangle, square is exactly a repeat of circle, square, triangle.
 * Families are defined by what the panels show, not by how the generator got
 * there, which is what keeps the enumeration honest.
 */
function cyclicFamily<V extends string>(
  name: string,
  values: readonly V[],
  singular: (v: V) => string,
): AttributeRule<V>[] {
  const rules: AttributeRule<V>[] = [];
  for (const a of values) {
    rules.push({
      key: `${name}:${a}`,
      text: `${name} stays ${singular(a)}`,
      changes: false,
      value: () => a,
    });
    for (const b of values) {
      if (b === a) continue;
      rules.push({
        key: `${name}:${a},${b}`,
        text: `${name} alternates ${a} and ${b}`,
        changes: true,
        value: (i) => (i % 2 === 0 ? a : b),
      });
      for (const c of values) {
        if (c === a || c === b) continue;
        rules.push({
          key: `${name}:${a},${b},${c}`,
          text: `${name} repeats ${joinList([a, b, c])}`,
          changes: true,
          value: (i) => [a, b, c][i % 3],
        });
      }
    }
  }
  return rules;
}

function withArticle(shape: TileShape | GridShape): string {
  return `a ${shape}`;
}

/**
 * Count: constant, up by one, down by one, or alternating between two values.
 * Every value along the five panels has to stay inside the drawable range,
 * which leaves exactly one start for each of the stepping rules.
 */
function countFamily(): AttributeRule<number>[] {
  const rules: AttributeRule<number>[] = [];
  for (let start = MIN_COUNT; start <= MAX_COUNT; start += 1) {
    for (const step of [-1, 0, 1]) {
      const last = start + step * (SERIES_LENGTH - 1);
      if (last < MIN_COUNT || last > MAX_COUNT) continue;
      rules.push({
        key: `count:${start}${step >= 0 ? "+" : ""}${step}`,
        text:
          step === 0
            ? `Count stays at ${COUNT_WORDS[start]}`
            : step > 0
              ? "Count goes up by one"
              : "Count goes down by one",
        changes: step !== 0,
        value: (i) => start + step * i,
      });
    }
    for (let other = MIN_COUNT; other <= MAX_COUNT; other += 1) {
      if (other === start) continue;
      rules.push({
        key: `count:${start},${other}`,
        text: `Count alternates ${COUNT_WORDS[start]} and ${COUNT_WORDS[other]}`,
        changes: true,
        value: (i) => (i % 2 === 0 ? start : other),
      });
    }
  }
  return rules;
}

/** Fill: constant, or alternating solid and hollow from either. */
function fillFamily(): AttributeRule<TileFill>[] {
  return [
    { key: "fill:solid", text: "Fill stays solid", changes: false, value: () => "solid" },
    { key: "fill:hollow", text: "Fill stays hollow", changes: false, value: () => "hollow" },
    {
      key: "fill:solid,hollow",
      text: "Fill alternates solid and hollow",
      changes: true,
      value: (i) => (i % 2 === 0 ? "solid" : "hollow"),
    },
    {
      key: "fill:hollow,solid",
      text: "Fill alternates hollow and solid",
      changes: true,
      value: (i) => (i % 2 === 0 ? "hollow" : "solid"),
    },
  ];
}

/**
 * The dot: absent from every panel, or in a corner and stepping round the
 * four corners by a fixed amount each panel. Two corners clockwise and two
 * anticlockwise are the same move, so the steps are 0, 1, 2 and 3 modulo
 * four, and 3 is described as one corner anticlockwise. A dot that appears
 * on some panels and not others is not in the family.
 */
function markerFamily(): AttributeRule<Corner | null>[] {
  const rules: AttributeRule<Corner | null>[] = [
    { key: "marker:none", text: "No dot", changes: false, value: () => null },
  ];
  const STEP_TEXT: Record<number, string> = {
    0: "The dot stays",
    1: "The dot moves one corner clockwise",
    2: "The dot jumps to the opposite corner each time",
    3: "The dot moves one corner anticlockwise",
  };
  for (const start of CORNERS) {
    for (const step of [0, 1, 2, 3]) {
      rules.push({
        key: `marker:${start}+${step}`,
        text: step === 0 ? `${STEP_TEXT[0]} ${CORNER_NAMES[start]}` : STEP_TEXT[step],
        changes: step !== 0,
        value: (i) => ((start + step * i) % 4) as Corner,
      });
    }
  }
  return rules;
}

type Families = { [K in PanelKey]: AttributeRule<Panel[K]>[] };

/** Every rule every attribute may follow. Built once; the rules are stateless. */
export const FAMILIES: Families = {
  shape: cyclicFamily("Shape", TILE_SHAPES, withArticle),
  count: countFamily(),
  fill: fillFamily(),
  colour: cyclicFamily("Colour", TILE_COLOURS, (c) => c),
  marker: markerFamily(),
};

/* -------------------------------------------------------------------------
 * Determinacy: the check the whole module rests on.
 * ---------------------------------------------------------------------- */

/**
 * Every rule in an attribute's family that agrees with the panels shown.
 *
 * Only the first four are consulted, whatever is passed: the fifth is what a
 * rule predicts, not what it is fitted to.
 */
export function consistentRules<K extends PanelKey>(
  key: K,
  panels: readonly Panel[],
): AttributeRule<Panel[K]>[] {
  const shown = panels.slice(0, FIGURE_SERIES_SHOWN);
  const family = FAMILIES[key] as AttributeRule<Panel[K]>[];
  return family.filter((rule) => shown.every((panel, i) => rule.value(i) === panel[key]));
}

/**
 * The distinct fifth values predicted by every rule that fits the four shown
 * panels. Empty when nothing in the family explains them; more than one
 * when the panels leave the answer open.
 */
export function predictedValues<K extends PanelKey>(key: K, panels: readonly Panel[]): Panel[K][] {
  const out: Panel[K][] = [];
  for (const rule of consistentRules(key, panels)) {
    const value = rule.value(FIGURE_SERIES_SHOWN);
    if (!out.includes(value)) out.push(value);
  }
  return out;
}

/**
 * Whether the four shown panels pin one attribute's fifth value down: at
 * least one rule in the family fits them, and every rule that fits predicts
 * the same thing.
 */
export function attributeIsDetermined(key: PanelKey, panels: readonly Panel[]): boolean {
  return predictedValues(key, panels).length === 1;
}

/**
 * The fifth panel the four shown ones determine, or null when any attribute
 * is left open. This is where the answer comes from: not from the rules the
 * generator chose, but from what the panels it produced actually imply.
 */
export function determinedPanel(panels: readonly Panel[]): Panel | null {
  if (panels.length < FIGURE_SERIES_SHOWN) return null;
  const shape = predictedValues("shape", panels);
  const count = predictedValues("count", panels);
  const fill = predictedValues("fill", panels);
  const colour = predictedValues("colour", panels);
  const marker = predictedValues("marker", panels);
  if ([shape, count, fill, colour, marker].some((values) => values.length !== 1)) return null;
  return { shape: shape[0], count: count[0], fill: fill[0], colour: colour[0], marker: marker[0] };
}

/* -------------------------------------------------------------------------
 * Generating.
 * ---------------------------------------------------------------------- */

function randInt(rand: () => number, maxExclusive: number): number {
  return Math.floor(rand() * maxExclusive);
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[randInt(rand, items.length)];
}

/** Fisher-Yates, seeded, so a shuffled item is reproducible. */
function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randInt(rand, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function samePanel(a: Panel, b: Panel): boolean {
  return PANEL_KEYS.every((key) => a[key] === b[key]);
}

/** Attributes that can carry the change on each tier, and how many of them do. */
const TIER_CHANGING_KEYS: readonly (readonly PanelKey[])[] = [
  ["shape", "count", "fill", "colour"],
  ["shape", "count", "fill", "colour", "marker"],
  ["shape", "count", "fill", "colour"],
];

/**
 * A random rule for one attribute: one that moves, or one that holds still.
 *
 * The cyclic families are drawn by period first and values second, because
 * there are four times as many three cycles as two cycles and a family drawn
 * flat would almost never alternate. Count is drawn by kind first for the
 * same reason.
 */
function randomRule<K extends PanelKey>(
  key: K,
  changing: boolean,
  rand: () => number,
): AttributeRule<Panel[K]> {
  const whole = FAMILIES[key] as AttributeRule<Panel[K]>[];
  const family = whole.filter((rule) => rule.changes === changing);
  if (!changing || key === "fill" || key === "marker") return pick(family, rand);
  if (key === "count") {
    // Twenty alternations against one step each way: drawn flat, "count goes
    // up by one", the rule every guide opens with, would almost never come up.
    const stepping = rand() < 0.4;
    return pick(
      family.filter((rule) => rule.key.includes(",") !== stepping),
      rand,
    );
  }
  return randomCycle(family, rand);
}

/**
 * A moving rule from a cyclic family, drawn by period first and values
 * second. Keys look like "Shape:a,b" or "Shape:a,b,c".
 */
function randomCycle<V>(family: readonly AttributeRule<V>[], rand: () => number): AttributeRule<V> {
  const period = rand() < 0.5 ? 2 : 3;
  const ofPeriod = family.filter(
    (rule) => rule.changes && rule.key.split(":")[1].split(",").length === period,
  );
  return pick(ofPeriod, rand);
}

/** One rule per attribute: what an item was drawn from. */
export type PanelRules = { [K in PanelKey]: AttributeRule<Panel[K]> };

/**
 * A rule for every attribute at a tier.
 *
 * Tier 1 moves one of shape, count, fill or colour and shows no dot. Tier 2
 * moves two attributes, the dot among the candidates. Tier 3 always moves
 * the dot and two or three of the others with it.
 */
function rulesForTier(tier: number, rand: () => number): PanelRules {
  const candidates = TIER_CHANGING_KEYS[Math.min(Math.max(tier, 1), 3) - 1];
  const wanted = tier === 1 ? 1 : tier === 2 ? 2 : 2 + randInt(rand, 2);
  const moving = new Set<PanelKey>(shuffle(candidates, rand).slice(0, wanted));
  if (tier >= 3) moving.add("marker");
  return {
    shape: randomRule("shape", moving.has("shape"), rand),
    count: randomRule("count", moving.has("count"), rand),
    fill: randomRule("fill", moving.has("fill"), rand),
    colour: randomRule("colour", moving.has("colour"), rand),
    // A dot that does not move is not shown at all: it would be one more
    // thing to check on an easy item without being a rule to find.
    marker: moving.has("marker") ? randomRule("marker", true, rand) : FAMILIES.marker[0],
  };
}

function panelAt(rules: PanelRules, i: number): Panel {
  return {
    shape: rules.shape.value(i),
    count: rules.count.value(i),
    fill: rules.fill.value(i),
    colour: rules.colour.value(i),
    marker: rules.marker.value(i),
  };
}

/**
 * The rules in words: each moving attribute as its own sentence, then the
 * ones that held still named together. The dot is only mentioned when there
 * was one to look at.
 */
export function describeRules(rules: PanelRules): string {
  const moving: string[] = [];
  const still: string[] = [];
  for (const key of PANEL_KEYS) {
    const rule = rules[key];
    if (rule.changes) moving.push(`${rule.text}.`);
    else if (key !== "marker") still.push(key);
  }
  const rest =
    still.length === 0
      ? ""
      : still.length === 1
        ? ` ${capitalise(still[0])} stays the same.`
        : ` ${capitalise(joinWithAnd(still))} stay the same.`;
  return `${moving.join(" ")}${rest}`.trim();
}

function joinWithAnd(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * One wrong option, built by nudging the answer in one or two attributes.
 *
 * The nudge prefers the attributes that were moving in the item, and prefers
 * values that appear in the strip, because a wrong option that continues the
 * pattern one step short or one step too far is the one a rushed solver
 * picks, and a drill whose distractors are random noise trains nothing. The
 * dot is only ever nudged when the item has one: a dot appearing on a strip
 * that never showed one is a giveaway rather than a distractor.
 */
function perturb(
  answer: Panel,
  shown: readonly Panel[],
  moving: readonly PanelKey[],
  rand: () => number,
): Panel {
  const out: Panel = { ...answer };
  const pool = PANEL_KEYS.filter((key) => key !== "marker" || answer.marker !== null);
  const preferred = moving.filter((key) => pool.includes(key));
  const howMany = rand() < 0.65 ? 1 : 2;
  const keys = new Set<PanelKey>();
  while (keys.size < howMany) {
    keys.add(preferred.length > 0 && rand() < 0.75 ? pick(preferred, rand) : pick(pool, rand));
  }
  for (const key of keys) {
    switch (key) {
      case "shape": {
        const seen = shown.map((p) => p.shape).filter((s) => s !== answer.shape);
        out.shape =
          seen.length > 0 && rand() < 0.7
            ? pick(seen, rand)
            : pick(
                TILE_SHAPES.filter((s) => s !== answer.shape),
                rand,
              );
        break;
      }
      case "colour": {
        const seen = shown.map((p) => p.colour).filter((c) => c !== answer.colour);
        out.colour =
          seen.length > 0 && rand() < 0.7
            ? pick(seen, rand)
            : pick(
                TILE_COLOURS.filter((c) => c !== answer.colour),
                rand,
              );
        break;
      }
      case "count": {
        const near = [answer.count - 1, answer.count + 1].filter(
          (c) => c >= MIN_COUNT && c <= MAX_COUNT,
        );
        const seen = shown.map((p) => p.count).filter((c) => c !== answer.count);
        const choices = rand() < 0.6 ? near : seen.length > 0 ? seen : near;
        out.count = pick(choices, rand);
        break;
      }
      case "fill":
        out.fill = answer.fill === "solid" ? "hollow" : "solid";
        break;
      case "marker": {
        const at = answer.marker as Corner;
        const others = CORNERS.filter((c) => c !== at);
        // The corner it just left, or the one one step on: the two a solver
        // who miscounted the step would land on.
        const last = shown[shown.length - 1].marker;
        const near = others.filter((c) => c === last || c === (at + 1) % 4);
        out.marker = pick(rand() < 0.7 && near.length > 0 ? near : others, rand);
        break;
      }
    }
  }
  return out;
}

/** How many times to redraw an item before giving up on a tier. */
const MAX_ITEM_ATTEMPTS = 200;

/** How many perturbations to try before deciding the answer has no room round it. */
const MAX_DISTRACTOR_ATTEMPTS = 80;

/**
 * One item at a tier, or null when no draw inside the budget produced one
 * whose answer is determined and whose five options are distinct.
 *
 * The answer is taken from `determinedPanel`, so an item is only ever served
 * with the fifth figure its own strip implies. The rules the generator drew
 * are kept for the words, and an item whose drawn fifth panel disagrees with
 * the determined one is rejected rather than explained: that would mean a
 * family had two rules agreeing on four panels, which the tests say never
 * happens, and a check that is trusted only when convenient is not a check.
 */
export function generateFigureSeriesItem(
  tier: number,
  rand: () => number = Math.random,
): FigureSeriesProblem | null {
  if (tier >= FIRST_GRID_TIER) return generateGridItem(tier, rand);
  for (let attempt = 0; attempt < MAX_ITEM_ATTEMPTS; attempt += 1) {
    const rules = rulesForTier(tier, rand);
    const series = Array.from({ length: SERIES_LENGTH }, (_, i) => panelAt(rules, i));
    const shown = series.slice(0, FIGURE_SERIES_SHOWN);
    const answer = determinedPanel(shown);
    if (!answer || !samePanel(answer, series[FIGURE_SERIES_SHOWN])) continue;

    const moving = PANEL_KEYS.filter((key) => rules[key].changes);
    const panels: Panel[] = [answer];
    for (
      let tries = 0;
      panels.length < FIGURE_SERIES_OPTION_COUNT && tries < MAX_DISTRACTOR_ATTEMPTS;
      tries += 1
    ) {
      const candidate = perturb(answer, shown, moving, rand);
      if (panels.some((panel) => samePanel(panel, candidate))) continue;
      panels.push(candidate);
    }
    if (panels.length < FIGURE_SERIES_OPTION_COUNT) continue;

    const order = shuffle(panels, rand);
    const options = order.map((panel, index) => ({ id: OPTION_IDS[index], panel }));
    const right = options.find((option) => samePanel(option.panel, answer));
    if (!right) continue;
    return {
      panels: shown,
      options,
      answer: right.id,
      tier,
      ruleText: describeRules(rules),
      moving,
    };
  }
  return null;
}

/* -------------------------------------------------------------------------
 * Grid figures: tiers 4 and 5.
 *
 * A grid figure is nine cells, three rows of three, each holding one solid
 * shape or nothing. Every cell runs its own rule, so the solver has up to
 * nine little series to read at once: a shape that changes colour, one that
 * turns into other shapes, one that appears part way along and one that
 * drops out, with the number of shapes in the figure moving as they do. No
 * single cell is hard. What is hard is that nothing stands out, which is
 * what is reported of the real thing.
 *
 * A cell follows one of three kinds of rule:
 *
 * - it is empty in every figure;
 * - it is there in every figure, its shape and its colour each following a
 *   cyclic rule (hold still, alternate two values, repeat three), exactly as
 *   shape and colour do on the single panels;
 * - it comes and goes, by appearing at some figure and staying, by leaving
 *   at some figure and staying away, or by being there in every other
 *   figure, and while it is there it never changes how it looks.
 *
 * The last restriction is what keeps the third kind readable. A shape seen
 * in only one or two figures says nothing about what its colour would do
 * next, so a cell that both came and went and changed colour would leave its
 * fifth state open. And a shape that first appears in the fifth figure is
 * not in the family at all: four empty cells predict a fifth empty cell.
 *
 * Shapes are their own set. Nine of them share a panel, so each is drawn
 * small, and a pentagon, a hexagon and a circle that size are one blob. The
 * star and the cross read at any size, and the argument that keeps the star
 * out of the tile drill (how many sides does it have?) does not apply where
 * no rule counts sides. For the same reason there is no hollow fill here: a
 * hollow star a few pixels across is a solid one.
 * ---------------------------------------------------------------------- */

/** The cells in words, in reading order. */
export const CELL_NAMES: readonly string[] = [
  "Top left",
  "Top middle",
  "Top right",
  "Middle left",
  "Centre",
  "Middle right",
  "Bottom left",
  "Bottom middle",
  "Bottom right",
];

const ORDINALS = ["first", "second", "third", "fourth", "fifth"] as const;

/** Whether a cell holds a shape at each position in the series. */
export interface PresenceRule {
  key: string;
  /** The rule as what follows a cell's name: "appears in the third figure and stays". */
  text: string;
  changes: boolean;
  value: (i: number) => boolean;
}

/**
 * Every way a cell may come and go. Appearing or leaving happens at the
 * second, third or fourth figure, so it is always seen happening: a change
 * at the fifth would be invisible in the four shown.
 */
export const PRESENCE_FAMILY: readonly PresenceRule[] = [
  { key: "presence:always", text: "always there", changes: false, value: () => true },
  { key: "presence:never", text: "always empty", changes: false, value: () => false },
  ...[1, 2, 3].map(
    (from): PresenceRule => ({
      key: `presence:from${from}`,
      text: `appears in the ${ORDINALS[from]} figure and stays`,
      changes: true,
      value: (i) => i >= from,
    }),
  ),
  ...[1, 2, 3].map(
    (from): PresenceRule => ({
      key: `presence:until${from}`,
      text: `gone from the ${ORDINALS[from]} figure on`,
      changes: true,
      value: (i) => i < from,
    }),
  ),
  {
    key: "presence:odd",
    text: "there in every other figure, starting with the first",
    changes: true,
    value: (i) => i % 2 === 0,
  },
  {
    key: "presence:even",
    text: "there in every other figure, starting with the second",
    changes: true,
    value: (i) => i % 2 === 1,
  },
];

/** The cyclic families a cell's look follows while it is always there. */
export const GRID_FAMILIES = {
  shape: cyclicFamily("Shape", GRID_SHAPES, withArticle),
  colour: FAMILIES.colour,
};

export function sameCell(a: GridCell | null, b: GridCell | null): boolean {
  if (a === null || b === null) return a === b;
  return a.shape === b.shape && a.colour === b.colour;
}

export function sameGrid(a: GridPanel, b: GridPanel): boolean {
  return (
    a.cells.length === b.cells.length && a.cells.every((cell, i) => sameCell(cell, b.cells[i]))
  );
}

/** Whether two figures of either kind are the same figure. */
export function sameFigure(a: Figure, b: Figure): boolean {
  if (isGridPanel(a) || isGridPanel(b)) return isGridPanel(a) && isGridPanel(b) && sameGrid(a, b);
  return samePanel(a, b);
}

/** The distinct fifth values of every rule in a family that fits four values. */
function fifthValues<V>(family: readonly AttributeRule<V>[], values: readonly V[]): V[] {
  const out: V[] = [];
  for (const rule of family) {
    if (!values.every((value, i) => rule.value(i) === value)) continue;
    const next = rule.value(FIGURE_SERIES_SHOWN);
    if (!out.includes(next)) out.push(next);
  }
  return out;
}

/**
 * The distinct fifth states of one cell predicted by every rule that fits
 * its four shown states: the grid's version of `predictedValues`. Empty when
 * nothing explains the cell, more than one when it is left open.
 *
 * Only the first four states are consulted, whatever is passed.
 */
export function predictedCells(history: readonly (GridCell | null)[]): (GridCell | null)[] {
  const shown = history.slice(0, FIGURE_SERIES_SHOWN);
  const seen = shown.filter((cell): cell is GridCell => cell !== null);
  const out: (GridCell | null)[] = [];
  const add = (cell: GridCell | null) => {
    if (!out.some((other) => sameCell(other, cell))) out.push(cell);
  };
  for (const rule of PRESENCE_FAMILY) {
    if (!shown.every((cell, i) => rule.value(i) === (cell !== null))) continue;
    if (seen.length === 0) {
      add(null);
    } else if (rule.changes) {
      // A cell that comes and goes keeps its look, so every sighting of it
      // has to match, and then that look is the only one it can come back as.
      if (!seen.every((cell) => sameCell(cell, seen[0]))) continue;
      add(rule.value(FIGURE_SERIES_SHOWN) ? seen[0] : null);
    } else {
      const shapes = fifthValues(
        GRID_FAMILIES.shape,
        seen.map((cell) => cell.shape),
      );
      const colours = fifthValues(
        GRID_FAMILIES.colour,
        seen.map((cell) => cell.colour),
      );
      for (const shape of shapes) for (const colour of colours) add({ shape, colour });
    }
  }
  return out;
}

/**
 * The fifth grid the four shown ones determine, or null when any cell is
 * left open. As with `determinedPanel`, this is where the answer comes from.
 */
export function determinedGrid(panels: readonly GridPanel[]): GridPanel | null {
  if (panels.length < FIGURE_SERIES_SHOWN) return null;
  const cells: (GridCell | null)[] = [];
  for (let c = 0; c < GRID_CELL_COUNT; c += 1) {
    const predicted = predictedCells(panels.map((panel) => panel.cells[c] ?? null));
    if (predicted.length !== 1) return null;
    cells.push(predicted[0]);
  }
  return { cells };
}

/** The rules one cell was drawn from. */
interface CellRules {
  presence: PresenceRule;
  shape: AttributeRule<GridShape>;
  colour: AttributeRule<TileColour>;
}

function cellAt(rules: CellRules, i: number): GridCell | null {
  if (!rules.presence.value(i)) return null;
  return { shape: rules.shape.value(i), colour: rules.colour.value(i) };
}

function cellMoves(rules: CellRules): boolean {
  return rules.presence.changes || rules.shape.changes || rules.colour.changes;
}

interface GridTier {
  /** Cells that hold a shape in at least one figure. */
  inPlay: number;
  /** Cells that change somehow: at least, at most. */
  movers: readonly [number, number];
  /** Of those, cells that come and go: at least, at most. */
  comeAndGo: readonly [number, number];
  /** Of the rest, how many change shape and colour together. */
  doubles: number;
}

/**
 * Tier 4 puts six shapes in play and changes three or four of them one way
 * each. Tier 5 fills the grid and changes five or six, two of them in shape
 * and colour at once. The number that change is a range and not a fixed
 * count, so a solver who has found three cannot stop looking for a fourth.
 */
const GRID_TIERS: Record<number, GridTier> = {
  4: { inPlay: 6, movers: [3, 4], comeAndGo: [1, 2], doubles: 0 },
  5: { inPlay: 9, movers: [5, 6], comeAndGo: [2, 3], doubles: 2 },
};

function between(range: readonly [number, number], rand: () => number): number {
  return range[0] + randInt(rand, range[1] - range[0] + 1);
}

function still<V>(family: readonly AttributeRule<V>[], rand: () => number): AttributeRule<V> {
  return pick(
    family.filter((rule) => !rule.changes),
    rand,
  );
}

/** A rule for each of the nine cells at a grid tier. */
function gridRulesForTier(tier: number, rand: () => number): CellRules[] {
  const spec = GRID_TIERS[Math.min(Math.max(tier, FIRST_GRID_TIER), 5)];
  const movers = between(spec.movers, rand);
  const comeAndGo = between(spec.comeAndGo, rand);
  const order = shuffle(
    Array.from({ length: GRID_CELL_COUNT }, (_, c) => c),
    rand,
  );
  const [always, never] = PRESENCE_FAMILY;
  const rules: CellRules[] = [];
  order.forEach((cell, rank) => {
    const shape = still(GRID_FAMILIES.shape, rand);
    const colour = still(GRID_FAMILIES.colour, rand);
    if (rank >= spec.inPlay) {
      rules[cell] = { presence: never, shape, colour };
    } else if (rank >= movers) {
      rules[cell] = { presence: always, shape, colour };
    } else if (rank < comeAndGo) {
      const presence = pick(
        PRESENCE_FAMILY.filter((rule) => rule.changes),
        rand,
      );
      rules[cell] = { presence, shape, colour };
    } else {
      const both = rank < comeAndGo + spec.doubles;
      const shapeMoves = both || rand() < 0.5;
      rules[cell] = {
        presence: always,
        shape: shapeMoves ? randomCycle(GRID_FAMILIES.shape, rand) : shape,
        colour: both || !shapeMoves ? randomCycle(GRID_FAMILIES.colour, rand) : colour,
      };
    }
  });
  return rules;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * A grid's rules in words: one sentence per cell that changes, in reading
 * order, then one for everything that held still.
 */
function describeGridRules(rules: readonly CellRules[]): string {
  const sentences: string[] = [];
  rules.forEach((cell, c) => {
    if (!cellMoves(cell)) return;
    const clauses = cell.presence.changes
      ? [cell.presence.text]
      : [cell.shape, cell.colour]
          .filter((rule) => rule.changes)
          .map((rule) => lowerFirst(rule.text));
    sentences.push(`${CELL_NAMES[c]}: ${clauses.join(" and ")}.`);
  });
  sentences.push("Every other shape stays as it is.");
  return sentences.join(" ");
}

/**
 * What one cell holds in a wrong option: the mistake a solver who misread
 * that cell would make. A shape that should have gone is still there and one
 * that should be there is missing; a colour or shape that cycles shows an
 * earlier value from its own cycle; a shape that never changed has changed.
 */
function wrongCell(
  rules: CellRules,
  history: readonly (GridCell | null)[],
  answer: GridCell | null,
  rand: () => number,
): GridCell | null {
  const seen = history.filter((cell): cell is GridCell => cell !== null);
  if (answer === null) return seen[0] ?? null;
  if (rules.presence.changes) return null;
  const keys = (["shape", "colour"] as const).filter((key) => rules[key].changes);
  if (keys.length === 0) {
    return rand() < 0.5
      ? {
          ...answer,
          colour: pick(
            TILE_COLOURS.filter((colour) => colour !== answer.colour),
            rand,
          ),
        }
      : {
          ...answer,
          shape: pick(
            GRID_SHAPES.filter((shape) => shape !== answer.shape),
            rand,
          ),
        };
  }
  const key = pick(keys, rand);
  if (key === "shape") {
    const earlier = seen.map((cell) => cell.shape).filter((shape) => shape !== answer.shape);
    return { ...answer, shape: pick(earlier, rand) };
  }
  const earlier = seen.map((cell) => cell.colour).filter((colour) => colour !== answer.colour);
  return { ...answer, colour: pick(earlier, rand) };
}

/** Cells a grid item's wrong options are built from. */
const TRAP_CELLS = 3;

/** How often one of the traps is a shape that never changed. */
const STILL_TRAP_CHANCE = 0.3;

/**
 * One grid item at a tier, or null when no draw inside the budget produced
 * one. Same contract as the single panel items: the answer is the grid the
 * four shown ones determine, and a draw that disagrees with it is redrawn.
 *
 * A fifth figure that repeats one of the four shown is also redrawn. When
 * every moving cell alternates, the fifth figure is the third one over
 * again, and an item answerable by matching whole figures is not practice
 * at reading cells.
 *
 * The wrong options are not the answer with one cell nudged, as they are on
 * the single panels. Three cells are picked as traps, each with one wrong
 * state, and the four wrong options are four of the seven ways of getting
 * at least one trap wrong. So most wrong options are wrong in two places,
 * each wrong state turns up in about half the options, and the answer cannot
 * be found by picking the option the others most resemble: every trap cell
 * has to be read off the strip.
 */
function generateGridItem(tier: number, rand: () => number): FigureSeriesProblem | null {
  for (let attempt = 0; attempt < MAX_ITEM_ATTEMPTS; attempt += 1) {
    const rules = gridRulesForTier(tier, rand);
    const series: GridPanel[] = Array.from({ length: SERIES_LENGTH }, (_, i) => ({
      cells: rules.map((cell) => cellAt(cell, i)),
    }));
    const shown = series.slice(0, FIGURE_SERIES_SHOWN);
    const answer = determinedGrid(shown);
    if (!answer || !sameGrid(answer, series[FIGURE_SERIES_SHOWN])) continue;
    if (shown.some((panel) => sameGrid(panel, answer))) continue;

    const cells = Array.from({ length: GRID_CELL_COUNT }, (_, c) => c);
    const traps = shuffle(
      cells.filter((c) => cellMoves(rules[c])),
      rand,
    ).slice(0, TRAP_CELLS);
    const stillCells = cells.filter((c) => !cellMoves(rules[c]) && answer.cells[c] !== null);
    if (stillCells.length > 0 && rand() < STILL_TRAP_CHANCE) {
      traps[traps.length - 1] = pick(stillCells, rand);
    }
    if (traps.length < TRAP_CELLS) continue;
    const wrong = traps.map((c) =>
      wrongCell(
        rules[c],
        shown.map((panel) => panel.cells[c]),
        answer.cells[c],
        rand,
      ),
    );
    if (wrong.some((cell, t) => sameCell(cell, answer.cells[traps[t]]))) continue;

    // Bit t of a mask set means trap t is wrong in that option. Zero is the
    // answer; four of the other seven are the distractors.
    const masks = shuffle([1, 2, 3, 4, 5, 6, 7], rand).slice(0, FIGURE_SERIES_OPTION_COUNT - 1);
    const grids: GridPanel[] = [0, ...masks].map((mask) => ({
      cells: answer.cells.map((cell, c) => {
        const t = traps.indexOf(c);
        return t >= 0 && (mask & (1 << t)) !== 0 ? wrong[t] : cell;
      }),
    }));

    const order = shuffle(grids, rand);
    const options = order.map((panel, index) => ({ id: OPTION_IDS[index], panel }));
    const right = options.filter((option) => sameGrid(option.panel, answer));
    if (right.length !== 1) continue;
    return {
      panels: shown,
      options,
      answer: right[0].id,
      tier,
      ruleText: describeGridRules(rules),
    };
  }
  return null;
}

/** The tiers, easiest first: three of single panels, then two of grids. */
export const FIGURE_SERIES_TIERS: readonly number[] = [1, 2, 3, 4, 5];

/** The first tier whose figures are grids. */
export const FIRST_GRID_TIER = 4;

/** Which tier each item in a run is drawn from: three per tier, easiest first. */
export const FIGURE_SERIES_PLAN: readonly number[] = FIGURE_SERIES_TIERS.flatMap((tier) =>
  Array<number>(FIGURE_SERIES_ITEM_COUNT / FIGURE_SERIES_TIERS.length).fill(tier),
);

/**
 * A whole run, easiest first.
 *
 * A tier that cannot be drawn inside its budget falls back to the tier below
 * rather than serving a short run; the tests assert the fallback is never
 * taken.
 */
export function generateFigureSeriesSession(
  rand: () => number = Math.random,
): FigureSeriesProblem[] {
  const out: FigureSeriesProblem[] = [];
  for (const tier of FIGURE_SERIES_PLAN) {
    let item: FigureSeriesProblem | null = null;
    for (let fallback = tier; fallback >= 1 && !item; fallback -= 1) {
      item = generateFigureSeriesItem(fallback, rand);
    }
    if (item) out.push(item);
  }
  return out;
}

/* -------------------------------------------------------------------------
 * Words and geometry, for the page.
 * ---------------------------------------------------------------------- */

/** "Two hollow blue triangles, dot top right", for screen readers and the review. */
export function describePanel(panel: Panel): string {
  const noun = panel.count === 1 ? panel.shape : `${panel.shape}s`;
  const dot = panel.marker === null ? "" : `, dot ${CORNER_NAMES[panel.marker]}`;
  return capitalise(`${COUNT_WORDS[panel.count]} ${panel.fill} ${panel.colour} ${noun}${dot}`);
}

/**
 * Where the shapes sit for each count, the tile drill's layouts plus one for
 * five: four corners and the centre, pulled in enough that the corner dot
 * has room outside them. The test checks the spacing with `slotsAreClear`
 * and the dot's clearance by hand.
 */
export const FIGURE_LAYOUTS: Record<number, TileSlot[]> = {
  ...TILE_LAYOUTS,
  5: [
    { x: 27, y: 27, r: 12 },
    { x: 73, y: 27, r: 12 },
    { x: 50, y: 50, r: 12 },
    { x: 27, y: 73, r: 12 },
    { x: 73, y: 73, r: 12 },
  ],
};

/** Radius of the corner dot, in panel units. */
export const MARKER_RADIUS = 4.5;

/** Where each corner's dot is drawn, in a 100 by 100 panel. */
export const MARKER_POINTS: Record<Corner, { x: number; y: number }> = {
  0: { x: 9, y: 9 },
  1: { x: 91, y: 9 },
  2: { x: 91, y: 91 },
  3: { x: 9, y: 91 },
};

/**
 * "Grid: top left blue circle; centre rose star; other cells empty". Long,
 * but it is the whole figure, and a grid item is solvable from these alone.
 */
export function describeGrid(grid: GridPanel): string {
  const filled = grid.cells.flatMap((cell, c) =>
    cell ? [`${lowerFirst(CELL_NAMES[c])} ${cell.colour} ${cell.shape}`] : [],
  );
  if (filled.length === 0) return "Empty grid";
  const rest = filled.length === grid.cells.length ? "" : "; other cells empty";
  return `Grid: ${filled.join("; ")}${rest}`;
}

/** A figure of either kind in words. */
export function describeFigure(figure: Figure): string {
  return isGridPanel(figure) ? describeGrid(figure) : describePanel(figure);
}

/**
 * Where each grid cell's shape sits, in a 100 by 100 panel, in reading
 * order. The radius is the largest that passes `slotsAreClear`, which the
 * test asserts.
 */
export const GRID_SLOTS: readonly TileSlot[] = [20, 50, 80].flatMap((y) =>
  [20, 50, 80].map((x) => ({ x, y, r: 11 })),
);

/** How far in a star's inner points sit, as a fraction of its radius. */
const STAR_INNER = 0.45;

/** Half the width of a cross's arms, as a fraction of its radius. */
const CROSS_ARM = 0.36;

/** The points of a grid shape, drawn around a slot. Circles are not polygons. */
export function gridShapePoints(shape: Exclude<GridShape, "circle">, slot: TileSlot): string {
  if (shape === "star") {
    return Array.from({ length: 10 }, (_, i) => {
      const angle = ((-90 + 36 * i) * Math.PI) / 180;
      const r = i % 2 === 0 ? slot.r : slot.r * STAR_INNER;
      return `${(slot.x + r * Math.cos(angle)).toFixed(2)},${(slot.y + r * Math.sin(angle)).toFixed(2)}`;
    }).join(" ");
  }
  if (shape === "cross") {
    const w = slot.r * CROSS_ARM;
    const e = slot.r;
    const corners: [number, number][] = [
      [-w, -e],
      [w, -e],
      [w, -w],
      [e, -w],
      [e, w],
      [w, w],
      [w, e],
      [-w, e],
      [-w, w],
      [-e, w],
      [-e, -w],
      [-w, -w],
    ];
    return corners
      .map(([dx, dy]) => `${(slot.x + dx).toFixed(2)},${(slot.y + dy).toFixed(2)}`)
      .join(" ");
  }
  return shapePoints(shape, slot);
}
