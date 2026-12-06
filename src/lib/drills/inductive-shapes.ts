/**
 * Shape geometry for the shape drills (Inductive Reasoning, Figure Series, Operators), built
 * from plain views because the app has no SVG renderer.
 *
 * The site draws each shape as an SVG polygon around a slot (centre and circumradius, in a
 * 100 by 100 box: see site/inductive-tiles.ts). Here each shape is split into parts a view
 * can draw on its own: a rectangle (rounded into a circle when asked), an outlined
 * rectangle, an isosceles triangle and a trapezoid (both the CSS border trick). The parts
 * land on the same vertices as the site's polygons, which the tests check, so counts, sides
 * and sizes read the same on the phone as on the website.
 *
 * Pure, so it is unit tested; src/components/drills/inductive-tile.tsx turns parts into views.
 */

import type { TileShape } from './site/inductive-reasoning';
import type { TileSlot } from './site/inductive-tiles';

/** Every shape any of the three drills draws. */
export type ShapeName = TileShape | 'star' | 'cross';

/** A filled rectangle centred on (cx, cy), turned by `rotate` degrees. `round` makes it an ellipse. */
export type RectPart = {
  kind: 'rect';
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotate: number;
  round?: boolean;
};

/** An outline: a rectangle with a border `stroke` wide drawn inside its edge. */
export type RingPart = {
  kind: 'ring';
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotate: number;
  stroke: number;
  round?: boolean;
};

/**
 * An isosceles triangle. Unturned, its apex points up and its box (2 * halfBase wide,
 * `height` tall) is centred on (cx, cy).
 */
export type TrianglePart = {
  kind: 'triangle';
  cx: number;
  cy: number;
  halfBase: number;
  height: number;
  rotate: number;
};

/** A trapezoid, `top` wide at the top and `bottom` wide at the bottom, its box centred on (cx, cy). */
export type TrapezoidPart = {
  kind: 'trapezoid';
  cx: number;
  cy: number;
  top: number;
  bottom: number;
  height: number;
  rotate: number;
};

export type ShapePart = RectPart | RingPart | TrianglePart | TrapezoidPart;

/** Sides per regular polygon (as in the site's SHAPE_SIDES) and where its first vertex sits. */
const POLYGONS: Partial<Record<ShapeName, { sides: number; start: number }>> = {
  triangle: { sides: 3, start: -90 },
  square: { sides: 4, start: -45 },
  diamond: { sides: 4, start: -90 },
  pentagon: { sides: 5, start: -90 },
  hexagon: { sides: 6, start: -90 },
};

/** How far in a star's inner points sit, and half a cross arm's width, as on the site. */
const STAR_INNER = 0.45;
const CROSS_ARM = 0.36;

/**
 * Parts that touch overlap by this much, in box units, so no hairline of the background
 * shows along the join once the views are rounded to pixels.
 */
const OVERLAP = 0.4;

const RAD = Math.PI / 180;

export type Point = { x: number; y: number };

/** The vertices of a regular polygon shape around a slot, as the site's `shapePoints` places them. */
export function polygonVertices(shape: ShapeName, slot: TileSlot): Point[] {
  const polygon = POLYGONS[shape];
  if (!polygon) return [];
  return Array.from({ length: polygon.sides }, (_, i) => {
    const angle = (polygon.start + (360 / polygon.sides) * i) * RAD;
    return { x: slot.x + slot.r * Math.cos(angle), y: slot.y + slot.r * Math.sin(angle) };
  });
}

/** Turns parts round `centre` by `degrees`, moving each part's centre and adding to its own turn. */
export function rotateParts(parts: ShapePart[], centre: Point, degrees: number): ShapePart[] {
  if (degrees % 360 === 0) return parts;
  const cos = Math.cos(degrees * RAD);
  const sin = Math.sin(degrees * RAD);
  return parts.map((part) => {
    const dx = part.cx - centre.x;
    const dy = part.cy - centre.y;
    return {
      ...part,
      cx: centre.x + dx * cos - dy * sin,
      cy: centre.y + dx * sin + dy * cos,
      rotate: part.rotate + degrees,
    };
  });
}

/** A solid pentagon with a vertex at the top: a triangle on a trapezoid. */
function solidPentagon({ x, y, r }: TileSlot): ShapePart[] {
  const shoulderX = r * Math.cos(18 * RAD); // 0.951 r
  const shoulderY = -r * Math.sin(18 * RAD); // -0.309 r
  const footX = r * Math.cos(54 * RAD); // 0.588 r
  const footY = r * Math.sin(54 * RAD); // 0.809 r
  const capHeight = shoulderY + r;
  const bodyTop = shoulderY - OVERLAP;
  return [
    { kind: 'triangle', cx: x, cy: y - r + capHeight / 2, halfBase: shoulderX, height: capHeight, rotate: 0 },
    {
      kind: 'trapezoid',
      cx: x,
      cy: y + (bodyTop + footY) / 2,
      top: 2 * shoulderX,
      bottom: 2 * footX,
      height: footY - bodyTop,
      rotate: 0,
    },
  ];
}

/** A solid hexagon with a vertex at the top: a rectangle with a triangle above and below. */
function solidHexagon({ x, y, r }: TileSlot): ShapePart[] {
  const halfWidth = r * Math.cos(30 * RAD); // 0.866 r
  const cap = r / 2;
  return [
    { kind: 'rect', cx: x, cy: y, w: 2 * halfWidth, h: r + 2 * OVERLAP, rotate: 0 },
    { kind: 'triangle', cx: x, cy: y - r + cap / 2, halfBase: halfWidth, height: cap, rotate: 0 },
    { kind: 'triangle', cx: x, cy: y + r - cap / 2, halfBase: halfWidth, height: cap, rotate: 180 },
  ];
}

