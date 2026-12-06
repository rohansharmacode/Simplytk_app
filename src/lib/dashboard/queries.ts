import { newRoundRow, roundPatchRow, type RoundInput } from '@/lib/applications/edit';
import { localDay } from '@/lib/applications/stages';
import { supabase } from '@/lib/supabase';

import type { AlertSubscription } from './alerts';
import { rollUp, type ApplicationRound, type RoundKind, type RoundStatus } from './application-rounds';
import { detectionFrom, type DetectionStats } from './detection';
import type { LibraryDocument } from './documents';
import { cycleStart, parseSeasonReport, type SeasonReport } from './season-report';
import { parseSeasonAverages, seasonStart, type SeasonAverages } from './season-stats';

/**
 * The dashboard's reads and writes, straight from the website's database under row-level
 * security, the same calls its pages make (src/lib/user-tracker.ts, app-documents.ts,
 * cv-versions.ts and the season and stats pages). Nothing here needs a website route.
 */

/** A tracker row with its rounds, as the deadlines and stats pages read it. */
export type TrackerRow = {
  id: string;
  job_id: string | null;
  kind: string | null;
  status: string | null;
  stage_completed_at: string | null;
  applied_on: string | null;
  remind_on?: string | null;
  reminder_sent_at?: string | null;
  created_at: string | null;
  updated_at: string | null;
  manual_company: string | null;
  manual_title: string | null;
  manual_url: string | null;
  cv_version_id?: string | null;
  application_rounds?: ApplicationRound[] | null;
  jobs: {
    title: string | null;
    deadline: string | null;
    apply_url: string | null;
    status: string | null;
    programme_type: string | null;
    companies: { name: string | null } | null;
  } | null;
};

const JOBS = 'jobs(title, deadline, apply_url, status, programme_type, companies(name))';

/**
 * Every tracked application with its rounds. Before the rounds table exists the plain rows
 * still load, as on the site.
 */
export async function fetchTrackerRows(): Promise<TrackerRow[]> {
  const read = (extras: boolean) =>
    supabase
      .from('applications')
      .select(`*, ${JOBS}${extras ? ', application_rounds(*)' : ''}`)
      .order('updated_at', { ascending: false });
  let { data, error } = await read(true);
  if (error) ({ data, error } = await read(false));
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as TrackerRow[];
}

/**
 * Fold the rounds back into the application's status after any change to them, the way the
 * site's syncRollUp does, so the funnel and every count keep reading one column. An outcome
 * set by hand is kept (see rollUp).
 */
export async function syncRollUp(applicationId: string, now = new Date()): Promise<void> {
  const stamp = now.toISOString();
  const [{ data: application }, { data: rounds }] = await Promise.all([
    supabase.from('applications').select('id, status, stage_completed_at, applied_on').eq('id', applicationId).maybeSingle(),
    supabase.from('application_rounds').select('kind, status').eq('application_id', applicationId),
  ]);
  if (!application) return;
  const next = rollUp(application, (rounds ?? []) as { kind: RoundKind; status: RoundStatus }[]);
  if (!next) return;
  // A fresh stamp whenever the status moves: the table's reset trigger clears one carried over.
  const completedAt = !next.completed
    ? null
    : next.status === application.status
      ? (application.stage_completed_at ?? stamp)
      : stamp;
  if (next.status === application.status && Boolean(completedAt) === Boolean(application.stage_completed_at)) return;
  const { error: rollError } = await supabase
    .from('applications')
    .update({ status: next.status, stage_completed_at: completedAt, updated_at: stamp })
    .eq('id', applicationId);
  if (rollError) throw new Error(rollError.message);
  if (next.status === 'applied' && !application.applied_on) {
    // Only an empty date is written, as on the site.
    await supabase.from('applications').update({ applied_on: localDay(now) }).eq('id', applicationId).is('applied_on', null);
  }
}

/** Add a round to the end of an application's trail (the site's addRound). */
export async function addRound(applicationId: string, input: RoundInput, now = new Date()): Promise<void> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('Sign in to add a round.');
  const { data: last } = await supabase
    .from('application_rounds')
    .select('position')
    .eq('application_id', applicationId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();
  const row = newRoundRow(
    input,
    { applicationId, userId: user.user.id, lastPosition: last ? Number(last.position) : null },
    now,
  );
  const { error } = await supabase.from('application_rounds').insert(row);
  if (error) throw new Error(error.message);
  await syncRollUp(applicationId, now);
}

/** Change a round. Setting the status stamps completed_at, or clears it (the site's updateRound). */
export async function updateRound(
  roundId: string,
  applicationId: string,
  input: Partial<RoundInput>,
  now = new Date(),
): Promise<void> {
  const { error } = await supabase.from('application_rounds').update(roundPatchRow(input, now)).eq('id', roundId);
  if (error) throw new Error(error.message);
  await syncRollUp(applicationId, now);
}

export async function removeRound(roundId: string, applicationId: string, now = new Date()): Promise<void> {
  const { error } = await supabase.from('application_rounds').delete().eq('id', roundId);
  if (error) throw new Error(error.message);
  await syncRollUp(applicationId, now);
}

