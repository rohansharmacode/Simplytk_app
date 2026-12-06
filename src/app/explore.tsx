import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Button, Empty, Group, Row, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { exploreEntriesFor, exploreSections, searchExplore } from '@/lib/explore';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/**
 * simplytk.com/explore: every tool on the site, searchable. A tool the app has natively opens
 * its screen; the rest open the website's page.
 */
export default function ExploreScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const [query, setQuery] = useState('');
  const entries = useMemo(() => exploreEntriesFor(Platform.OS === 'ios'), []);
  const sections = useMemo(() => exploreSections(searchExplore(query, entries)), [query, entries]);
  const drills = entries.filter((entry) => entry.drill).length;

  return (
    <Screen>
      <Title eyebrow="simplytk" title="Explore" subtitle={`The tracker, the AI tools, ${drills} drills and interview prep.`} />

      <View style={[styles.search, { backgroundColor: palette.raised }]}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={palette.faint} size={17} />
        <TextInput
          accessibilityLabel="Search tools"
          placeholder="Search a tool, firm or test provider"
          placeholderTextColor={palette.faint}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          value={query}
          onChangeText={setQuery}
          style={[styles.searchInput, { color: palette.text }]}
        />
      </View>

      {sections.length === 0 ? (
        <Empty
          title="Nothing matches that."
          action={<Button variant="secondary" label="Clear the search" onPress={() => setQuery('')} />}
        />
      ) : null}

      {sections.map((section) => (
        <View key={`${section.group}-${section.section}`} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>
            {(section.section === section.group ? section.section : `${section.group} · ${section.section}`).toUpperCase()}
          </Text>
          <Group>
            {section.entries.map((entry) => (
              <Row
                key={entry.to}
                title={entry.label}
                subtitle={entry.summary ?? entry.category}
                chevron
                onPress={() => openSitePath(entry.to, entry.label)}
              />
            ))}
          </Group>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: 12,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: Spacing.two,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginLeft: Spacing.four,
  },
});
