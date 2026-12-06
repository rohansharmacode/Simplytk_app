import { SymbolView } from 'expo-symbols';
import { useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { MathText } from '@/components/science/math-text';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Empty, GlassButton, Screen, SectionHeader, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  BOARD_NOTE,
  LEVEL_LABELS,
  LEVELS,
  NO_FILTER,
  PHYSICS_EQUATIONS,
  TOPIC_LABELS,
  TOPIC_ORDER,
  filterEquations,
  groupByTopic,
  isFiltered,
  isWordSymbol,
  type EquationFilter,
  type LevelFilter,
  type PhysicsEquation,
} from '@/lib/science/physics-equations';
import { hideSplash } from '@/lib/splash';

const LEVEL_OPTIONS = LEVELS.map((level) => [level.id, level.label] as const);

/** Cards drawn on the first frame; the rest follow straight after, so the screen opens at once. */
const FIRST_BATCH = 8;

/**
 * simplytk.com/physics-equations: every GCSE and A-Level equation with each symbol and its
 * unit, cut down by level, topic or a search. The data and the filter are in
 * src/lib/science/physics-equations.ts; the typesetting is MathText.
 */
export default function PhysicsEquationsScreen() {
  const palette = usePalette();
  const [filter, setFilter] = useState<EquationFilter>(NO_FILTER);
  const [limit, setLimit] = useState(FIRST_BATCH);

  useFocusEffect(useCallback(() => hideSplash(), []));

  useEffect(() => {
    const timer = setTimeout(() => setLimit(Infinity), 50);
    return () => clearTimeout(timer);
  }, []);

  const visible = useMemo(() => filterEquations(PHYSICS_EQUATIONS, filter), [filter]);
  const groups = useMemo(() => groupByTopic(visible), [visible]);
  const filtered = isFiltered(filter);

  const info = useMemo(
    () => (
      <GlassButton
        icon={{ ios: 'info.circle', android: 'info' }}
        label="About exam boards"
        onPress={() => Alert.alert('Check your board’s equation sheet.', BOARD_NOTE)}
      />
    ),
    [],
  );

  // Draw cards in page order up to the limit.
  let budget = limit;
  const shown = groups
    .map((group) => {
      const equations = group.equations.slice(0, Math.max(0, budget));
      budget -= equations.length;
      return { ...group, equations };
    })
    .filter((group) => group.equations.length > 0);

  return (
    <Screen>
      <Title
        eyebrow="Free revision tool"
        title="Physics equations"
        subtitle="Every GCSE and A-Level equation, with each symbol and its unit."
        actions={info}
      />

      <View style={styles.filters}>
        <View style={[styles.search, { backgroundColor: palette.raised }]}>
          <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={palette.faint} size={17} />
          <TextInput
            accessibilityLabel="Search equations by name, symbol or meaning"
            placeholder="Search name, symbol or quantity"
            placeholderTextColor={palette.faint}
            autoCorrect={false}
            autoCapitalize="none"
            spellCheck={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
            value={filter.query}
            onChangeText={(query) => setFilter((current) => ({ ...current, query }))}
            style={[styles.searchInput, { color: palette.text }]}
          />
        </View>
        <Segmented<LevelFilter>
          options={LEVEL_OPTIONS}
          value={filter.level}
          onChange={(level) => setFilter((current) => ({ ...current, level }))}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroller}
          contentContainerStyle={styles.chipRow}>
          <Chip
            label="All topics"
            selected={filter.topic === 'all'}
            onPress={() => setFilter((current) => ({ ...current, topic: 'all' }))}
          />
          {TOPIC_ORDER.map((topic) => (
            <Chip
              key={topic}
              label={TOPIC_LABELS[topic]}
              selected={filter.topic === topic}
              onPress={() =>
                setFilter((current) => ({ ...current, topic: current.topic === topic ? 'all' : topic }))
              }
            />
          ))}
        </ScrollView>
        {filtered ? (
          <View style={styles.status}>
            <Text accessibilityLiveRegion="polite" style={[styles.statusText, Tabular, { color: palette.textSecondary }]}>
              <Text style={{ color: palette.text }}>{visible.length}</Text> of {PHYSICS_EQUATIONS.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset filters"
              hitSlop={10}
              onPress={() => setFilter(NO_FILTER)}>
              <Text style={[styles.reset, { color: palette.tint }]}>Reset</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {groups.length === 0 ? (
        <Empty
          title="No equation matches that"
          body="Try a quantity (force, wavelength, charge) or a single symbol. Capitals matter for a symbol: f is frequency and F is force."
          action={<Button label="Reset filters" onPress={() => setFilter(NO_FILTER)} />}
        />
      ) : (
        shown.map((group) => (
          <View key={group.topic} style={styles.section}>
            <SectionHeader
              title={TOPIC_LABELS[group.topic]}
              count={groups.find((entry) => entry.topic === group.topic)?.equations.length}
            />
            {group.equations.map((equation) => (
              <EquationCard key={equation.id} equation={equation} />
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}

const EquationCard = memo(function EquationCard({ equation }: { equation: PhysicsEquation }) {
  const palette = usePalette();
  return (
    <Card>
      <View style={styles.cardHead}>
        <Text style={[styles.name, { color: palette.text }]}>{equation.name}</Text>
        <Text style={[styles.level, { color: palette.textSecondary }]}>{LEVEL_LABELS[equation.level]}</Text>
      </View>
      <MathText text={equation.equation} size={26} color={palette.text} style={styles.equation} />
      <View>
        {equation.symbols.map((entry) => (
          <View
            key={entry.symbol}
            accessible
            accessibilityLabel={`${entry.symbol}: ${entry.meaning}, ${entry.unit}`}
            style={[styles.symbolRow, { borderTopColor: palette.hair }]}>
            <View style={styles.symbolCell}>
              {isWordSymbol(entry.symbol) ? (
                <Text style={[styles.wordSymbol, { color: palette.text }]}>{entry.symbol}</Text>
              ) : (
                <MathText text={entry.symbol} inline size={17} color={palette.text} />
              )}
            </View>
            <Text style={[styles.meaning, { color: palette.text }]}>{entry.meaning}</Text>
            <Text style={[styles.unit, Tabular, { color: palette.textSecondary }]}>{entry.unit}</Text>
          </View>
        ))}
      </View>
      {equation.note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{equation.note}</Text> : null}
    </Card>
  );
});

const styles = StyleSheet.create({
  filters: {
    gap: Spacing.three,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  chipScroller: {
    marginHorizontal: -Spacing.four,
  },
  chipRow: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusText: {
    fontSize: 14,
  },
  reset: {
    fontSize: 15,
    fontWeight: '600',
  },
  section: {
    gap: Spacing.three,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  name: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  level: {
    fontSize: 12,
  },
  equation: {
    paddingVertical: Spacing.two,
  },
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.two,
  },
  symbolCell: {
    width: 76,
  },
  wordSymbol: {
    fontSize: 13,
    lineHeight: 17,
  },
  meaning: {
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
  },
  unit: {
    maxWidth: 96,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'right',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
