/* eslint-disable @typescript-eslint/no-unused-vars -- copied from the site's tests (vitest), where the unused names labelled failures. */

import {
  attributeIsDetermined,
  CELL_NAMES,
  consistentRules,
  CORNERS,
  describeFigure,
  describeGrid,
  describePanel,
  determinedGrid,
  determinedPanel,
  FAMILIES,
  FIGURE_LAYOUTS,
  FIGURE_SERIES_DURATION,
  FIGURE_SERIES_ITEM_COUNT,
  FIGURE_SERIES_MAX_SCORE,
  FIGURE_SERIES_OPTION_COUNT,
  FIGURE_SERIES_PLAN,
  FIGURE_SERIES_SHOWN,
  FIGURE_SERIES_TIERS,
  FIRST_GRID_TIER,
  generateFigureSeriesItem,
  generateFigureSeriesSession,
  GRID_CELL_COUNT,
  GRID_FAMILIES,
  GRID_SHAPES,
  GRID_SLOTS,
  gridShapePoints,
  isGridPanel,
  MARKER_POINTS,
  MARKER_RADIUS,
  MAX_COUNT,
  MIN_COUNT,
  OPTION_IDS,
  PANEL_KEYS,
  predictedCells,
  predictedValues,
  PRESENCE_FAMILY,
  sameCell,
  sameFigure,
  sameGrid,
  samePanel,
  type FigureSeriesProblem,
  type GridCell,
  type GridPanel,
  type Panel,
  type PanelKey,
} from "../drills/figure-series";
import { slotsAreClear, TILE_STROKE } from "../drills/inductive-tiles";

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

function panel(over: Partial<Panel> = {}): Panel {
  return { shape: "circle", count: 2, fill: "solid", colour: "blue", marker: null, ...over };
}

/** A strip where one attribute takes the given values and the rest hold still. */
function strip<K extends PanelKey>(key: K, values: Panel[K][]): Panel[] {
  return values.map((value) => panel({ [key]: value }));
}

const SEEDS = 60;
/** The single panel tiers and the grid tiers, which are checked differently. */
const TIERS = FIGURE_SERIES_TIERS.filter((tier) => tier < FIRST_GRID_TIER);
const GRID_TIERS = FIGURE_SERIES_TIERS.filter((tier) => tier >= FIRST_GRID_TIER);

/** The four shown figures of a single panel item, typed as what they are. */
function shownPanels(item: FigureSeriesProblem): Panel[] {
  expect(item.panels.some(isGridPanel)).toBe(false);
  return item.panels as Panel[];
}

/** The four shown figures of a grid item. */
function shownGrids(item: FigureSeriesProblem): GridPanel[] {
  expect(item.panels.every(isGridPanel)).toBe(true);
  return item.panels as GridPanel[];
}

function cell(over: Partial<GridCell> = {}): GridCell {
  return { shape: "circle", colour: "blue", ...over };
}

/** One cell's states along a grid strip. */
function cellHistory(grids: readonly GridPanel[], c: number): (GridCell | null)[] {
  return grids.map((grid) => grid.cells[c]);
}

/** Cells whose state differs somewhere along the four shown grids. */
function movingCells(grids: readonly GridPanel[]): number[] {
  return Array.from({ length: GRID_CELL_COUNT }, (_, c) => c).filter((c) =>
    cellHistory(grids, c).some((state, i, all) => !sameCell(state, all[0])),
  );
}

describe("rule families", () => {
  it("never contain two rules that agree on four panels and disagree on the fifth", () => {
    // The property the whole drill rests on, proved over the families
    // themselves rather than over the items they happen to produce: take
    // every rule, write its first four values down, and check that every
    // rule agreeing with them predicts the same fifth.
    for (const key of PANEL_KEYS) {
      for (const rule of FAMILIES[key]) {
        const shown = Array.from({ length: FIGURE_SERIES_SHOWN }, (_, i) =>
          panel({ [key]: rule.value(i) }),
        );
        const predicted = predictedValues(key, shown);
        expect(predicted).toEqual([rule.value(FIGURE_SERIES_SHOWN)]);
      }
    }
  });

  it("keep every count inside the drawable range", () => {
    for (const rule of FAMILIES.count) {
      for (let i = 0; i <= FIGURE_SERIES_SHOWN; i += 1) {
        expect(rule.value(i)).toBeGreaterThanOrEqual(MIN_COUNT);
        expect(rule.value(i)).toBeLessThanOrEqual(MAX_COUNT);
      }
    }
  });

  it("describe each rule in one clause naming its attribute", () => {
    for (const rule of FAMILIES.shape) expect(rule.text.startsWith("Shape ")).toBe(true);
    for (const rule of FAMILIES.colour) expect(rule.text.startsWith("Colour ")).toBe(true);
    for (const rule of FAMILIES.count) expect(rule.text.startsWith("Count ")).toBe(true);
    for (const rule of FAMILIES.fill) expect(rule.text.startsWith("Fill ")).toBe(true);
    for (const rule of FAMILIES.marker) {
      expect(rule.text === "No dot" || rule.text.startsWith("The dot ")).toBe(true);
    }
  });
});

