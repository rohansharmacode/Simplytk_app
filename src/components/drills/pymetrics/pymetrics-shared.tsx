import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { PymetricsSession } from '@/lib/drills/site/pymetrics-games';

export type PymetricsGameProps = {
  session: PymetricsSession;
  /** Called once when the game is over, with its points and a one line readout. */
  onDone: (points: number, readout: string) => void;
};

/**
 * Game content, not interface: the site's disc, dot and circle colours, the same in both
 * schemes because the games ask about the colours themselves.
 */
export const GAME_COLOURS = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#10B981',
  yellow: '#FBBF24',
  purple: '#8B5CF6',
  /** Text on a red or green circle. */
  onColour: '#FFFFFF',
} as const;

/**
 * A countdown for one step of a game (a puzzle, a round, a trial): while `active` it counts
 * `totalMs` down from when the step started and calls `onEnd` once at zero. A new `step`
 * starts it again. Returns the milliseconds left, which read as the full time until the
 * first tick of a new step.
 */
export function useCountdown(active: boolean, totalMs: number, step: string | number, onEnd: () => void, tickMs = 100) {
  const [clock, setClock] = useState<{ step: string | number; left: number }>({ step, left: totalMs });
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    if (!active) return;
    const started = Date.now();
    const tick = setInterval(
      () => setClock({ step, left: Math.max(0, totalMs - (Date.now() - started)) }),
      tickMs,
    );
    const timer = setTimeout(() => {
      clearInterval(tick);
      setClock({ step, left: 0 });
      end();
    }, totalMs);
    return () => {
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [active, totalMs, step, tickMs]);

  return clock.step === step ? clock.left : totalMs;
}

/** Whole seconds left, as the site's clocks show them. */
export function wholeSeconds(ms: number) {
  return `${Math.ceil(ms / 1000)}s`;
}

/** Tenths of a second left, for the short clocks. */
export function tenthsSeconds(ms: number) {
  const seconds = Math.ceil(ms / 100) / 10;
  return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
}

export type PadTone = 'idle' | 'live' | 'hit' | 'miss';

/**
 * The big tap target the timing games share, sized for a thumb. It counts on touch down and
 * counts every finger, so two thumbs drumming on it never lose a tap the way a button,
 * which waits for one finger to lift, would. Screen readers activate it with a double tap.
 */
export function TapPad({
  onTap,
  label,
  tone = 'idle',
  children,
}: {
  /** Called on each touch down, with how many fingers came down. */
  onTap: (count: number) => void;
  label: string;
  tone?: PadTone;
  children: ReactNode;
}) {
  const palette = usePalette();
  const background = {
    idle: palette.muted,
    live: palette.tintSoft,
    hit: palette.tintSoft,
    miss: palette.dangerSoft,
  }[tone];
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') onTap(1);
      }}
      onTouchStart={(event) => onTap(Math.max(1, event.nativeEvent.changedTouches?.length ?? 1))}
      style={[styles.pad, { backgroundColor: background }]}>
      <View style={styles.padContent}>{children}</View>
    </View>
  );
}

/** The large text inside a TapPad. */
export function PadText({ children, tone = 'idle' }: { children: ReactNode; tone?: PadTone }) {
  const palette = usePalette();
  const color = tone === 'idle' ? palette.textSecondary : tone === 'miss' ? palette.danger : palette.tint;
  return <Text style={[styles.padText, { color }]}>{children}</Text>;
}

/** A tile to tap for a choice: a deck, a side, a word. */
export function ChoiceButton({
  onPress,
  label,
  disabled,
  style,
  children,
}: {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: pressed ? palette.tintSoft : palette.muted },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {children}
    </Pressable>
  );
}

/** The line at the top of a game: what to do now. */
export function Prompt({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.prompt, { color: palette.textSecondary }]}>{children}</Text>;
}

/** Small tabular text: counts and progress under a board. */
export function Meta({ children, color, style }: { children: ReactNode; color?: string; style?: StyleProp<ViewStyle> }) {
  const palette = usePalette();
  return (
    <View style={style}>
      <Text style={[styles.meta, { color: color ?? palette.textSecondary }]}>{children}</Text>
    </View>
  );
}

/** The row under a board: progress on the left, the clock on the right. */
export function StatusRow({ left, clock }: { left: string; clock?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.statusRow}>
      <Text style={[styles.meta, styles.flex, { color: palette.textSecondary }]}>{left}</Text>
      {clock ? (
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel={`${clock} left`}>
          {clock}
        </Text>
      ) : null}
    </View>
  );
}

/** One line that announces itself, for feedback after an answer. Holds its height when empty. */
export function Feedback({ text, color, center }: { text: string | null; color?: string; center?: boolean }) {
  const palette = usePalette();
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.feedback, center && styles.center, { color: color ?? palette.textSecondary }]}>
      {text ?? ' '}
    </Text>
  );
}

export const gameStyles = StyleSheet.create({
  game: {
    gap: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  big: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1.5,
    textAlign: 'center',
    ...Tabular,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  choiceTitle: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
    ...Tabular,
  },
  choiceDetail: {
    marginTop: Spacing.one,
    fontSize: 13,
    textAlign: 'center',
    ...Tabular,
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  pad: {
    height: 176,
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  padContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // Touches land on the pad itself, never on what it shows.
    pointerEvents: 'none',
  },
  padText: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -1,
    ...Tabular,
  },
  choice: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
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
  meta: {
    fontSize: 13,
    lineHeight: 18,
    ...Tabular,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  clock: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    ...Tabular,
  },
  feedback: {
    minHeight: 20,
    fontSize: 15,
    lineHeight: 20,
    ...Tabular,
  },
});
