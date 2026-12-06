/**
 * The tracker's pure logic: the filters the app offers, what a deadline says, and the
 * order openings are shown in. The queries that use it are in ./queries.ts.
 */

import { SITE_ORIGIN } from '@/lib/site';

/** The markets simplytk.com tracks (scraper/region.ts on the website). */
export const REGIONS = ['uk', 'us', 'in', 'ch', 'gcc', 'au', 'de', 'nl', 'sg', 'hk'] as const;
export type Region = (typeof REGIONS)[number];

export const REGION_LABELS: Record<Region, string> = {
  uk: 'UK',
  us: 'US',
  in: 'India',
  ch: 'Switzerland',
  gcc: 'Gulf',
  au: 'Australia',
  de: 'Germany',
  nl: 'Netherlands',
  sg: 'Singapore',
  hk: 'Hong Kong',
};

export function isRegion(value: unknown): value is Region {
  return typeof value === 'string' && (REGIONS as readonly string[]).includes(value);
}

/** The opening types students filter by. The website's `programme_type` values. */
export const TYPES = ['spring_week', 'summer_internship', 'graduate', 'off_cycle', 'industrial_placement'] as const;
export type OpeningType = (typeof TYPES)[number];

export const TYPE_LABELS: Record<string, string> = {
  spring_week: 'Spring week',
  summer_internship: 'Summer internship',
  graduate: 'Graduate',
  off_cycle: 'Off-cycle',
  industrial_placement: 'Placement',
  vacation_scheme: 'Vacation scheme',
  work_experience: 'Work experience',
  insight_scheme: 'Insight scheme',
  apprenticeship: 'Apprenticeship',
  summer_school: 'Summer school',
  access_programme: 'Access programme',
  thesis: 'Thesis',
};

export function typeLabel(type: string | null | undefined): string {
  if (!type) return '';
  return TYPE_LABELS[type] ?? type.replace(/_/g, ' ');
}

/** School-age programmes: the website's separate pre-university tracker. */
export const PRE_UNI_TYPES = ['work_experience', 'summer_school', 'access_programme', 'apprenticeship'] as const;
export type PreUniType = (typeof PRE_UNI_TYPES)[number];

/** University openings, or the pre-university tracker's school-age ones. */
export type Stage = 'uni' | 'preuni';

export const STAGE_LABELS: Record<Stage, string> = { uni: 'University', preuni: 'Pre-uni' };

/** The board's order: the site's Newest first, Closing soonest and A to Z. */
export const SORTS = ['newest', 'deadline', 'az'] as const;
export type Sort = (typeof SORTS)[number];

export const SORT_LABELS: Record<Sort, string> = {
  newest: 'Newest first',
  deadline: 'Closing soonest',
  az: 'A to Z',
};

/**
 * The tracker's filters, as simplytk.com/internship-tracker and /pre-uni-tracker keep them in
 * their URLs. `siteFilters` in ./board.ts turns them into the site's own query filters.
 */
export type Filters = {
  /** University or pre-university openings. A view, not counted as a filter. */
  stage?: Stage;
  /** The lead market (the site's `region`). */
  region: Region;
  /** Other markets shown with the lead one (the site's `markets`). */
  markets?: Region[];
  /** Programme types (the site's `programme`). */
  types: string[];
  /** The search box (the site's `q`): firm, role, division or city. */
  q: string;
  /** Newest first when unset. */
  sort?: Exclude<Sort, 'newest'>;
  /** `companies.sector` values (the site's `sector`). */
  sectors?: string[];
  /** Role types (the site's `role`, the `division` column). */
  roles?: string[];
  /** Degree stages, or school years on the pre-uni tracker (the site's `degree` and `year`). */
  degree?: string[];
  /** Who runs a pre-uni programme (the site's `org`). */
  organisers?: string[];
  /** First seen in the last 24 hours (the site's `new`). */
  newOnly?: boolean;
  /** A deadline within 14 days (the site's `deadline`). */
  deadlineSoon?: boolean;
  /** States it sponsors visas (`visa`). */
  visa?: boolean;
  /** No cover letter asked for (`cl`). */
  noCoverLetter?: boolean;
  /** A confirmed deadline (`verified`). */
  verifiedDeadline?: boolean;
  /** The firm is a licensed visa sponsor (`sponsor`). */
  sponsor?: boolean;
};

export const DEFAULT_FILTERS: Filters = { region: 'uk', types: [], q: '' };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whole days left, counting the deadline's own day as 0, in London time like the site's
 * reminder emails. Negative once it has passed.
 */
export function daysLeft(deadlineIso: string, now: Date): number {
  const day = (date: Date) => {
    const [y, m, d] = date
      .toLocaleDateString('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' })
      .split('/')
      .reverse()
      .map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((day(new Date(deadlineIso)) - day(now)) / DAY_MS);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' });
}

export type DeadlineTone = 'urgent' | 'soon' | 'normal' | 'none';

/** What the card says about a deadline, and how loudly. */
export function deadlineLabel(deadlineIso: string | null | undefined, now: Date): { text: string; tone: DeadlineTone } {
  if (!deadlineIso) return { text: 'Rolling', tone: 'none' };
  const left = daysLeft(deadlineIso, now);
  if (left < 0) return { text: `Closed ${formatDate(deadlineIso)}`, tone: 'none' };
  if (left === 0) return { text: 'Closes today', tone: 'urgent' };
  if (left === 1) return { text: 'Closes tomorrow', tone: 'urgent' };
  if (left <= 7) return { text: `${left} days left`, tone: 'soon' };
  return { text: `Closes ${formatDate(deadlineIso)}`, tone: 'normal' };
}

/** Nearest deadline first; rolling openings (no deadline) after every dated one. */
export function byDeadline<T extends { deadline?: string | null }>(a: T, b: T): number {
  if (!a.deadline && !b.deadline) return 0;
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
}

/** Starred openings for Home: still open, nearest deadline first. */
export function upcomingStarred<T extends { deadline?: string | null; status?: string | null }>(
  openings: T[],
  now: Date,
): T[] {
  return openings
    .filter((o) => (o.status ?? 'open') === 'open' && (!o.deadline || daysLeft(o.deadline, now) >= 0))
    .sort(byDeadline);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isOpeningId(value: string): boolean {
  return UUID.test(value);
}

/** simplytk.com/openings/<firm>-<role>-<id>: the id is the last 36 characters. */
export function openingIdFromSlug(slug: string): string | null {
  const id = slug.slice(-36);
  return isOpeningId(id) ? id.toLowerCase() : null;
}

function slugPart(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/** The opening's page on simplytk.com, for sharing (src/lib/opening-slug.ts there). */
export function openingUrl(opening: { id: string; title: string; companies: { slug: string } | null }) {
  const readable = [opening.companies?.slug ?? 'opening', slugPart(opening.title)].filter(Boolean).join('-');
  return `${SITE_ORIGIN}/openings/${readable}-${opening.id}`;
}

type Office = { location?: string | null; city?: string | null };

/**
 * Where an opening is: its location, then how many other offices post the same programme
 * (the site folds those under one row). "London", "London · 2 more offices".
 */
export function officesLine(opening: Office & { variants?: Office[] }): string {
  const here = opening.location?.trim() || opening.city?.trim() || '';
  const others = new Set(
    (opening.variants ?? [])
      .map((office) => office.city?.trim() || office.location?.trim() || '')
      .filter((place) => place && place !== here && place !== opening.city?.trim()),
  ).size;
  if (others === 0) return here;
  const more = `${others} more ${others === 1 ? 'office' : 'offices'}`;
  return here ? `${here} · ${more}` : more;
}
