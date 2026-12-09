/**
 * Inductive reasoning: the "odd one out" format Aon (cut-e) calls scales ix
 * and UBS sends as its inductive reasoning test.
 *
 * Nine tiles are shown. Eight of them obey one hidden rule and one breaks it,
 * and the job is to pick the one that breaks it, twenty times against a five
 * minute clock.
 *
 * Everything here is pure and seedable so the same session can be generated on
 * the server, verified on the server, and tested. See
 * docs/inductive-reasoning.md for where the format came from and which parts
 * of it are reported rather than published.
 *
 * The hard part of this format is not generating a rule, it is proving that
 * exactly one tile breaks one. A tile that is the only red one, or the only
 * one with three shapes, is a defensible answer whatever rule we intended, and
 * an item with two defensible answers is worse than no item at all. Every item
 * this module returns has been checked against every feature a solver could
 * read, and is thrown away unless all of them point at the same tile.
 */

/** Tiles per item. Fixed by the format. */
export const INDUCTIVE_TILE_COUNT = 9;

/** Items per run, ordered easiest first. */
export const INDUCTIVE_ITEM_COUNT = 20;

/** Seconds per run: 20 items in 5 minutes, roughly 15 seconds each. */
export const INDUCTIVE_DURATION = 300;

export const TILE_SHAPES = [
  "circle",
  "triangle",
  "square",
  "diamond",
  "pentagon",
  "hexagon",
] as const;
export type TileShape = (typeof TILE_SHAPES)[number];

/**
 * Sides per shape, with a circle counted as zero.
 *
 * A star is deliberately not in the set. Its side count is arguable (five
 * points, ten edges), and a rule nobody can agree the answer to is exactly
 * what this module exists to avoid. A square and a diamond both count four,
 * which is intended: it keeps "same number of sides" a different rule from
 * "same shape" rather than a restatement of it.
 */
export const SHAPE_SIDES: Record<TileShape, number> = {
  circle: 0,
  triangle: 3,
  square: 4,
  diamond: 4,
  pentagon: 5,
  hexagon: 6,
};

export const TILE_COUNTS = [1, 2, 3, 4] as const;
export type TileCount = (typeof TILE_COUNTS)[number];

export const TILE_FILLS = ["solid", "hollow"] as const;
export type TileFill = (typeof TILE_FILLS)[number];

/**
 * One colour per shape, chosen to differ in lightness as well as hue so a rule
 * about colour is still readable to someone who cannot separate red from
 * green. The hex values live in inductive-tiles.ts; only the names matter
 * here.
 *
 * There are six because there are six shapes. "Colour matches shape" pairs the
 * two off, and with five colours and six shapes the pigeonhole forces one
 * colour onto two shapes, which makes that rule unsolvable (see SHAPE_COLOUR).
 */
export const TILE_COLOURS = ["blue", "amber", "emerald", "rose", "slate", "purple"] as const;
export type TileColour = (typeof TILE_COLOURS)[number];

/** A small mark drawn inside the shape, so a rule can hang on something else. */
export const TILE_MARKS = ["none", "dot", "bar"] as const;
export type TileMark = (typeof TILE_MARKS)[number];

export interface Tile {
  /**
   * Stable identity, assigned before the tiles are shuffled. Answers are
   * submitted and verified as this rather than as a position, so a client that
   * renders the tiles in another order is still scored correctly.
   */
  id: string;
  shape: TileShape;
  count: TileCount;
  fill: TileFill;
  colour: TileColour;
  mark: TileMark;
}

/**
 * The shape each colour belongs to under the "colour matches shape" rule.
 *
 * This has to be one to one in both directions, and the check below leans on
 * that. A solver is never shown the map, so the only way to answer an item is
 * to recover the pairing from the nine tiles: if two shapes shared a colour,
 * the conforming tiles would break "each shape has its own colour" exactly the
 * way the odd tile does, and there would be no way to tell which pair was the
 * intended one. Circles and hexagons used to share blue, and every item that
 * put both on the grid had at least two equally defensible answers.
 */
export const SHAPE_COLOUR: Record<TileShape, TileColour> = {
  circle: "blue",
  triangle: "amber",
  square: "emerald",
  diamond: "rose",
  pentagon: "slate",
  hexagon: "purple",
};

export const INDUCTIVE_RULES = [
  "sameShape",
  "sameColour",
  "sameFill",
  "sameCount",
  "sameSides",
  "evenCount",
  "allStraightEdged",
  "allMarked",
  "solidIffEven",
  "markIffSolid",
  "colourMatchesShape",
  "sidesBeatCount",
] as const;
export type InductiveRule = (typeof INDUCTIVE_RULES)[number];