describe("attributeIsDetermined", () => {
  it("reads a constant, an alternation and a three cycle off four panels", () => {
    expect(
      predictedValues("shape", strip("shape", ["circle", "circle", "circle", "circle"]))).toEqual(["circle"]);
    expect(
      predictedValues("shape", strip("shape", ["circle", "square", "circle", "square"]))).toEqual(["circle"]);
    expect(
      predictedValues("shape", strip("shape", ["circle", "triangle", "square", "circle"]))).toEqual(["triangle"]);
    expect(predictedValues("count", strip("count", [1, 2, 3, 4]))).toEqual([5]);
    expect(predictedValues("count", strip("count", [5, 4, 3, 2]))).toEqual([1]);
    expect(predictedValues("count", strip("count", [2, 4, 2, 4]))).toEqual([2]);
    expect(predictedValues("fill", strip("fill", ["hollow", "solid", "hollow", "solid"]))).toEqual([
      "hollow",
    ]);
    expect(predictedValues("marker", strip("marker", [0, 1, 2, 3]))).toEqual([0]);
    expect(predictedValues("marker", strip("marker", [3, 2, 1, 0]))).toEqual([3]);
    expect(predictedValues("marker", strip("marker", [1, 3, 1, 3]))).toEqual([1]);
    expect(predictedValues("marker", strip("marker", [null, null, null, null]))).toEqual([null]);
  });

  it("refuses a strip nothing in the family explains", () => {
    // Four different shapes: a cycle of four is not in the family, so there
    // is nothing to predict from.
    expect(
      attributeIsDetermined("shape", strip("shape", ["circle", "triangle", "square", "diamond"]))).toBe(false);
    // Counts that jump by two, and a count that goes up then stops.
    expect(attributeIsDetermined("count", strip("count", [1, 3, 5, 1]))).toBe(false);
    expect(attributeIsDetermined("count", strip("count", [1, 2, 3, 3]))).toBe(false);
    // A dot that comes and goes.
    expect(attributeIsDetermined("marker", strip("marker", [0, null, 0, null]))).toBe(false);
    // A dot that changes its step.
    expect(attributeIsDetermined("marker", strip("marker", [0, 1, 3, 0]))).toBe(false);
    expect(determinedPanel(strip("count", [1, 3, 5, 1]))).toBeNull();
    expect(determinedPanel([panel()])).toBeNull();
  });

  it("builds the fifth panel attribute by attribute", () => {
    const shown: Panel[] = [
      panel({ shape: "circle", count: 1, fill: "solid", colour: "blue", marker: 0 }),
      panel({ shape: "triangle", count: 2, fill: "hollow", colour: "rose", marker: 1 }),
      panel({ shape: "square", count: 3, fill: "solid", colour: "blue", marker: 2 }),
      panel({ shape: "circle", count: 4, fill: "hollow", colour: "rose", marker: 3 }),
    ];
    expect(determinedPanel(shown)).toEqual({
      shape: "triangle",
      count: 5,
      fill: "solid",
      colour: "blue",
      marker: 0,
    });
  });
});

