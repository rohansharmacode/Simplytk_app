
import {
  generateRun,
  levelPoints,
  minimumMoves,
  moveFloor,
  TOWER_CAPACITY,
  TOWER_COUNT,
  TOWERS_LEVELS,
  TOWERS_MAX_SCORE,
} from '../batteries/towers';
import { towersSummary } from '../batteries/towers-summary';

/** A small seeded generator so a failure can be reproduced. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('towers', () => {
  it('builds every level at exactly the length it asks for', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const run = generateRun(seeded(seed));
      expect(run).toHaveLength(TOWERS_LEVELS.length);
      run.forEach((level, index) => {
        const spec = TOWERS_LEVELS[index];
        expect(level.minMoves).toBe(spec.minMoves);
        expect(minimumMoves(level.start, level.target)).toBe(spec.minMoves);
        expect(level.start).toHaveLength(TOWER_COUNT);
        expect(level.start.flat().sort()).toEqual(Array.from({ length: spec.floors }, (_, i) => i));
        for (const tower of [...level.start, ...level.target]) {
          expect(tower.length).toBeLessThanOrEqual(TOWER_CAPACITY);
        }
      });
    }
  });

  it('moves only a top floor, and never onto a full tower or its own', () => {
    const towers = [[0, 1, 2, 3], [4], []];
    expect(moveFloor(towers, 0, 2)).toEqual([[0, 1, 2], [4], [3]]);
    expect(moveFloor(towers, 1, 0)).toBeNull();
    expect(moveFloor(towers, 2, 1)).toBeNull();
    expect(moveFloor(towers, 1, 1)).toBeNull();
    expect(towers).toEqual([[0, 1, 2, 3], [4], []]);
  });

  it('scores the fewest moves highest and an unsolved level at nothing', () => {
    const base = { minMoves: 4, seconds: 40 };
    expect(levelPoints({ ...base, solved: false, moves: 9, secondsLeft: 0 })).toBe(0);
    expect(levelPoints({ ...base, solved: true, moves: 4, secondsLeft: 40 })).toBe(150);
    expect(levelPoints({ ...base, solved: true, moves: 4, secondsLeft: 20 })).toBe(125);
    expect(levelPoints({ ...base, solved: true, moves: 6, secondsLeft: 0 })).toBe(60);
    expect(levelPoints({ ...base, solved: true, moves: 30, secondsLeft: 0 })).toBe(20);
  });

  it('reaches its ceiling on a perfect run', () => {
    expect(TOWERS_MAX_SCORE).toBe(1500);
  });
});

describe('towers summary', () => {
  it('totals the levels and reads solved, optimal and planning time', () => {
    expect(
      towersSummary([
        { solved: true, moves: 2, minMoves: 2, planning: 2, points: 150 },
        { solved: true, moves: 5, minMoves: 3, planning: 4, points: 90 },
        { solved: false, moves: 0, minMoves: 3, planning: null, points: 0 },
      ]),
    ).toEqual({ total: 240, detail: '2/3 solved, 1 optimal, 3.0s planning.' });
    expect(towersSummary([{ solved: false, moves: 0, minMoves: 2, planning: null, points: 0 }]).detail).toBe(
      '0/1 solved, 0 optimal.',
    );
  });
});