/** What the rule was, in words, shown only once the run is over. */
export const RULE_DESCRIPTIONS: Record<InductiveRule, string> = {
  sameShape: "Every tile shows the same shape.",
  sameColour: "Every tile is the same colour.",
  sameFill: "Every tile is filled the same way, all solid or all hollow.",
  sameCount: "Every tile shows the same number of shapes.",
  sameSides: "Every shape has the same number of sides, so a square and a diamond both count.",
  evenCount: "Every tile shows an even number of shapes.",
  allStraightEdged: "Every shape is straight edged, so no circles.",
  allMarked: "Every shape carries a mark inside it.",
  solidIffEven: "A tile is solid when it shows an even number of shapes and hollow when it is odd.",
  markIffSolid: "A tile carries an inner mark exactly when it is solid.",
  colourMatchesShape:
    "Each shape has its own colour: circles blue, triangles amber, squares emerald, diamonds rose, pentagons slate, hexagons purple.",
  sidesBeatCount: "Every shape has more sides than the number of shapes on the tile.",
};

/**
 * How hard each rule is to spot, which is the order a run serves them in.
 *
 * Tier 1 rules hang on one attribute you can see at a glance. Tier 2 need a
 * derived property, so you have to count sides or notice parity. Tier 3 tie
 * two attributes together, which is where most people run out of clock.
 */
export const RULE_TIERS: Record<InductiveRule, 1 | 2 | 3> = {
  sameShape: 1,
  sameColour: 1,
  sameFill: 1,
  sameCount: 1,
  sameSides: 2,
  evenCount: 2,
  allStraightEdged: 2,
  allMarked: 2,
  solidIffEven: 3,
  markIffSolid: 3,
  colourMatchesShape: 3,
  sidesBeatCount: 3,
};

export interface InductiveItem {
  /** Nine tiles in display order. */
  tiles: Tile[];
  /** The id of the tile that breaks the rule. */
  answerId: string;
  rule: InductiveRule;
  /** The rule in words, for the review shown after the clock stops. */
  ruleText: string;
}

/** Whether one tile obeys a rule, on its own. */
function obeys(rule: InductiveRule, tile: Tile, reference: Tile): boolean {
  switch (rule) {
    case "sameShape":
      return tile.shape === reference.shape;
    case "sameColour":
      return tile.colour === reference.colour;
    case "sameFill":
      return tile.fill === reference.fill;
    case "sameCount":
      return tile.count === reference.count;
    case "sameSides":
      return SHAPE_SIDES[tile.shape] === SHAPE_SIDES[reference.shape];
    case "evenCount":
      return tile.count % 2 === 0;
    case "allStraightEdged":
      return tile.shape !== "circle";
    case "allMarked":
      return tile.mark !== "none";
    case "solidIffEven":
      return (tile.fill === "solid") === (tile.count % 2 === 0);
    case "markIffSolid":
      return (tile.mark !== "none") === (tile.fill === "solid");
    case "colourMatchesShape":
      return SHAPE_COLOUR[tile.shape] === tile.colour;
    case "sidesBeatCount":
      return SHAPE_SIDES[tile.shape] > tile.count;
  }
}

/**
 * Every property a solver could read off a tile.
 *
 * This is the list the ambiguity check runs over, so it has to be wider than
 * the rule list: a solver does not know which rule we picked, and will happily
 * answer on any 8 against 1 split they can see. Anything a person could
 * plausibly notice belongs here, including properties no rule uses.
 */
const FEATURES: { key: string; of: (tile: Tile) => string }[] = [
  { key: "shape", of: (t) => t.shape },
  { key: "count", of: (t) => String(t.count) },
  { key: "fill", of: (t) => t.fill },
  { key: "colour", of: (t) => t.colour },
  { key: "mark", of: (t) => t.mark },
  { key: "sides", of: (t) => String(SHAPE_SIDES[t.shape]) },
  { key: "curved", of: (t) => (t.shape === "circle" ? "yes" : "no") },
  { key: "countParity", of: (t) => (t.count % 2 === 0 ? "even" : "odd") },
  { key: "hasMark", of: (t) => (t.mark === "none" ? "no" : "yes") },
  { key: "single", of: (t) => (t.count === 1 ? "yes" : "no") },
  { key: "solidIffEven", of: (t) => ((t.fill === "solid") === (t.count % 2 === 0) ? "yes" : "no") },
  { key: "markIffSolid", of: (t) => ((t.mark !== "none") === (t.fill === "solid") ? "yes" : "no") },
  { key: "colourMatchesShape", of: (t) => (SHAPE_COLOUR[t.shape] === t.colour ? "yes" : "no") },
  { key: "sidesBeatCount", of: (t) => (SHAPE_SIDES[t.shape] > t.count ? "yes" : "no") },
  { key: "sidesEqualCount", of: (t) => (SHAPE_SIDES[t.shape] === t.count ? "yes" : "no") },
];

