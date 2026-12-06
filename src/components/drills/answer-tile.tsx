import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export type TileMark = 'right' | 'wrong' | null;

/**
 * One option in the ladder drills (Switch, Operators). After a pick, the right answer turns
 * green and a wrong pick red, and every tile is locked until the next puzzle.
 */
export function AnswerTile({
  label,
  mark,
  locked,
  onPress,
  children,
  wide,
}: {
  label: string;
  mark: TileMark;
  locked: boolean;
  onPress: () => void;
  children: ReactNode;
  /** A row of shapes rather than a short code. */
  wide?: boolean;
}) {
  const palette = usePalette();
  const fill =
    mark === 'right' ? palette.successSoft : mark === 'wrong' ? palette.dangerSoft : palette.surface;
  const edge = mark === 'right' ? palette.success : mark === 'wrong' ? palette.danger : palette.border;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: locked, selected: mark !== null }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        wide && styles.wide,
        { backgroundColor: fill, borderColor: edge },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    minHeight: 56,
    minWidth: 64,
    flexGrow: 1,
    flexBasis: '40%',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderWidth: 1.5,
    borderRadius: Radius.small,
  },
  wide: {
    flexBasis: '100%',
  },
});
