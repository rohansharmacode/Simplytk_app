import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { CenteredText, Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { WidgetSize } from '@/lib/home-widgets/layout';
import type { SummaryTone, WidgetSummary } from '@/lib/home-widgets/summaries';

/** A summary card: centred, as every summary card on Home reads. */
export function WidgetCard({
  children,
  onPress,
  onLongPress,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  label: string;
}) {
  return (
    <Card style={styles.card} onPress={onPress} onLongPress={onLongPress} accessibilityLabel={label}>
      <CenteredText.Provider value>{children}</CenteredText.Provider>
    </Card>
  );
}

function useToneColor(tone: SummaryTone | undefined) {
  const palette = usePalette();
  if (tone === 'urgent') return palette.danger;
  if (tone === 'soon') return palette.warning;
  if (tone === 'good') return palette.success;
  return palette.text;
}

export function Figure({ value, unit, tone }: { value: string; unit?: string; tone?: SummaryTone }) {
  const palette = usePalette();
  const color = useToneColor(tone);
  return (
    <Text style={[styles.value, Tabular, { color }]}>
      {value}
      {unit ? <Text style={[styles.unit, { color: palette.textSecondary }]}>{unit}</Text> : null}
    </Text>
  );
}

export function Note({ children, lines = 2 }: { children: ReactNode; lines?: number }) {
  const palette = usePalette();
  return (
    <Text style={[styles.note, { color: palette.textSecondary }]} numberOfLines={lines}>
      {children}
    </Text>
  );
}

/**
 * A live card drawn from its summary: the card's name as the blue label, then the figure (or a
 * short headline in its place) and one line. A large card adds the summary's other facts, a
 * line each.
 */
export function SummaryCard({
  title,
  size,
  summary,
  onPress,
  onLongPress,
}: {
  title: string;
  size: WidgetSize;
  summary: WidgetSummary;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const palette = usePalette();
  const headColor = useToneColor(summary.tone);
  const more = size === 'large' ? summary.more : [];
  return (
    <WidgetCard onPress={onPress} onLongPress={onLongPress} label={`${title}, ${summary.label}`}>
      <Kicker color={palette.tint}>{title}</Kicker>
      {summary.figure !== null ? (
        <Figure value={summary.figure} unit={summary.unit} tone={summary.tone} />
      ) : summary.headline ? (
        <Text style={[styles.headline, { color: headColor }]} numberOfLines={size === 'large' ? 1 : 2}>
          {summary.headline}
        </Text>
      ) : null}
      <Note>{summary.note}</Note>
      {more.map((line) => (
        <Note key={line} lines={1}>
          {line}
        </Note>
      ))}
    </WidgetCard>
  );
}

const styles = StyleSheet.create({
  // Grows to its row's height beside a taller neighbour; flexGrow (not flex) so a full-width
  // card in the scroll view keeps its own height.
  card: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  value: {
    ...Type.title1,
  },
  unit: {
    ...Type.subhead,
    fontWeight: '500',
  },
  note: {
    ...Type.footnote,
  },
  headline: {
    ...Type.headline,
  },
});