/**
 * Every tile that a solver could defend as the odd one out.
 *
 * A tile is defensible when some readable property splits the nine tiles eight
 * against one and it is the one. An item is usable only when this returns
 * exactly the intended answer: if it returns two tiles the item has two right
 * answers, and if it returns none there is nothing to find.
 *
 * Exported because it is the check the whole module rests on, and a check
 * nobody can run against arbitrary tiles is not worth much.
 */
export function defensibleAnswers(tiles: readonly Tile[]): string[] {
  const found = new Set<string>();
  for (const feature of FEATURES) {
    const byValue = new Map<string, string[]>();
    for (const tile of tiles) {
      const value = feature.of(tile);
      byValue.set(value, [...(byValue.get(value) ?? []), tile.id]);
    }
    // An 8 against 1 split needs exactly two values, one of them held alone.
    if (byValue.size !== 2) continue;
    for (const ids of byValue.values()) {
      if (ids.length === 1) found.add(ids[0]);
    }
  }
  return [...found];
}

/** Whether no two of these tiles give one shape two different colours. */
function oneColourPerShape(tiles: readonly Tile[]): boolean {
  const colourOf = new Map<TileShape, TileColour>();
  for (const tile of tiles) {
    const colour = colourOf.get(tile.shape);
    if (colour !== undefined && colour !== tile.colour) return false;
    colourOf.set(tile.shape, tile.colour);
  }
  return true;
}

/** Whether no two of these tiles put one colour on two different shapes. */
function oneShapePerColour(tiles: readonly Tile[]): boolean {
  const shapeOf = new Map<TileColour, TileShape>();
  for (const tile of tiles) {
    const shape = shapeOf.get(tile.colour);
    if (shape !== undefined && shape !== tile.shape) return false;
    shapeOf.set(tile.colour, tile.shape);
  }
  return true;
}

/**
 * The two ways to read the shape and colour pairing off a grid.
 *
 * Kept apart rather than merged because a solver watches one or the other. Run
 * together they cover for each other: a grid where the shapes point clearly at
 * the wrong tile looks fine as long as the colours point at two, which is a
 * player being marked wrong for reading half the grid correctly.
 */
const COLOUR_MAP_READINGS = [
  { name: "shapes", holds: oneColourPerShape },
  { name: "colours", holds: oneShapePerColour },
] as const;

export interface ColourMapReading {
  /** Which half of the pairing this is, for a test that fails usefully. */
  name: string;
  /** The tiles a solver following this reading could defend as the odd one. */
  oddOnes: string[];
}

/**
 * What each reading of the shape and colour pairing says about a grid, working
 * only from what is on it.
 *
 * "Colour matches shape" is the one rule whose content is not visible on the
 * tiles. The other eleven can be read off the nine drawings: you can count
 * sides, count shapes, see a mark. This one refers to a six entry map that is
 * held back until the run is over, so the item is only answerable if the nine
 * tiles pin the map down between them, and `defensibleAnswers` cannot tell:
 * it evaluates the rule against SHAPE_COLOUR, which is knowledge the solver
 * does not have, so it confirms the item is consistent with a map it has
 * already been handed rather than that the map is recoverable.
 *
 * That is the question this asks instead. A reading only points anywhere if
 * the nine tiles break it, because a grid that already reads consistently has
 * nothing on it to explain and every tile is as good a guess as the next. Once
 * it is broken, the tiles that repair it by leaving are the answers someone
 * following that reading could defend.
 */
export function colourMapReadings(tiles: readonly Tile[]): ColourMapReading[] {
  return COLOUR_MAP_READINGS.map(({ name, holds }) => ({
    name,
    oddOnes: holds(tiles)
      ? []
      : tiles
          .filter((dropped) => holds(tiles.filter((tile) => tile.id !== dropped.id)))
          .map((tile) => tile.id),
  }));
}

