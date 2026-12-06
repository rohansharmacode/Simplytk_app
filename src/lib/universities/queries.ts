import Storage from 'expo-sqlite/kv-store';

import { emptyBook, parseBook, type GradeBook } from '@/lib/grades';
import { getSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import type { Opening } from '@/lib/tracker/queries';
import { OPENING_COLUMNS } from '@/lib/tracker/queries';
import { DEGREE_APPRENTICESHIP_FRAGMENTS } from '@/lib/universities/apprenticeship-level';

/**
 * The Universities section's reads and writes, straight from the website's database under
 * row-level security, as its own pages do.
 */

// ---- Grades tracker: grade_books, one JSON book per student -------------------------------

const LOCAL_KEY = 'grades:book';

function isMissingTable(error: { message?: string } | null): boolean {
  return Boolean(error?.message?.includes('grade_books'));
}

function localBook(): GradeBook {
  try {
    const raw = Storage.getItemSync(LOCAL_KEY);
    return raw ? parseBook(JSON.parse(raw)) : emptyBook();
  } catch {
    return emptyBook();
  }
}

export type StoredBook = { book: GradeBook; where: 'account' | 'device' };

/**
 * The student's grade book. The website heals a missing table from its server; the app
 * can't, so until the table is there the book is kept on the phone instead.
 */
export async function fetchGradeBook(): Promise<StoredBook> {
  const { data, error } = await supabase.from('grade_books').select('book').maybeSingle();
  if (error && isMissingTable(error)) return { book: localBook(), where: 'device' };
  if (error) throw new Error(error.message);
  return { book: data ? parseBook((data as { book: unknown }).book) : emptyBook(), where: 'account' };
}

export async function saveGradeBook(book: GradeBook, where: StoredBook['where']): Promise<void> {
  if (where === 'device') {
    Storage.setItemSync(LOCAL_KEY, JSON.stringify(book));
    return;
  }
  const userId = getSession()?.user.id;
  if (!userId) throw new Error('Sign in to save your grades.');
  const { error } = await supabase
    .from('grade_books')
    .upsert({ user_id: userId, book, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}

// ---- Degree apprenticeships: the pre-uni tracker's degree-level rows ---------------------

/**
 * Every open UK degree apprenticeship, soonest deadline first, as
 * simplytk.com/pre-uni-tracker/degree-apprenticeships lists them: apprenticeships whose
 * title names a degree level.
 */
export async function fetchDegreeApprenticeships(now = new Date()): Promise<Opening[]> {
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const { data, error } = await supabase
    .from('jobs')
    .select(OPENING_COLUMNS)
    .eq('status', 'open')
    .eq('region', 'uk')
    .is('variant_of', null)
    .eq('programme_type', 'apprenticeship')
    .or(DEGREE_APPRENTICESHIP_FRAGMENTS.map((fragment) => `title.ilike.%${fragment}%`).join(','))
    .order('deadline', { ascending: true, nullsFirst: false })
    .order('first_seen_at', { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  // Some rows stay marked open after their deadline; leave those out, as the tracker does.
  return ((data ?? []) as unknown as Opening[]).filter((job) => !job.deadline || new Date(job.deadline).getTime() >= since);
}
