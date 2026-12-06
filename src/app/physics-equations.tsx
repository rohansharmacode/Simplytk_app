import { useFocusEffect } from 'expo-router';
import { memo, useDeferredValue, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Chip, Empty, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { shareLink } from '@/lib/open';
import {
  filterEquations,
  groupByTopic,
  isFiltered,
  LEVEL_LABELS,
  NO_FILTER,
  PHYSICS_EQUATIONS,
  TOPIC_LABELS,
  TOPIC_ORDER,
  type EquationFilter,
  type LevelFilter,
  type PhysicsEquation,
} from '@/lib/physics-equations';
import { equationSheet } from '@/lib/physics-sheet';
import { hideSplash } from '@/lib/splash';

const LEVELS: (readonly [LevelFilter, string])[] = [
  ['all', 'All levels'],
  ['gcse', 'GCSE'],
  ['a-level', 'A-Level'],
];

/** A serif face for the equations themselves, as the site sets them in a maths face. */
const MATH_FONT = Platform.select({ ios: 'Times New Roman', default: 'serif' });

/**
 * Every GCSE and A-Level physics equation with each symbol and its unit, as
 * simplytk.com/physics-equations: search, filter by level and topic, and share the sheet.
 */
export default function PhysicsEquationsScreen() {
  const palette = usePalette();
  const [filter, setFilter] = useState<EquationFilter>(NO_FILTER);
  useFocusEffect(hideSplash);

  // The list of 130 cards follows the typing a beat behind, so the search box never waits on it.
  const shownFilter = useDeferredValue(filter);
  const visible = useMemo(() => filterEquations(PHYSICS_EQUATIONS, shownFilter), [shownFilter]);
  const groups = useMemo(() => groupByTopic(visible), [visible]);
  const filtered = isFiltered(shownFilter);
  const applied = [
    shownFilter.level !== 'all' ? LEVELS.find(([id]) => id === shownFilter.level)?.[1] : null,
    shownFilter.topic !== 'all' ? TOPIC_LABELS[shownFilter.topic] : null,
    shownFilter.query.trim() !== '' ? `matching "${shownFilter.query.trim()}"` : null,
  ].filter((value): value is string => !!value);

  return (
    <Screen>
      <Title eyebrow="Free revision tool" title="Physics equations" subtitle="Every GCSE and A-Level equation, with each symbol and its unit." />
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Which equations the exam gives you and which you must recall depends on your board, and boards use different letters for
        the same quantity. Your board’s equation sheet is the final word.
      </Text>

      <View style={styles.gap}>
        <Field
          variant="bare"
          label="Search equations by name, symbol or meaning"
          placeholder="Search name, symbol or quantity"
          value={filter.query}
          onChangeText={(query) => setFilter({ ...filter, query })}
          autoCapitalize="none"
        />
        <Segmented options={LEVELS} value={filter.level} onChange={(level) => setFilter({ ...filter, level })} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
        <Chip label="All topics" selected={filter.topic === 'all'} onPress={() => setFilter({ ...filter, topic: 'all' })} />
        {TOPIC_ORDER.map((topic) => (
          <Chip key={topic} label={TOPIC_LABELS[topic]} selected={filter.topic === topic} onPress={() => setFilter({ ...filter, topic })} />
        ))}
      </ScrollView>

      <View style={styles.statusRow}>
        <Text accessibilityLiveRegion="polite" style={[styles.note, { color: palette.textSecondary }]}>
          {filtered ? `${visible.length} of ${PHYSICS_EQUATIONS.length}` : `${PHYSICS_EQUATIONS.length} equations`}
        </Text>
        <View style={styles.actions}>
          {filtered ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Reset the filters" hitSlop={12} onPress={() => setFilter(NO_FILTER)}>
              <Text style={[styles.link, { color: palette.tint }]}>Reset</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share this selection"
            accessibilityState={{ disabled: visible.length === 0 }}
            disabled={visible.length === 0}
            hitSlop={12}
            onPress={() => void shareLink({ title: 'Physics equations', text: equationSheet(visible, applied) })}>
            <Text style={[styles.link, { color: palette.tint }]}>Share</Text>
          </Pressable>
        </View>
      </View>

      {groups.length === 0 ? (
        <Empty
          title="No equation matches that"
          body="Try a quantity (force, wavelength, charge) or a single symbol. Capitals matter for a symbol: f is frequency and F is force."
          action={<Button label="Reset filters" onPress={() => setFilter(NO_FILTER)} />}
        />
      ) : (
        groups.map((group) => (
          <View key={group.topic} style={styles.section}>
            <SectionHeader title={TOPIC_LABELS[group.topic]} count={group.equations.length} />
            {group.equations.map((equation) => (
              <EquationCard key={equation.id} equation={equation} />
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}

/** Memoised: the cards never change, so a new filter only mounts and unmounts them. */
const EquationCard = memo(function EquationCard({ equation }: { equation: PhysicsEquation }) {
  const palette = usePalette();
  return (
    <Card>
      <View style={styles.cardHead}>
        <Text style={[styles.name, { color: palette.textSecondary }]}>{equation.name}</Text>
        <Text style={[styles.level, { color: palette.faint }]}>{LEVEL_LABELS[equation.level]}</Text>
      </View>
      <Text accessibilityLabel={`${equation.name}: ${equation.equation}`} style={[styles.equation, { color: palette.text }]}>
        {equation.equation}
      </Text>
      <View>
        {equation.symbols.map((entry, index) => {
          const words = /^[a-z]{2,}( [a-z]+)*$/.test(entry.symbol);
          return (
            <View
              key={`${entry.symbol}-${index}`}
              style={[styles.symbolRow, { borderTopColor: palette.hair }]}
              accessible
              accessibilityLabel={`${entry.symbol}: ${entry.meaning}, ${entry.unit}`}>
              <Text style={[words ? styles.symbolWords : styles.symbol, { color: palette.text }]}>{entry.symbol}</Text>
              <Text style={[styles.meaning, { color: palette.text }]}>{entry.meaning}</Text>
              <Text style={[styles.unit, { color: palette.textSecondary }]}>{entry.unit}</Text>
            </View>
          );
        })}
      </View>
      {equation.note ? <Text style={[styles.small, { color: palette.textSecondary }]}>{equation.note}</Text> : null}
    </Card>
  );
});

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  note: { fontSize: 14, lineHeight: 20 },
  bleed: { marginHorizontal: -Spacing.four },
  chips: { paddingHorizontal: Spacing.four, gap: Spacing.two },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.five },
  link: { fontSize: 15, fontWeight: '600' },
  section: { gap: Spacing.three },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  name: { flex: 1, fontSize: 14, fontWeight: '500' },
  level: { fontSize: 12 },
  equation: { fontFamily: MATH_FONT, fontSize: 26, lineHeight: 36, paddingVertical: Spacing.two },
  symbolRow: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth, alignItems: 'baseline' },
  symbol: { width: 64, fontFamily: MATH_FONT, fontSize: 18, fontStyle: 'italic' },
  symbolWords: { width: 64, fontSize: 13 },
  meaning: { flex: 1, fontSize: 14, lineHeight: 19 },
  unit: { maxWidth: 96, fontSize: 13, textAlign: 'right' },
  small: { fontSize: 12, lineHeight: 17 },
});
