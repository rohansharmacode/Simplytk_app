import { freshestFirst } from '../drills/bank-rotation';
import { digitMatchSummary } from '../drills/digit-match';
import { figureShapes, gridGapShapes, panelShapes, tileShapes } from '../drills/figures';
import { generateFigureSeriesSession, isGridPanel } from '../drills/figure-series';
import { GRID_GAP_SHAPES } from '../drills/grid-gap';
import { generateInductiveSession } from '../drills/inductive-reasoning';
import { cellKey, corridorsFor, pieceColour, solutionMoves, solutionStep } from '../drills/motion-board';
import { applyMove, generateMotionSession, isSolved, startPositions, type MotionPuzzle } from '../drills/motion-puzzle';
import { generateSituationalSession, SITUATIONAL_BANK, SITUATIONAL_SESSION_COUNT } from '../drills/situational-strengths';
import {
  centreOf,
  fanTriangles,
  outlineSegments,
  parsePoints,
  triangleBox,
  triangleBoxCorners,
  type Point,
} from '../drills/vector';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whether two triangles have the same corners, in any order. */
function sameTriangle(a: Point[], b: Point[]) {
  const key = (p: Point) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
  return [...a.map(key)].sort().join(' ') === [...b.map(key)].sort().join(' ');
}

describe('vector drawing', () => {
  it('parses an SVG points attribute', () => {
    expect(parsePoints(' 50,12 61.5,38\n89,40 ')).toEqual([
      { x: 50, y: 12 },
      { x: 61.5, y: 38 },
      { x: 89, y: 40 },
    ]);
  });

  it('places a border-trick triangle exactly on the corners it was given, any way round', () => {
    const random = seeded(3);
    for (let n = 0; n < 500; n++) {
      const corners = Array.from({ length: 3 }, () => ({ x: random() * 100, y: random() * 100 }));
      const box = triangleBox(corners[0], corners[1], corners[2]);
      if (!box) continue;
      expect(box.borderLeft).toBeGreaterThanOrEqual(0);
      expect(box.borderRight).toBeGreaterThanOrEqual(0);
      expect(box.borderBottom).toBeGreaterThan(0);
      expect(sameTriangle(triangleBoxCorners(box), corners)).toBe(true);
    }
  });

  it('skips a triangle with no area', () => {
    expect(triangleBox({ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 })).toBeNull();
  });

  it('fans a star from its centre and outlines every edge', () => {
    const star = gridGapShapes('star')[0];
    if (star.kind !== 'polygon') throw new Error('star is a polygon');
    expect(fanTriangles(star.points)).toHaveLength(10);
    const centre = centreOf(star.points);
    expect(centre.x).toBeCloseTo(50, 0);
    const edges = outlineSegments(star.points);
    expect(edges).toHaveLength(10);
    for (const edge of edges) expect(edge.length).toBeGreaterThan(0);
  });
});

describe('figures', () => {
  it('draws one shape per count on a tile, plus a mark when it has one', () => {
    for (const item of generateInductiveSession(seeded(1))) {
      for (const tile of item.tiles) {
        const shapes = tileShapes(tile, '#fff');
        expect(shapes).toHaveLength(tile.count * (tile.mark === 'none' ? 1 : 2));
        // Hollow shapes are outlines, solid ones are filled.
        const body = shapes[0];
        if (body.kind === 'rect') throw new Error('a tile shape is never a rect');
        expect(tile.fill === 'solid' ? !!body.fill : !!body.stroke).toBe(true);
      }
    }
  });

  it('draws every figure series panel and grid', () => {
    for (const item of generateFigureSeriesSession(seeded(2))) {
      for (const figure of [...item.panels, ...item.options.map((o) => o.panel)]) {
        const shapes = figureShapes(figure, '#000');
        if (isGridPanel(figure)) expect(shapes).toHaveLength(figure.cells.filter(Boolean).length);
        else expect(shapes).toHaveLength(figure.count + (figure.marker === null ? 0 : 1));
      }
    }
    const dotted = panelShapes({ shape: 'square', count: 2, fill: 'hollow', colour: 'rose', marker: 1 }, '#123456');
    expect(dotted.at(-1)).toMatchObject({ kind: 'circle', fill: '#123456' });
  });

  it("draws Grid Gap's five shapes in their fixed colours", () => {
    for (const { key, colour } of GRID_GAP_SHAPES) {
      const [shape] = gridGapShapes(key);
      expect(shape.kind === 'rect' ? shape.fill : shape.fill).toBe(colour);
    }
  });
});

