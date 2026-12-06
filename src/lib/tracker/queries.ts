import { trackOpening } from '@/lib/applications/queries';
import { supabase } from '@/lib/supabase';
import { deadlineCutoff, firmSearchTerm, PRE_UNI_TYPES, type Filters } from '@/lib/tracker/openings';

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
};

export const OPENING_COLUMNS =
  'id, title, programme_type, location, deadline, apply_url, status, first_seen_at, cover_letter_required, visa_sponsorship, companies!inner(name, slug, logo_url)';

export const PAGE_SIZE = 30;

export async function fetchOpenings(filters: Filters, page: number, now = new Date()): Promise<Opening[]> {
  let query = supabase
    .from('jobs')
    .select(OPENING_COLUMNS)
    .eq('status', 'open')
    .eq('region', filters.region)
    // One row per programme: per-office copies point at the first with variant_of.
    .is('variant_of', null);

  if (filters.types.length) {
    query = query.in('programme_type', filters.types);
  } else if (filters.stage === 'preuni') {
    query = query.in('programme_type', [...PRE_UNI_TYPES]);
  } else {
    query = query.not('programme_type', 'in', `(${PRE_UNI_TYPES.join(',')})`);
  }
  const firm = firmSearchTerm(filters.firm);
  if (firm) query = query.ilike('companies.name', `%${firm}%`);
  if (filters.sector) query = query.eq('companies.sector', filters.sector);
  // Deadlines are often a bare date (midnight), so anything due from the start of today shows;
  // yesterday's have closed.
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const cutoff = deadlineCutoff(filters.deadline, now);
  if (cutoff) {
    query = query.not('deadline', 'is', null).gte('deadline', since).lte('deadline', cutoff.toISOString());
  } else {
    // Some rows stay marked open after their deadline; leave those out, as closed.
    query = query.or(`deadline.is.null,deadline.gte.${since}`);
  }

  const from = page * PAGE_SIZE;
  const { data, error } = await query
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('first_seen_at', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Opening[];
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
