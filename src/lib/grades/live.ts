import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { fetchGradeBook, saveGradeBook } from '@/lib/grades/remote';
import { createGradeBookStore, type GradeBookState } from '@/lib/grades/store';
import { useSession } from '@/lib/session';

/** The signed-in student's grade book, shared by the grades screens. */
export const gradeBook = createGradeBookStore({ fetch: fetchGradeBook, save: saveGradeBook });

// An edit made just before the app goes to the background is saved before it can be lost.
AppState.addEventListener('change', (next) => {
  if (next !== 'active') void gradeBook.flush();
});

/**
 * The grade book for the signed-in student, loading it the first time a screen asks.
 * `session` is undefined while the stored session is read, null when signed out.
 */
export function useGradeBook(): GradeBookState & { session: ReturnType<typeof useSession> } {
  const session = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (session === undefined) return;
    gradeBook.setUser(userId);
    if (userId) void gradeBook.ensureLoaded();
  }, [session, userId]);

  const state = useSyncExternalStore(gradeBook.subscribe, gradeBook.getState);
  // Until the effect above has run, the store may still hold no one or the last student.
  const current = state.userId === userId ? state : { ...state, userId, book: null, loading: !!userId };
  return { ...current, session };
}
