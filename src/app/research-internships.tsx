import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DocHeading, openDocLink } from '@/components/doc-view';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Empty, Hero, HeroStats, Kicker, onHero, Pill, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { copyText, openOutside } from '@/lib/open';
import {
  APPLY_ROUTE_COPY,
  APPLY_ROUTES,
  formatMonth,
  groupByMonth,
  matchesFilters,
  needsSupervisor,
  RESEARCH_AREA_LABELS,
  RESEARCH_AREAS,
  RESEARCH_LEVEL_LABELS,
  windowFor,
  type ResearchArea,
  type ResearchFilters,
  type ResearchRow,
} from '@/lib/research/board';
import { actByLine, deadlineLine, EMAIL_TEMPLATE, FAQS, levelsLine } from '@/lib/research/copy';
import { fetchResearchLive } from '@/lib/research/live';
import { RESEARCH_REGISTRY, type ResearchApplyRoute, type ResearchDegreeLevel } from '@/lib/research/registry';
import { hideSplash } from '@/lib/splash';

const LEVELS = Object.keys(RESEARCH_LEVEL_LABELS) as ResearchDegreeLevel[];
const EMPTY_FILTERS: ResearchFilters = { areas: [], routes: [], level: null, international: false, q: '' };
/** The soonest months show; the rest are one tap away, as on the site. */
const FIRST_GROUPS = 2;

const SUPERVISOR_STEPS: [string, string][] = [
  [
    'Start from November.',
    'Draw up a shortlist of five to ten groups whose work you actually want to do, in your own department first: a lecturer who has taught you is the easiest yes.',
  ],
  [
    'Check the scheme’s rules first.',
    'Many need the supervisor to have been a society member for a year or more, and some need you to join too. Say which scheme you mean in the first email, so they can check.',
  ],
  [
    'Write one short, specific email per group.',
    'Caltech’s advice holds everywhere: no broad, spam-like emails. Name a paper or project of theirs and say what interests you about it, in a sentence of your own.',
  ],
  ['Attach a one-page CV and your transcript,', 'and follow up once after a week if you hear nothing.'],
  [
    'Write the application yourself.',
    'Some schemes disqualify statements that read as written by a supervisor or by AI (the Carnegie Trust says so outright), so use the template below for shape, not words.',
  ],
];

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function ChipLine({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chips}>
      {children}
    </ScrollView>
  );
}

function ResearchCard({ row, today }: { row: ResearchRow; today: string }) {
  const palette = usePalette();
  const { entry, window, live } = row;
  const by = actByLine(row, today);
  const facts: [string, string][] = [
    ['Deadline', deadlineLine(row)],
    ...(by ? ([['Supervisor', `Supervisor by ${by}`]] as [string, string][]) : []),
    ['Who', levelsLine(entry)],
    ['How you apply', APPLY_ROUTE_COPY[entry.applyRoute].label],
  ];
  const small = [styles.small, { color: palette.textSecondary }];
  return (
    <Card>
      <View style={styles.cardHead}>
        <Text style={[styles.organiser, { color: palette.textSecondary }]} numberOfLines={1}>
          {entry.organiser}
        </Text>
        {window.open ? <Pill label="Open now" tone="green" /> : null}
      </View>
      <Text style={[styles.cardTitle, { color: palette.text }]}>{entry.name}</Text>
      <Text style={small}>
        {`${entry.location}${!window.open && entry.typicalOpens ? ` · Opens ${entry.typicalOpens}` : ''}${
          entry.internationalEligible === true ? ' · International' : ''
        }`}
      </Text>
      {facts.map(([label, value], index) => (
        <View key={label} style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={[styles.factLabel, { color: palette.textSecondary }]}>{label}</Text>
          <Text style={[styles.factValue, { color: palette.text }, index === 0 && styles.strong]}>{value}</Text>
        </View>
      ))}
      <Text style={[styles.body, { color: palette.text }]}>{entry.description}</Text>
      {entry.stipend ? <Text style={small}>{`Pay: ${entry.stipend}`}</Text> : null}
      {entry.duration ? <Text style={small}>{`Length: ${entry.duration}`}</Text> : null}
      <Text style={small}>{`Subjects: ${entry.subjects.join(', ')}`}</Text>
      <Text style={small}>{entry.eligibility}</Text>
      {entry.cycleNote ? <Text style={small}>{entry.cycleNote}</Text> : null}
      <View style={styles.cardActions}>
        <Button
          variant="secondary"
          label="Official page"
          icon={{ ios: 'arrow.up.right.square', android: 'open_in_new' }}
          onPress={() => void openOutside(entry.applyUrl ?? entry.url, 'browser')}
        />
        {live ? (
          <Button
            variant="secondary"
            label="Track it"
            onPress={() => router.push({ pathname: '/opening/[id]', params: { id: live.jobId } })}
          />
        ) : null}
      </View>
    </Card>
  );
}