/** A solid five pointed star: a pentagon of the inner points with a triangle on each edge. */
function solidStar({ x, y, r }: TileSlot): ShapePart[] {
  const inner = r * STAR_INNER;
  // The inner points sit at -54 degrees and every 72 from there, which is a pentagon with
  // a vertex at the bottom: the upright one, turned half way round.
  const core = rotateParts(solidPentagon({ x, y, r: inner }), { x, y }, 180);
  const baseFromCentre = inner * Math.cos(36 * RAD);
  const halfBase = inner * Math.sin(36 * RAD);
  const height = r - baseFromCentre;
  // Each point reaches a little into the core, widening along the core's own edges, so it
  // overlaps the pentagon without poking out of the star.
  const reach = height + OVERLAP * 2;
  const point: TrianglePart = {
    kind: 'triangle',
    cx: x,
    cy: y - r + reach / 2,
    halfBase: (halfBase * reach) / height,
    height: reach,
    rotate: 0,
  };
  const points = [0, 1, 2, 3, 4].flatMap((k) => rotateParts([point], { x, y }, 72 * k));
  return [...core, ...points];
}

/** A cross of two bars, with arms as wide as the site's. */
function solidCross({ x, y, r }: TileSlot): ShapePart[] {
  const arm = 2 * r * CROSS_ARM;
  return [
    { kind: 'rect', cx: x, cy: y, w: 2 * r, h: arm, rotate: 0 },
    { kind: 'rect', cx: x, cy: y, w: arm, h: 2 * r, rotate: 0 },
  ];
}

/**
 * An outline of a polygon: a bar along each edge and a round join at each vertex, so the
 * corners stay closed whatever the angle.
 */
function polygonOutline(vertices: Point[], stroke: number): ShapePart[] {
  const parts: ShapePart[] = [];
  vertices.forEach((from, i) => {
    const to = vertices[(i + 1) % vertices.length];
    parts.push({
      kind: 'rect',
      cx: (from.x + to.x) / 2,
      cy: (from.y + to.y) / 2,
      w: Math.hypot(to.x - from.x, to.y - from.y),
      h: stroke,
      rotate: Math.atan2(to.y - from.y, to.x - from.x) / RAD,
    });
  });
  for (const vertex of vertices) {
    parts.push({ kind: 'rect', cx: vertex.x, cy: vertex.y, w: stroke, h: stroke, rotate: 0, round: true });
  }
  return parts;
}

/**
 * The parts that draw `shape` around `slot`: filled when `stroke` is 0 or left out, else an
 * outline `stroke` wide centred on the edge (half inside, half outside, as SVG strokes are).
 * Stars and crosses are only ever drawn filled on the site, so they ignore `stroke`.
 */
export function shapeParts(shape: ShapeName, slot: TileSlot, stroke = 0): ShapePart[] {
  const { x, y, r } = slot;
  const side = Math.SQRT2 * r;
  if (stroke > 0) {
    switch (shape) {
      case 'circle':
        return [{ kind: 'ring', cx: x, cy: y, w: 2 * r + stroke, h: 2 * r + stroke, rotate: 0, stroke, round: true }];
      case 'square':
        return [{ kind: 'ring', cx: x, cy: y, w: side + stroke, h: side + stroke, rotate: 0, stroke }];
      case 'diamond':
        return [{ kind: 'ring', cx: x, cy: y, w: side + stroke, h: side + stroke, rotate: 45, stroke }];
      case 'triangle':
      case 'pentagon':
      case 'hexagon':
        return polygonOutline(polygonVertices(shape, slot), stroke);
      default:
        break;
    }
  }
  switch (shape) {
    case 'circle':
      return [{ kind: 'rect', cx: x, cy: y, w: 2 * r, h: 2 * r, rotate: 0, round: true }];
    case 'square':
      return [{ kind: 'rect', cx: x, cy: y, w: side, h: side, rotate: 0 }];
    case 'diamond':
      return [{ kind: 'rect', cx: x, cy: y, w: side, h: side, rotate: 45 }];
    case 'triangle':
      // Apex at the top, base at half the radius below the centre.
      return [{ kind: 'triangle', cx: x, cy: y - r / 4, halfBase: r * Math.cos(30 * RAD), height: 1.5 * r, rotate: 0 }];
    case 'pentagon':
      return solidPentagon(slot);
    case 'hexagon':
      return solidHexagon(slot);
    case 'star':
      return solidStar(slot);
    case 'cross':
      return solidCross(slot);
  }
}

/** The corners of a part's outline, in box units, after its turn: what the tests measure. */
export function partCorners(part: ShapePart): Point[] {
  let local: Point[];
  switch (part.kind) {
    case 'rect':
    case 'ring':
      local = [
        { x: -part.w / 2, y: -part.h / 2 },
        { x: part.w / 2, y: -part.h / 2 },
        { x: part.w / 2, y: part.h / 2 },
        { x: -part.w / 2, y: part.h / 2 },
      ];
      break;
    case 'triangle':
      local = [
        { x: 0, y: -part.height / 2 },
        { x: part.halfBase, y: part.height / 2 },
        { x: -part.halfBase, y: part.height / 2 },
      ];
      break;
    case 'trapezoid':
      local = [
        { x: -part.top / 2, y: -part.height / 2 },
        { x: part.top / 2, y: -part.height / 2 },
        { x: part.bottom / 2, y: part.height / 2 },
        { x: -part.bottom / 2, y: part.height / 2 },
      ];
      break;
  }
  const cos = Math.cos(part.rotate * RAD);
  const sin = Math.sin(part.rotate * RAD);
  return local.map((p) => ({ x: part.cx + p.x * cos - p.y * sin, y: part.cy + p.x * sin + p.y * cos }));
}
