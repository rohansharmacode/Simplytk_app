import { SymbolView } from 'expo-symbols';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ElementPanel, ElementSheet } from '@/components/science/element-panel';
import { ElementQuiz } from '@/components/science/element-quiz';
import { categoryColors } from '@/components/science/element-tile';
import { CategoryChips, PeriodicGrid } from '@/components/science/periodic-grid';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Empty, Group, Kicker, Row, Screen, Segmented, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  ELEMENTS,
  elementByNumber,
  elementsMatching,
  formatMass,
  matchSummary,
  selectionAfterSearch,
  type ChemicalElement,
  type ElementCategory,
} from '@/lib/science/periodic-table';
import { hideSplash } from '@/lib/splash';

type Tab = 'table' | 'list' | 'learn';

const TABS: readonly (readonly [Tab, string])[] = [
  ['table', 'Table'],
  ['list', 'List'],
  ['learn', 'Learn'],
];

/**
 * simplytk.com/periodic-table: all 118 elements in the 18 column layout, a search and a
 * category filter that dim the rest, a detail sheet for each element, and the symbol quiz.
 * The data and every rule (search, marking) are in src/lib/science/periodic-table.ts.
 */
export default function PeriodicTableScreen() {
  const palette = usePalette();
  const [tab, setTab] = useState<Tab>('table');
  const [selected, setSelected] = useState(1);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ElementCategory | null>(null);
  const [sheet, setSheet] = useState<number | null>(null);

  useFocusEffect(useCallback(() => hideSplash(), []));

  const matches = useMemo(() => elementsMatching(query, category), [query, category]);
  const lit = useMemo(() => new Set(matches.map((element) => element.number)), [matches]);
  const filtering = query.trim() !== '' || category !== null;
  const element = elementByNumber(selected) ?? ELEMENTS[0];

  const search = (value: string) => {
    setQuery(value);
    setSelected((current) => selectionAfterSearch(value, category, current));
  };

  const pickCategory = (value: ElementCategory | null) => {
    setCategory(value);
    setSelected((current) => selectionAfterSearch(query, value, current));
  };

  const open = useCallback((number: number) => {
    setSelected(number);
    setSheet(number);
  }, []);

  const clear = () => {
    setQuery('');
    setCategory(null);
  };

  return (
    <Screen>
      <Title
        eyebrow="Free revision tool"
        title="Periodic table"
        subtitle="All 118 elements. Pick one for its details, or switch to Learn to test yourself."
      />

      <Segmented options={TABS} value={tab} onChange={setTab} />

      {tab === 'learn' ? (
        <ElementQuiz />
      ) : (
        <>
          <View style={styles.filters}>
            <View style={[styles.search, { backgroundColor: palette.raised }]}>
              <SymbolView
                name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
                tintColor={palette.faint}
                size={17}
              />
              <TextInput
                accessibilityLabel="Search by name, symbol or atomic number"
                placeholder="Name, symbol or number"
                placeholderTextColor={palette.faint}
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
                clearButtonMode="while-editing"
                returnKeyType="search"
                value={query}
                onChangeText={search}
                style={[styles.searchInput, { color: palette.text }]}
              />
            </View>
            <CategoryChips categories={CATEGORY_ORDER} value={category} onChange={pickCategory} />
            {filtering ? (
              <View style={styles.status}>
                <Text
                  accessibilityLiveRegion="polite"
                  style={[styles.statusText, Tabular, { color: palette.textSecondary }]}>
                  {matchSummary(filtering, matches.length)}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" hitSlop={10} onPress={clear}>
                  <Text style={[styles.clear, { color: palette.tint }]}>Clear</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {tab === 'table' ? (
            <>
              <ElementPanel element={element} onPress={() => setSheet(element.number)} />
              <PeriodicGrid selected={selected} lit={lit} filtering={filtering} onSelect={open} />
              <Notes />
            </>
          ) : matches.length === 0 ? (
            <Empty
              title="No element matches that"
              body="Search by name, symbol or atomic number."
              action={<Button variant="secondary" label="Clear" onPress={clear} />}
            />
          ) : (
            <Group>
              {matches.map((entry) => (
                <ElementRow key={entry.number} element={entry} onPress={open} />
              ))}
            </Group>
          )}
        </>
      )}

      <ElementSheet
        number={sheet}
        onChange={(number) => {
          setSelected(number);
          setSheet(number);
        }}
        onClose={() => setSheet(null)}
      />
    </Screen>
  );
}

function ElementRow({ element, onPress }: { element: ChemicalElement; onPress: (number: number) => void }) {
  const palette = usePalette();
  const colors = categoryColors(palette, element.category);
  return (
    <Row
      leading={
        <View style={[styles.tile, { backgroundColor: colors.bg, borderColor: colors.edge, borderWidth: colors.width }]}>
          <Text style={[styles.tileText, { color: palette.text }]}>{element.symbol}</Text>
        </View>
      }
      title={element.name}
      subtitle={`${element.number} · ${formatMass(element)} · ${CATEGORY_LABELS[element.category]}`}
      chevron
      onPress={() => onPress(element.number)}
    />
  );
}

function Notes() {
  const palette = usePalette();
  const body = [styles.note, { color: palette.textSecondary }];
  return (
    <>
      <Card>
        <Kicker>About the masses</Kicker>
        <Text style={body}>
          Each mass is the element’s standard relative atomic mass, to five significant figures where it is known that
          well. A figure in square brackets is not a measured average: the element has no stable isotope, so the table
          gives the mass number of its longest-lived known isotope. Printed tables sometimes choose a different isotope
          for these, so a bracketed figure can differ by a few units from one table to the next.
        </Text>
        <Text style={body}>
          The data sheet in your exam rounds these values (chlorine is usually 35.5 and copper 63.5). In a calculation,
          use the figures on the sheet you are given.
        </Text>
      </Card>
      <Card>
        <Kicker>Groups, and where the table had to choose</Kicker>
        <Text style={body}>
          Groups are numbered 1 to 18 across the top. GCSE tables call groups 13 to 17 Groups 3 to 7, and group 18 Group
          0; the panel gives both.
        </Text>
        <Text style={body}>
          Hydrogen sits above group 1 but is not an alkali metal. Lanthanum to lutetium and actinium to lawrencium are
          drawn as two rows of fifteen below the table and given no group, which is one of two common ways to draw them.
          Polonium and astatine are sorted by where they sit; some tables call them metalloids.
        </Text>
        <Text style={body}>
          Elements 104 to 118 have only ever been made a few atoms at a time. Their categories here follow their
          position, and their state at room temperature is not known.
        </Text>
      </Card>
    </>
  );
}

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
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusText: {
    fontSize: 14,
  },
  clear: {
    fontSize: 15,
    fontWeight: '600',
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    fontSize: 15,
    lineHeight: 21,
  },
});