/**
 * Whether the grid is safe to serve with this tile as the answer, as far as
 * the shape and colour pairing is concerned.
 *
 * Every reading has to either say nothing or say this tile. A reading that
 * lands on some other tile marks a player wrong for reading the grid right,
 * and one that lands on two leaves them guessing between them.
 */
export function colourMapAgreesOn(tiles: readonly Tile[], answerId: string): boolean {
  return colourMapReadings(tiles).every(
    ({ oddOnes }) => oddOnes.length === 0 || (oddOnes.length === 1 && oddOnes[0] === answerId),
  );
}

/**
 * Whether a "colour matches shape" grid shows its answer the way the rule is
 * worded: the odd tile's shape appears elsewhere wearing its proper colour,
 * and on more tiles than the odd one, so it is visibly the exception.
 *
 * `colourMapAgreesOn` is not enough on its own. A grid can pass it with the
 * shapes reading silent and only the colours reading pointing: a lone purple
 * triangle, two purple hexagons, no other triangle anywhere. The only route to
 * the answer there is to notice purple on two shapes and assume the pairing is
 * one to one in that direction too, which is an assumption the rule text does
 * not state and a solver cannot check against a shape they see once. One in
 * three generated items used to look like that, and the first report of the
 * drill being unfair was exactly such a grid. Real items in this format put
 * the pattern on the majority and the break on one tile, and a solver works
 * from the pattern, so the shapes reading has to be the one that points.
 *
 * A pointing shapes reading implies at least two other tiles carry the odd
 * tile's shape in its proper colour: with only one, dropping either repairs
 * the grid and the reading names both.
 */
export function colourItemIsEvident(tiles: readonly Tile[], answerId: string): boolean {
  const shapes = colourMapReadings(tiles).find((reading) => reading.name === "shapes");
  return shapes !== undefined && shapes.oddOnes.length === 1 && shapes.oddOnes[0] === answerId;
}

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

/** A tile with every attribute drawn at random, before any rule is imposed. */
function randomTile(id: string, rand: () => number): Tile {
  return {
    id,
    shape: pick(TILE_SHAPES, rand),
    count: pick(TILE_COUNTS, rand),
    fill: pick(TILE_FILLS, rand),
    colour: pick(TILE_COLOURS, rand),
    mark: pick(TILE_MARKS, rand),
  };
}

/**
 * Bend a tile until it obeys the rule, or until it breaks it, changing as
 * little as possible so the rest of its attributes stay random. The reference
 * tile carries the value a "same X" rule is anchored to.
 */
function coerce(
  rule: InductiveRule,
  tile: Tile,
  reference: Tile,
  obey: boolean,
  rand: () => number,
): Tile {
  let next = { ...tile };
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (obeys(rule, next, reference) === obey) return next;
    switch (rule) {
      case "sameShape":
        next.shape = obey ? reference.shape : pick(TILE_SHAPES, rand);
        break;
      case "sameColour":
        next.colour = obey ? reference.colour : pick(TILE_COLOURS, rand);
        break;
      case "sameFill":
        next.fill = obey ? reference.fill : pick(TILE_FILLS, rand);
        break;
      case "sameCount":
        next.count = obey ? reference.count : pick(TILE_COUNTS, rand);
        break;
      case "sameSides":
      case "allStraightEdged":
      case "sidesBeatCount":
      case "colourMatchesShape":
        // Shape drives all of these, so redraw the shape and, where the rule
        // ties colour to it, the colour with it.
        next.shape = pick(TILE_SHAPES, rand);
        if (rule === "colourMatchesShape") {
          next.colour = obey ? SHAPE_COLOUR[next.shape] : pick(TILE_COLOURS, rand);
        }
        if (rule === "sidesBeatCount") next.count = pick(TILE_COUNTS, rand);
        break;
      case "evenCount":
        next.count = obey ? pick([2, 4] as const, rand) : pick([1, 3] as const, rand);
        break;
      case "allMarked":
        next.mark = obey ? pick(["dot", "bar"] as const, rand) : "none";
        break;
      case "solidIffEven":
        next.fill = obey === (next.count % 2 === 0) ? "solid" : "hollow";
        break;
      case "markIffSolid":
        if (obey) next.mark = next.fill === "solid" ? pick(["dot", "bar"] as const, rand) : "none";
        else next.mark = next.fill === "solid" ? "none" : pick(["dot", "bar"] as const, rand);
        break;
    }
    next = { ...next };
  }
  return next;
}

/** Fisher-Yates, seeded, so a shuffled item is reproducible. */
function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How many times to redraw an item before giving up on a rule. */
const MAX_ITEM_ATTEMPTS = 400;

