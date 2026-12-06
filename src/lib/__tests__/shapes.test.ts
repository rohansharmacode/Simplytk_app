import {
  FIGURE_EXAMPLE_ANSWER,
  FIGURE_EXAMPLE_GRID_ANSWER,
  FIGURE_EXAMPLE_GRIDS,
  FIGURE_EXAMPLE_PANELS,
  figureColumns,
  figureMissLine,
} from '../drills/figure-series';
import {
  acceptsPick,
  emptyTally,
  formatRunClock,
  inductiveMissLine,
  MIN_PICK_GAP_MS,
  runDetail,
  tallyAnswer,
} from '../drills/inductive-reasoning';
import { partCorners, polygonVertices, rotateParts, shapeParts, type Point, type ShapeName } from '../drills/inductive-shapes';
import {
  answerOperatorsLadder,
  operatorsNote,
  OPERATORS_BACKWARDS_LEVEL,
  startOperatorsLadder,
} from '../drills/operators';
import {
  determinedGrid,
  determinedPanel,
  FIGURE_SERIES_ITEM_COUNT,
  FIGURE_SERIES_OPTION_COUNT,
  FIRST_GRID_TIER,
  generateFigureSeriesSession,
  gridShapePoints,
  isGridPanel,
  sameFigure,
  type GridPanel,
  type Panel,
} from '../drills/site/figure-series';
import {
  defensibleAnswers,
  generateInductiveSession,
  INDUCTIVE_ITEM_COUNT,
  INDUCTIVE_TILE_COUNT,
} from '../drills/site/inductive-reasoning';
import { shapePoints, TILE_LAYOUTS, TILE_STROKE, type TileSlot } from '../drills/site/inductive-tiles';
import {
  applyChain,
  decodeRow,
  encodeRow,
  generateOperatorSession,
  MAX_OPERATOR_LEVEL,
  OPERATORS,
  OPERATOR_LEVELS,
  OPERATOR_START_LEVEL,
} from '../drills/site/operators-puzzle';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parsePoints(points: string): Point[] {
  return points.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return { x, y };
  });
}

const near = (a: Point, b: Point, within = 0.05) => Math.hypot(a.x - b.x, a.y - b.y) <= within;

const SLOT: TileSlot = { x: 50, y: 50, r: 27 };
const POLYGONS = ['triangle', 'square', 'diamond', 'pentagon', 'hexagon'] as const;

