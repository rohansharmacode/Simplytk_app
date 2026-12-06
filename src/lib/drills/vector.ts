/**
 * Drawing the reasoning drills' figures without an SVG library. The site draws its tiles,
 * panels and shapes as SVG in a 100 by 100 box; the app has no react-native-svg, so a figure
 * is described here as a list of shapes in the same box and src/components/drills/vector.tsx
 * turns each shape into plain Views:
 *
 * - a filled polygon is a fan of triangles from its centre, each one a zero-size View whose
 *   borders form the triangle (the CSS border trick), rotated into place;
 * - an outlined polygon is one thin rotated bar per edge, with a round cap at each corner;
 * - circles and rectangles are Views with a radius or a border.
 *
 * The geometry is pure and tested; the component only lays it out.
 */

export type Point = { x: number; y: number };

export type Stroke = { color: string; width: number };

export type VectorShape =
  | { kind: 'polygon'; points: Point[]; fill?: string; stroke?: Stroke }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: Stroke }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; fill: string; radius?: number };

/** "50,12 61,38 89,40" (an SVG points attribute, as the site's geometry returns it) as points. */
export function parsePoints(points: string): Point[] {
  return points
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return { x, y };
    });
}

/**
 * A triangle as the border trick draws it: a View with no size at (left, top), borders
 * `left` and `right` wide (transparent) and `bottom` tall (coloured), rotated by `angle`
 * degrees about its top left corner. The coloured bottom border is then the triangle.
 */
export type TriangleBox = {
  left: number;
  top: number;
  borderLeft: number;
  borderRight: number;
  borderBottom: number;
  angle: number;
};

const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const length = (a: Point) => Math.hypot(a.x, a.y);

/**
 * The border-trick box for a triangle, or null when it is too thin to draw. The longest side
 * is the base, so the apex always sits above it and both side borders are positive.
 */
export function triangleBox(a: Point, b: Point, c: Point): TriangleBox | null {
  const sides: [Point, Point, Point][] = [
    [a, b, c],
    [b, c, a],
    [c, a, b],
  ];
  let [p, q, apex] = sides[0];
  for (const side of sides) {
    if (length(sub(side[1], side[0])) > length(sub(q, p))) [p, q, apex] = side;
  }
  const base = length(sub(q, p));
  if (base < 1e-6) return null;
  let u = { x: (q.x - p.x) / base, y: (q.y - p.y) / base };
  // The side the apex is on, with the y axis pointing down as on screen.
  let n = { x: u.y, y: -u.x };
  if (dot(sub(apex, p), n) < 0) {
    [p, q] = [q, p];
    u = { x: -u.x, y: -u.y };
    n = { x: -n.x, y: -n.y };
  }
  const height = dot(sub(apex, p), n);
  if (height < 1e-3) return null;
  const along = Math.min(base, Math.max(0, dot(sub(apex, p), u)));
  return {
    left: p.x + height * n.x,
    top: p.y + height * n.y,
    borderLeft: along,
    borderRight: base - along,
    borderBottom: height,
    angle: (Math.atan2(u.y, u.x) * 180) / Math.PI,
  };
}

/** Where the corners of a triangle box end up once it is rotated: for checking the maths. */
export function triangleBoxCorners(box: TriangleBox): [Point, Point, Point] {
  const rad = (box.angle * Math.PI) / 180;
  const u = { x: Math.cos(rad), y: Math.sin(rad) };
  const down = { x: -u.y, y: u.x };
  const at = (x: number, y: number) => ({ x: box.left + x * u.x + y * down.x, y: box.top + x * u.y + y * down.y });
  const width = box.borderLeft + box.borderRight;
  return [at(box.borderLeft, 0), at(0, box.borderBottom), at(width, box.borderBottom)];
}

/** The average of a polygon's corners: inside every shape the drills draw. */
export function centreOf(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/**
 * A filled polygon as triangles fanned from its centre. Works for any shape every edge of
 * which can be seen from the centre: the regular polygons, the star and the cross. Each
 * triangle is grown by `bleed` so neighbours overlap and no hairline shows between them.
 */
export function fanTriangles(points: readonly Point[], bleed = 0): [Point, Point, Point][] {
  if (points.length < 3) return [];
  const centre = centreOf(points);
  const out: [Point, Point, Point][] = [];
  for (let i = 0; i < points.length; i += 1) {
    const triangle: [Point, Point, Point] = [centre, points[i], points[(i + 1) % points.length]];
    out.push(bleed > 0 ? grow(triangle, bleed) : triangle);
  }
  return out;
}

function grow(triangle: [Point, Point, Point], by: number): [Point, Point, Point] {
  const mid = centreOf(triangle);
  return triangle.map((p) => {
    const d = sub(p, mid);
    const len = length(d) || 1;
    return { x: p.x + (d.x / len) * by, y: p.y + (d.y / len) * by };
  }) as [Point, Point, Point];
}

/** One edge of an outline: a bar `length` long centred on (cx, cy), turned by `angle` degrees. */
export type Segment = { cx: number; cy: number; length: number; angle: number };

export function outlineSegments(points: readonly Point[]): Segment[] {
  return points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    return {
      cx: (p.x + q.x) / 2,
      cy: (p.y + q.y) / 2,
      length: Math.hypot(q.x - p.x, q.y - p.y),
      angle: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI,
    };
  });
}
