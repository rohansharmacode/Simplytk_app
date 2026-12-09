import { memo } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { shapeParts, type ShapeName, type ShapePart } from '@/lib/drills/inductive-shapes';
import { describeTile, type Tile } from '@/lib/drills/site/inductive-reasoning';
import { COLOUR_HEX, TILE_LAYOUTS, TILE_STROKE, type TileSlot } from '@/lib/drills/site/inductive-tiles';

/**
 * The shape drills' drawings, made of plain views (the app has no SVG renderer). Everything
 * is laid out in the site's 100 by 100 box and scaled to `size` points, so a tile here has
 * the same shapes, spacing and stroke as on simplytk.com.
 */

/** One part of a shape as a view, `scale` points to a box unit. */
function PartView({ part, color, scale }: { part: ShapePart; color: string; scale: number }) {
  const turn: ViewStyle['transform'] = part.rotate ? [{ rotate: `${part.rotate}deg` }] : undefined;
  switch (part.kind) {
    case 'rect':
    case 'ring': {
      const width = part.w * scale;
      const height = part.h * scale;
      return (
        <View
          style={{
            position: 'absolute',
            left: part.cx * scale - width / 2,
            top: part.cy * scale - height / 2,
            width,
            height,
            borderRadius: part.round ? Math.max(width, height) / 2 : 0,
            transform: turn,
            ...(part.kind === 'ring'
              ? { borderWidth: part.stroke * scale, borderColor: color }
              : { backgroundColor: color }),
          }}
        />
      );
    }
    case 'triangle': {
      const half = part.halfBase * scale;
      const height = part.height * scale;
      return (
        <View
          style={{
            position: 'absolute',
            left: part.cx * scale - half,
            top: part.cy * scale - height / 2,
            // Views are border-box: the box is all border, so the bottom one is the triangle.
            width: half * 2,
            height,
            borderLeftWidth: half,
            borderRightWidth: half,
            borderBottomWidth: height,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            borderBottomColor: color,
            transform: turn,
          }}
        />
      );
    }
    case 'trapezoid': {
      const top = part.top * scale;
      const bottom = part.bottom * scale;
      const height = part.height * scale;
      const wider = Math.max(top, bottom);
      const slope = Math.abs(top - bottom) / 2;
      return (
        <View
          style={{
            position: 'absolute',
            left: part.cx * scale - wider / 2,
            top: part.cy * scale - height / 2,
            // Border-box, as above: the side borders slant the coloured edge in to the
            // narrower width.
            width: wider,
            height,
            borderLeftWidth: slope,
            borderRightWidth: slope,
            borderLeftColor: 'transparent',
            borderRightColor: 'transparent',
            ...(top >= bottom
              ? { borderTopWidth: height, borderTopColor: color }
              : { borderBottomWidth: height, borderBottomColor: color }),
            transform: turn,
          }}
        />
      );
    }
  }
}

/** Draws parts given in box units into the box they sit in. */
export function ShapeParts({ parts, color, scale }: { parts: ShapePart[]; color: string; scale: number }) {
  return (
    <>
      {parts.map((part, index) => (
        <PartView key={index} part={part} color={color} scale={scale} />
      ))}
    </>
  );
}

/**
 * One shape drawn around a slot of a `size` point box. Solid by default; `stroke` (in box
 * units) draws an outline instead. Put it inside a `size` by `size` view.
 */
export function ShapeArt({
  shape,
  slot,
  color,
  size,
  stroke = 0,
}: {
  shape: ShapeName;
  slot: TileSlot;
  color: string;
  size: number;
  stroke?: number;
}) {
  return <ShapeParts parts={shapeParts(shape, slot, stroke)} color={color} scale={size / 100} />;
}

/** The tile fields a drawing needs. A whole `Tile` from site/inductive-reasoning fits. */
export type InductiveTileArt = Pick<Tile, 'shape' | 'count' | 'fill' | 'colour' | 'mark'>;

/**
 * One inductive reasoning tile, drawn: 1 to 4 shapes, solid or hollow, in one of the six
 * fixed tile colours (the same in light and dark mode, as on the site), with an optional
 * dot or bar inside each shape.
 *
 * Props:
 * - `tile`: what to draw, usually a `Tile` from `generateInductiveItem`.
 * - `size`: the side of the square drawing in points.
 * - `cutoutColor`: the colour a mark is punched out in on a solid shape, which should be
 *   the colour behind the tile. Defaults to the card colour (`palette.surface`).
 *
 * It draws only the art, with no background, padding or press handling, and is hidden from
 * screen readers: put it inside a Pressable (or a View with accessibilityRole "image") whose
 * label is `describeTile(tile)`, as `InductiveTileGrid` below does.
 */
