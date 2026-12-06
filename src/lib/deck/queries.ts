import { trackOpening } from '@/lib/applications/queries';
import { supabase } from '@/lib/supabase';
import { OPENING_COLUMNS, type Opening } from '@/lib/tracker/queries';

import { DECK_LOOKBACK_DAYS, rankDeck, type DeckDecision } from './deck';

/**
 * The deck's reads and writes, the same as the website's src/lib/deck-data.ts, so a card
 * decided in the app is never dealt again on simplytk.com and the other way round.
 */

/** More than the deck shows, so the ranking has something to choose from. */
const CANDIDATE_LIMIT = 80;

async function jobIds(table: 'applications' | 'saved_jobs'): Promise<string[]> {
  const { data, error } = await supabase.from(table).select('job_id');
  if (error) throw new Error(error.message);
  return (data ?? []).map((row: { job_id: string | null }) => row.job_id).filter((id): id is string => !!id);
}

async function decidedIds(): Promise<string[]> {
  const { data, error } = await supabase.from('job_decisions').select('job_id').is('undone_at', null);
  // Before the website's migration lands the deck still deals; it just can't remember a skip.
  if (error) return [];
  return (data ?? []).map((row: { job_id: string }) => row.job_id);
}

/** This fortnight's UK openings the student hasn't tracked, starred or decided on, ranked. */
export async function fetchDeck(now = Date.now()): Promise<Opening[]> {
  const since = new Date(now - DECK_LOOKBACK_DAYS * 86_400_000).toISOString();
  const [candidates, tracked, starred, decided] = await Promise.all([
    supabase
      .from('jobs')
      .select(OPENING_COLUMNS)
      .eq('status', 'open')
      .eq('region', 'uk')
      .is('variant_of', null)
      .gte('first_seen_at', since)
      .order('first_seen_at', { ascending: false })
      .limit(CANDIDATE_LIMIT),
    jobIds('applications'),
    jobIds('saved_jobs'),
    decidedIds(),
  ]);
  if (candidates.error) throw new Error(candidates.error.message);
  const exclude = new Set([...tracked, ...starred, ...decided]);
  return rankDeck((candidates.data ?? []) as unknown as Opening[], { now, exclude });
}

export type RecordedDecision = { id: string | null; jobId: string; decision: DeckDecision };

/**
 * Files a decision. A save joins the tracker at "not started", as on the website, and the
 * decision is logged so the card isn't dealt again. A save that reached the tracker counts
 * even if the log fails.
 */
export async function recordDecision(jobId: string, decision: DeckDecision, position: number): Promise<RecordedDecision> {
  if (decision === 'saved') await trackOpening(jobId, 'not_started');
  const { data, error } = await supabase
    .from('job_decisions')
    .insert({ job_id: jobId, decision, via: 'swipe', position })
    .select('id')
    .single();
  if (error) {
    if (decision === 'saved') return { id: null, jobId, decision };
    throw new Error(error.message);
  }
  return { id: String((data as { id: string }).id), jobId, decision };
}

/** Takes a decision back: the log row stays, marked undone, and a save leaves the tracker. */
export async function undoDecision(recorded: RecordedDecision): Promise<void> {
  if (recorded.decision === 'saved') {
    const { error } = await supabase.from('applications').delete().eq('job_id', recorded.jobId);
    if (error) throw new Error(error.message);
  }
  if (!recorded.id) return;
  const { error } = await supabase
    .from('job_decisions')
    .update({ undone_at: new Date().toISOString() })
    .eq('id', recorded.id);
  if (error) throw new Error(error.message);
}
