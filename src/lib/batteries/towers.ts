/**
 * Towers: the planning task candidates report in trading game batteries
 * (rearrange three towers of coloured floors to match a target, moving one
 * top floor at a time). It is the Tower of London task from the psychology
 * literature, a relative of the Tower of Hanoi without the size rule.
 *
 * Everything here is pure so the page stays a thin shell and the tests can
 * check that every level is solvable in exactly the moves it claims.
 */

/** A tower lists its floors from the ground up; a floor is a colour index. */
export type Tower = number[];
export type Towers = Tower[];

export const TOWER_COUNT = 3;
/** No tower holds more than this, which is what makes the later levels need planning. */
export const TOWER_CAPACITY = 4;

export interface TowersLevelSpec {
  floors: number;
  /** The fewest moves the level should take. */
  minMoves: number;
}

/** Ten levels, each a little longer than the last. */
export const TOWERS_LEVELS: TowersLevelSpec[] = [
  { floors: 3, minMoves: 2 },
  { floors: 3, minMoves: 3 },
  { floors: 4, minMoves: 3 },
  { floors: 4, minMoves: 4 },
  { floors: 4, minMoves: 5 },
  { floors: 5, minMoves: 5 },
  { floors: 5, minMoves: 6 },
  { floors: 5, minMoves: 7 },
  { floors: 5, minMoves: 8 },
  { floors: 5, minMoves: 9 },
];

export interface TowersLevel {
  start: Towers;
  target: Towers;
  minMoves: number;
  /** Seconds on the clock for this level. */
  seconds: number;
}

export const TOWERS_SOLVED_POINTS = 100;
export const TOWERS_EXTRA_MOVE_COST = 20;
export const TOWERS_SOLVED_FLOOR = 20;
export const TOWERS_SPEED_POINTS = 50;
export const TOWERS_MAX_SCORE = TOWERS_LEVELS.length * (TOWERS_SOLVED_POINTS + TOWERS_SPEED_POINTS);

export function levelSeconds(minMoves: number): number {
  return 15 + 5 * minMoves;
}

export function towersKey(towers: Towers): string {
  return towers.map((tower) => tower.join(',')).join('|');
}

export function sameTowers(a: Towers, b: Towers): boolean {
  return towersKey(a) === towersKey(b);
}

export function canMove(towers: Towers, from: number, to: number): boolean {
  if (from === to) return false;
  const source = towers[from];
  const destination = towers[to];
  if (!source || !destination) return false;
  return source.length > 0 && destination.length < TOWER_CAPACITY;
}

/** The towers after moving the top floor of one onto another, or null when that is not allowed. */
export function moveFloor(towers: Towers, from: number, to: number): Towers | null {
  if (!canMove(towers, from, to)) return null;
  const next = towers.map((tower) => [...tower]);
  next[to].push(next[from].pop() as number);
  return next;
}

/** Every arrangement reachable from the start, with the fewest moves to reach it. */
function distancesFrom(start: Towers): Map<string, { towers: Towers; moves: number }> {
  const seen = new Map<string, { towers: Towers; moves: number }>();
  seen.set(towersKey(start), { towers: start, moves: 0 });
  let frontier: Towers[] = [start];
  let moves = 0;
  while (frontier.length > 0) {
    moves += 1;
    const next: Towers[] = [];
    for (const towers of frontier) {
      for (let from = 0; from < TOWER_COUNT; from += 1) {
        for (let to = 0; to < TOWER_COUNT; to += 1) {
          const moved = moveFloor(towers, from, to);
          if (!moved) continue;
          const key = towersKey(moved);
          if (seen.has(key)) continue;
          seen.set(key, { towers: moved, moves });
          next.push(moved);
        }
      }
    }
    frontier = next;
  }
  return seen;
}

/** The fewest moves from one arrangement to another, or null when it cannot be reached. */
export function minimumMoves(start: Towers, target: Towers): number | null {
  return distancesFrom(start).get(towersKey(target))?.moves ?? null;
}

function randomStart(floors: number, random: () => number): Towers {
  const order = Array.from({ length: floors }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const towers: Towers = Array.from({ length: TOWER_COUNT }, () => []);
  for (const floor of order) {
    const open = towers.filter((tower) => tower.length < TOWER_CAPACITY);
    open[Math.floor(random() * open.length)].push(floor);
  }
  return towers;
}

/**
 * A fresh level: a random start, and a target that is exactly the asked
 * number of moves away by the shortest route. If nothing sits that far from
 * this start, the farthest arrangement stands in and the level says so in
 * its own minMoves.
 */
export function generateLevel(
  spec: TowersLevelSpec,
  random: () => number = Math.random,
): TowersLevel {
  const start = randomStart(spec.floors, random);
  const reachable = [...distancesFrom(start).values()];
  const farthest = reachable.reduce((most, state) => Math.max(most, state.moves), 0);
  const minMoves = Math.min(spec.minMoves, farthest);
  const candidates = reachable.filter((state) => state.moves === minMoves);
  const target = candidates[Math.floor(random() * candidates.length)].towers;
  return { start, target, minMoves, seconds: levelSeconds(minMoves) };
}

export function generateRun(random: () => number = Math.random): TowersLevel[] {
  return TOWERS_LEVELS.map((spec) => generateLevel(spec, random));
}

/**
 * Points for one level. Nothing unless it was solved; a solve in the fewest
 * moves is worth the full hundred and each move over costs twenty, down to a
 * floor, with up to fifty more for the share of the clock left.
 */
export function levelPoints(result: {
  solved: boolean;
  moves: number;
  minMoves: number;
  secondsLeft: number;
  seconds: number;
}): number {
  if (!result.solved) return 0;
  const extra = Math.max(0, result.moves - result.minMoves);
  const movePoints = Math.max(
    TOWERS_SOLVED_FLOOR,
    TOWERS_SOLVED_POINTS - TOWERS_EXTRA_MOVE_COST * extra,
  );
  const share = Math.min(1, Math.max(0, result.secondsLeft / result.seconds));
  return movePoints + Math.round(TOWERS_SPEED_POINTS * share);
}
