import { StyleSheet, View } from 'react-native';

import { equilateralTriangle, hexagonBand } from '@/lib/drills/arctic-shores-style-tasks';
import type { OrderFigure, OrderShape } from '@/lib/drills/site/arctic-tasks';
import { COLOUR_HEX } from '@/lib/drills/site/inductive-tiles';

/**
 * The battery's figures, drawn with plain views because the app ships no SVG. Each shape
 * is centred on (c, c) inside a square box of side 2c, so turning the box turns the shape
 * about its own centre, as the site's `rotate(deg 32 32)` does.
 */

/** A shape of circumradius `r` centred in a box of side `box`, in `color`. */
function ShapeAt({ shape, r, box, color }: { shape: OrderShape; r: number; box: number; color: string }) {
  const c = box / 2;
  switch (shape) {
    case 'circle':
      return <View style={[styles.abs, { left: c - r, top: c - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }]} />;
    case 'square':
    case 'diamond': {
      // Both reach the circumradius at their corners: a side of r * sqrt(2).
      const side = r * Math.SQRT2;
      return (
        <View
          style={[
            styles.abs,
            {
              left: c - side / 2,
              top: c - side / 2,
              width: side,
              height: side,
              backgroundColor: color,
              transform: shape === 'diamond' ? [{ rotate: '45deg' }] : undefined,
            },
          ]}
        />
      );
    }
    case 'triangle': {
      const { halfBase, height, apexAbove } = equilateralTriangle(r);
      return (
        <View
          style={[
            styles.abs,
            styles.triangle,
            {
              left: c - halfBase,
              top: c - apexAbove,
              borderLeftWidth: halfBase,
              borderRightWidth: halfBase,
              borderBottomWidth: height,
              borderBottomColor: color,
            },
          ]}
        />
      );
    }
    case 'hexagon': {
      const band = hexagonBand(r);
      return (
        <>
          {[0, 60, -60].map((turn) => (
            <View
              key={turn}
              style={[
                styles.abs,
                {
                  left: c - band.width / 2,
                  top: c - band.height / 2,
                  width: band.width,
                  height: band.height,
                  backgroundColor: color,
                  transform: [{ rotate: `${turn}deg` }],
                },
              ]}
            />
          ))}
        </>
      );
    }
  }
}

/** The site's Order radii in its 64 unit box. */
const ORDER_RADIUS: Record<OrderFigure['size'], number> = { small: 11, medium: 17, large: 24 };

/**
 * One Order figure, with a notch at its top edge that turns with it, so a rotation shows
 * on a circle or a square, where the outline alone looks the same at every quarter turn.
 */
export function OrderFigureArt({ figure, size, notchColor }: { figure: OrderFigure; size: number; notchColor: string }) {
  const scale = size / 64;
  const r = ORDER_RADIUS[figure.size] * scale;
  const c = size / 2;
  const notch = Math.max(2 * scale, r * 0.14);
  return (
    <View
      style={[styles.box, { width: size, height: size, transform: [{ rotate: `${figure.rotation}deg` }] }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <ShapeAt shape={figure.shape} r={r} box={size} color={COLOUR_HEX[figure.colour]} />
      <View
        style={[
          styles.abs,
          {
            left: c - notch,
            top: c - r * 0.6 - notch,
            width: 2 * notch,
            height: 2 * notch,
            borderRadius: notch,
            backgroundColor: notchColor,
          },
        ]}
      />
    </View>
  );
}

/** A shape on its own, for an option button. */
export function ShapeIcon({ shape, size, color }: { shape: OrderShape; size: number; color: string }) {
  return (
    <View style={[styles.box, { width: size, height: size }]} importantForAccessibility="no-hide-descendants">
      <ShapeAt shape={shape} r={size * 0.42} box={size} color={color} />
    </View>
  );
}

export type GlyphKind = 'circle' | 'square' | 'triangle';

/** The small solid shapes of Tickets and Balance, filling most of a `size` box. */
export function Glyph({ kind, size, color }: { kind: GlyphKind; size: number; color: string }) {
  if (kind === 'triangle') {
    const half = size * 0.43;
    return (
      <View style={[styles.box, { width: size, height: size }]} importantForAccessibility="no-hide-descendants">
        <View
          style={[
            styles.abs,
            styles.triangle,
            {
              left: size / 2 - half,
              top: size * 0.1,
              borderLeftWidth: half,
              borderRightWidth: half,
              borderBottomWidth: size * 0.8,
              borderBottomColor: color,
            },
          ]}
        />
      </View>
    );
  }
  const side = kind === 'circle' ? size * 0.8 : size * 0.76;
  return (
    <View style={[styles.box, styles.centre, { width: size, height: size }]} importantForAccessibility="no-hide-descendants">
      <View
        style={{
          width: side,
          height: side,
          borderRadius: kind === 'circle' ? side / 2 : side * 0.1,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'relative',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  abs: {
    position: 'absolute',
  },
  triangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
});
