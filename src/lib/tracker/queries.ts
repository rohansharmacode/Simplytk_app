import { trackOpening } from '@/lib/applications/queries';
import { supabase } from '@/lib/supabase';
import {
  applyTrackerFilters,
  boardSortOf,
  chunked,
  searchWords,
  siteFilters,
  variantsByParent,
  type Narrowable,
  type TrackerFilters,
} from '@/lib/tracker/board';
import type { Filters } from '@/lib/tracker/openings';
import {
  arrangeByCompany,
  COMPANIES_PER_PAGE,
  orderCompanies,
  pageSlice,
  placeCompanies,
  type BoardKey,
  type CompanyPlace,
} from '@/lib/tracker/site/firm-groups';
import {
  collapseDuplicateJobs,
  IDS_PER_GET,
  MAX_KEY_READS,
  PAGE_SIZE as SITE_PAGE_SIZE,
  READ_CAP,
  type JobRow,
  type JobVariant,
} from '@/lib/tracker/site/tracker';

/**
 * Openings come straight from the website's database: `jobs` and `companies` are public
 * to read, and `applications` (the website's stars and tracker) is each student's own under
 * row-level security. So a star in the app is a star on simplytk.com and the other way round.
 */
export type Opening = {
  id: string;
  title: string;
  programme_type: string | null;
  location: string | null;
  deadline: string | null;
  apply_url: string;
  status: string | null;
  first_seen_at: string | null;
  cover_letter_required: boolean | null;
  visa_sponsorship: boolean | null;
  companies: { name: string; slug: string; logo_url: string | null } | null;
  /** The firm's id, and what the site's duplicate rule compares. */
  company_id?: string;
  external_id?: string | null;
  normalised_title?: string | null;
  city?: string | null;
  /** The same programme at other offices, on the tracker's rows. */
  variants?: JobVariant[];
};

export const OPENING_COLUMNS =
  'id, company_id, external_id, title, normalised_title, programme_type, location, city, deadline, apply_url, status, first_seen_at, cover_letter_required, visa_sponsorship, companies!inner(name, slug, logo_url)';

/** A page of the board: its openings, every matching role, and how many pages there are. */
export type TrackerPage = { rows: Opening[]; total: number; pageCount: number };

/** Firms per page of the board, as on the site: a page holds every role of each firm. */
export const PAGE_SIZE = COMPANIES_PER_PAGE;

/**
 * For each search word, the firms whose name has it (at most 100), as the site looks them
 * up before searching. A failed lookup searches the openings alone, as there.
 */
async function companyIdsFor(words: string[]): Promise<string[][]> {
  return Promise.all(
    words.map(async (word) => {
      const { data } = await supabase.from('companies').select('id').ilike('name', `%${word}%`).limit(100);
      return ((data ?? []) as { id: string }[]).map((row) => row.id);
    }),
  );
}

/** An open-jobs query with the board's filters on it. */
function filteredJobs(
  select: string,
  filters: TrackerFilters,
  companyIds: string[][],
  options: { count?: 'exact' } = {},
) {
  const query = supabase.from('jobs').select(select, options).eq('status', 'open');
  return applyTrackerFilters(query as unknown as Narrowable, filters, Date.now(), companyIds) as unknown as typeof query;
}

/** Each row's per-office copies, as the site attaches them. A failed read leaves them off. */
async function attachVariants(jobs: Opening[]): Promise<void> {
  const ids = jobs.map((job) => job.id).filter(Boolean);
  if (ids.length === 0) return;
  const answers = await Promise.all(
    chunked(ids, IDS_PER_GET).map((run) =>
      supabase
        .from('jobs')
        .select('id, title, location, city, apply_url, variant_of')
        .eq('status', 'open')
        .in('variant_of', run)
        .order('first_seen_at', { ascending: true }),
    ),
  );
  if (answers.some((answer) => answer.error)) return;
  const byParent = variantsByParent(
    answers.flatMap((answer) => (answer.data ?? []) as unknown as (JobVariant & { variant_of: string })[]),
  );
  for (const job of jobs) job.variants = byParent.get(job.id) ?? [];
}