/** simplytk.com/research-internships: every UK summer research studentship, by the month it closes. */
export default function ResearchInternshipsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const { data: live, refreshing, refresh, loadedAt } = useLoad(fetchResearchLive);
  const [filters, setFilters] = useState<ResearchFilters>(EMPTY_FILTERS);
  const [showAll, setShowAll] = useState(false);
  // The day of the last load, so a pull to refresh moves the windows on after midnight.
  const today = loadedAt.toISOString().slice(0, 10);

  const rows: ResearchRow[] = useMemo(
    () =>
      RESEARCH_REGISTRY.map((entry) => {
        const entryLive = live?.[entry.slug] ?? null;
        return { entry, live: entryLive, window: windowFor(entry, entryLive, today) };
      }),
    [live, today],
  );
  const shown = rows.filter((row) => matchesFilters(row.entry, filters));
  const groups = groupByMonth(shown);
  const visible = showAll ? groups : groups.slice(0, FIRST_GROUPS);
  const openNow = rows.filter((row) => row.window.open).length;
  const supervised = rows.filter((row) => needsSupervisor(row.entry.applyRoute)).length;
  const active =
    filters.areas.length + filters.routes.length > 0 || !!filters.level || filters.international || !!filters.q.trim();
  const set = (patch: Partial<ResearchFilters>) => {
    setShowAll(false);
    setFilters((current) => ({ ...current, ...patch }));
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Title eyebrow="STEM research internships" title="Summer research studentships" />

      <Hero>
        <Kicker color={onHero.secondary}>Most close January to March</Kicker>
        <HeroStats
          stats={[
            { value: String(rows.length), label: 'Schemes' },
            { value: live ? String(openNow) : '–', label: 'Open now' },
            { value: String(supervised), label: 'Supervisor first' },
          ]}
        />
      </Hero>

      <View style={[styles.search, { backgroundColor: palette.raised }]}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={palette.faint} size={17} />
        <TextInput
          accessibilityLabel="Search research internships"
          placeholder="Search by scheme, society, institute, subject"
          placeholderTextColor={palette.faint}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          value={filters.q}
          onChangeText={(q) => set({ q })}
          style={[styles.searchInput, { color: palette.text }]}
        />
      </View>

      <View style={styles.filters}>
        <ChipLine>
          {RESEARCH_AREAS.map((area: ResearchArea) => (
            <Chip
              key={area}
              label={RESEARCH_AREA_LABELS[area]}
              selected={filters.areas.includes(area)}
              onPress={() => set({ areas: toggle(filters.areas, area) })}
            />
          ))}
        </ChipLine>
        <ChipLine>
          {APPLY_ROUTES.map((route: ResearchApplyRoute) => (
            <Chip
              key={route}
              label={APPLY_ROUTE_COPY[route].label}
              selected={filters.routes.includes(route)}
              onPress={() => set({ routes: toggle(filters.routes, route) })}
            />
          ))}
        </ChipLine>
        <ChipLine>
          {LEVELS.map((level) => (
            <Chip
              key={level}
              label={RESEARCH_LEVEL_LABELS[level]}
              selected={filters.level === level}
              onPress={() => set({ level: filters.level === level ? null : level })}
            />
          ))}
          <Chip
            label="Open to international students"
            selected={filters.international}
            onPress={() => set({ international: !filters.international })}
          />
        </ChipLine>
        {active ? <Button variant="secondary" label="Clear filters" onPress={() => set(EMPTY_FILTERS)} /> : null}
      </View>

      {groups.length === 0 ? (
        <Empty
          title="Nothing matches these filters."
          action={<Button variant="secondary" label="Send us a scheme we are missing" onPress={() => router.push('/submit-opening')} />}
        />
      ) : null}

      {visible.map((group) => (
        <View key={group.month ?? 'undated'} style={styles.group}>
          <SectionHeader
            title={group.month ? `Closes in ${formatMonth(group.month)}` : 'No fixed date'}
            count={group.rows.length}
          />
          {group.rows.map((row) => (
            <ResearchCard key={row.entry.slug} row={row} today={today} />
          ))}
        </View>
      ))}
      {!showAll && groups.length > FIRST_GROUPS ? (
        <Button label={`Show all ${shown.length} schemes`} onPress={() => setShowAll(true)} />
      ) : null}

      <Card>
        <DocHeading title="How to approach a supervisor" />
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Most society studentships are grants to a lab, not jobs. Either the supervisor applies for you, or you apply
          with a supervisor and a project already agreed, and most societies let a supervisor back only one student a
          round. So the real deadline is the day a supervisor says yes, usually six to eight weeks before the date on
          the page.
        </Text>
        {SUPERVISOR_STEPS.map(([lead, rest], index) => (
          <View key={lead} style={styles.step}>
            <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <Text style={[styles.body, styles.stepText, { color: palette.textSecondary }]}>
              <Text style={[styles.strong, { color: palette.text }]}>{lead}</Text> {rest}
            </Text>
          </View>
        ))}
      </Card>

      <Card>
        <Kicker>A first email, to adapt</Kicker>
        <Text selectable style={[styles.small, { color: palette.textSecondary }]}>
          {EMAIL_TEMPLATE}
        </Text>
        <Button label="Copy" icon={{ ios: 'doc.on.doc', android: 'content_copy' }} onPress={() => void copyText(EMAIL_TEMPLATE)} />
        <Text style={[styles.small, { color: palette.faint }]}>Make every line your own before you send it.</Text>
      </Card>

      <Card>
        <DocHeading title="Common questions" />
        {FAQS.map((item) => (
          <View key={item.q} style={styles.faq}>
            <Text style={[styles.strong, styles.body, { color: palette.text }]}>{item.q}</Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{item.a}</Text>
          </View>
        ))}
      </Card>

      <Button variant="secondary" label="Want industry rather than a lab? The tracker" onPress={() => openDocLink('/internship-tracker', 'Tracker')} />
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
  filters: {
    gap: Spacing.two,
  },
  chipScroll: {
    marginHorizontal: -Spacing.four,
  },
  chips: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  group: {
    gap: Spacing.three,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  organiser: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  fact: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  factLabel: {
    width: 104,
    fontSize: 14,
    lineHeight: 20,
  },
  factValue: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  cardActions: {
    gap: Spacing.two,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  stepNumber: {
    width: 16,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
  },
  faq: {
    gap: 4,
  },
});
