/**
 * The tracker board as simplytk.com builds it: the filters a student sets turned into the
 * site's own query conditions (filteredJobsQuery in the site's src/lib/tracker.ts), the
 * options each filter offers, and what the filter menu says. Pure, so the conditions can be
 * pinned by tests; ./queries.ts runs them against the database.
 */

import { DEGREE_APPRENTICESHIP_FRAGMENTS } from '@/lib/universities/apprenticeship-level';

import { isRegion, REGION_LABELS, REGIONS, SORT_LABELS, STAGE_LABELS, type Filters, type Region } from './openings';
import type { BoardSort } from './site/firm-groups';
import {
  DEGREE_LEVEL_LABELS,
  DIVISIONS,
  ORGANISER_KINDS,
  PRE_UNI_PROGRAMMES,
  programmeLabelsFor,
  programmeOptionsFor,
  PROGRAMME_TYPE_LABELS,
  SCHOOL_YEARS,
  SECTOR_LABELS,
  sectorsForOrganiserKind,
  UNI_DEGREE_LEVELS,
  VERIFIED_CONFIDENCE,
  type JobVariant,
  type OrganiserKind,
  type ProgrammeType,
} from './site/tracker';

/** The site's TrackerFilters, less the paging the app does itself. */
export interface TrackerFilters {
  /** Only apprenticeships whose title names a degree level. */
  apprenticeshipLevel?: 'degree';
  view?: 'uni' | 'preuni';
  sector?: string[];
  programme?: string[];
  division?: string[];
  deadlineSoon?: boolean;
  newOnly?: boolean;
  degreeLevel?: string[];
  visa?: boolean;
  noCoverLetter?: boolean;
  verifiedDeadline?: boolean;
  sponsor?: boolean;
  sort?: BoardSort;
  q?: string;
  region?: Region;
  regions?: Region[];
}

/** Every sector the site's Sector filter offers, in its order. */
export const SECTORS = Object.keys(SECTOR_LABELS);

/** The values of a list the filter offers, in the order picked, once each (parseFilterList). */
function pick(values: readonly string[] | undefined, allowed: readonly string[]): string[] {
  return [...new Set((values ?? []).filter((value) => allowed.includes(value)))];
}

/** The markets on show: the lead (`region`) first, then any others picked. */
export function marketsOf(filters: Filters): Region[] {
  const lead = filters.region;
  const others = (filters.markets ?? []).filter((value): value is Region => isRegion(value) && value !== lead);
  return [lead, ...new Set(others)];
}

/** Every programme type any of the markets offers, the lead's first. */
export function programmeOptionsForMarkets(markets: readonly Region[]): ProgrammeType[] {
  return [...new Set(markets.flatMap((market) => programmeOptionsFor(market)))];
}

/** The programme names, in the lead market's words where markets differ. */
export function programmeLabelsForMarkets(markets: readonly Region[]): Record<string, string> {
  return Object.assign({}, ...[...markets].reverse().map((market) => programmeLabelsFor(market)));
}

/** The programme chips the tracker shows, with their names. */
export function typeOptions(filters: Filters): { value: string; label: string }[] {
  if (filters.stage === 'preuni') {
    return PRE_UNI_PROGRAMMES.map((value) => ({ value, label: PROGRAMME_TYPE_LABELS[value] ?? value }));
  }
  const markets = marketsOf(filters);
  const labels = programmeLabelsForMarkets(markets);
  return programmeOptionsForMarkets(markets).map((value) => ({ value, label: labels[value] ?? value }));
}

/** The filters with a new lead market and others, dropping programmes none of them offer. */
export function withMarkets(filters: Filters, region: Region, others: readonly Region[]): Filters {
  const markets = [...new Set(others.filter((market) => market !== region))];
  const offered = programmeOptionsForMarkets([region, ...markets]) as string[];
  return {
    ...filters,
    region,
    markets: markets.length ? markets : undefined,
    types: filters.types.filter((type) => offered.includes(type)),
  };
}

