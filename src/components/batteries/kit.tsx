import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * The pieces the battery games share: timers that die with the game, a countdown read
 * from the clock, the big tap pad, choice buttons and the small text lines.
 */

/** The latest value of something, for timers that must not restart when it changes. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  // Updated after each commit, before any timer set in that commit can fire.
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/**
 * Timeouts cleared when the game unmounts, so a game left mid-reveal (the run was
 * abandoned, the screen closed) never fires into a component that is gone.
 */
export function useTimeouts() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((id) => clearTimeout(id));
      list.length = 0;
    };
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const list = timers.current;
    const id = setTimeout(() => {
      const at = list.indexOf(id);
      if (at >= 0) list.splice(at, 1);
      fn();
    }, ms);
    list.push(id);
  }, []);
}

/**
 * A clock that restarts whenever `resetKey` changes and calls `onExpire` once at the end.
 * The seconds shown are read from the clock rather than counted, so they never drift.
 */
export function useCountdown(seconds: number, onExpire: () => void, resetKey: number | string = 0, active = true) {
  // The seconds shown, tagged with the clock they belong to, so a reset shows the full
  // clock at once without setting state in the effect.
  const [clock, setClock] = useState({ key: resetKey, left: seconds });
  const expire = useLatest(onExpire);
  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const tick = setInterval(() => {
      const remaining = Math.max(0, Math.ceil(seconds - (Date.now() - started) / 1000));
      setClock((current) =>
        current.key === resetKey && current.left === remaining ? current : { key: resetKey, left: remaining },
      );
    }, 250);
    const end = setTimeout(() => expire.current(), seconds * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(end);
    };
  }, [seconds, resetKey, active, expire]);
  return clock.key === resetKey ? clock.left : seconds;
}

export type Tone = 'idle' | 'live' | 'hit' | 'miss' | 'late';

function toneStyle(palette: ReturnType<typeof usePalette>, tone: Tone) {
  switch (tone) {
    case 'live':
      return { backgroundColor: palette.tintSoft, color: palette.tint };
    case 'hit':
      return { backgroundColor: palette.successSoft, color: palette.success };
    case 'miss':
      return { backgroundColor: palette.dangerSoft, color: palette.danger };
    case 'late':
      return { backgroundColor: palette.warningSoft, color: palette.warning };
    default:
      return { backgroundColor: palette.muted, color: palette.text };
  }
}

/**
 * The big target the timing games share. It answers on touch down, not on release, so a
 * tap counts the moment the finger lands.
 */
export function TapPad({
  onTap,
  label,
  tone = 'idle',
  height = 176,
  children,
}: {
  onTap: () => void;
  label: string;
  tone?: Tone;
  height?: number;
  children?: ReactNode;
}) {
  const palette = usePalette();
  const colors = toneStyle(palette, tone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={onTap}
      style={({ pressed }) => [
        styles.pad,
        { height, backgroundColor: colors.backgroundColor },
        pressed && styles.pressed,
      ]}>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text style={[styles.padText, { color: colors.color }]}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

/** A plain choice: a label, an optional second line, and a tone for feedback. */
export function Choice({
  label,
  detail,
  onPress,
  disabled,
  selected,
  tone = 'idle',
  accessibilityLabel,
  height = 56,
  style,
  children,
  pressIn = false,
}: {
  label?: string;
  detail?: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  tone?: Tone;
  accessibilityLabel?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Answer on touch down, for the paced games. */
  pressIn?: boolean;
}) {
  const palette = usePalette();
  const colors = selected ? { backgroundColor: palette.tint, color: palette.onTint } : toneStyle(palette, tone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      disabled={disabled}
      onPress={pressIn ? undefined : onPress}
      onPressIn={pressIn ? onPress : undefined}
      style={({ pressed }) => [
        styles.choice,
        { minHeight: height, backgroundColor: colors.backgroundColor },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {children}
      {label ? <Text style={[styles.choiceLabel, { color: colors.color }]}>{label}</Text> : null}
      {detail ? (
        <Text style={[styles.choiceDetail, { color: selected ? palette.onTint : palette.textSecondary }]}>{detail}</Text>
      ) : null}
    </Pressable>
  );
}

/** The instruction over a game. */
export function Prompt({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.prompt, { color: palette.textSecondary }]}>{children}</Text>;
}

/** A small line of counts under a game. */
export function Meta({ children, center }: { children: ReactNode; center?: boolean }) {
  const palette = usePalette();
  return (
    <Text style={[styles.meta, center && styles.center, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}

/** A feedback line that keeps its height when empty, so nothing below it jumps. */
export function Feedback({ text, tone = 'idle' }: { text: string | null; tone?: Tone }) {
  const palette = usePalette();
  const color = tone === 'idle' ? palette.text : toneStyle(palette, tone).color;
  return (
    <Text style={[styles.feedback, { color }]} accessibilityLiveRegion="polite">
      {text ?? ' '}
    </Text>
  );
}

/** A large number, like a target, a balance or a clock. */
export function Big({ children, label, size = 48, color }: { children: ReactNode; label?: string; size?: number; color?: string }) {
  const palette = usePalette();
  return (
    <Text
      accessibilityLabel={label}
      style={[styles.big, { fontSize: size, lineHeight: size * 1.15, color: color ?? palette.text }]}>
      {children}
    </Text>
  );
}

/** A small caps label over a value. */
export function Label({ children, center }: { children: ReactNode; center?: boolean }) {
  const palette = usePalette();
  return <Text style={[styles.label, center && styles.center, { color: palette.textSecondary }]}>{children}</Text>;
}

/** A thin bar, 0 to 1 full. */
export function Meter({ value, color }: { value: number; color?: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.meter, { backgroundColor: palette.muted }]}>
      <View
        style={[
          styles.meterFill,
          { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color ?? palette.tint },
        ]}
      />
    </View>
  );
}

export const kit = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  game: {
    gap: Spacing.four,
  },
});

const styles = StyleSheet.create({
  pad: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
  },
  padText: {
    fontSize: 40,
    fontWeight: '700',
    ...Tabular,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.5,
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.small,
    gap: 2,
  },
  choiceLabel: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    ...Tabular,
  },
  choiceDetail: {
    fontSize: 12,
    textAlign: 'center',
    ...Tabular,
  },
  prompt: {
    fontSize: 15,
    lineHeight: 21,
  },
  meta: {
    fontSize: 13,
    lineHeight: 18,
    ...Tabular,
  },
  center: {
    textAlign: 'center',
  },
  feedback: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    ...Tabular,
  },
  big: {
    fontWeight: '700',
    textAlign: 'center',
    ...Tabular,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  meter: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  meterFill: {
    height: 6,
    borderRadius: Radius.pill,
  },
});