/** The firms the filters match, in board order, and how many roles they have between them. */
async function placeBoard(filters: TrackerFilters, companyIds: string[][]) {
  const readKeys = (from: number) =>
    filteredJobs(
      'company_id, first_seen_at, deadline, companies!inner(name)',
      filters,
      companyIds,
      from === 0 ? { count: 'exact' } : {},
    )
      // A stable order, so consecutive reads neither skip nor repeat a row.
      .order('first_seen_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + READ_CAP - 1);
  const [first, second] = await Promise.all([readKeys(0), readKeys(READ_CAP)]);
  if (first.error) throw new Error(first.error.message);
  const keys: BoardKey[] = [...((first.data ?? []) as BoardKey[])];
  const total = typeof first.count === 'number' ? first.count : keys.length;
  const more: number[] = [];
  for (let from = READ_CAP * 2; from < total && from < READ_CAP * MAX_KEY_READS; from += READ_CAP) more.push(from);
  const later = total > READ_CAP ? [second, ...(await Promise.all(more.map(readKeys)))] : [];
  for (const read of later) {
    // A firm or two missing from a later page beats no board at all.
    if (read.error) break;
    keys.push(...((read.data ?? []) as BoardKey[]));
  }
  return { places: orderCompanies(placeCompanies(keys, Date.now()), boardSortOf(filters)), total };
}

/** The last board placed, so later pages slice the same firm order the first page did. */
let placed: { key: string; places: CompanyPlace[]; total: number } | null = null;

/**
 * One page of the tracker, as simplytk.com/internship-tracker (or /pre-uni-tracker) shows
 * it for the same filters: the firms in board order, 25 a page (`page` counts from 0), each
 * with every matching role, duplicates folded and other offices attached.
 */
export async function fetchOpenings(filters: Filters, page: number): Promise<TrackerPage> {
  const site = siteFilters(filters);
  const key = JSON.stringify(site);
  const companyIds = await companyIdsFor(searchWords(site.q));
  let board = placed;
  if (page === 0 || !board || board.key !== key) {
    board = { key, ...(await placeBoard(site, companyIds)) };
    placed = board;
  }
  const pageCount = Math.max(1, Math.ceil(board.places.length / COMPANIES_PER_PAGE));
  if (page >= pageCount) return { rows: [], total: board.total, pageCount };
  const firms = pageSlice(board.places, page + 1, COMPANIES_PER_PAGE).map((place) => place.companyId);
  if (firms.length === 0) return { rows: [], total: board.total, pageCount };
  const { data, error } = await filteredJobs(OPENING_COLUMNS, site, companyIds)
    .in('company_id', firms)
    .order('first_seen_at', { ascending: false })
    .order('id', { ascending: true })
    .range(0, READ_CAP - 1);
  if (error) throw new Error(error.message);
  const arranged = arrangeByCompany((data ?? []) as unknown as (Opening & BoardKey)[], firms, boardSortOf(site), Date.now());
  const rows = collapseDuplicateJobs(arranged as JobRow[]) as Opening[];
  await attachVariants(rows);
  return { rows, total: board.total, pageCount };
}

/**
 * A flat page of openings, newest first (or soonest deadline first), the way the site's
 * fetchTrackerJobs lists its landing pages: 25 a page, `page` counting from 0.
 */
export async function fetchOpeningsList(filters: TrackerFilters, page: number): Promise<TrackerPage> {
  const companyIds = await companyIdsFor(searchWords(filters.q));
  const query = filteredJobs(OPENING_COLUMNS, filters, companyIds, { count: 'exact' });
  const ordered =
    filters.sort === 'deadline'
      ? query.order('deadline', { ascending: true, nullsFirst: false }).order('first_seen_at', { ascending: false })
      : query.order('first_seen_at', { ascending: false });
  const from = page * SITE_PAGE_SIZE;
  const { data, count, error } = await ordered.range(from, from + SITE_PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const rows = collapseDuplicateJobs((data ?? []) as unknown as JobRow[]) as Opening[];
  await attachVariants(rows);
  const total = count ?? rows.length;
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / SITE_PAGE_SIZE)) };
}

export async function fetchOpening(id: string): Promise<Opening | null> {
  const { data, error } = await supabase.from('jobs').select(OPENING_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as Opening | null) ?? null;
}

/**
 * The signed-in student's starred openings, newest first. On simplytk.com a star is a row
 * in the application tracker (`applications`, any stage), which also drives the deadline
 * reminders. Stars made before the app moved to that still sit in the old `saved_jobs`
 * bookmark table, so both are read.
 */
export async function fetchStarred(): Promise<Opening[]> {
  const [tracked, bookmarked] = await Promise.all([
    supabase
      .from('applications')
      .select(`updated_at, jobs(${OPENING_COLUMNS})`)
      .not('job_id', 'is', null)
      .order('updated_at', { ascending: false })
      .limit(200),
    supabase
      .from('saved_jobs')
      .select(`created_at, jobs(${OPENING_COLUMNS})`)
      .order('created_at', { ascending: false })
      .limit(200),
  ]);
  if (tracked.error) throw new Error(tracked.error.message);
  if (bookmarked.error) throw new Error(bookmarked.error.message);
  const rows = [...(tracked.data ?? []), ...(bookmarked.data ?? [])] as unknown as { jobs: Opening | null }[];
  const seen = new Set<string>();
  return rows
    .map((row) => row.jobs)
    .filter((job): job is Opening => job !== null && !seen.has(job.id) && !!seen.add(job.id));
}

/** Star: the opening joins the tracker at "not started", as on the website. A tracked one keeps its stage. */
export async function star(jobId: string): Promise<void> {
  await trackOpening(jobId, 'not_started');
}

/** Unstar: off the tracker and out of the old bookmarks, as the website's star does. */
export async function unstar(jobId: string): Promise<void> {
  const [tracked, bookmarked] = await Promise.all([
    supabase.from('applications').delete().eq('job_id', jobId),
    supabase.from('saved_jobs').delete().eq('job_id', jobId),
  ]);
  const error = tracked.error ?? bookmarked.error;
  if (error) throw new Error(error.message);
}