describe("generated items", () => {
  it("have five distinct options, the answer among them, and every distractor wrong", () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of TIERS) {
        const item = generateFigureSeriesItem(tier, rand);
        expect(item).not.toBeNull();
        expect(item!.tier).toBe(tier);
        expect(item!.panels).toHaveLength(FIGURE_SERIES_SHOWN);
        expect(item!.options).toHaveLength(FIGURE_SERIES_OPTION_COUNT);
        expect(item!.options.map((option) => option.id)).toEqual([...OPTION_IDS]);

        // Every attribute of the fifth panel is pinned down by the four shown.
        const shown = shownPanels(item!);
        for (const key of PANEL_KEYS) {
          expect(attributeIsDetermined(key, shown)).toBe(true);
        }
        const determined = determinedPanel(shown)!;

        // The right option is the determined panel and nothing else is.
        const right = item!.options.filter((option) => option.id === item!.answer);
        expect(right).toHaveLength(1);
        expect(sameFigure(right[0].panel, determined)).toBe(true);
        for (const option of item!.options) {
          if (option.id === item!.answer) continue;
          expect(sameFigure(option.panel, determined)).toBe(
            false,
          );
          const wrong = option.panel as Panel;
          expect(PANEL_KEYS.some((key) => wrong[key] !== determined[key])).toBe(true);
        }

        // No two options identical.
        for (let i = 0; i < item!.options.length; i += 1) {
          for (let j = i + 1; j < item!.options.length; j += 1) {
            expect(sameFigure(item!.options[i].panel, item!.options[j].panel)).toBe(false);
          }
        }

        // Every panel is drawable.
        for (const p of [...shown, ...item!.options.map((option) => option.panel as Panel)]) {
          expect(FIGURE_LAYOUTS[p.count]).toBeDefined();
          expect(p.marker === null || CORNERS.includes(p.marker)).toBe(true);
        }
      }
    }
  });

  it("move the number of attributes their tier promises, the dot always on tier 3", () => {
    for (let seed = 100; seed < 100 + SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of TIERS) {
        const item = generateFigureSeriesItem(tier, rand)!;
        const shown = shownPanels(item);
        const moving = PANEL_KEYS.filter((key) =>
          consistentRules(key, shown).some((rule) => rule.changes),
        );
        const hasDot = shown.every((p) => p.marker !== null);
        if (tier === 1) {
          expect(moving).toHaveLength(1);
          expect(hasDot).toBe(false);
        } else if (tier === 2) {
          expect(moving).toHaveLength(2);
        } else {
          expect(moving.length).toBeGreaterThanOrEqual(3);
          expect(hasDot).toBe(true);
          expect(moving).toContain("marker");
        }
      }
    }
  });

  it("describe every moving rule in the review text", () => {
    for (let seed = 200; seed < 200 + SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of TIERS) {
        const item = generateFigureSeriesItem(tier, rand)!;
        expect(item.ruleText.length).toBeGreaterThan(0);
        expect(item.ruleText.endsWith(".")).toBe(true);
        for (const key of PANEL_KEYS) {
          const fitting = consistentRules(key, shownPanels(item));
          if (!fitting.some((rule) => rule.changes)) continue;
          expect(
            fitting.some((rule) => item.ruleText.includes(rule.text))).toBe(true);
        }
      }
    }
  });

  it("are reproducible from a seed", () => {
    expect(generateFigureSeriesItem(3, seeded(7))).toEqual(generateFigureSeriesItem(3, seeded(7)));
    expect(generateFigureSeriesItem(3, seeded(8))).not.toEqual(
      generateFigureSeriesItem(3, seeded(7)),
    );
    expect(generateFigureSeriesItem(5, seeded(7))).toEqual(generateFigureSeriesItem(5, seeded(7)));
    expect(generateFigureSeriesItem(5, seeded(8))).not.toEqual(
      generateFigureSeriesItem(5, seeded(7)),
    );
    expect(generateFigureSeriesSession(seeded(9))).toEqual(generateFigureSeriesSession(seeded(9)));
  });

  it("put the answer in every position over a run of seeds", () => {
    const positions = new Set<number>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const item = generateFigureSeriesItem(2, seeded(seed))!;
      positions.add(item.options.findIndex((option) => option.id === item.answer));
    }
    expect(positions.size).toBe(FIGURE_SERIES_OPTION_COUNT);
  });
});

