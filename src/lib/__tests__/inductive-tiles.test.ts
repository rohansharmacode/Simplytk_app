
import { TILE_COLOURS, TILE_COUNTS, TILE_SHAPES } from '../batteries/inductive-reasoning';
import {
  COLOUR_HEX,
  shapePoints,
  slotsAreClear,
  TILE_LAYOUTS,
  TILE_STROKE,
  type TileSlot,
} from '../batteries/inductive-tiles';

/** Relative luminance, the input to both the lightness and contrast checks. */
function luminance(hex: string): number {
  const channel = (from: number) => {
    const value = parseInt(hex.slice(from, from + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function lightness(hex: string): number {
  const y = luminance(hex);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
}

function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('the palette', () => {
  it('gives every colour a hex, and no two the same one', () => {
    const used = TILE_COLOURS.map((colour) => COLOUR_HEX[colour]);
    for (const hex of used) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(used).size).toBe(TILE_COLOURS.length);
  });

  it('spreads the colours across lightness, not only hue', () => {
    // A rule can hang on colour, so the six have to stay separable to someone
    // who cannot tell red from green. Hue alone does not do that; a spread of
    // lightness is some of what survives being read in greyscale.
    const values = TILE_COLOURS.map((colour) => lightness(COLOUR_HEX[colour]));
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(20);
  });

  it('keeps every colour visible on both card grounds', () => {
    // A hollow shape is an outline on the card and a solid one has its mark
    // punched out in the card colour, so a colour that sinks into either
    // ground takes the tile with it. This is the check that ruled out a much
    // darker sixth colour: it read well on white and vanished on the dark
    // card, which nothing applies yet, so nobody would have noticed until it
    // did. The grounds are --card from src/styles.css, oklch(1 0 0) light and
    // oklch(0.236 0.016 269) dark, converted to sRGB.
    for (const ground of ['#ffffff', '#1b1e26']) {
      for (const colour of TILE_COLOURS) {
        expect(contrast(COLOUR_HEX[colour], ground)).toBeGreaterThan(2);
      }
    }
  });
});

describe('the tile layouts', () => {
  it('has a layout for every count the format can serve', () => {
    for (const count of TILE_COUNTS) {
      expect(TILE_LAYOUTS[count]).toHaveLength(count);
    }
  });

  it('keeps two shapes on one tile from touching', () => {
    // Count is one of the properties the rules hang on. Two shapes that run
    // together read as one, which turns a countable tile into a guess. The old
    // spacing left neighbours exactly tangent and hollow diamonds fused.
    for (const count of TILE_COUNTS) {
      expect(slotsAreClear(TILE_LAYOUTS[count])).toBe(true);
    }
  });

  it('draws every shape inside the tile it is given', () => {
    for (const count of TILE_COUNTS) {
      for (const slot of TILE_LAYOUTS[count]) {
        for (const shape of TILE_SHAPES) {
          if (shape === 'circle') continue;
          for (const point of shapePoints(shape, slot).split(' ')) {
            const [x, y] = point.split(',').map(Number);
            // Half the outline sits outside the vertex it is drawn on.
            for (const value of [x, y]) {
              expect(value - TILE_STROKE / 2).toBeGreaterThan(0);
              expect(value + TILE_STROKE / 2).toBeLessThan(100);
            }
          }
        }
      }
    }
  });

  it('catches a layout whose shapes overlap, which is the point of the check', () => {
    const tangent: TileSlot[] = [
      { x: 31, y: 50, r: 19 },
      { x: 69, y: 50, r: 19 },
    ];
    expect(slotsAreClear(tangent)).toBe(false);
  });

  it('catches a slot that hangs off the edge of the tile', () => {
    expect(slotsAreClear([{ x: 50, y: 50, r: 49 }])).toBe(false);
  });
});

describe('shapePoints', () => {
  it('gives each shape its own number of corners', () => {
    const slot = TILE_LAYOUTS[1][0];
    expect(shapePoints('triangle', slot).split(' ')).toHaveLength(3);
    expect(shapePoints('pentagon', slot).split(' ')).toHaveLength(5);
    expect(shapePoints('hexagon', slot).split(' ')).toHaveLength(6);
  });

  it('turns a square into a diamond by where the first corner sits', () => {
    // Both have four sides, which is what makes "same number of sides" a
    // different rule from "same shape". Only the rotation tells them apart.
    const slot = TILE_LAYOUTS[1][0];
    expect(shapePoints('square', slot)).not.toBe(shapePoints('diamond', slot));
    const diamondTop = shapePoints('diamond', slot).split(' ')[0];
    expect(diamondTop).toBe(`${slot.x.toFixed(2)},${(slot.y - slot.r).toFixed(2)}`);
  });
});
