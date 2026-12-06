/**
 * The reasoning drills' figures as shapes for VectorArt (see vector.ts): the same drawings
 * the site makes as SVG, from the same geometry (inductive-tiles.ts, figure-series.ts) and
 * the same fixed colours, which mean the same thing in light and dark mode.
 */
import {
  FIGURE_LAYOUTS,
  GRID_SLOTS,
  gridShapePoints,
  isGridPanel,
  MARKER_POINTS,
  MARKER_RADIUS,
  type Figure,
  type GridPanel,
  type Panel,
} from './figure-series';
import { GRID_GAP_SHAPES } from './grid-gap';
import type { Tile } from './inductive-reasoning';
import { COLOUR_HEX, shapePoints, TILE_LAYOUTS, TILE_STROKE } from './inductive-tiles';
import { parsePoints, type VectorShape } from './vector';

/**
 * An inductive reasoning tile. On a solid shape the mark is punched out in `ground` (the
 * tile's background) so it stays visible; on a hollow one it is drawn in the shape's colour.
 */
export function tileShapes(tile: Tile, ground: string): VectorShape[] {
  const colour = COLOUR_HEX[tile.colour];
  const solid = tile.fill === 'solid';
  const markColour = solid ? ground : colour;
  const stroke = { color: colour, width: TILE_STROKE };
  const out: VectorShape[] = [];
  for (const slot of TILE_LAYOUTS[tile.count]) {
    if (tile.shape === 'circle') {
      out.push(solid ? { kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r, fill: colour } : { kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r, stroke });
    } else {
      const points = parsePoints(shapePoints(tile.shape, slot));
      out.push(solid ? { kind: 'polygon', points, fill: colour } : { kind: 'polygon', points, stroke });
    }
    if (tile.mark === 'dot') {
      out.push({ kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r * 0.26, fill: markColour });
    } else if (tile.mark === 'bar') {
      out.push({
        kind: 'rect',
        x: slot.x - slot.r * 0.42,
        y: slot.y - slot.r * 0.11,
        width: slot.r * 0.84,
        height: slot.r * 0.22,
        fill: markColour,
      });
    }
  }
  return out;
}

/** A figure series panel. The corner dot is drawn in `ink` (the text colour), as on the site. */
export function panelShapes(panel: Panel, ink: string): VectorShape[] {
  const colour = COLOUR_HEX[panel.colour];
  const solid = panel.fill === 'solid';
  const stroke = { color: colour, width: TILE_STROKE };
  const out: VectorShape[] = (FIGURE_LAYOUTS[panel.count] ?? FIGURE_LAYOUTS[1]).map((slot) => {
    if (panel.shape === 'circle') {
      return solid
        ? { kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r, fill: colour }
        : { kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r, stroke };
    }
    const points = parsePoints(shapePoints(panel.shape, slot));
    return solid ? { kind: 'polygon', points, fill: colour } : { kind: 'polygon', points, stroke };
  });
  if (panel.marker !== null) {
    const dot = MARKER_POINTS[panel.marker];
    out.push({ kind: 'circle', cx: dot.x, cy: dot.y, r: MARKER_RADIUS, fill: ink });
  }
  return out;
}

/** A grid figure: up to nine solid shapes, one to a cell. */
export function gridPanelShapes(grid: GridPanel): VectorShape[] {
  return grid.cells.flatMap((cell, index): VectorShape[] => {
    const slot = GRID_SLOTS[index];
    if (!cell || !slot) return [];
    const fill = COLOUR_HEX[cell.colour];
    if (cell.shape === 'circle') return [{ kind: 'circle', cx: slot.x, cy: slot.y, r: slot.r, fill }];
    return [{ kind: 'polygon', points: parsePoints(gridShapePoints(cell.shape, slot)), fill }];
  });
}

export function figureShapes(figure: Figure, ink: string): VectorShape[] {
  return isGridPanel(figure) ? gridPanelShapes(figure) : panelShapes(figure, ink);
}

/** Grid Gap's five shapes, in the site's fixed colours and its drawing of each. */
export function gridGapShapes(shape: string): VectorShape[] {
  const colour = GRID_GAP_SHAPES.find((s) => s.key === shape)?.colour ?? '#94a3b8';
  switch (shape) {
    case 'circle':
      return [{ kind: 'circle', cx: 50, cy: 50, r: 34, fill: colour }];
    case 'star':
      return [{ kind: 'polygon', points: parsePoints('50,12 61,38 89,40 67,58 74,86 50,70 26,86 33,58 11,40 39,38'), fill: colour }];
    case 'cross':
      // The site's path "M36 14h28v22h22v28H64v22H36V64H14V36h22z" as corners.
      return [
        {
          kind: 'polygon',
          points: parsePoints('36,14 64,14 64,36 86,36 86,64 64,64 64,86 36,86 36,64 14,64 14,36 36,36'),
          fill: colour,
        },
      ];
    case 'triangle':
      return [{ kind: 'polygon', points: parsePoints('50,14 88,82 12,82'), fill: colour }];
    case 'square':
      return [{ kind: 'rect', x: 17, y: 17, width: 66, height: 66, radius: 4, fill: colour }];
    default:
      return [{ kind: 'circle', cx: 50, cy: 50, r: 34, stroke: { color: colour, width: 6 } }];
  }
}
