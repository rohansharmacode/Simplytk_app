import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Hero, HeroStats, Kicker, onHero } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  bandRanges,
  CLASSIFICATION_LABELS,
  moduleAverage,
  moduleSubtitle,
  onTrackLine,
  percent,
  targetStatus,
  type GradeBook,
  type Module,
  type OverallSummary,
  type YearSummary,
} from '@/lib/grades/book';

/** The result: the classification so far, the average, what the target needs, and each year's share. */
export function GradesHero({
  book,
  summary,
  years,
  onStart,
}: {
  book: GradeBook;
  summary: OverallSummary;
  years: YearSummary[];
  onStart: () => void;
}) {
  const empty = summary.average === null;
  const status = targetStatus(book, summary);
  const counted = years.filter((y) => y.weight > 0);
  return (
    <Hero>
      <View accessible accessibilityLabel={`Predicted. ${onTrackLine(book)}`} style={styles.heroHead}>
        <Kicker color={onHero.secondary}>Predicted</Kicker>
        <Text style={[styles.heroBig, Tabular, empty && styles.heroEmpty]} numberOfLines={1} adjustsFontSizeToFit>
          {empty ? 'No marks yet' : CLASSIFICATION_LABELS[summary.classification ?? 'below']}
        </Text>
      </View>

      {empty ? (
        <Button variant="onHero" label="Add your first module" icon={{ ios: 'plus', android: 'add' }} onPress={onStart} />
      ) : (
        <HeroStats
          stats={[
            { value: `${percent(summary.average)}%`, label: 'Average' },
            { value: status.value, label: status.label },
          ]}
        />
      )}

      {counted.length > 0 ? (
        <View accessibilityRole="list" accessibilityLabel="Each year’s share of the degree" style={styles.bars}>
          {counted.map((year) => {
            const filled = year.average !== null;
            return (
              <View
                key={year.year}
                accessible
                accessibilityLabel={`Year ${year.year} is ${year.weight}% of the degree${filled ? `, averaging ${percent(year.average)}` : ''}`}
                style={[styles.bar, { flexGrow: year.weight }]}>
                <View style={[styles.barTrack, { backgroundColor: filled ? onHero.text : onHero.fill }]} />
                <Text style={[styles.barLabel, Tabular]} numberOfLines={1}>
                  <Text style={styles.barYear}>{`Y${year.year}`}</Text> {`${year.weight}%`}
                </Text>
                {filled ? <Text style={[styles.barAverage, Tabular]}>{percent(year.average)}</Text> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </Hero>
  );
}

/** A year's heading: its name, its share of the degree and its average. */
export function YearHeader({ year }: { year: YearSummary }) {
  const palette = usePalette();
  return (
    <View style={styles.yearHead}>
      <Text accessibilityRole="header" style={[styles.yearTitle, { color: palette.text }]}>
        {`Year ${year.year}`}
      </Text>
      <Text
        accessibilityLabel={`${year.weight}% of the degree`}
        style={[styles.yearWeight, Tabular, { color: palette.textSecondary }]}>
        {`${year.weight}%`}
      </Text>
      <View style={styles.spacer} />
      {year.average !== null ? (
        <Text accessibilityLabel={`Year average ${percent(year.average)}`} style={[styles.yearAverage, Tabular, { color: palette.text }]}>
          {percent(year.average)}
        </Text>
      ) : null}
    </View>
  );
}

/** A module in its year's list: name, credits and semester, and its mark. Opens the module. */
export function ModuleRow({ module, onPress }: { module: Module; onPress: () => void }) {
  const palette = usePalette();
  const average = moduleAverage(module);
  const name = module.name.trim() || 'Untitled module';
  const subtitle = moduleSubtitle(module);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${subtitle}, ${average === null ? 'no mark yet' : `mark ${percent(average)}`}`}
      accessibilityHint="Opens the module to edit its marks"
      onPress={onPress}
      style={({ pressed }) => [styles.moduleRow, pressed && { backgroundColor: palette.muted }]}>
      <View style={styles.moduleText}>
        <Text style={[styles.moduleName, { color: module.name.trim() ? palette.text : palette.textSecondary }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.moduleSub, { color: palette.textSecondary }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      <Text style={[styles.moduleMark, Tabular, { color: average === null ? palette.faint : palette.text }]}>
        {average === null ? 'Add mark' : percent(average)}
      </Text>
      <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} tintColor={palette.faint} size={13} />
    </Pressable>
  );
}

/** The four bands, as four figures. */
export function Bands() {
  const palette = usePalette();
  return (
    <View style={styles.bands}>
      {bandRanges().map((band) => (
        <Card key={band.key} style={styles.band}>
          <View accessible accessibilityLabel={`${band.label}: ${band.range.replace('+', ' and above')}`}>
            <Kicker>{band.label}</Kicker>
            <Text style={[styles.bandRange, Tabular, { color: palette.text }]}>{band.range}</Text>
          </View>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heroHead: {
    gap: Spacing.one,
  },
  heroBig: {
    color: onHero.text,
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -2.5,
  },
  heroEmpty: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1.5,
  },
  bars: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  bar: {
    flexBasis: 0,
    minWidth: 56,
    gap: Spacing.one,
  },
  barTrack: {
    height: 6,
    borderRadius: Radius.pill,
  },
  barLabel: {
    color: onHero.secondary,
    fontSize: 12,
    marginTop: Spacing.one,
  },
  barYear: {
    color: onHero.text,
    fontWeight: '600',
  },
  barAverage: {
    color: onHero.text,
    fontSize: 15,
    fontWeight: '600',
  },
  yearHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
    marginBottom: -Spacing.two,
  },
  yearTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  yearWeight: {
    fontSize: 15,
  },
  spacer: {
    flex: 1,
  },
  yearAverage: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    minHeight: 60,
  },
  moduleText: {
    flex: 1,
    gap: 2,
  },
  moduleName: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  moduleSub: {
    fontSize: 13,
  },
  moduleMark: {
    fontSize: 17,
    fontWeight: '600',
  },
  bands: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  band: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: Spacing.one,
  },
  bandRange: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.6,
    marginTop: Spacing.one,
  },
});
