import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export type TileState = 'idle' | 'lit' | 'wrong';

/**
 * A square grid of tiles for the memory games. Lit tiles are blue and read as selected, so
 * a screen reader can follow the flashes too.
 */
export function TileGrid({
  side,
  label,
  state,
  disabled,
  onPress,
}: {
  side: number;
  /** The accessibility label of tile `index`, like "Square 3". */
  label: (index: number) => string;
  state: (index: number) => TileState;
  disabled: boolean;
  onPress: (index: number) => void;
}) {
  const palette = usePalette();
  const gap = side > 5 ? Spacing.one : Spacing.two;
  return (
    <View style={[styles.grid, { gap }]}>
      {Array.from({ length: side }, (_, row) => (
        <View key={row} style={[styles.row, { gap }]}>
          {Array.from({ length: side }, (_, column) => {
            const index = row * side + column;
            const tile = state(index);
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={label(index)}
                accessibilityState={{ selected: tile === 'lit', disabled }}
                disabled={disabled}
                onPress={() => onPress(index)}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor:
                      tile === 'lit' ? palette.tint : tile === 'wrong' ? palette.faint : palette.muted,
                  },
                  pressed && tile === 'idle' && { backgroundColor: palette.tintSoft },
                ]}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  tile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 10,
  },
});
