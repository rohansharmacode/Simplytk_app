import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { ArcticSession } from '@/lib/drills/site/arctic-tasks';

/** What every task gets: the run's session, and a call for when it is over. */
export type ArcticTaskProps = {
  session: ArcticSession;
  /** Called once when the task is over, with its points and a one line readout. */
  onDone: (points: number, readout: string) => void;
};

/**
 * Ends a task once. `end` is safe from a press, a timeout or a clock: the first call wins,
 * `isEnded` answers at once (for guards inside the same tick), and the parent hears about
 * it from an effect, after the render that shows the task as over.
 */
export function useTaskEnd(onDone: ArcticTaskProps['onDone']) {
  const settled = useRef(false);
  const [final, setFinal] = useState<{ points: number; readout: string } | null>(null);
  const report = useEffectEvent((points: number, readout: string) => onDone(points, readout));

  useEffect(() => {
    if (final) report(final.points, final.readout);
  }, [final]);

  const end = useCallback((points: number, readout: string) => {
    if (settled.current) return;
    settled.current = true;
    setFinal({ points, readout });
  }, []);
  const isEnded = useCallback(() => settled.current, []);

  return { ended: final !== null, end, isEnded };
}

/**
 * Timeouts that die with the task. Every "show the result, then move on" delay goes
 * through this, so a task left mid-reveal never fires into a screen that has gone.
 */
export function useTimeouts() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      list.clear();
    };
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    const list = timers.current;
    const id = setTimeout(() => {
      list.delete(id);
      fn();
    }, ms);
    list.add(id);
  }, []);
}

/**
 * A clock of `seconds` that restarts whenever `resetKey` changes and calls `onExpire` once
 * at the end. The seconds shown are read from the clock, not counted down, so a phone
 * that stalls still shows the right number.
 */
export function useCountdown(seconds: number, onExpire: () => void, resetKey: number | string, active = true): number {
  const [tick, setTick] = useState<{ key: number | string; left: number } | null>(null);
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil(seconds - (Date.now() - started) / 1000));
      setTick((current) => (current && current.key === resetKey && current.left === left ? current : { key: resetKey, left }));
    }, 250);
    const end = setTimeout(() => expire(), seconds * 1000);
    return () => {
      clearInterval(interval);
      clearTimeout(end);
    };
  }, [seconds, resetKey, active]);

  return tick && tick.key === resetKey ? tick.left : seconds;
}

const ACTIVATE = [{ name: 'activate' as const }];

/**
 * A big answer panel. By default it acts on touch down, not on release, so a paced task
 * (an arrow every 900ms) counts the answer for the item that was on screen; a screen
 * reader's double tap does the same through the activate action. `instant={false}` acts on
 * release instead, for a considered choice in a screen that may scroll.
 */
export function Pad({
  label,
  onTap,
  instant = true,
  disabled,
  tone,
  style,
  children,
}: {
  /** The accessibility label. */
  label: string;
  onTap: () => void;
  instant?: boolean;
  disabled?: boolean;
  /** A fill for feedback ("right", "wrong", "lit") over the resting grey. */
  tone?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const palette = usePalette();
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'activate' && !disabled) onTap();
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={instant ? ACTIVATE : undefined}
      onAccessibilityAction={instant ? onAction : undefined}
      disabled={disabled}
      onPressIn={instant ? onTap : undefined}
      onPress={instant ? undefined : onTap}
      style={({ pressed }) => [
        styles.pad,
        { backgroundColor: tone ?? (pressed ? palette.tintSoft : palette.muted) },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {children}
    </Pressable>
  );
}

/** The line over a task: what to do, in a few words. */
export function TaskPrompt({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.prompt, { color: palette.textSecondary }]}>{children}</Text>;
}

/** The status line under a task: progress on the left, its clock on the right. */
export function TaskStatus({ children, seconds }: { children: ReactNode; seconds?: number }) {
  const palette = usePalette();
  return (
    <View style={styles.status}>
      <Text style={[styles.statusText, { color: palette.textSecondary }]}>{children}</Text>
      {seconds !== undefined ? (
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`${seconds} seconds left`}>
          {seconds}s
        </Text>
      ) : null}
    </View>
  );
}

/** The feedback line, read out by screen readers as it changes. Keeps its height when empty. */
export function TaskMessage({ children, centred }: { children: string | null; centred?: boolean }) {
  const palette = usePalette();
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.message, centred && styles.centred, { color: palette.text }]}>
      {children ?? ''}
    </Text>
  );
}

/** A small selectable option for the build-an-answer tasks (Order, Balance). */
export function Option({
  label,
  selected,
  onPress,
  children,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: selected ? palette.tintSoft : palette.muted, borderColor: selected ? palette.tint : 'transparent' },
        pressed && styles.pressed,
      ]}>
      {children}
    </Pressable>
  );
}

/** For a task whose rounds could not be drawn, which the site's generators never allow. */
export function EmptyTask({ onSkip }: { onSkip: () => void }) {
  return (
    <View style={styles.empty}>
      <TaskPrompt>This task could not be set up this time.</TaskPrompt>
      <Button label="Next task" onPress={onSkip} />
    </View>
  );
}

export const kitStyles = StyleSheet.create({
  padLabel: {
    fontSize: 17,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});

const styles = StyleSheet.create({
  empty: {
    gap: Spacing.four,
  },
  pad: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.5,
  },
  prompt: {
    fontSize: 15,
    lineHeight: 21,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    ...Tabular,
  },
  clock: {
    fontSize: 15,
    fontWeight: '700',
    ...Tabular,
  },
  message: {
    minHeight: 20,
    fontSize: 15,
    lineHeight: 20,
  },
  centred: {
    textAlign: 'center',
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.small,
    borderWidth: 1.5,
  },
});