describe("grid cells", () => {
  it("never have two presence rules that agree on four figures and disagree on the fifth", () => {
    // The same property as the attribute families, for coming and going:
    // write each rule's first four states with one fixed look and check that
    // everything fitting them predicts the one fifth state.
    for (const rule of PRESENCE_FAMILY) {
      const history = Array.from({ length: FIGURE_SERIES_SHOWN }, (_, i) =>
        rule.value(i) ? cell() : null,
      );
      const predicted = predictedCells(history);
      expect(predicted).toHaveLength(1);
      expect(sameCell(predicted[0], rule.value(FIGURE_SERIES_SHOWN) ? cell() : null)).toBe(true);
    }
  });

  it("never have two look rules that agree on four figures and disagree on the fifth", () => {
    for (const rule of GRID_FAMILIES.shape) {
      const history = Array.from({ length: FIGURE_SERIES_SHOWN }, (_, i) =>
        cell({ shape: rule.value(i) }),
      );
      expect(predictedCells(history)).toEqual([
        cell({ shape: rule.value(FIGURE_SERIES_SHOWN) }),
      ]);
    }
    for (const rule of GRID_FAMILIES.colour) {
      const history = Array.from({ length: FIGURE_SERIES_SHOWN }, (_, i) =>
        cell({ colour: rule.value(i) }),
      );
      expect(predictedCells(history)).toEqual([
        cell({ colour: rule.value(FIGURE_SERIES_SHOWN) }),
      ]);
    }
  });

  it("read a cell that appears, one that leaves and one that blinks", () => {
    const star = cell({ shape: "star", colour: "rose" });
    expect(predictedCells([null, null, null, null])).toEqual([null]);
    expect(predictedCells([null, null, star, star])).toEqual([star]);
    expect(predictedCells([null, null, null, star])).toEqual([star]);
    expect(predictedCells([star, star, star, null])).toEqual([null]);
    expect(predictedCells([star, null, null, null])).toEqual([null]);
    expect(predictedCells([star, null, star, null])).toEqual([star]);
    expect(predictedCells([null, star, null, star])).toEqual([null]);
    // Shape and colour each on their own cycle, in a cell that is always there.
    expect(
      predictedCells([
        cell({ shape: "circle", colour: "blue" }),
        cell({ shape: "star", colour: "rose" }),
        cell({ shape: "cross", colour: "blue" }),
        cell({ shape: "circle", colour: "rose" }),
      ])).toEqual([cell({ shape: "star", colour: "blue" })]);
  });

  it("refuse a cell nothing in the family explains", () => {
    const star = cell({ shape: "star" });
    // Comes back after leaving, or leaves after appearing.
    expect(predictedCells([star, star, null, star])).toEqual([]);
    expect(predictedCells([null, star, star, null])).toEqual([]);
    // Changes its look while coming and going.
    expect(predictedCells([null, null, star, cell({ shape: "cross" })])).toEqual([]);
    expect(predictedCells([star, null, cell({ colour: "amber" }), null])).toEqual([]);
    // Four different shapes: no cycle of four.
    expect(
      predictedCells([
        cell({ shape: "circle" }),
        cell({ shape: "star" }),
        cell({ shape: "cross" }),
        cell({ shape: "diamond" }),
      ])).toEqual([]);
    const blank: GridPanel = { cells: Array<GridCell | null>(GRID_CELL_COUNT).fill(null) };
    const odd: GridPanel = { cells: [star, ...blank.cells.slice(1)] };
    expect(determinedGrid([odd, odd, blank, odd])).toBeNull();
    expect(determinedGrid([blank])).toBeNull();
    expect(determinedGrid([odd, blank, odd, blank])).toEqual(odd);
  });
});

