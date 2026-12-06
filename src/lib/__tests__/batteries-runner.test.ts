import { canAppend, checkNumberBox, numberBoxSource, numberBoxText, tileUsed, type NumberBoxToken } from '@/lib/batteries/number-box';
import { breakdownBars, clampPoints, formatSeconds, minutesLabel, pct, strongRun, totalPoints } from '@/lib/batteries/runner';
import { shapePieces, spanAt, verticalExtent, type ShapeKind } from '@/lib/batteries/shapes';
import type { NumberBoxPuzzle } from '@/lib/batteries/battery-games';

describe('runner', () => {
  it('clamps points to whole numbers between zero and the ceiling', () => {
    expect(clampPoints(12.6, 20)).toBe(13);
    expect(clampPoints(-4, 20)).toBe(0);
    expect(clampPoints(99, 20)).toBe(20);
    expect(clampPoints(Number.NaN, 20)).toBe(0);
  });

  it('totals results and strong runs', () => {
    expect(totalPoints([{ key: 'a', points: 3 }, { key: 'b', points: 4 }])).toBe(7);
    expect(strongRun([{ maxPoints: 10 }, { maxPoints: 15 }])).toBe(25);
  });

  it('draws bars against 100% until a game passes its strong run', () => {
    const games = [
      { key: 'a', maxPoints: 10 },
      { key: 'b', maxPoints: 10 },
    ];
    expect(breakdownBars([{ key: 'a', points: 5 }, { key: 'b', points: 10 }], games)).toEqual([
      { key: 'a', fill: 0.5, mark: null },
      { key: 'b', fill: 1, mark: null },
    ]);
    const over = breakdownBars([{ key: 'a', points: 5 }, { key: 'b', points: 20 }], games);
    expect(over[0].fill).toBeCloseTo(0.25);
    expect(over[1].fill).toBe(1);
    expect(over[1].mark).toBeCloseTo(0.5);
  });

  it('formats clocks, minutes and shares', () => {
    expect(formatSeconds(65)).toBe('1:05');
    expect(formatSeconds(0.2)).toBe('0:01');
    expect(formatSeconds(-3)).toBe('0:00');
    expect(minutesLabel(10)).toBe('~1 min');
    expect(minutesLabel(150)).toBe('~3 min');
    expect(pct(0.456)).toBe('46%');
  });
});

describe('shapes', () => {
  const kinds: ShapeKind[] = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'hexagon'];

  it('keeps every shape inside the unit box', () => {
    for (const kind of kinds) {
      const [top, bottom] = verticalExtent(kind);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(1);
      for (const piece of shapePieces(kind, 'solid')) {
        expect(piece.x).toBeGreaterThanOrEqual(-1e-9);
        expect(piece.x + piece.w).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
  });

  it('spans a circle fully across its middle and not at all outside it', () => {
    expect(spanAt('circle', 0.5)).toEqual([0, 1]);
    expect(spanAt('circle', 1.2)).toBeNull();
  });

  it('draws one piece a row when solid and two side strokes when hollow', () => {
    const solid = shapePieces('square', 'solid', 24);
    const hollow = shapePieces('square', 'hollow', 24);
    expect(solid.length).toBeLessThanOrEqual(24);
    expect(hollow.length).toBeGreaterThan(solid.length);
    const middle = hollow.filter((piece) => Math.abs(piece.y - 0.5) < 0.03);
    expect(middle.every((piece) => piece.w < 0.2)).toBe(true);
  });
});

describe('number box', () => {
  const puzzle = { numbers: [2, 3, 4, 6], target: 24 } as NumberBoxPuzzle;
  const n = (tile: number): NumberBoxToken => ({ kind: 'number', tile });
  const op = (value: '+' | '-' | '×' | '÷' | '(' | ')'): NumberBoxToken => ({ kind: 'op', value });

  it('only lets a tile in once, and never two values in a row', () => {
    expect(canAppend([], n(0))).toBe(true);
    expect(canAppend([n(0)], n(1))).toBe(false);
    expect(canAppend([n(0), op('+')], n(0))).toBe(false);
    expect(tileUsed([n(0), op('+')], 0)).toBe(true);
    expect(canAppend([], op('×'))).toBe(false);
    expect(canAppend([], op('-'))).toBe(true);
    expect(canAppend([op('('), n(0)], op(')'))).toBe(true);
    expect(canAppend([n(0)], op(')'))).toBe(false);
  });

  it('writes the expression for show and for the parser', () => {
    const tokens = [op('('), n(1), op('-'), n(0), op(')'), op('×'), n(3), op('×'), n(2)];
    expect(numberBoxText(puzzle, tokens)).toBe('(3 - 2) × 6 × 4');
    expect(numberBoxSource(puzzle, tokens)).toBe('(3-2)*6*4');
    expect(checkNumberBox(puzzle, numberBoxSource(puzzle, tokens))).toEqual({ solved: true });
  });

  it('uses the site wording when the answer is wrong', () => {
    expect(checkNumberBox(puzzle, '2*3')).toEqual({ solved: false, message: 'Use each of the four numbers exactly once.' });
    expect(checkNumberBox(puzzle, '2+3+4+6')).toEqual({ solved: false, message: 'That comes to 15.' });
  });
});
