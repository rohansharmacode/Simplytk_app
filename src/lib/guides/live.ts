import { supabase } from '@/lib/supabase';
import { OPENING_COLUMNS, type Opening } from '@/lib/tracker/queries';

import type { Guide } from './data';

export type GuideLive = { openings: Opening[]; total: number };

/**
 * The live part of a guide, as on simplytk.com/guides/<slug>: how many UK programmes of its
 * kind are open and the five newest, straight from the public `jobs` table.
 */
export async function fetchGuideLive(guide: Guide): Promise<GuideLive | null> {
  if (!guide.live) return null;
  let query = supabase
    .from('jobs')
    .select(OPENING_COLUMNS, { count: 'exact' })
    .eq('status', 'open')
    .eq('region', 'uk')
    .is('variant_of', null);
  if (guide.live.programmes?.length) query = query.in('programme_type', guide.live.programmes);
  const { data, count, error } = await query.order('first_seen_at', { ascending: false }).limit(5);
  if (error) throw new Error(error.message);
  const openings = (data ?? []) as unknown as Opening[];
  return { openings, total: count ?? openings.length };
}