describe('shape geometry', () => {
  it('puts polygon vertices where the site draws them', () => {
    for (const shape of POLYGONS) {
      const site = parsePoints(shapePoints(shape, SLOT));
      const ours = polygonVertices(shape, SLOT);
      expect(ours).toHaveLength(site.length);
      ours.forEach((point, i) => expect(near(point, site[i])).toBe(true));
    }
  });

  it('reaches every vertex of a solid polygon and never pokes past it', () => {
    for (const shape of POLYGONS) {
      const corners = shapeParts(shape, SLOT).flatMap(partCorners);
      for (const vertex of parsePoints(shapePoints(shape, SLOT))) {
        expect(corners.some((corner) => near(corner, vertex))).toBe(true);
      }
      // Within the circumcircle, give or take the small overlap that hides joins.
      for (const corner of corners) {
        expect(Math.hypot(corner.x - SLOT.x, corner.y - SLOT.y)).toBeLessThanOrEqual(SLOT.r + 0.5);
      }
    }
  });

  it('keeps a square and a diamond the same size, a diamond turned 45 degrees', () => {
    const [square] = shapeParts('square', SLOT);
    const [diamond] = shapeParts('diamond', SLOT);
    expect(square.kind).toBe('rect');
    expect(diamond.kind).toBe('rect');
    expect(diamond.rotate - square.rotate).toBe(45);
    const site = parsePoints(shapePoints('diamond', SLOT));
    for (const vertex of site) {
      expect(partCorners(diamond).some((corner) => near(corner, vertex))).toBe(true);
    }
  });

  it('outlines a polygon with one bar per edge and a round join per vertex', () => {
    for (const shape of ['triangle', 'pentagon', 'hexagon'] as const) {
      const vertices = polygonVertices(shape, SLOT);
      const parts = shapeParts(shape, SLOT, TILE_STROKE);
      const bars = parts.filter((part) => part.kind === 'rect' && !part.round);
      const joins = parts.filter((part) => part.kind === 'rect' && part.round);
      expect(bars).toHaveLength(vertices.length);
      expect(joins).toHaveLength(vertices.length);
      bars.forEach((bar) => expect(bar.kind === 'rect' && bar.h).toBe(TILE_STROKE));
      joins.forEach((join, i) => expect(near({ x: join.cx, y: join.cy }, vertices[i])).toBe(true));
    }
  });

  it('draws a hollow circle, square and diamond as one ring a stroke wide', () => {
    for (const shape of ['circle', 'square', 'diamond'] as const) {
      const parts = shapeParts(shape, SLOT, TILE_STROKE);
      expect(parts).toHaveLength(1);
      expect(parts[0]).toMatchObject({ kind: 'ring', stroke: TILE_STROKE });
    }
    expect(shapeParts('circle', SLOT, TILE_STROKE)[0]).toMatchObject({ w: 2 * SLOT.r + TILE_STROKE, round: true });
  });

  it('draws a star through the site star points and a cross to the site arms', () => {
    const slot = { x: 50, y: 50, r: 11 };
    const starCorners = shapeParts('star', slot).flatMap(partCorners);
    const sitePoints = parsePoints(gridShapePoints('star', slot));
    sitePoints.forEach((point, i) => {
      // Outer points are reached exactly; inner ones are covered by the core pentagon.
      if (i % 2 === 0) expect(starCorners.some((corner) => near(corner, point))).toBe(true);
    });
    for (const corner of starCorners) {
      expect(Math.hypot(corner.x - slot.x, corner.y - slot.y)).toBeLessThanOrEqual(slot.r + 0.05);
    }
    const crossCorners = shapeParts('cross', slot).flatMap(partCorners);
    // The arm ends; the inner corners are where the two bars cross.
    const armEnds = parsePoints(gridShapePoints('cross', slot)).filter(
      (point) => Math.max(Math.abs(point.x - slot.x), Math.abs(point.y - slot.y)) > slot.r - 0.05,
    );
    expect(armEnds).toHaveLength(8);
    for (const point of armEnds) {
      expect(crossCorners.some((corner) => near(corner, point))).toBe(true);
    }
  });

  it('ignores a stroke on shapes the site only fills', () => {
    const slot = { x: 50, y: 50, r: 11 };
    expect(shapeParts('star', slot, 6)).toEqual(shapeParts('star', slot));
    expect(shapeParts('cross', slot, 6)).toEqual(shapeParts('cross', slot));
  });

  it('turns parts round a centre', () => {
    const [turned] = rotateParts([{ kind: 'rect', cx: 60, cy: 50, w: 2, h: 2, rotate: 0 }], { x: 50, y: 50 }, 90);
    expect(turned.cx).toBeCloseTo(50);
    expect(turned.cy).toBeCloseTo(60);
    expect(turned.rotate).toBe(90);
  });

  it('keeps every count layout inside the tile', () => {
    const shapes: ShapeName[] = ['circle', ...POLYGONS];
    for (const slots of Object.values(TILE_LAYOUTS)) {
      for (const slot of slots) {
        for (const shape of shapes) {
          for (const corner of shapeParts(shape, slot, TILE_STROKE).flatMap(partCorners)) {
            expect(corner.x).toBeGreaterThanOrEqual(0);
            expect(corner.x).toBeLessThanOrEqual(100);
            expect(corner.y).toBeGreaterThanOrEqual(0);
            expect(corner.y).toBeLessThanOrEqual(100);
          }
        }
      }
    }
  });
});

