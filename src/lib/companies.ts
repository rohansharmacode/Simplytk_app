import { supabase } from '@/lib/supabase';
import { OPENING_COLUMNS, type Opening } from '@/lib/tracker/queries';

/**
 * A firm's page (simplytk.com/companies/<slug>): the firm, what it has open now, and what
 * closed in the last 30 days, from the public `companies` and `jobs` tables, read the way
 * the website's src/lib/company-page.ts reads them.
 */
export type Company = {
  id: string;
  name: string;
  slug: string;
  sector: string | null;
  logo_url: string | null;
  careers_page_url: string | null;
  sponsor_rating?: string | null;
};

export type CompanyJob = Opening & { variant_of: string | null; closed_at: string | null };

export type CompanyPage = { company: Company; open: CompanyJob[]; recentlyClosed: CompanyJob[] };

const COMPANY_COLUMNS = 'id, name, slug, sector, logo_url, careers_page_url';
const DAY_MS = 24 * 60 * 60 * 1000;

/** The application cycle a page is about: from July, next year's intake. */
export function cycleYear(now = new Date()): number {
  return now.getUTCMonth() >= 6 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
}

/**
 * Open rows, one per programme (per-office copies point at the first with `variant_of`), and
 * the rows that closed in the last 30 days.
 */
export function splitCompanyJobs(jobs: CompanyJob[], now: Date): { open: CompanyJob[]; recentlyClosed: CompanyJob[] } {
  const since = now.getTime() - 30 * DAY_MS;
  return {
    open: jobs.filter((job) => job.status === 'open' && !job.variant_of),
    recentlyClosed: jobs.filter(
      (job) => job.status === 'closed' && !!job.closed_at && new Date(job.closed_at).getTime() > since,
    ),
  };
}

export async function fetchCompanyPage(slug: string, now = new Date()): Promise<CompanyPage | null> {
  // The sponsor licence columns arrive with a migration; read without them if they're missing.
  let first = await supabase.from('companies').select(`${COMPANY_COLUMNS}, sponsor_rating`).eq('slug', slug).maybeSingle();
  if (first.error && /column/i.test(first.error.message)) {
    first = (await supabase.from('companies').select(COMPANY_COLUMNS).eq('slug', slug).maybeSingle()) as typeof first;
  }
  if (first.error) throw new Error(first.error.message);
  const company = first.data as Company | null;
  if (!company) return null;

  const { data, error } = await supabase
    .from('jobs')
    .select(`${OPENING_COLUMNS}, variant_of, closed_at`)
    .eq('company_id', company.id)
    .order('first_seen_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return { company, ...splitCompanyJobs((data ?? []) as unknown as CompanyJob[], now) };
}
