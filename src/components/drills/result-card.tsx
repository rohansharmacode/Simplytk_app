import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { CountUpText, SettleIn } from '@/components/motion';
import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * A finished run, the same in every drill: a caption, the big number counting up as it lands,
 * the run's detail lines, then the best. A new personal best settles in as a green badge
 * once the count is done, so the moment reads as earned rather than as one more line.
 */
export function ResultCard({
  caption,
  value,
  suffix,
  accessibilityLabel,
  lines = [],
  best,
  newBest,
  children,
}: {
  caption: string;
  /** A whole number counts up; anything else (a time, "1.2x") just shows. */
  value: number | string;
  /** Small text after the number: a unit ("ms") or the most there was ("/16"). */
  suffix?: string;
  /** What a screen reader hears for the number. Defaults to "Final score <value>". */
  accessibilityLabel?: string;
  lines?: (string | undefined)[];
  /** "Your best: 12" or "No score this time"; replaced by the badge on a new best. */
  best: string;
  newBest: boolean;
  children?: ReactNode;
}) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      {/* Upper case in the text as well, as every drill's result has always read. */}
      <Kicker>{caption.toUpperCase()}</Kicker>
      <View style={styles.scoreRow}>
        <CountUpText
          value={value}
          style={[styles.bigScore, { color: palette.text }]}
          accessibilityLabel={accessibilityLabel ?? `Final score ${value}`}
        />
        {suffix ? <Text style={[styles.suffix, { color: palette.textSecondary }]}>{suffix}</Text> : null}
      </View>
      {lines.filter(Boolean).map((line, index) => (
        <Text key={`${index}-${line}`} style={[styles.note, { color: palette.textSecondary }]}>
          {line}
        </Text>
      ))}
      {newBest ? (
        <SettleIn style={[styles.badge, { backgroundColor: palette.successSoft }]}>
          <SymbolView name={{ ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' }} tintColor={palette.success} size={15} />
          <Text style={[styles.badgeLabel, { color: palette.success }]}>New personal best</Text>
        </SettleIn>
      ) : (
        <Text style={[styles.best, { color: palette.textSecondary }]}>{best}</Text>
      )}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.five,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -2,
    ...Tabular,
  },
  suffix: {
    fontSize: 24,
    fontWeight: '600',
    ...Tabular,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  best: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: Spacing.one,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  badgeLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
