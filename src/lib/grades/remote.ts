import { emptyBook, parseBook, type GradeBook } from '@/lib/grades/book';
import { supabase } from '@/lib/supabase';

/**
 * The student's grade book in the website's `grade_books` table: one row per student,
 * the whole book as JSON in `book`. Row-level security keeps each student to their own
 * row. Mirrors the site's src/lib/grade-books.ts, so both read and write the same document.
 */

function isMissingTable(error: { message?: string } | null): boolean {
  return Boolean(error?.message?.includes('grade_books'));
}

/** The caller's book, or an empty one for a first visit or a migration still to run. */
export async function fetchGradeBook(): Promise<GradeBook> {
  const { data, error } = await supabase.from('grade_books').select('book').maybeSingle();
  if (error) {
    // The website repairs a missing table itself on its next visit; until then, start empty.
    if (isMissingTable(error)) return emptyBook();
    throw new Error(error.message);
  }
  return data ? parseBook(data.book) : emptyBook();
}

export async function saveGradeBook(userId: string, book: GradeBook): Promise<void> {
  const row = { user_id: userId, book, updated_at: new Date().toISOString() };
  const { error } = await supabase.from('grade_books').upsert(row, { onConflict: 'user_id' });
  if (error) throw new Error(error.message);
}