/** The filters the site's page would hand its query for the same URL. */
export function siteFilters(filters: Filters): TrackerFilters {
  if (filters.stage === 'preuni') {
    // The pre-uni tracker has no market switch: it is the UK board.
    const organisers = pick(filters.organisers, ORGANISER_KINDS) as OrganiserKind[];
    return {
      view: 'preuni',
      programme: pick(filters.types, PRE_UNI_PROGRAMMES),
      degreeLevel: pick(filters.degree, SCHOOL_YEARS),
      sector: organisers.length > 0 ? organisers.flatMap(sectorsForOrganiserKind) : undefined,
      newOnly: filters.newOnly || undefined,
      deadlineSoon: filters.deadlineSoon || undefined,
      q: filters.q || undefined,
    };
  }
  const markets = marketsOf(filters);
  return {
    view: 'uni',
    sector: pick(filters.sectors, SECTORS),
    division: pick(filters.roles, DIVISIONS),
    programme: pick(filters.types, programmeOptionsForMarkets(markets)),
    newOnly: filters.newOnly || undefined,
    deadlineSoon: filters.deadlineSoon || undefined,
    degreeLevel: pick(filters.degree, UNI_DEGREE_LEVELS),
    visa: filters.visa || undefined,
    noCoverLetter: filters.noCoverLetter || undefined,
    verifiedDeadline: filters.verifiedDeadline || undefined,
    sponsor: filters.sponsor || undefined,
    sort: filters.sort,
    q: filters.q || undefined,
    region: filters.region,
    regions: markets.length > 1 ? markets : undefined,
  };
}

/** The board's order, from the filters (boardSortOf). */
export function boardSortOf(filters: TrackerFilters): BoardSort {
  return filters.sort === 'deadline' || filters.sort === 'az' ? filters.sort : 'newest';
}