describe('shared run helpers', () => {
  it('formats the clock rounding up', () => {
    expect(formatRunClock(360)).toBe('6:00');
    expect(formatRunClock(59.2)).toBe('1:00');
    expect(formatRunClock(0.1)).toBe('0:01');
    expect(formatRunClock(-3)).toBe('0:00');
  });

  it('refuses an answer too soon after the last one', () => {
    expect(acceptsPick(null, 0)).toBe(true);
    expect(acceptsPick(1000, 1000 + MIN_PICK_GAP_MS - 1)).toBe(false);
    expect(acceptsPick(1000, 1000 + MIN_PICK_GAP_MS)).toBe(true);
  });

  it('scores one a right answer and sends wrong ones and skips to the review', () => {
    let tally = emptyTally<string>();
    tally = tallyAnswer(tally, 'a', 'x', true);
    tally = tallyAnswer(tally, 'b', 'y', false);
    tally = tallyAnswer(tally, 'c', null, false);
    expect(tally).toEqual({
      answered: 3,
      correct: 1,
      wrong: 1,
      skipped: 1,
      missed: [
        { item: 'b', picked: 'y' },
        { item: 'c', picked: null },
      ],
    });
    expect(runDetail(tally.wrong, tally.skipped)).toBe('1 wrong, 1 skipped');
  });
});

describe('operators', () => {
  const bank = generateOperatorSession(seeded(7));

  it('generates puzzles with exactly one working option', () => {
    bank.forEach((level, index) => {
      for (const puzzle of level.slice(0, 20)) {
        expect(puzzle.level).toBe(index + 1);
        expect(puzzle.options).toHaveLength(OPERATOR_LEVELS[index].options);
        expect(new Set(puzzle.options).size).toBe(puzzle.options.length);
        expect(puzzle.options).toContain(puzzle.answer);
        const byLetter = new Map(
          puzzle.legend.map((entry) => [entry.letter, OPERATORS.find((op) => op.description === entry.description)!]),
        );
        const run = (input: string, stages: string[]) =>
          encodeRow(applyChain(decodeRow(input), stages.map((letter) => byLetter.get(letter)!)));
        const working = puzzle.options.filter((option) => {
          if (puzzle.ask === 'output') return run(puzzle.input!, puzzle.stages as string[]) === option;
          if (puzzle.ask === 'input') return run(option, puzzle.stages as string[]) === puzzle.output;
          const stages = puzzle.stages.map((stage) => stage ?? option);
          return run(puzzle.input!, stages) === puzzle.output;
        });
        expect(working).toEqual([puzzle.answer]);
      }
    });
  });

  it('walks the ladder as the site does: up on right, down on wrong, deepest kept', () => {
    let { ladder, puzzle } = startOperatorsLadder(bank);
    expect(ladder.level).toBe(OPERATOR_START_LEVEL);
    expect(puzzle).toBe(bank[0][0]);
    ({ ladder, puzzle } = answerOperatorsLadder(bank, ladder, true));
    expect(ladder).toMatchObject({ level: 2, deepest: 1, solved: 1 });
    expect(puzzle).toBe(bank[1][0]);
    ({ ladder, puzzle } = answerOperatorsLadder(bank, ladder, true));
    ({ ladder, puzzle } = answerOperatorsLadder(bank, ladder, false));
    expect(ladder).toMatchObject({ level: 2, deepest: 2, solved: 2 });
    expect(puzzle).toBe(bank[1][1]);
    ({ ladder, puzzle } = answerOperatorsLadder(bank, ladder, false));
    ({ ladder, puzzle } = answerOperatorsLadder(bank, ladder, false));
    expect(ladder.level).toBe(OPERATOR_START_LEVEL);
    expect(puzzle).toBe(bank[0][2]);
    for (let i = 0; i < 20; i += 1) ({ ladder } = answerOperatorsLadder(bank, ladder, true));
    expect(ladder.level).toBe(MAX_OPERATOR_LEVEL);
    expect(ladder.deepest).toBe(MAX_OPERATOR_LEVEL);
  });

  it('praises a backwards solve only from the level that asks for one', () => {
    expect(OPERATOR_LEVELS[OPERATORS_BACKWARDS_LEVEL - 1].ask).toBe('input');
    expect(operatorsNote(OPERATORS_BACKWARDS_LEVEL - 1)).toBeUndefined();
    expect(operatorsNote(OPERATORS_BACKWARDS_LEVEL)).toMatch(/backwards/);
  });
});

