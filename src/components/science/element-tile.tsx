import { memo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { Tabular, toneColors, type Palette } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  CATEGORY_LABELS,
  CATEGORY_SWATCHES,
  elementLabel,
  formatMass,
  type ChemicalElement,
  type ElementCategory,
} from '@/lib/science/periodic-table';

/** A category's fill and edge, from the palette's tones (see CATEGORY_SWATCHES). */
export function categoryColors(palette: Palette, category: ElementCategory): { bg: string; edge: string; width: number } {
  const { hue, outline } = CATEGORY_SWATCHES[category];
  if (hue === 'grey') {
    return outline
      ? { bg: palette.surface, edge: palette.faint, width: 1.5 }
      : { bg: palette.raised, edge: palette.hair, width: 1 };
  }
  const tone = toneColors(palette, hue);
  return outline ? { bg: palette.surface, edge: tone.fg, width: 1.5 } : { bg: tone.bg, edge: tone.bg, width: 1 };
}

/** The small square in the legend and the category chips. */
export function CategorySwatch({ category, size = 12 }: { category: ElementCategory; size?: number }) {
  const palette = usePalette();
  const colors = categoryColors(palette, category);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 4,
        backgroundColor: colors.bg,
        borderColor: colors.edge,
        borderWidth: colors.width,
      }}
    />
  );
}

/** One cell of the table: number, symbol, and (when there is room) the mass. */
export const ElementCell = memo(function ElementCell({
  element,
  size,
  selected,
  dimmed,
  onPress,
  style,
}: {
  element: ChemicalElement;
  size: number;
  selected: boolean;
  dimmed: boolean;
  onPress: (number: number) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const colors = categoryColors(palette, element.category);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={elementLabel(element)}
      accessibilityState={{ selected }}
      onPress={() => onPress(element.number)}
      style={({ pressed }) => [
        styles.cell,
        {
          width: size,
          height: size,
          backgroundColor: colors.bg,
          borderColor: selected ? palette.tint : colors.edge,
          borderWidth: selected ? 2 : colors.width,
          opacity: dimmed ? 0.25 : 1,
        },
        selected && styles.selected,
        pressed && { transform: [{ scale: 0.97 }] },
        style,
      ]}>
      <Text style={[styles.number, Tabular, { color: palette.textSecondary }]}>{element.number}</Text>
      <Text style={[styles.symbol, { color: palette.text }]}>{element.symbol}</Text>
    </Pressable>
  );
});

/** The large tile at the head of the detail panel and sheet. */
export function ElementBadge({ element, size = 88 }: { element: ChemicalElement; size?: number }) {
  const palette = usePalette();
  const colors = categoryColors(palette, element.category);
  return (
    <View
      accessible
      accessibilityLabel={`${element.symbol}, ${CATEGORY_LABELS[element.category]}`}
      style={[
        styles.badge,
        { width: size, height: size, backgroundColor: colors.bg, borderColor: colors.edge, borderWidth: colors.width },
      ]}>
      <Text style={[styles.badgeSmall, Tabular, { color: palette.textSecondary }]}>{element.number}</Text>
      <Text style={[styles.badgeSymbol, { color: palette.text, fontSize: size * 0.36, lineHeight: size * 0.44 }]}>
        {element.symbol}
      </Text>
      <Text style={[styles.badgeSmall, Tabular, { color: palette.textSecondary }]}>{formatMass(element)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: {
    position: 'absolute',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    zIndex: 1,
    transform: [{ scale: 1.08 }],
  },
  number: {
    fontSize: 9,
    lineHeight: 11,
  },
  symbol: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  badge: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSmall: {
    fontSize: 12,
    lineHeight: 15,
  },
  badgeSymbol: {
    fontWeight: '600',
  },
});
