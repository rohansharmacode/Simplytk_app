import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * The pieces Numerical Reasoning and the Capp-Style Assessment share: the ready screen's
 * intro, a reveal, the start button, the practice note, the result card and the bar over a
 * run. They match DrillShell and LevelShell, which these two long sittings don't fit: both
 * end early once the last item is answered and both finish with a review.
 */

export function ReadyIntro({ intro, rules }: { intro: string; rules: readonly string[] }) {
  const palette = usePalette();
  return (
    <View style={styles.intro}>
      <Text style={[styles.body, { color: palette.text }]}>{intro}</Text>
      {rules.map((rule) => (
        <View key={rule} style={styles.rule}>
          <Text style={[styles.body, { color: palette.tint }]}>•</Text>
          <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{rule}</Text>
        </View>
      ))}
    </View>
  );
}

/** A heading that shows or hides what is under it, like the site's "How one is solved". */
export function Reveal({ label, children }: { label: string; children: ReactNode }) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.reveal, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.revealHead, pressed && styles.pressed]}>
        <Text style={[styles.revealLabel, { color: palette.text }]}>{label}</Text>
        <Text style={[styles.revealLabel, { color: palette.tint }]}>{open ? 'Hide' : 'Show'}</Text>
      </Pressable>
      {open ? <View style={styles.revealBody}>{children}</View> : null}
    </View>
  );
}

export function StartButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.start, { backgroundColor: palette.tint }, pressed && styles.pressed]}>
      <Text style={[styles.startLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

/** The practice line every native drill carries, and the site's disclaimer, short. */
export function PracticeNote({ names }: { names: string }) {
  const palette = usePalette();
  return (
    <View style={styles.notes}>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Practice run: your best is saved on this phone. Ranked runs and leaderboards are on simplytk.com for now.
      </Text>
      <Text style={[styles.note, { color: palette.faint }]}>
        Practice formats written by simplytk, not real assessment questions. simplytk is not affiliated with {names}{' '}
        or any firm.
      </Text>
    </View>
  );
}

/** The result: a caption, the big number with its unit, one detail line, and the best. */
export function ResultCard({
  caption,
  value,
  unit,
  detail,
  bestLine,
  newBest,
}: {
  caption: string;
  value: number;
  unit: string;
  detail: string;
  bestLine: string;
  newBest: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>{caption.toUpperCase()}</Text>
      <View style={styles.scoreRow} accessible accessibilityLabel={`Final score ${value} ${unit}`}>
        <Text style={[styles.bigScore, { color: palette.text }]}>{value}</Text>
        <Text style={[styles.unit, { color: palette.textSecondary }]}>{unit}</Text>
      </View>
      <Text style={[styles.note, styles.centered, { color: palette.textSecondary }]}>{detail}</Text>
      <Text style={[styles.body, { color: newBest ? palette.success : palette.textSecondary }]}>
        {newBest ? 'New personal best' : bestLine}
      </Text>
    </View>
  );
}

/**
 * The bar over a run: where you are on the left, the clock on the right, a progress line.
 * On iOS the navigation bar is drawn over the screen (header-options.ts), so the bar starts
 * below it; Android's sits above the screen already.
 */
export function RunBar({
  left,
  right,
  rightLabel,
  progress,
}: {
  left: string;
  right: string;
  rightLabel: string;
  /** 0 to 1. */
  progress: number;
}) {
  const palette = usePalette();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  return (
    <View style={{ paddingTop: Platform.OS === 'ios' ? headerHeight : 0 }}>
      <View style={[styles.statusBar, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
        <Text numberOfLines={1} style={[styles.statusLeft, { color: palette.textSecondary }]}>
          {left}
        </Text>
        <Text style={[styles.status, { color: palette.text }]} accessibilityLabel={`${rightLabel} ${right}`}>
          {right}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.muted }]}>
        <View
          style={[styles.track, { backgroundColor: palette.tint, width: `${Math.max(0, Math.min(1, progress)) * 100}%` }]}
        />
      </View>
    </View>
  );
}

/** A small caption over a section of the result, like the site's "Missed". */
export function SectionLabel({ children }: { children: string }) {
  const palette = usePalette();
  return (
    <Text style={[styles.caption, { color: palette.textSecondary }]} accessibilityRole="header">
      {children.toUpperCase()}
    </Text>
  );
}

export const partStyles = StyleSheet.create({
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  question: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  intro: {
    gap: Spacing.two,
  },
  rule: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  body: partStyles.body,
  note: partStyles.note,
  pressed: partStyles.pressed,
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  centered: {
    textAlign: 'center',
  },
  reveal: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  revealHead: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
  },
  revealLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  revealBody: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  start: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
    borderRadius: Radius.pill,
  },
  startLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  notes: {
    gap: Spacing.two,
  },
  card: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.one,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    fontWeight: '700',
    ...Tabular,
  },
  unit: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusLeft: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    ...Tabular,
  },
  status: {
    fontSize: 20,
    fontWeight: '700',
    ...Tabular,
  },
  track: {
    height: 3,
  },
});
