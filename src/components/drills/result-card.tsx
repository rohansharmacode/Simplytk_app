import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Rep } from '@/components/mascot/rep';
import { CountUpText, SettleIn } from '@/components/motion';
import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { newBestCue, RepSize } from '@/lib/mascot';

/**
 * A finished run, the same in every drill: a caption, the big number counting up as it lands,
 * the run's detail lines, then the best. A new personal best settles in once the count is
 * done, as a trophy and green text (the site's labels are plain coloured text, never a pill),
 * so the moment reads as earned rather than as one more line. Rep cheers above it, with one
 * short line under the badge.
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
  const cheer = newBest ? newBestCue() : null;
  return (
    <Card style={styles.card}>
      {cheer ? <Rep pose={cheer.pose} size={RepSize.result} style={styles.rep} /> : null}
      <Kicker>{caption}</Kicker>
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
      {cheer ? (
        <>
          <SettleIn style={styles.badge}>
            <SymbolView name={{ ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' }} tintColor={palette.success} size={15} />
            <Text style={[styles.badgeLabel, { color: palette.success }]}>New personal best</Text>
          </SettleIn>
          <SettleIn>
            <Text style={[styles.note, { color: palette.textSecondary }]}>{cheer.line}</Text>
          </SettleIn>
        </>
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
  rep: {
    marginTop: -Spacing.three,
    marginBottom: Spacing.one,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  bigScore: {
    ...Type.score,
    ...Tabular,
  },
  suffix: {
    ...Type.title2,
    ...Tabular,
  },
  note: {
    ...Type.footnote,
    textAlign: 'center',
  },
  best: {
    ...Type.subhead,
    marginTop: Spacing.one,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.one,
    minHeight: 24,
  },
  badgeLabel: {
    ...Type.subhead,
    fontWeight: '600',
  },
});