describe("generated grid items", () => {
  it("have one determined answer, five distinct options and every distractor wrong", () => {
    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of GRID_TIERS) {
        const item = generateFigureSeriesItem(tier, rand);
        expect(item).not.toBeNull();
        expect(item!.tier).toBe(tier);
        expect(item!.panels).toHaveLength(FIGURE_SERIES_SHOWN);
        expect(item!.options).toHaveLength(FIGURE_SERIES_OPTION_COUNT);
        expect(item!.options.map((option) => option.id)).toEqual([...OPTION_IDS]);

        // Every cell of the fifth grid is pinned down by the four shown.
        const shown = shownGrids(item!);
        for (let c = 0; c < GRID_CELL_COUNT; c += 1) {
          expect(predictedCells(cellHistory(shown, c))).toHaveLength(1);
        }
        const determined = determinedGrid(shown)!;

        // The right option is the determined grid, and every other option
        // gets at least one cell wrong.
        for (const option of item!.options) {
          expect(isGridPanel(option.panel)).toBe(true);
          const grid = option.panel as GridPanel;
          expect(grid.cells).toHaveLength(GRID_CELL_COUNT);
          expect(sameGrid(grid, determined)).toBe(
            option.id === item!.answer,
          );
          for (const state of grid.cells) {
            if (state) expect(GRID_SHAPES).toContain(state.shape);
          }
        }
        for (let i = 0; i < item!.options.length; i += 1) {
          for (let j = i + 1; j < item!.options.length; j += 1) {
            expect(sameFigure(item!.options[i].panel, item!.options[j].panel)).toBe(false);
          }
        }

        // The fifth figure is not one already on the strip.
        for (const grid of shown) expect(sameGrid(grid, determined)).toBe(false);
      }
    }
  });

  it("put the shapes in play and move the cells their tier promises", () => {
    for (let seed = 100; seed < 100 + SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of GRID_TIERS) {
        const shown = shownGrids(generateFigureSeriesItem(tier, rand)!);
        const inPlay = Array.from({ length: GRID_CELL_COUNT }, (_, c) => c).filter((c) =>
          cellHistory(shown, c).some((state) => state !== null),
        );
        const moving = movingCells(shown);
        const comeAndGo = moving.filter((c) => cellHistory(shown, c).includes(null));
        const both = moving.filter((c) => {
          const states = cellHistory(shown, c);
          if (states.includes(null)) return false;
          const looks = states as GridCell[];
          return (
            looks.some((state) => state.shape !== looks[0].shape) &&
            looks.some((state) => state.colour !== looks[0].colour)
          );
        });
        if (tier === 4) {
          expect(inPlay).toHaveLength(6);
          expect(moving.length).toBeGreaterThanOrEqual(3);
          expect(moving.length).toBeLessThanOrEqual(4);
          expect(comeAndGo.length).toBeGreaterThanOrEqual(1);
          expect(comeAndGo.length).toBeLessThanOrEqual(2);
          expect(both).toHaveLength(0);
        } else {
          expect(inPlay).toHaveLength(GRID_CELL_COUNT);
          expect(moving.length).toBeGreaterThanOrEqual(5);
          expect(moving.length).toBeLessThanOrEqual(6);
          expect(comeAndGo.length).toBeGreaterThanOrEqual(2);
          expect(comeAndGo.length).toBeLessThanOrEqual(3);
          expect(both).toHaveLength(2);
        }
      }
    }
  });

  it("name every moving cell in the review text and no other", () => {
    for (let seed = 200; seed < 200 + SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of GRID_TIERS) {
        const item = generateFigureSeriesItem(tier, rand)!;
        const moving = movingCells(shownGrids(item));
        expect(item.ruleText.endsWith("Every other shape stays as it is.")).toBe(true);
        CELL_NAMES.forEach((name, c) => {
          expect(item.ruleText.includes(`${name}: `)).toBe(
            moving.includes(c),
          );
        });
      }
    }
  });

  it("cannot be answered by picking the option the others most resemble", () => {
    // Build the figure a majority vote over the five options would pick, cell
    // by cell. On the single panels that is always the answer; here it has to
    // miss often enough that voting is not a way through.
    let fooled = 0;
    let total = 0;
    for (let seed = 300; seed < 300 + SEEDS; seed += 1) {
      const rand = seeded(seed);
      for (const tier of GRID_TIERS) {
        const item = generateFigureSeriesItem(tier, rand)!;
        const grids = item.options.map((option) => option.panel as GridPanel);
        const answer = grids[item.options.findIndex((option) => option.id === item.answer)];
        const vote: GridPanel = {
          cells: answer.cells.map((_, c) => {
            const states = grids.map((grid) => grid.cells[c]);
            const tally = states.map((state) => states.filter((s) => sameCell(s, state)).length);
            return states[tally.indexOf(Math.max(...tally))];
          }),
        };
        total += 1;
        if (!sameGrid(vote, answer)) fooled += 1;
      }
    }
    expect(fooled / total).toBeGreaterThan(0.5);
  });

  it("put the answer in every position over a run of seeds", () => {
    const positions = new Set<number>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const item = generateFigureSeriesItem(4, seeded(seed))!;
      positions.add(item.options.findIndex((option) => option.id === item.answer));
    }
    expect(positions.size).toBe(FIGURE_SERIES_OPTION_COUNT);
  });
});

