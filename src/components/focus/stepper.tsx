import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * A minus and plus pair around a value, like iOS's stepper. Screen readers get one
 * adjustable control they swipe up and down on.
 */
export function Stepper({
  label,
  value,
  onStep,
  canDecrease,
  canIncrease,
}: {
  /** What is being set, e.g. "Session length". */
  label: string;
  /** The value as shown and read out, e.g. "25 min". */
  value: string;
  onStep: (direction: 1 | -1) => void;
  canDecrease: boolean;
  canIncrease: boolean;
}) {
  const palette = usePalette();
  const button = (direction: 1 | -1, enabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === 1 ? `More ${label.toLowerCase()}` : `Less ${label.toLowerCase()}`}
      accessibilityState={{ disabled: !enabled }}
      importantForAccessibility="no"
      accessibilityElementsHidden
      disabled={!enabled}
      hitSlop={6}
      onPress={() => onStep(direction)}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.raised },
        !enabled && { opacity: 0.4 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <SymbolView
        name={
          direction === 1
            ? { ios: 'plus', android: 'add', web: 'add' }
            : { ios: 'minus', android: 'remove', web: 'remove' }
        }
        tintColor={palette.tint}
        size={16}
        weight="semibold"
      />
    </Pressable>
  );

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment' && canIncrease) onStep(1);
        if (event.nativeEvent.actionName === 'decrement' && canDecrease) onStep(-1);
      }}
      style={styles.row}>
      {button(-1, canDecrease)}
      <Text style={[styles.value, Tabular, { color: palette.text }]} numberOfLines={1}>
        {value}
      </Text>
      {button(1, canIncrease)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: 76,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
});
