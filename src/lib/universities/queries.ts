import Storage from 'expo-sqlite/kv-store';

import { emptyBook, parseBook, type GradeBook } from '@/lib/grades';
import { getSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { fetchOpeningsList, type TrackerPage } from '@/lib/tracker/queries';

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
 * A page of the open UK degree apprenticeships (`page` counts from 0), as
 * simplytk.com/pre-uni-tracker/degree-apprenticeships lists them: apprenticeships whose
 * title names a degree level, newest first, 25 a page.
 */
export function fetchDegreeApprenticeships(page = 0): Promise<TrackerPage> {
  return fetchOpeningsList({ view: 'preuni', programme: ['apprenticeship'], apprenticeshipLevel: 'degree' }, page);
}
