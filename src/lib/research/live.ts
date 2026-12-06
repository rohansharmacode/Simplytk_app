import { supabase } from '@/lib/supabase';

import { RESEARCH_EXTERNAL_PREFIX, type ResearchLive } from './board';

/**
 * The live half of the research board: the tracker's row for each registry entry, keyed by
 * its slug (src/lib/research-internships.data.ts on the website). Without it the board still
 * lists every scheme with its usual window.
 */
export async function fetchResearchLive(): Promise<Record<string, ResearchLive>> {
  const { data, error } = await supabase
    .from('jobs')
    .select('id, external_id, status, deadline')
    .like('external_id', `${RESEARCH_EXTERNAL_PREFIX}%`)
    .limit(1000);
  if (error) throw new Error(error.message);
  const live: Record<string, ResearchLive> = {};
  for (const row of (data ?? []) as { id: string; external_id: string; status: string; deadline: string | null }[]) {
    live[row.external_id.slice(RESEARCH_EXTERNAL_PREFIX.length)] = {
      jobId: row.id,
      status: row.status === 'open' ? 'open' : 'closed',
      deadline: row.deadline ? row.deadline.slice(0, 10) : null,
    };
  }
  return live;
}
