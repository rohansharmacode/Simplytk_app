/**
 * Flat shapes drawn without SVG. The app has no vector library, so a shape is laid down as
 * thin horizontal rows, each spanning the shape's width at that height: solid fills every
 * row, hollow keeps an outline, striped fills every other row inside an outline. This
 * module is the geometry; src/components/batteries/shape.tsx draws it.
 *
 * Every shape sits in a unit box (0 to 1 both ways, y down).
 */

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'diamond' | 'pentagon' | 'hexagon';
export type ShapeFill = 'solid' | 'hollow' | 'striped';

type Point = [number, number];

function regular(sides: number, cx = 0.5, cy = 0.5, r = 0.5): Point[] {
  return Array.from({ length: sides }, (_, k) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * k) / sides;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  });
}

/** Each polygon's corners, clockwise. A circle has none. */
export const SHAPE_POLYGONS: Record<Exclude<ShapeKind, 'circle'>, Point[]> = {
  square: [
    [0.06, 0.06],
    [0.94, 0.06],
    [0.94, 0.94],
    [0.06, 0.94],
  ],
  triangle: [
    [0.5, 0.04],
    [0.98, 0.92],
    [0.02, 0.92],
  ],
  diamond: [
    [0.5, 0],
    [0.92, 0.5],
    [0.5, 1],
    [0.08, 0.5],
  ],
  // A regular pentagon's bottom edge sits above the box's, so it is nudged down to centre.
  pentagon: regular(5, 0.5, 0.55, 0.5),
  hexagon: regular(6),
};

/** The shape's left and right edges at height y, or null where the row misses it. */
export function spanAt(shape: ShapeKind, y: number): [number, number] | null {
  if (shape === 'circle') {
    const dy = y - 0.5;
    if (Math.abs(dy) >= 0.5) return null;
    const dx = Math.sqrt(0.25 - dy * dy);
    return [0.5 - dx, 0.5 + dx];
  }
  const points = SHAPE_POLYGONS[shape];
  const xs: number[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    if (y1 === y2) continue;
    if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) continue;
    xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  }
  if (xs.length < 2) return null;
  return [Math.min(...xs), Math.max(...xs)];
}

/** The shape's top and bottom, so an outline can close them. */
export function verticalExtent(shape: ShapeKind): [number, number] {
  if (shape === 'circle') return [0, 1];
  const ys = SHAPE_POLYGONS[shape].map((point) => point[1]);
  return [Math.min(...ys), Math.max(...ys)];
}

/** One drawn piece: a rectangle in unit coordinates. */
export type Piece = { x: number; y: number; w: number; h: number };

/**
 * The rectangles that draw a shape at `rows` rows. `stroke` is the outline's thickness as a
 * share of the box. Pieces next to each other on a row are merged, so a solid shape is one
 * piece a row.
 */
export function shapePieces(shape: ShapeKind, fill: ShapeFill, rows = 24, stroke = 0.12): Piece[] {
  const h = 1 / rows;
  const [top, bottom] = verticalExtent(shape);
  const pieces: Piece[] = [];
  for (let row = 0; row < rows; row += 1) {
    const y = row * h;
    const span = spanAt(shape, y + h / 2);
    if (!span) continue;
    const [left, right] = span;
    const width = right - left;
    if (width <= 0) continue;
    const edgeRow = y + h / 2 - top < stroke || bottom - (y + h / 2) < stroke;
    const filled = fill === 'solid' || edgeRow || (fill === 'striped' && row % 3 === 0);
    if (filled || width <= stroke * 2) {
      pieces.push({ x: left, y, w: width, h });
      continue;
    }
    pieces.push({ x: left, y, w: stroke, h });
    pieces.push({ x: right - stroke, y, w: stroke, h });
  }
  return pieces;
}