/**
 * One item for a given rule, or null when this rule could not produce an
 * unambiguous item in a reasonable number of tries.
 *
 * Null rather than a throw, and rather than returning an ambiguous item: a
 * drill that occasionally shows a question with two right answers is worse
 * than one that quietly serves a different rule.
 */
export function generateInductiveItem(
  rule: InductiveRule,
  rand: () => number = Math.random,
): InductiveItem | null {
  for (let attempt = 0; attempt < MAX_ITEM_ATTEMPTS; attempt += 1) {
    const reference = randomTile("ref", rand);
    // Anchor "same number of sides" on a shape that has a sibling with the
    // same count, so the conforming tiles mix squares and diamonds and the
    // rule is genuinely about counting sides. Anchored on a circle or a
    // pentagon it collapses into "same shape" and stops testing anything new.
    if (rule === "sameSides") reference.shape = pick(["square", "diamond"] as const, rand);
    const tiles: Tile[] = [];
    for (let i = 0; i < INDUCTIVE_TILE_COUNT; i += 1) {
      const base = randomTile(`t${i}`, rand);
      // The last tile is the one that breaks the rule.
      tiles.push(coerce(rule, base, reference, i < INDUCTIVE_TILE_COUNT - 1, rand));
    }
    const answer = tiles[INDUCTIVE_TILE_COUNT - 1];
    if (obeys(rule, answer, reference)) continue;
    if (tiles.slice(0, -1).some((tile) => !obeys(rule, tile, reference))) continue;

    const defensible = defensibleAnswers(tiles);
    if (defensible.length !== 1 || defensible[0] !== answer.id) continue;

    // The shape and colour pairing is worth reading off any grid, not just a
    // "colour matches shape" one, so neither reading of it may point anywhere
    // but at the intended answer, whatever rule we were going for.
    if (!colourMapAgreesOn(tiles, answer.id)) continue;
    // On an item for that rule the shapes also have to actually point: the odd
    // tile's shape must be on the grid in its proper colour, more than once,
    // so the odd one is visibly the exception rather than the only example.
    if (rule === "colourMatchesShape" && !colourItemIsEvident(tiles, answer.id)) continue;

    return {
      tiles: shuffle(tiles, rand),
      answerId: answer.id,
      rule,
      ruleText: RULE_DESCRIPTIONS[rule],
    };
  }
  return null;
}

/**
 * A full run: twenty items ramping from the rules you see at a glance to the
 * ones that tie two attributes together, which is the shape the real test uses.
 *
 * Rules are drawn without repetition inside a tier where possible, so a run
 * does not serve the same idea twice in a row and then never again.
 */
export function generateInductiveSession(rand: () => number = Math.random): InductiveItem[] {
  const byTier = ([1, 2, 3] as const).map((tier) =>
    shuffle(
      INDUCTIVE_RULES.filter((rule) => RULE_TIERS[rule] === tier),
      rand,
    ),
  );
  // Six easy, six middling, eight hard: the clock usually runs out in the
  // third block, which is where the real test's difficulty ramp puts you too.
  const plan = [
    ...Array<0 | 1 | 2>(6).fill(0),
    ...Array<0 | 1 | 2>(6).fill(1),
    ...Array<0 | 1 | 2>(8).fill(2),
  ];

  const items: InductiveItem[] = [];
  const cursor = [0, 0, 0];
  for (const tier of plan) {
    let item: InductiveItem | null = null;
    // Walk the tier's rules from where we left off, so repeats are spread out,
    // and fall through to any rule at all rather than serve a short run.
    for (let step = 0; step < byTier[tier].length && !item; step += 1) {
      const rule = byTier[tier][(cursor[tier] + step) % byTier[tier].length];
      item = generateInductiveItem(rule, rand);
      if (item) cursor[tier] = (cursor[tier] + step + 1) % byTier[tier].length;
    }
    if (!item) {
      for (const rule of INDUCTIVE_RULES) {
        item = generateInductiveItem(rule, rand);
        if (item) break;
      }
    }
    if (item) items.push(item);
  }
  return items;
}

/** How a tile reads to a screen reader, and in the review after the run. */
export function describeTile(tile: Tile): string {
  const plural = tile.count === 1 ? tile.shape : `${tile.shape}s`;
  const mark =
    tile.mark === "none"
      ? ""
      : tile.count === 1
        ? ` with a ${tile.mark} inside`
        : `, each with a ${tile.mark} inside`;
  return `${tile.count} ${tile.fill} ${tile.colour} ${plural}${mark}`;
}