describe("sessions", () => {
  it("issue fifteen items, tiers non-decreasing, without falling back a tier", () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const items = generateFigureSeriesSession(seeded(seed));
      expect(items).toHaveLength(FIGURE_SERIES_ITEM_COUNT);
      expect(items.map((item) => item.tier)).toEqual([...FIGURE_SERIES_PLAN]);
      for (let i = 1; i < items.length; i += 1) {
        expect(items[i].tier).toBeGreaterThanOrEqual(items[i - 1].tier);
      }
      for (const item of items) {
        expect(OPTION_IDS).toContain(item.answer);
        // Grids from the first grid tier on, single panels before it, and an
        // item never mixes the two.
        const figures = [...item.panels, ...item.options.map((option) => option.panel)];
        expect(
          figures.every((figure) => isGridPanel(figure) === item.tier >= FIRST_GRID_TIER)).toBe(true);
      }
    }
  });

  it("use the published clock and cap the board at a perfect run", () => {
    expect(FIGURE_SERIES_DURATION).toBe(1080);
    expect(FIGURE_SERIES_ITEM_COUNT).toBe(15);
    expect(FIGURE_SERIES_MAX_SCORE).toBe(15);
    expect(FIGURE_SERIES_PLAN).toHaveLength(FIGURE_SERIES_ITEM_COUNT);
  });
});

describe("words and geometry", () => {
  it("describe a panel as a sentence a screen reader can solve from", () => {
    expect(describePanel(panel({ shape: "triangle", count: 2, fill: "hollow", marker: 1 }))).toBe(
      "Two hollow blue triangles, dot top right",
    );
    expect(describePanel(panel({ shape: "square", count: 1, colour: "rose" }))).toBe(
      "One solid rose square",
    );
    expect(describePanel(panel({ count: 5, marker: 3 }))).toBe(
      "Five solid blue circles, dot bottom left",
    );
  });

  it("describe a grid cell by cell", () => {
    const cells = Array<GridCell | null>(GRID_CELL_COUNT).fill(null);
    expect(describeGrid({ cells })).toBe("Empty grid");
    cells[0] = cell();
    cells[4] = cell({ shape: "star", colour: "rose" });
    expect(describeGrid({ cells })).toBe(
      "Grid: top left blue circle; centre rose star; other cells empty",
    );
    expect(describeFigure({ cells })).toBe(describeGrid({ cells }));
    expect(describeFigure(panel())).toBe(describePanel(panel()));
    expect(describeGrid({ cells: cells.map(() => cell()) })).not.toContain("empty");
  });

  it("keep the nine grid shapes apart and inside the panel", () => {
    expect(GRID_SLOTS).toHaveLength(GRID_CELL_COUNT);
    expect(slotsAreClear(GRID_SLOTS)).toBe(true);
    // Reading order: the first three slots are the top row, left to right.
    expect(GRID_SLOTS.slice(0, 3).map((slot) => slot.y)).toEqual([20, 20, 20]);
    expect(GRID_SLOTS.slice(0, 3).map((slot) => slot.x)).toEqual([20, 50, 80]);
    // No polygon reaches outside the circle the spacing was checked on.
    for (const slot of GRID_SLOTS) {
      for (const shape of GRID_SHAPES) {
        if (shape === "circle") continue;
        const points = gridShapePoints(shape, slot)
          .split(" ")
          .map((point) => point.split(",").map(Number));
        expect(points.length).toBeGreaterThanOrEqual(3);
        for (const [x, y] of points) {
          // A cross's corners sit a little past the radius; the stroke
          // allowance in slotsAreClear more than covers it.
          expect(Math.hypot(x - slot.x, y - slot.y)).toBeLessThanOrEqual(slot.r + TILE_STROKE / 2);
        }
      }
    }
  });

  it("keep the shapes apart at every count and clear of the corner dot", () => {
    for (let count = MIN_COUNT; count <= MAX_COUNT; count += 1) {
      const slots = FIGURE_LAYOUTS[count];
      expect(slots).toHaveLength(count);
      expect(slotsAreClear(slots)).toBe(true);
      for (const corner of CORNERS) {
        const dot = MARKER_POINTS[corner];
        for (const slot of slots) {
          const apart = Math.hypot(slot.x - dot.x, slot.y - dot.y);
          expect(apart).toBeGreaterThan(
            slot.r + TILE_STROKE / 2 + MARKER_RADIUS,
          );
        }
        expect(dot.x - MARKER_RADIUS).toBeGreaterThanOrEqual(0);
        expect(dot.x + MARKER_RADIUS).toBeLessThanOrEqual(100);
        expect(dot.y - MARKER_RADIUS).toBeGreaterThanOrEqual(0);
        expect(dot.y + MARKER_RADIUS).toBeLessThanOrEqual(100);
      }
    }
  });
});