export const InductiveTile = memo(function InductiveTile({
  tile,
  size,
  cutoutColor,
}: {
  tile: InductiveTileArt;
  size: number;
  cutoutColor?: string;
}) {
  const palette = usePalette();
  const colour = COLOUR_HEX[tile.colour];
  const solid = tile.fill === 'solid';
  const scale = size / 100;
  const markColour = solid ? (cutoutColor ?? palette.surface) : colour;
  const slots = TILE_LAYOUTS[tile.count] ?? TILE_LAYOUTS[1];
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {slots.map((slot, index) => (
        <View key={index} style={StyleSheet.absoluteFill}>
          <ShapeParts parts={shapeParts(tile.shape, slot, solid ? 0 : TILE_STROKE)} color={colour} scale={scale} />
          {tile.mark === 'dot' ? (
            <PartView
              part={{ kind: 'rect', cx: slot.x, cy: slot.y, w: slot.r * 0.52, h: slot.r * 0.52, rotate: 0, round: true }}
              color={markColour}
              scale={scale}
            />
          ) : tile.mark === 'bar' ? (
            <PartView
              part={{ kind: 'rect', cx: slot.x, cy: slot.y, w: slot.r * 0.84, h: slot.r * 0.22, rotate: 0 }}
              color={markColour}
              scale={scale}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
});

/** How a tile in `InductiveTileGrid` is marked. */
export type InductiveTileState = 'idle' | 'answer' | 'wrong';

/**
 * Nine tiles in a three by three grid, as the odd one out games lay them out.
 *
 * Props:
 * - `tiles`: the nine tiles, in display order.
 * - `width`: the grid's width in points; tiles are square and fill it.
 * - `state(tile)`: how to mark a tile: `answer` lights it blue (the one that breaks the
 *   rule), `wrong` marks a wrong pick red.
 * - `onPick(tile)`: called when a tile is tapped. Leave it out for a grid you only look at
 *   (the review), and the tiles become images instead of buttons.
 * - `disabled`: ignore taps, for example while a pick is being shown.
 */
export function InductiveTileGrid<T extends InductiveTileArt & { id: string }>({
  tiles,
  width,
  state,
  onPick,
  disabled = false,
}: {
  tiles: readonly T[];
  width: number;
  state?: (tile: T) => InductiveTileState;
  onPick?: (tile: T) => void;
  disabled?: boolean;
}) {
  const palette = usePalette();
  const gap = width < 240 ? Spacing.one : Spacing.two;
  const cell = Math.floor((width - gap * 2) / 3);
  const pad = Math.max(4, Math.round(cell * 0.05));
  const art = cell - pad * 2;

  return (
    <View style={[styles.grid, { width: cell * 3 + gap * 2, gap }]}>
      {tiles.map((tile, index) => {
        const mark = state?.(tile) ?? 'idle';
        const label = `Tile ${index + 1}: ${describeTile(tile as Tile)}${
          mark === 'answer' ? ', the one that breaks the rule' : mark === 'wrong' ? ', your pick' : ''
        }`;
        const shell: ViewStyle = {
          width: cell,
          height: cell,
          padding: pad,
          borderRadius: Radius.small,
          borderWidth: 2,
          backgroundColor: palette.surface,
          borderColor: mark === 'answer' ? palette.tint : mark === 'wrong' ? palette.danger : palette.border,
        };
        const tint =
          mark === 'answer' ? palette.tintSoft : mark === 'wrong' ? palette.dangerSoft : 'transparent';
        if (!onPick) {
          return (
            <View key={tile.id} style={shell} accessible accessibilityRole="image" accessibilityLabel={label}>
              <View style={[StyleSheet.absoluteFill, styles.tint, { backgroundColor: tint }]} />
              <InductiveTile tile={tile} size={art} />
            </View>
          );
        }
        return (
          <Pressable
            key={tile.id}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => onPick(tile)}
            style={({ pressed }) => [shell, pressed && styles.pressed]}>
            <View style={[StyleSheet.absoluteFill, styles.tint, { backgroundColor: tint }]} />
            <InductiveTile tile={tile} size={art} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },
  tint: {
    borderRadius: Radius.small - 2,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
