import { MenuView } from '@expo/ui/community/menu';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  TextInput as NativeTextInput,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { HeaderShownContext } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LOAD_ERROR_TEXT } from '@/components/load-state';
import { OpeningCard } from '@/components/opening-card';
import { Text, TextInput } from '@/components/text';
import { Chip, ChipFace, Empty, GlassButton, Hero, HeroStats, Loading, Segmented, Title } from '@/components/ui';
import { Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { loadStars, useStars } from '@/lib/stars';
import {
  activeFilterCount,
  daysLeft,
  DEADLINE_FILTERS,
  DEADLINE_LABELS,
  DEFAULT_FILTERS,
  REGION_LABELS,
  REGIONS,
  STAGE_LABELS,
  TYPE_LABELS,
  typesFor,
  upcomingStarred,
  type Filters,
  type OpeningType,
  type PreUniType,
  type Stage,
} from '@/lib/tracker/openings';
import { fetchOpenings, PAGE_SIZE, type Opening } from '@/lib/tracker/queries';
import { filtersFromLink, hasTrackerLink, SECTOR_NAMES } from '@/lib/tracker/seo-pages';

type View_ = 'all' | 'starred';

/** The deadline filter as it reads on the menu chip. */
const DEADLINE_SHORT = { week: 'This week', month: 'This month' } as const;

/** Wait this long after the last keystroke before searching firms. */
const SEARCH_DELAY_MS = 300;

export default function TrackerScreen() {
  return <Tracker />;
}

/**
 * The openings list. The Tracker tab starts on university openings; the pre-uni tracker
 * (src/app/pre-uni-tracker.tsx) is its own pushed screen, as on the site, so a visit there
 * never changes the tab.
 */
export function Tracker({ startStage }: { startStage?: Stage }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const headerShown = useContext(HeaderShownContext);
  // Android doesn't inset content under the status bar, but a navigation bar already sits above it.
  const topInset = Platform.OS === 'android' && !headerShown ? insets.top : 0;
  const router = useRouter();
  const params = useLocalSearchParams<{
    search?: string;
    region?: string;
    type?: string;
    sector?: string;
    firm?: string;
  }>();
  const searchInput = useRef<React.ComponentRef<typeof NativeTextInput>>(null);
  const [view, setView] = useState<View_>('all');
  const [filters, setFilters] = useState<Filters>(() => (startStage ? { ...DEFAULT_FILTERS, stage: startStage } : DEFAULT_FILTERS));
  const stage: Stage = filters.stage ?? 'uni';
  const [firmInput, setFirmInput] = useState('');
  // Rows with the filters they were loaded for; stale rows show as loading.
  const [result, setResult] = useState<{
    filters: Filters;
    rows: Opening[];
    /** When the rows were loaded: deadlines count from it, so they move on with each reload. */
    loadedAt: Date;
  } | null>(null);
  const [mountedAt] = useState(() => new Date());
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stars = useStars();
  const openings = result && result.filters === filters ? result.rows : null;
  // Only the newest request may write results, so fast filter taps can't race.
  const request = useRef(0);
  const now = result?.loadedAt ?? mountedAt;

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      // Leaving the tab puts the keyboard away rather than carrying it to the next screen.
      return () => Keyboard.dismiss();
    }, []),
  );

  // A link to one of the site's tracker pages (a market, a sector, spring weeks, a firm) sets
  // that filter (src/lib/tracker/seo-pages.ts).
  const link = { region: params.region, type: params.type, sector: params.sector, firm: params.firm };
  const linkKey = [link.region, link.type, link.sector, link.firm].join('|');
  const [linkedKey, setLinkedKey] = useState('|||');
  if (linkKey !== linkedKey) {
    setLinkedKey(linkKey);
    if (hasTrackerLink(link)) {
      setView('all');
      setFirmInput(link.firm ?? '');
      setFilters((f) => filtersFromLink(link, f));
    }
  }

  // Home's search button opens the tracker with ?search=<time>, which focuses the firm search.
  useEffect(() => {
    if (params.search) searchInput.current?.focus();
  }, [params.search]);

  useEffect(() => {
    // Same firm, same filters object: no reload and no spinner (the first run is on mount).
    const timer = setTimeout(
      () => setFilters((f) => (f.firm === firmInput ? f : { ...f, firm: firmInput })),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [firmInput]);

  const load = useCallback((next: Filters, nextPage: number) => {
    const id = ++request.current;
    return fetchOpenings(next, nextPage).then(
      (rows) => {
        if (id !== request.current) return;
        setError(null);
        setResult((current) => ({
          filters: next,
          rows: nextPage === 0 || current?.filters !== next ? rows : [...current.rows, ...rows],
          loadedAt: new Date(),
        }));
        setPage(nextPage);
        setHasMore(rows.length === PAGE_SIZE);
      },
      (failure: unknown) => {
        if (id !== request.current) return;
        setError(failure instanceof Error ? failure.message : String(failure));
        if (nextPage === 0) setResult({ filters: next, rows: [], loadedAt: new Date() });
      },
    );
  }, []);

  useEffect(() => {
    void load(filters, 0);
  }, [filters, load]);

  async function refresh() {
    setRefreshing(true);
    await Promise.all([load(filters, 0), loadStars()]);
    setRefreshing(false);
  }

  async function loadMore() {
    if (view !== 'all' || !hasMore || loadingMore || openings === null) return;
    setLoadingMore(true);
    await load(filters, page + 1);
    setLoadingMore(false);
  }

  function toggleType(type: OpeningType | PreUniType) {
    setFilters((f) => ({
      ...f,
      types: f.types.includes(type) ? f.types.filter((t) => t !== type) : [...f.types, type],
    }));
  }

  const starred = useMemo(() => upcomingStarred(stars.list ?? [], new Date()), [stars.list]);
  const data = view === 'all' ? (openings ?? []) : starred;
  const filterCount = activeFilterCount(filters);
  const closingThisWeek = starred.filter((o) => {
    if (!o.deadline) return false;
    const left = daysLeft(o.deadline, new Date());
    return left >= 0 && left <= 7;
  }).length;

  // Region, university or pre-uni, and deadline sit behind one menu chip that names them; the
  // type chips everybody uses stay in the row (simplytk.com: the few filters everybody uses stay
  // visible, the rest go behind one button).
  const menuLabel = [
    REGION_LABELS[filters.region],
    ...(stage === 'preuni' ? [STAGE_LABELS.preuni] : []),
    ...(filters.deadline === 'any' ? [] : [DEADLINE_SHORT[filters.deadline]]),
  ].join(' · ');
  const menuActive = filters.region !== DEFAULT_FILTERS.region || stage === 'preuni' || filters.deadline !== 'any';
  const menuActions = [
    {
      id: 'stage',
      title: 'Show',
      displayInline: true,
      subactions: (['uni', 'preuni'] as const).map((option) => ({
        id: `stage:${option}`,
        title: STAGE_LABELS[option],
        state: stage === option ? ('on' as const) : ('off' as const),
      })),
    },
    {
      id: 'deadline',
      title: 'Deadline',
      displayInline: true,
      subactions: DEADLINE_FILTERS.map((deadline) => ({
        id: `deadline:${deadline}`,
        title: DEADLINE_LABELS[deadline],
        state: filters.deadline === deadline ? ('on' as const) : ('off' as const),
      })),
    },
    {
      id: 'region',
      title: `Region: ${REGION_LABELS[filters.region]}`,
      image: 'globe' as const,
      subactions: REGIONS.map((region) => ({
        id: `region:${region}`,
        title: REGION_LABELS[region],
        state: filters.region === region ? ('on' as const) : ('off' as const),
      })),
    },
    ...(filterCount > 0 ? [{ id: 'clear', title: 'Clear filters', attributes: { destructive: true } }] : []),
  ];
  function onMenu(id: string) {
    const [kind, value] = id.split(':');
    if (kind === 'stage') setFilters((f) => ({ ...f, stage: value as Stage, types: [] }));
    else if (kind === 'deadline') setFilters((f) => ({ ...f, deadline: value as Filters['deadline'] }));
    else if (kind === 'region') setFilters((f) => ({ ...f, region: value as Filters['region'] }));
    else if (kind === 'clear') {
      setFirmInput('');
      setFilters({ ...DEFAULT_FILTERS, stage });
    }
  }

  const typeChips = typesFor(stage).map((type) => (
    <Chip
      key={type}
      label={TYPE_LABELS[type]}
      selected={filters.types.includes(type)}
      onPress={() => toggleType(type)}
    />
  ));
  const sectorChip = filters.sector ? (
    <Chip
      label={SECTOR_NAMES[filters.sector] ?? filters.sector}
      accessibilityLabel={`Clear ${SECTOR_NAMES[filters.sector] ?? filters.sector}`}
      trailing={{ ios: 'xmark.circle.fill', android: 'cancel' }}
      selected
      onPress={() => setFilters((f) => ({ ...f, sector: undefined }))}
    />
  ) : null;

  const header = (
    <View style={[styles.header, { paddingTop: topInset + Spacing.four }]}>
      <Title
        title={startStage === 'preuni' ? 'Pre-uni tracker' : 'Tracker'}
        actions={
          <GlassButton
            icon={{ ios: 'calendar.badge.clock', android: 'event_upcoming' }}
            label={stage === 'preuni' ? 'When school-age programmes usually open' : 'What’s opening soon'}
            onPress={() => router.push(stage === 'preuni' ? '/opening-soon?stage=preuni' : '/opening-soon')}
          />
        }
      />

      <Hero style={styles.hero}>
        <HeroStats
          divider={false}
          stats={[
            {
              value: stars.list ? String(starred.length) : '–',
              label: 'Starred',
            },
            {
              value: stars.list ? String(closingThisWeek) : '–',
              label: 'Closing in 7d',
            },
            {
              value: openings ? (openings.length >= PAGE_SIZE ? `${openings.length}+` : String(openings.length)) : '–',
              label: 'Shown',
            },
          ]}
        />
      </Hero>

      <View style={[styles.search, { backgroundColor: palette.raised }]}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          tintColor={palette.faint}
          size={17}
        />
        <TextInput
          ref={searchInput}
          accessibilityLabel="Search firms"
          placeholder="Search by firm"
          placeholderTextColor={palette.faint}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          value={firmInput}
          onChangeText={setFirmInput}
          style={[styles.searchInput, { color: palette.text }]}
        />
      </View>

      <Segmented
        options={[
          ['all', 'All openings'],
          ['starred', `Starred${stars.list ? ` · ${starred.length}` : ''}`],
        ]}
        value={view}
        onChange={setView}
      />

      {view === 'all' && Platform.OS === 'web' ? (
        // MenuView's web build renders the trigger but never fires its actions, so the web keeps
        // every filter as a row of chips with a Clear filters link.
        <View style={styles.filters}>
          <ChipRow>
            {REGIONS.map((region) => (
              <Chip
                key={region}
                label={REGION_LABELS[region]}
                selected={filters.region === region}
                onPress={() => onMenu(`region:${region}`)}
              />
            ))}
          </ChipRow>
          <ChipRow>
            {(['uni', 'preuni'] as const).map((option) => (
              <Chip
                key={option}
                label={STAGE_LABELS[option]}
                selected={stage === option}
                onPress={() => onMenu(`stage:${option}`)}
              />
            ))}
          </ChipRow>
          <ChipRow>
            {typeChips}
            {sectorChip}
          </ChipRow>
          <ChipRow>
            {DEADLINE_FILTERS.map((deadline) => (
              <Chip
                key={deadline}
                label={DEADLINE_LABELS[deadline]}
                selected={filters.deadline === deadline}
                onPress={() => onMenu(`deadline:${deadline}`)}
              />
            ))}
          </ChipRow>
          {filterCount > 0 ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onMenu('clear')}>
              <Text style={[styles.clear, { color: palette.tint }]}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>
      ) : view === 'all' ? (
        <ChipRow>
          <MenuView actions={menuActions} onPressAction={(event) => onMenu(event.nativeEvent.event)}>
            <View accessible accessibilityRole="button" accessibilityLabel={`Filters: ${menuLabel}`}>
              <ChipFace
                label={menuLabel}
                selected={menuActive}
                icon={{ ios: 'line.3.horizontal.decrease', android: 'filter_list' }}
                trailing={{ ios: 'chevron.down', android: 'expand_more' }}
              />
            </View>
          </MenuView>
          {typeChips}
          {sectorChip}
        </ChipRow>
      ) : null}

      {error ? <Text style={[styles.error, { color: palette.danger }]}>{LOAD_ERROR_TEXT}</Text> : null}
    </View>
  );

  const empty =
    view === 'starred' ? (
      stars.list === null ? (
        <Loading />
      ) : (
        <Empty
          title="No starred openings yet"
          body="Tap the star on an opening. You get a notification when its deadline is close."
        />
      )
    ) : openings === null ? (
      <Loading />
    ) : (
      <Empty title="Nothing matches" body="Try another firm, type or deadline, or clear the filters." />
    );

  return (
    <FlatList
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={styles.list}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={data}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <OpeningCard opening={item} now={now} />}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={loadingMore ? <Loading /> : undefined}
      ItemSeparatorComponent={Separator}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={palette.textSecondary} />}
    />
  );
}

function Separator() {
  return <View style={{ height: Spacing.three }} />;
}

/** Matches Chip's vertical hitSlop in components/ui.tsx. */
const CHIP_SLOP = 5;

function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
      style={styles.chipScroll}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Platform.OS === 'web' ? 112 : Spacing.six,
  },
  hero: {
    paddingVertical: Spacing.three,
  },
  header: {
    gap: Spacing.four,
    paddingBottom: Spacing.four,
  },
  search: {
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  searchInput: {
    // Size only: a line height in a text field shifts its text on iOS.
    fontSize: Type.callout.fontSize,
    flex: 1,
    paddingVertical: 12,
  },
  // The row is as tall as a chip's 44 pt touch area: Android drops touches outside a parent's
  // bounds, so a 34 pt row would clip the chips' hitSlop. The negative margin keeps the spacing.
  chipScroll: {
    marginHorizontal: -Spacing.four,
    marginVertical: -CHIP_SLOP,
  },
  chipRow: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: CHIP_SLOP,
  },
  error: {
    ...Type.footnote,
  },
  filters: {
    gap: Spacing.two,
  },
  clear: {
    ...Type.footnote,
    fontWeight: '600',
  },
});
