import { useSyncExternalStore } from 'react';

import { Alert } from 'react-native';

import { fetchApplicationForJob } from '@/lib/applications/queries';
import { stageOf, untrackQuestion } from '@/lib/applications/stages';
import { syncPushToken } from '@/lib/push';
import { fetchStarred, star, unstar, type Opening } from '@/lib/tracker/queries';

/**
 * The student's starred openings, shared by Home, the Tracker and the opening screen so a
 * star shows everywhere at once. Toggles are optimistic and roll back if the save fails.
 */
type State = { list: Opening[] | null; error: string | null };

let state: State = { list: null, error: null };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStars(): State {
  return useSyncExternalStore(subscribe, () => state);
}

export function useIsStarred(id: string): boolean {
  return useSyncExternalStore(subscribe, () => state.list?.some((o) => o.id === id) ?? false);
}

/** The starred list now, outside React (null until loaded). */
export function getStarred(): Opening[] | null {
  return state.list;
}

export async function loadStars() {
  try {
    set({ list: await fetchStarred(), error: null });
  } catch (error) {
    set({ error: error instanceof Error ? error.message : String(error) });
  }
}

export function clearStars() {
  set({ list: null, error: null });
  // The next student's first star asks for notifications for them.
  askedForPush = false;
}

let askedForPush = false;

/** Asks before unstarring an opening the student has moved past "not started". */
async function confirmUntrack(opening: Opening): Promise<boolean> {
  // If the lookup fails, ask anyway: a wrong prompt costs a tap, a wrong delete costs a row.
  const row = await fetchApplicationForJob(opening.id).catch(() => undefined);
  if (row === null || (row && stageOf(row) === 'not_started')) return true;
  return new Promise((resolve) =>
    Alert.alert('Remove from tracker?', untrackQuestion(opening.companies?.name), [
      { text: 'Keep', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Remove', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}

// Openings with a toggle on its way (asking, or saving). A tap on one of them is ignored, so
// a double tap can't send a star and an unstar at once and let them land in either order:
// the screen always ends as the server does.
const busy = new Set<string>();

export async function toggleStar(opening: Opening) {
  if (busy.has(opening.id)) return;
  busy.add(opening.id);
  try {
    await toggle(opening);
  } finally {
    busy.delete(opening.id);
  }
}

async function toggle(opening: Opening) {
  const starredNow = (state.list ?? []).some((o) => o.id === opening.id);
  if (starredNow && !(await confirmUntrack(opening))) return;
  const before = state.list;
  const starred = (before ?? []).some((o) => o.id === opening.id);
  const optimistic = starred ? (before ?? []).filter((o) => o.id !== opening.id) : [opening, ...(before ?? [])];
  set({ list: optimistic });
  try {
    if (starred) {
      await unstar(opening.id);
    } else {
      await star(opening.id);
      // Alerts for starred openings are the point of the app, so the first star is the
      // moment to ask for notifications.
      if (!askedForPush) {
        askedForPush = true;
        void syncPushToken({ ask: true });
      }
    }
  } catch (error) {
    set({ list: rollBack(state.list, optimistic, before, opening, starred), error: error instanceof Error ? error.message : String(error) });
  }
}

/**
 * Takes back one failed toggle. Only this opening goes back: another star or unstar made
 * meanwhile stays, and a list that was never loaded goes back to not loaded, not empty.
 */
export function rollBack(
  current: Opening[] | null,
  optimistic: Opening[],
  before: Opening[] | null,
  opening: Opening,
  wasStarred: boolean,
): Opening[] | null {
  if (current === optimistic) return before;
  // Signed out meanwhile: nothing to put back.
  if (current === null) return null;
  const has = current.some((o) => o.id === opening.id);
  if (wasStarred) return has ? current : [opening, ...current];
  return has ? current.filter((o) => o.id !== opening.id) : current;
}
