import { formatPoints } from './progress';
import { KINGDOMS, kingdomIndexFor, nextKingdomFor, type Kingdom, type KingdomId } from './kingdoms';

/**
 * The quest as islands, after simplytk.com's QuestIslands: one floating island per
 * university in a swipeable row, yours in the middle and the next peeking in at the edge,
 * a dotted arc between them, the name and points under it and the row of dots under that.
 * The islands are pictures rendered from the site's own three.js scene
 * (assets/images/quest); this file holds where things sit on those pictures and the words.
 * Pure data and arithmetic; the drawing is in src/components/kingdoms/quest-islands.tsx.
 */

/**
 * Where each picture's island sits, as shares of its square frame, measured from the
 * renders: the rim's height and its left and right ends (where the arcs meet it), and the
 * centre of the glowing diamond the site floats above your island.
 */
export type IslandFrame = {
  rimY: number;
  rimLeft: number;
  rimRight: number;
  beaconX: number;
  beaconY: number;
  /** The diamond's picture, as a share of the island's frame. */
  beaconSize: number;
};

export const ISLAND_FRAMES: Record<KingdomId, IslandFrame> = {
  oxbridge: { rimY: 0.388, rimLeft: 0.233, rimRight: 0.758, beaconX: 0.49, beaconY: 0.022, beaconSize: 0.229 },
  koxbridge: { rimY: 0.405, rimLeft: 0.228, rimRight: 0.748, beaconX: 0.49, beaconY: -0.024, beaconSize: 0.229 },
  oxbrimp: { rimY: 0.415, rimLeft: 0.225, rimRight: 0.753, beaconX: 0.49, beaconY: -0.11, beaconSize: 0.229 },
  woxbridge: { rimY: 0.427, rimLeft: 0.22, rimRight: 0.757, beaconX: 0.49, beaconY: -0.016, beaconSize: 0.229 },
  mimperial: { rimY: 0.438, rimLeft: 0.217, rimRight: 0.762, beaconX: 0.49, beaconY: -0.005, beaconSize: 0.229 },
  stanbridge: { rimY: 0.448, rimLeft: 0.213, rimRight: 0.765, beaconX: 0.49, beaconY: 0.067, beaconSize: 0.229 },
  harvford: { rimY: 0.458, rimLeft: 0.208, rimRight: 0.768, beaconX: 0.49, beaconY: -0.073, beaconSize: 0.229 },
  derbypool: { rimY: 0.493, rimLeft: 0.2, rimRight: 0.773, beaconX: 0.49, beaconY: -0.098, beaconSize: 0.229 },
};

/** The line above the islands: the points to the next university, as the site's summary. */
export function questHeadline(points: number): string {
  const next = nextKingdomFor(points);
  return next ? `${formatPoints(next.points)} points to ${next.kingdom.name}` : 'Every university is yours';
}

/**
 * The line under an island's name, as the site's: a university reached shows what it
 * took, one ahead what is left.
 */
export function islandStatus(kingdom: Kingdom, points: number): string {
  const total = Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0;
  return total >= kingdom.min
    ? `${formatPoints(kingdom.min)} points`
    : `${formatPoints(kingdom.min - total)} points to go`;
}

/** What a screen reader hears for one island. */
export function islandLabel(kingdom: Kingdom, points: number): string {
  const here = kingdomIndexFor(points);
  const index = KINGDOMS.indexOf(kingdom);
  if (index === here) return `${kingdom.name}, your university, title ${kingdom.title}`;
  if (index < here) return `${kingdom.name}, unlocked, title ${kingdom.title}`;
  return `${kingdom.name}, locked, ${islandStatus(kingdom, points)}, gives the title ${kingdom.title}`;
}

/** The island a scroll offset rests on, for a row whose islands are `step` apart. */
export function islandAt(offset: number, step: number): number {
  if (!(step > 0) || !Number.isFinite(offset)) return 0;
  return Math.min(KINGDOMS.length - 1, Math.max(0, Math.round(offset / step)));
}

/** How many pictures each reached island has around its turn (assets/images/quest/spin). */
export const SPIN_FRAMES = 24;
/** How far a finger moves, in points, to turn the island on by one picture. */
export const SPIN_STEP = 12;

/** A picture's number brought round into 0 to SPIN_FRAMES - 1, either way. */
export function wrapFrame(frame: number): number {
  'worklet';
  if (!Number.isFinite(frame)) return 0;
  const whole = Math.round(frame);
  return ((whole % SPIN_FRAMES) + SPIN_FRAMES) % SPIN_FRAMES;
}

/**
 * The picture an island shows while a finger turns it: the one it showed when the drag
 * began, moved on a picture for every SPIN_STEP points across (right turns it the way the
 * site's drag does), wrapping round past the last.
 */
export function spinFrame(start: number, translationX: number): number {
  'worklet';
  if (!Number.isFinite(translationX)) return wrapFrame(start);
  return wrapFrame(wrapFrame(start) + Math.trunc(translationX / SPIN_STEP));
}

/**
 * The dotted arc from island `index` to the next, as an SVG path in the row's own space:
 * islands `step` apart with their centres at `step / 2 + index * step` across, each picture
 * `size` square with its top at `top`. It leaves the first rim's right end and lands on
 * the next rim's left end, bowing upwards as the site's glowing arcs do.
 */
export function arcPath(index: number, step: number, size: number, top: number): string {
  const from = KINGDOMS[index];
  const to = KINGDOMS[index + 1];
  if (!from || !to) return '';
  const a = ISLAND_FRAMES[from.id];
  const b = ISLAND_FRAMES[to.id];
  const left = (i: number) => step / 2 + i * step - size / 2;
  const x1 = left(index) + a.rimRight * size;
  const y1 = top + a.rimY * size;
  const x2 = left(index + 1) + b.rimLeft * size;
  const y2 = top + b.rimY * size;
  const cx = (x1 + x2) / 2;
  const cy = Math.min(y1, y2) - Math.max(12, (x2 - x1) * 0.28);
  return `M${r(x1)} ${r(y1)}Q${r(cx)} ${r(cy)} ${r(x2)} ${r(y2)}`;
}

function r(value: number): number {
  return Math.round(value * 10) / 10;
}