/** Mark a round submitted, then move the application along: updateRound with the submitted status. */
export function markRoundDone(roundId: string, applicationId: string, now = new Date()): Promise<void> {
  return updateRound(roundId, applicationId, { status: 'submitted' }, now);
}

// ---- Alerts --------------------------------------------------------------------------------

export async function fetchAlertSubscription(): Promise<AlertSubscription | null> {
  const { data, error } = await supabase.from('alert_subscriptions').select('*').maybeSingle();
  if (error) throw new Error(error.message);
  return (data as AlertSubscription | null) ?? null;
}

/**
 * Save the alert settings. Alerts always go to the account's own email address (a database
 * trigger enforces it), so the address comes from the session, never from a field.
 */
export async function saveAlertSubscription(input: AlertSubscription): Promise<void> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('Sign in to set up alerts.');
  if (!user.user.email) throw new Error('Your account has no email address, so email alerts can’t be sent.');
  const { error } = await supabase
    .from('alert_subscriptions')
    .upsert({ user_id: user.user.id, email: user.user.email, ...input, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}

// ---- Documents -----------------------------------------------------------------------------

type DocumentRow = Omit<LibraryDocument, 'job_title' | 'company_name'> & {
  applications: { jobs: { title: string | null; companies: { name: string | null } | null } | null } | null;
};

export async function fetchDocumentLibrary(): Promise<LibraryDocument[]> {
  const { data, error } = await supabase
    .from('app_documents')
    .select('id, application_id, kind, content, version, updated_at, applications(jobs(title, companies(name)))')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as DocumentRow[]).map((row) => ({
    id: row.id,
    application_id: row.application_id,
    kind: row.kind,
    content: row.content,
    version: row.version,
    updated_at: row.updated_at,
    job_title: row.applications?.jobs?.title ?? null,
    company_name: row.applications?.jobs?.companies?.name ?? null,
  }));
}

/** Save an edit as the next version, as the site's document editor does. */
export async function saveDocument(document: LibraryDocument, content: string): Promise<{ version: number; updated_at: string }> {
  const updated_at = new Date().toISOString();
  const version = document.version + 1;
  const { error } = await supabase.from('app_documents').update({ content, version, updated_at }).eq('id', document.id);
  if (error) throw new Error(error.message);
  return { version, updated_at };
}

// ---- Stats ---------------------------------------------------------------------------------

/** The per-student average for a season, or null while the function is missing or thin. */
export async function fetchSeasonAverages(season: string): Promise<SeasonAverages | null> {
  const { data, error } = await supabase.rpc('season_averages', { p_since: seasonStart(season).toISOString() });
  if (error) return null;
  return parseSeasonAverages(data);
}

/** The student's CV versions, for the CV performance table. Empty before the migration. */
export async function fetchCvVersions(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.from('cv_versions').select('id, name').order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as { id: string; name: string }[];
}

/** The public season report, counted from what students track. Null when it can't be read. */
export async function fetchSeasonReport(now = new Date()): Promise<SeasonReport | null> {
  const { data, error } = await supabase.rpc('season_report', { p_since: cycleStart(now).toISOString() });
  if (error) return null;
  return parseSeasonReport(data);
}

/** Public detection performance numbers, over the last 30 days. */
export async function fetchDetectionStats(now = Date.now()): Promise<DetectionStats> {
  const since30d = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();
  const since7d = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [lagRes, openRes, weekRes, companiesRes, correctionsRes] = await Promise.all([
    supabase
      .from('jobs')
      .select('first_seen_at, source_posted_at')
      .not('source_posted_at', 'is', null)
      .gte('first_seen_at', since30d)
      .limit(1000),
    supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    supabase.from('jobs').select('id', { count: 'exact', head: true }).gte('first_seen_at', since7d),
    supabase.from('companies').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.rpc('public_corrections_stats'),
  ]);
  if (lagRes.error && openRes.error) throw new Error(openRes.error.message);
  return detectionFrom({
    lags: (lagRes.data ?? []) as { first_seen_at: string; source_posted_at: string | null }[],
    openCount: openRes.count ?? 0,
    detectedLast7Days: weekRes.count ?? 0,
    companiesTracked: companiesRes.count ?? 0,
    corrections: correctionsRes.error ? null : correctionsRes.data,
  });
}

// ---- Progress ------------------------------------------------------------------------------

export type CvScore = { score: number; created_at: string; target_role: string | null };

/**
 * The student's latest 50 CV ratings, oldest first, for the score history (`cv_ratings`, their
 * own). Read newest first so the cap drops the oldest, then put back in time order.
 */
export async function fetchCvScores(): Promise<CvScore[]> {
  const { data, error } = await supabase
    .from('cv_ratings')
    .select('score, created_at, target_role')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return ((data ?? []) as CvScore[]).filter((row) => Number.isFinite(Number(row.score))).reverse();
}

// ---- /track ----------------------------------------------------------------------------------

/** The opening's id from the firm and dedupe key an alert email carries. */
export async function resolveJobId(companyId: string, key: string): Promise<string | null> {
  const { data } = await supabase
    .from('jobs')
    .select('id')
    .eq('company_id', companyId)
    .eq('dedupe_key', key)
    .order('first_seen_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.id ? String(data.id) : null;
}
