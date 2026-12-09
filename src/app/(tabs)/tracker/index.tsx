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

import { FilterMenu, type FilterMenuAction } from '@/components/filter-menu';
import { LOAD_ERROR_TEXT } from '@/components/load-state';
import { OpeningCard } from '@/components/opening-card';
import { StatTiles } from '@/components/progress-panels';
import { Text, TextInput } from '@/components/text';
import { Chip, ChipFace, Empty, GlassButton, Loading, Segmented, Title } from '@/components/ui';
import { Readable, Spacing, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { loadStars, useStars } from '@/lib/stars';
import {
  activeFilterCount,
  marketsOf,
  menuChanged,
  menuSummary,
  otherMarkets,
  SECTORS,
  toggled,
  typeOptions,
  withMarkets,
} from '@/lib/tracker/board';
import {
  daysLeft,
  DEFAULT_FILTERS,
  REGION_LABELS,
  REGIONS,
  SORT_LABELS,
  SORTS,
  STAGE_LABELS,
  upcomingStarred,
  type Filters,
  type Region,
  type Stage,
} from '@/lib/tracker/openings';
import { fetchOpenings, type Opening } from '@/lib/tracker/queries';
import { filtersFromLink, hasTrackerLink } from '@/lib/tracker/seo-pages';
import {
  degreeLevelLabelsFor,
  DIVISIONS,
  ORGANISER_KIND_LABELS,
  ORGANISER_KINDS,
  SCHOOL_YEAR_LABELS,
  SCHOOL_YEARS,
  SECTOR_LABELS,
  UNI_DEGREE_LEVELS,
} from '@/lib/tracker/site/tracker';

type View_ = 'all' | 'starred';

/** The yes-or-no filters, with the site's names: every one on the university board. */
const FLAGS = [
  ['newOnly', 'New (24h)'],
  ['deadlineSoon', 'Deadline soon'],
  ['visa', 'Visa sponsorship'],
  ['sponsor', 'Licensed sponsor'],
  ['noCoverLetter', 'No cover letter'],
  ['verifiedDeadline', 'Confirmed deadline'],
] as const;
type Flag = (typeof FLAGS)[number][0];

/** The pre-uni tracker has the first two. */
const PRE_UNI_FLAGS: readonly Flag[] = ['newOnly', 'deadlineSoon'];

/** A list filter's name and options for the current board. */
type ListFilter = {
  key: 'sectors' | 'roles' | 'degree' | 'organisers';
  title: string;
  options: { value: string; label: string }[];
};

function listFilters(filters: Filters): ListFilter[] {
  const lead = filters.region;
  if (filters.stage === 'preuni') {
    return [
      {
        key: 'degree',
        title: 'School year',
        options: SCHOOL_YEARS.map((value) => ({ value, label: SCHOOL_YEAR_LABELS[value] })),
      },
      {
        key: 'organisers',
        title: 'Run by',
        options: ORGANISER_KINDS.map((value) => ({ value, label: ORGANISER_KIND_LABELS[value] })),
      },
    ];
  }
  const degreeLabels = degreeLevelLabelsFor(lead);
  return [
    { key: 'sectors', title: 'Sector', options: SECTORS.map((value) => ({ value, label: SECTOR_LABELS[value] })) },
    { key: 'roles', title: 'Role type', options: DIVISIONS.map((value) => ({ value, label: value })) },
    {
      key: 'degree',
      title: lead === 'us' ? 'Class year' : lead === 'de' ? 'Semester' : 'Degree level',
      options: UNI_DEGREE_LEVELS.map((value) => ({ value, label: degreeLabels[value] ?? value })),
    },
  ];
}

/** Wait this long after the last keystroke before searching. */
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
  const [searchText, setSearchText] = useState('');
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
  /** Every role the filters match, as the site's headline counts them. */
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const stars = useStars();
  const openings = result && result.filters === filters ? result.rows : null;
  // Only the newest request may write results, so fast filter taps can't race.
  const request = useRef(0);
  const loadingMoreRef = useRef(false);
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
      setSearchText(link.firm ?? '');
      setFilters((f) => filtersFromLink(link, f));
    }
  }

  // Home's search button opens the tracker with ?search=<time>, which focuses the search.
  useEffect(() => {
    if (params.search) searchInput.current?.focus();
  }, [params.search]);

  useEffect(() => {
    // Same search, same filters object: no reload and no spinner (the first run is on mount).
    const timer = setTimeout(
      () => setFilters((f) => (f.q === searchText ? f : { ...f, q: searchText })),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [searchText]);

  const load = useCallback((next: Filters, nextPage: number) => {
    const id = ++request.current;
    return fetchOpenings(next, nextPage).then(
      ({ rows, total: count, pageCount }) => {
        if (id !== request.current) return;
        setError(null);
        setResult((current) => ({
          filters: next,
          rows: nextPage === 0 || current?.filters !== next ? rows : [...current.rows, ...rows],
          loadedAt: new Date(),
        }));
        setPage(nextPage);
        setHasMore(nextPage + 1 < pageCount);
        setTotal(count);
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
    // A refresh or a new first page is loading: its page would race this one. The ref stops a
    // second onEndReached in the same frame, before loadingMore has re-rendered.
    if (view !== 'all' || !hasMore || loadingMore || refreshing || openings === null) return;
    if (loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      await load(filters, page + 1);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }

  function toggleType(type: string) {
    setFilters((f) => ({ ...f, types: toggled(f.types, type) }));
  }

  function toggleList(key: ListFilter['key'], value: string) {
    setFilters((f) => ({ ...f, [key]: toggled(f[key], value) }));
  }

  function toggleFlag(flag: Flag) {
    setFilters((f) => ({ ...f, [flag]: f[flag] ? undefined : true }));
  }

  function setStage(next: Stage) {
    // Each board has its own filters; the markets, the order and the search carry over.
    setFilters((f) => ({ ...DEFAULT_FILTERS, stage: next, region: f.region, markets: f.markets, sort: f.sort, q: f.q }));
  }

  const starred = useMemo(() => upcomingStarred(stars.list ?? [], new Date()), [stars.list]);
  const data = view === 'all' ? (openings ?? []) : starred;
  const filterCount = activeFilterCount(filters);
  const closingThisWeek = starred.filter((o) => {
    if (!o.deadline) return false;
    const left = daysLeft(o.deadline, new Date());
    return left >= 0 && left <= 7;
  }).length;

  // Every filter but the programme types and sectors sits behind one menu chip that names
  // them; the type chips everybody uses stay in the row (simplytk.com: the few filters
  // everybody uses stay visible, the rest go behind one button).
  const markets = marketsOf(filters);
  const flags = stage === 'preuni' ? FLAGS.filter(([flag]) => PRE_UNI_FLAGS.includes(flag)) : FLAGS;
  const lists = listFilters(filters);
  const menuLabel = menuSummary(filters);
  const on = (yes: boolean | undefined) => (yes ? ('on' as const) : ('off' as const));
  const menuActions: FilterMenuAction[] = [
    {
      id: 'stage',
      title: 'Show',
      displayInline: true,
      subactions: (['uni', 'preuni'] as const).map((option) => ({
        id: `stage:${option}`,
        title: STAGE_LABELS[option],
        state: on(stage === option),
      })),
    },
    ...(stage === 'uni'
      ? [
          {
            id: 'sort',
            title: 'Sort',
            displayInline: true,
            subactions: SORTS.map((sort) => ({
              id: `sort:${sort}`,
              title: SORT_LABELS[sort],
              state: on((filters.sort ?? 'newest') === sort),
            })),
          },
        ]
      : []),
    {
      id: 'flags',
      title: 'Quick filters',
      displayInline: true,
      subactions: flags.map(([flag, title]) => ({ id: `flag:${flag}`, title, state: on(filters[flag]), keepOpen: true })),
    },
    ...(stage === 'uni'
      ? [
          {
            id: 'region',
            title: `Region: ${REGION_LABELS[filters.region]}`,
            image: 'globe' as const,
            subactions: REGIONS.map((region) => ({
              id: `region:${region}`,
              title: REGION_LABELS[region],
              state: on(filters.region === region),
            })),
          },
          {
            id: 'markets',
            title: markets.length > 1 ? `More markets: ${markets.length - 1}` : 'More markets',
            image: 'plus.circle' as const,
            subactions: otherMarkets(filters.region).map((region) => ({
              id: `market:${region}`,
              title: REGION_LABELS[region],
              state: on(markets.includes(region)),
              keepOpen: true,
            })),
          },
        ]
      : []),
    ...lists.map((list) => ({
      id: list.key,
      title: filters[list.key]?.length ? `${list.title}: ${filters[list.key]?.length}` : list.title,
      subactions: list.options.map((option) => ({
        id: `list:${list.key}:${option.value}`,
        title: option.label,
        state: on(filters[list.key]?.includes(option.value)),
        keepOpen: true,
      })),
    })),
    ...(filterCount > 0 ? [{ id: 'clear', title: 'Clear filters', attributes: { destructive: true } }] : []),
  ];
  function onMenu(id: string) {
    const [kind, value, option] = id.split(':');
    if (kind === 'stage') setStage(value as Stage);
    else if (kind === 'sort') setFilters((f) => ({ ...f, sort: value === 'newest' ? undefined : (value as Filters['sort']) }));
    else if (kind === 'flag') toggleFlag(value as Flag);
    else if (kind === 'region') setFilters((f) => withMarkets(f, value as Region, marketsOf(f).slice(1)));
    else if (kind === 'market') {
      setFilters((f) => withMarkets(f, f.region, toggled(marketsOf(f).slice(1), value) as Region[]));
    } else if (kind === 'list') toggleList(value as ListFilter['key'], option);
    else if (kind === 'clear') {
      setSearchText('');
      setFilters({ ...DEFAULT_FILTERS, stage, sort: filters.sort });
    }
  }

  const typeChips = typeOptions(filters).map((type) => (
    <Chip
      key={type.value}
      label={type.label}
      selected={filters.types.includes(type.value)}
      onPress={() => toggleType(type.value)}
    />
  ));
  // Sectors picked in the menu, or by a sector page's link, show as chips that clear them.
  const sectorChips =
    stage === 'uni'
      ? (filters.sectors ?? []).map((sector) => (
          <Chip
            key={sector}
            label={SECTOR_LABELS[sector] ?? sector}
            accessibilityLabel={`Clear ${SECTOR_LABELS[sector] ?? sector}`}
            trailing={{ ios: 'xmark.circle.fill', android: 'cancel' }}
            selected
            onPress={() => toggleList('sectors', sector)}
          />
        ))
      : null;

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

      <StatTiles
        columns={3}
        items={[
          { label: 'Starred', value: stars.list ? String(starred.length) : '–', tone: 'tint' },
          {
            label: 'Closing in 7 days',
            value: stars.list ? String(closingThisWeek) : '–',
            tone: closingThisWeek > 0 ? 'bad' : undefined,
          },
          { label: 'Openings', value: openings && total !== null ? String(total) : '–' },
        ]}
      />

      <View style={[styles.search, { backgroundColor: palette.raised }]}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          tintColor={palette.faint}
          size={17}
        />
        <TextInput
          ref={searchInput}
          accessibilityLabel="Search openings"
          placeholder="Search by company, role, city"
          placeholderTextColor={palette.faint}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          value={searchText}
          onChangeText={setSearchText}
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
        // every filter in view with a Clear filters link: the single-choice ones as the site's
        // text tabs, the programme types as chips.
        <View style={styles.filters}>
          <Segmented
            options={(['uni', 'preuni'] as const).map((option) => [option, STAGE_LABELS[option]] as const)}
            value={stage}
            onChange={setStage}
          />
          {stage === 'uni' ? (
            <>
              <Segmented
                options={REGIONS.map((region) => [region, REGION_LABELS[region]] as const)}
                value={filters.region}
                onChange={(region) => setFilters((f) => withMarkets(f, region, marketsOf(f).slice(1)))}
              />
              <ChipRow>
                {otherMarkets(filters.region).map((region) => (
                  <Chip
                    key={region}
                    label={`+ ${REGION_LABELS[region]}`}
                    selected={markets.includes(region)}
                    onPress={() => onMenu(`market:${region}`)}
                  />
                ))}
              </ChipRow>
              <Segmented
                options={SORTS.map((sort) => [sort, SORT_LABELS[sort]] as const)}
                value={filters.sort ?? 'newest'}
                onChange={(sort) => onMenu(`sort:${sort}`)}
              />
            </>
          ) : null}
          <ChipRow>{typeChips}</ChipRow>
          <ChipRow>
            {flags.map(([flag, title]) => (
              <Chip key={flag} label={title} selected={!!filters[flag]} onPress={() => toggleFlag(flag)} />
            ))}
          </ChipRow>
          {lists.map((list) => (
            <ChipRow key={list.key}>
              {list.options.map((option) => (
                <Chip
                  key={option.value}
                  label={option.label}
                  selected={!!filters[list.key]?.includes(option.value)}
                  onPress={() => toggleList(list.key, option.value)}
                />
              ))}
            </ChipRow>
          ))}
          {filterCount > 0 ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onMenu('clear')}>
              <Text style={[styles.clear, { color: palette.tint }]}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>
      ) : view === 'all' ? (
        <ChipRow>
          <FilterMenu actions={menuActions} onPressAction={onMenu}>
            <View accessible accessibilityRole="button" accessibilityLabel={`Filters: ${menuLabel}`}>
              <ChipFace
                label={menuLabel}
                selected={menuChanged(filters)}
                icon={{ ios: 'line.3.horizontal.decrease', android: 'filter_list' }}
                trailing={{ ios: 'chevron.down', android: 'expand_more' }}
              />
            </View>
          </FilterMenu>
          {typeChips}
          {sectorChips}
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
      <Empty title="Nothing matches" body="Try another search or fewer filters, or clear them." />
    );

  return (
    <FlatList
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.list, Readable]}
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
  // Text tabs are 44 pt tall already, so the rows sit close.
  filters: {
    gap: Spacing.one,
  },
  clear: {
    ...Type.footnote,
    fontWeight: '600',
  },
});
