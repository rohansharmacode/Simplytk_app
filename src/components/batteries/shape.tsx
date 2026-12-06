import { memo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { shapePieces, type ShapeFill, type ShapeKind } from '@/lib/batteries/shapes';

type Props = {
  shape: ShapeKind;
  color: string;
  size: number;
  fill?: ShapeFill;
  /** Degrees clockwise. */
  rotation?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A flat shape built from rows of Views (src/lib/batteries/shapes.ts has the geometry).
 * Decorative: whatever holds it carries the accessibility label.
 */
export const Shape = memo(function Shape({ shape, color, size, fill = 'solid', rotation = 0, style }: Props) {
  const rows = Math.max(8, Math.min(32, Math.round(size / 1.5)));
  const pieces = shapePieces(shape, fill, rows);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size }, rotation ? { transform: [{ rotate: `${rotation}deg` }] } : null, style]}>
      {pieces.map((piece, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            left: piece.x * size,
            top: piece.y * size,
            width: Math.max(1, piece.w * size),
            // A hair over the row height, so rows never show a seam between them.
            height: piece.h * size + 0.5,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
});