describe('inductive reasoning', () => {
  const items = generateInductiveSession(seeded(11));

  it('serves twenty items of nine tiles, each with one defensible odd tile', () => {
    expect(items).toHaveLength(INDUCTIVE_ITEM_COUNT);
    for (const item of items) {
      expect(item.tiles).toHaveLength(INDUCTIVE_TILE_COUNT);
      expect(new Set(item.tiles.map((tile) => tile.id)).size).toBe(INDUCTIVE_TILE_COUNT);
      expect(defensibleAnswers(item.tiles)).toEqual([item.answerId]);
      for (const tile of item.tiles) expect(TILE_LAYOUTS[tile.count]).toBeDefined();
    }
  });

  it('says what a missed item was', () => {
    const item = items[0];
    const wrong = item.tiles.find((tile) => tile.id !== item.answerId)!;
    expect(inductiveMissLine(item, null)).toBe('You skipped this one.');
    expect(inductiveMissLine(item, wrong.id)).toMatch(/^You picked \d (solid|hollow) /);
  });
});

describe('figure series', () => {
  const items = generateFigureSeriesSession(seeded(5));

  it('serves fifteen items with five distinct options and one right one', () => {
    expect(items).toHaveLength(FIGURE_SERIES_ITEM_COUNT);
    items.forEach((item) => {
      expect(item.options).toHaveLength(FIGURE_SERIES_OPTION_COUNT);
      const answer = item.options.find((option) => option.id === item.answer)!;
      const implied = item.panels.every(isGridPanel)
        ? determinedGrid(item.panels as GridPanel[])
        : determinedPanel(item.panels as Panel[]);
      expect(implied).not.toBeNull();
      expect(item.options.filter((option) => sameFigure(option.panel, implied!))).toEqual([answer]);
    });
    expect(items.filter((item) => item.tier >= FIRST_GRID_TIER).every((item) => item.panels.every(isGridPanel))).toBe(true);
  });

  it('lays grids three across and panels five across', () => {
    expect(figureColumns(FIGURE_EXAMPLE_PANELS)).toBe(5);
    expect(figureColumns(FIGURE_EXAMPLE_GRIDS)).toBe(3);
  });

  it('keeps the site examples consistent with their answers', () => {
    expect(determinedPanel(FIGURE_EXAMPLE_PANELS)).toEqual(FIGURE_EXAMPLE_ANSWER);
    expect(determinedGrid(FIGURE_EXAMPLE_GRIDS)).toEqual(FIGURE_EXAMPLE_GRID_ANSWER);
  });

  it('says what a missed item was', () => {
    const panelItem = items.find((item) => !item.panels.some(isGridPanel))!;
    const gridItem = items.find((item) => item.panels.some(isGridPanel))!;
    const wrongPanel = panelItem.options.find((option) => option.id !== panelItem.answer)!;
    const wrongGrid = gridItem.options.find((option) => option.id !== gridItem.answer)!;
    expect(figureMissLine(panelItem, null)).toBe('You skipped this one.');
    expect(figureMissLine(panelItem, wrongPanel.id)).toMatch(/^You picked (one|two|three|four|five) /);
    expect(figureMissLine(gridItem, wrongGrid.id)).toBe(
      `You picked option ${gridItem.options.indexOf(wrongGrid) + 1}.`,
    );
  });
});