describe('motion board', () => {
  const puzzle: MotionPuzzle = {
    size: 6,
    walls: [{ row: 2, col: 0 }],
    target: { row: 0, col: 5 },
    pieces: [
      { kind: 'ball', row: 0, col: 0, height: 1, width: 1 },
      { kind: 'block', row: 0, col: 2, height: 2, width: 1 },
    ],
    optimal: 2,
    solution: ['1D1', '0R5'],
  };

  it('offers the squares a selected piece can slide to, named by its leading edge', () => {
    const start = startPositions(puzzle);
    const ball = corridorsFor(puzzle, start, 0);
    expect([...ball.keys()].sort()).toEqual([cellKey(0, 1), cellKey(1, 0)].sort());
    const block = corridorsFor(puzzle, start, 1);
    // The 2 by 1 block slides down until its bottom edge reaches row 5.
    expect(block.get(cellKey(2, 2))).toEqual({ piece: 1, dir: 'D', steps: 1 });
    expect(block.get(cellKey(5, 2))).toEqual({ piece: 1, dir: 'D', steps: 4 });
    for (const move of block.values()) expect(applyMove(puzzle, start, move)).not.toBeNull();
  });

  it('steps through the stored solution to a solved board', () => {
    expect(solutionMoves(puzzle)).toHaveLength(2);
    expect(solutionStep(puzzle, 0).positions).toEqual(startPositions(puzzle));
    const done = solutionStep(puzzle, 99);
    expect(done.step).toBe(2);
    expect(isSolved(puzzle, done.positions)).toBe(true);
    for (const banked of generateMotionSession(seeded(4)).slice(0, 10)) {
      expect(isSolved(banked, solutionStep(banked, banked.solution.length).positions)).toBe(true);
    }
  });

  it('colours the ball and the blocks by size', () => {
    expect(pieceColour(puzzle.pieces[0])).toBe('#f43f5e');
    expect(pieceColour(puzzle.pieces[1])).toBe('#fbbf24');
  });
});

describe('digit match result', () => {
  it('floors the total at zero and words the result as the site does', () => {
    expect(digitMatchSummary([{ outcome: 'wrong', taken: 1, points: -5 }])).toEqual({
      total: 0,
      detail: '0 right, 1 wrong, 0 timed out. Check before you tap.',
    });
    expect(
      digitMatchSummary([
        { outcome: 'right', taken: 1, points: 18 },
        { outcome: 'right', taken: 2, points: 14 },
      ]),
    ).toEqual({ total: 32, detail: '2 right, 0 wrong, 0 timed out, 1.5s per right answer. Accurate. Now push the speed.' });
  });
});

describe('situational strengths rotation', () => {
  it('draws the scenarios met longest ago first', () => {
    const first = generateSituationalSession(seeded(5)).map((item) => item.id);
    const second = generateSituationalSession(seeded(6), [first]).map((item) => item.id);
    const fresh = SITUATIONAL_BANK.length - SITUATIONAL_SESSION_COUNT;
    const repeats = second.filter((id) => first.includes(id)).length;
    expect(repeats).toBe(Math.max(0, SITUATIONAL_SESSION_COUNT - fresh));
  });

  it('keeps every item when reordering', () => {
    const bank = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(freshestFirst(bank, [['a']], seeded(1)).map((i) => i.id).sort()).toEqual(['a', 'b', 'c']);
    expect(freshestFirst(bank, [['a']], seeded(1)).at(-1)?.id).toBe('a');
  });
});