/** The words a search matches, each on its own (at most five), as the site splits them. */
export function searchWords(q: string | undefined): string[] {
  if (!q || !q.trim()) return [];
  return q
    .trim()
    .replace(/[%,()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
}

/** The PostgREST filter methods the board uses: a query builder, or a test's recorder. */
export interface Narrowable {
  eq(column: string, value: unknown): Narrowable;
  in(column: string, values: readonly unknown[]): Narrowable;
  is(column: string, value: null): Narrowable;
  not(column: string, operator: string, value: unknown): Narrowable;
  or(filters: string): Narrowable;
  overlaps(column: string, values: readonly string[]): Narrowable;
  gte(column: string, value: string): Narrowable;
  lte(column: string, value: string): Narrowable;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The board's filters applied to an open-jobs query, condition for condition as the site's
 * filteredJobsQuery. `companyIds` holds, for each search word, the firms whose name has it
 * (the site looks those up first, at most 100 a word).
 */
export function applyTrackerFilters<Q extends Narrowable>(
  start: Q,
  filters: TrackerFilters,
  now: number,
  companyIds: readonly (readonly string[])[] = [],
): Q {
  let query: Narrowable = start;
  query =
    filters.regions && filters.regions.length > 1
      ? query.in('region', filters.regions)
      : query.eq('region', filters.region ?? 'uk');
  // A programme posted once per office is one row on the board: the oldest posting.
  query = query.is('variant_of', null);

  if (filters.apprenticeshipLevel === 'degree') {
    query = query
      .eq('programme_type', 'apprenticeship')
      .or(DEGREE_APPRENTICESHIP_FRAGMENTS.map((f) => `title.ilike.%${f}%`).join(','));
  } else if (filters.programme?.length) {
    query = query.in('programme_type', filters.programme);
  } else if (filters.view === 'preuni') {
    query = query.in('programme_type', PRE_UNI_PROGRAMMES);
  } else {
    query = query.not('programme_type', 'in', `(${PRE_UNI_PROGRAMMES.join(',')})`);
  }
  if (filters.division?.length) query = query.in('division', filters.division);
  const degreeLevels = (filters.degreeLevel ?? []).filter((level) => level in DEGREE_LEVEL_LABELS);
  // degree_levels is an array column: "any of the levels I picked" is an overlap.
  if (degreeLevels.length > 0) query = query.overlaps('degree_levels', degreeLevels);
  if (filters.sector?.length) query = query.in('companies.sector', filters.sector);
  if (filters.newOnly) {
    query = query.gte('first_seen_at', new Date(now - DAY_MS).toISOString());
  }
  if (filters.deadlineSoon) {
    query = query.not('deadline', 'is', null).lte('deadline', new Date(now + 14 * DAY_MS).toISOString());
  }
  if (filters.visa) query = query.eq('visa_sponsorship', true);
  if (filters.sponsor) query = query.not('companies.sponsor_rating', 'is', null);
  if (filters.noCoverLetter) {
    // Unknown counts as not required, as on the site.
    query = query.or('cover_letter_required.is.null,cover_letter_required.eq.false');
  }
  if (filters.verifiedDeadline) {
    query = query
      .not('deadline', 'is', null)
      .or(`deadline_confidence.is.null,deadline_confidence.gte.${VERIFIED_CONFIDENCE}`);
  }
  searchWords(filters.q).forEach((word, index) => {
    const parts = [
      `title.ilike.%${word}%`,
      `normalised_title.ilike.%${word}%`,
      `division.ilike.%${word}%`,
      `city.ilike.%${word}%`,
      `location.ilike.%${word}%`,
    ];
    const ids = companyIds[index] ?? [];
    if (ids.length > 0) parts.push(`company_id.in.(${ids.join(',')})`);
    query = query.or(parts.join(','));
  });
  return query as Q;
}

/** Each row's per-office copies, by the id of the row they fold under (attachVariants). */
export function variantsByParent(rows: readonly (JobVariant & { variant_of: string })[]): Map<string, JobVariant[]> {
  const byParent = new Map<string, JobVariant[]>();
  for (const row of rows) {
    const list = byParent.get(row.variant_of) ?? [];
    list.push({ id: row.id, title: row.title, location: row.location, city: row.city, apply_url: row.apply_url });
    byParent.set(row.variant_of, list);
  }
  return byParent;
}

/** A list cut into runs of at most `size` (the site's chunked). */
export function chunked<T>(items: readonly T[], size: number): T[][] {
  const runs: T[][] = [];
  for (let at = 0; at < items.length; at += size) runs.push(items.slice(at, at + size));
  return runs;
}

// ---- The filter menu ---------------------------------------------------------------------

/** Filters the student set, sort aside: what "Clear filters" undoes. */
export function activeFilterCount(filters: Filters): number {
  const site = siteFilters(filters);
  const count = (values: readonly unknown[] | undefined) => values?.length ?? 0;
  const flags = [site.newOnly, site.deadlineSoon, site.visa, site.noCoverLetter, site.verifiedDeadline, site.sponsor];
  return (
    (filters.stage === 'preuni' ? count(pick(filters.organisers, ORGANISER_KINDS)) : marketsOf(filters).length - 1) +
    (filters.stage !== 'preuni' && filters.region !== 'uk' ? 1 : 0) +
    count(site.programme) +
    (filters.stage === 'preuni' ? 0 : count(site.sector)) +
    count(site.division) +
    count(site.degreeLevel) +
    (filters.q.trim() ? 1 : 0) +
    flags.filter(Boolean).length
  );
}

/** "UK", or "UK +2" with two more markets. */
export function marketsLabel(markets: readonly Region[]): string {
  return markets.length > 1 ? `${REGION_LABELS[markets[0]]} +${markets.length - 1}` : REGION_LABELS[markets[0]];
}

/** How many of the filters inside the menu are set (the chips in the row show their own). */
export function menuFilterCount(filters: Filters): number {
  const site = siteFilters(filters);
  const flags = [site.newOnly, site.deadlineSoon, site.visa, site.noCoverLetter, site.verifiedDeadline, site.sponsor];
  const organisers = filters.stage === 'preuni' ? pick(filters.organisers, ORGANISER_KINDS).length : 0;
  return (site.division?.length ?? 0) + (site.degreeLevel?.length ?? 0) + organisers + flags.filter(Boolean).length;
}

/** What the menu chip says: the markets or the pre-uni board, the order, then a count. */
export function menuSummary(filters: Filters): string {
  const parts = filters.stage === 'preuni' ? [STAGE_LABELS.preuni] : [marketsLabel(marketsOf(filters))];
  if (filters.stage !== 'preuni' && filters.sort) parts.push(SORT_LABELS[filters.sort]);
  const count = menuFilterCount(filters);
  if (count > 0) parts.push(count === 1 ? '1 filter' : `${count} filters`);
  return parts.join(' · ');
}

/** True when the menu holds anything but the defaults. */
export function menuChanged(filters: Filters): boolean {
  if (filters.stage === 'preuni') return true;
  return marketsOf(filters).length > 1 || filters.region !== 'uk' || !!filters.sort || menuFilterCount(filters) > 0;
}

/** A value in or out of a list filter. */
export function toggled(values: readonly string[] | undefined, value: string): string[] {
  const list = values ?? [];
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** Markets other than the lead, for the menu's "More markets". */
export function otherMarkets(region: Region): Region[] {
  return REGIONS.filter((market) => market !== region);
}
