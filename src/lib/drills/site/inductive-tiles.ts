/**
 * How an inductive reasoning tile is drawn: the palette, where the shapes sit,
 * and the geometry that turns a shape name into points.
 *
 * Separate from inductive-reasoning.ts, which decides what a tile *is*, and
 * from the drill component, which decides what to do with a click. It lives in
 * lib rather than beside the component because the spacing here has a property
 * that has to hold and therefore has to be tested: two shapes on one tile must
 * never touch. Count is something the rules hang on, so two shapes that read
 * as one are a wrong answer waiting to happen.
 */

import { SHAPE_SIDES, type TileColour, type TileShape } from "./inductive-reasoning";

/**
 * Tile colours, fixed rather than themed.
 *
 * Colour is one of the properties a rule can hang on, so these have to mean
 * the same thing in light and dark mode, and they have to stay separable to
 * someone who cannot tell red from green. They are spread across lightness as
 * well as hue for that reason, amber reading lightest and blue darkest, so hue
 * is not the only thing telling them apart.
 *
 * The other constraint is the ground. A hollow shape is an outline on the card
 * and a solid one carries its mark punched out in the card colour, so every
 * one of these has to stay visible against both the light card and the dark
 * one, which rules out anything at either extreme. Purple was picked over a
 * darker violet for that reason: the darker one read well on white and all but
 * vanished on the dark card. The test pins the floor.
 */
export const COLOUR_HEX: Record<TileColour, string> = {
  blue: "#2563eb",
  amber: "#f59e0b",
  emerald: "#10b981",
  rose: "#f43f5e",
  slate: "#94a3b8",
  purple: "#a855f7",
};

/** Width of a hollow outline. Half of it sits outside the radius. */
export const TILE_STROKE = 6;

export interface TileSlot {
  x: number;
  y: number;
  /** Circumradius: a circle and a diamond both reach it, a square does not. */
  r: number;
}

/**
 * Where the shapes sit for each count, in a 100 by 100 tile.
 *
 * Slots are placed so two neighbours stay clear of each other once a hollow
 * outline has widened both by half the stroke. The old spacing left them
 * exactly tangent, so two hollow diamonds at a count of two fused into one X
 * and three pentagons ran together along the bottom. `slotsAreClear` is the
 * property, and the test asserts that rather than these numbers, so they can
 * be nudged without rewriting it.
 */
export const TILE_LAYOUTS: Record<number, TileSlot[]> = {
  1: [{ x: 50, y: 50, r: 27 }],
  2: [
    { x: 28, y: 50, r: 17 },
    { x: 72, y: 50, r: 17 },
  ],
  3: [
    { x: 50, y: 28, r: 15 },
    { x: 29, y: 68, r: 15 },
    { x: 71, y: 68, r: 15 },
  ],
  4: [
    { x: 29, y: 29, r: 15 },
    { x: 71, y: 29, r: 15 },
    { x: 29, y: 71, r: 15 },
    { x: 71, y: 71, r: 15 },
  ],
};

/** Visible gap to leave between two stroked outlines, in tile units. */
const CLEARANCE = 2;

/**
 * Whether every pair of slots in a layout stays apart once stroked, and every
 * slot stays inside the tile.
 *
 * Measured on the circumradius, so it holds for the roundest shape in the set
 * and therefore for all of them: a square or a pentagon sits inside the circle
 * this checks. Conservative on purpose. A rule about how many shapes there are
 * is only as good as the drawing being countable.
 */
export function slotsAreClear(slots: readonly TileSlot[]): boolean {
  const reach = (slot: TileSlot) => slot.r + TILE_STROKE / 2;
  for (const slot of slots) {
    const edge = reach(slot);
    if (slot.x - edge < 0 || slot.x + edge > 100) return false;
    if (slot.y - edge < 0 || slot.y + edge > 100) return false;
  }
  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      const apart = Math.hypot(slots[i].x - slots[j].x, slots[i].y - slots[j].y);
      if (apart < reach(slots[i]) + reach(slots[j]) + CLEARANCE) return false;
    }
  }
  return true;
}

/** Where the first vertex sits, which is what separates a diamond from a square. */
const START_ANGLE: Record<TileShape, number> = {
  circle: 0,
  triangle: -90,
  square: -45,
  diamond: -90,
  pentagon: -90,
  hexagon: -90,
};

/** The points of a shape, drawn around a slot. Circles are not polygons. */
export function shapePoints(shape: TileShape, slot: TileSlot): string {
  const sides = SHAPE_SIDES[shape];
  return Array.from({ length: sides }, (_, i) => {
    const angle = ((START_ANGLE[shape] + (360 / sides) * i) * Math.PI) / 180;
    return `${(slot.x + slot.r * Math.cos(angle)).toFixed(2)},${(
      slot.y +
      slot.r * Math.sin(angle)
    ).toFixed(2)}`;
  }).join(" ");
}
