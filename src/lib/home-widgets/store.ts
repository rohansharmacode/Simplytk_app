import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { getSession } from '@/lib/session';

import { defaultLayout, LAYOUT_KEY, layoutKeyFor, parseLayout, serialiseLayout, type HomeLayout } from './layout';

/**
 * Home's layout on this phone, and the copy being edited. The edit copy is shared so the
 * "Add widget" sheet (its own route) and Home see the same one; Done saves it. Each account
 * on the phone has its own layout; signing in as someone else reads theirs.
 */
type State = { saved: HomeLayout; draft: HomeLayout | null };

let state: State | null = null;
let owner: string | null = null;
const listeners = new Set<() => void>();

const currentUser = () => getSession()?.user.id ?? null;

/** The stored layout for this account, carrying over the one saved before layouts were per account. */
function load(userId: string | null): string | null {
  const key = layoutKeyFor(userId);
  const own = Storage.getItemSync(key);
  if (own !== null || userId === null) return own;
  // The first account to sign in after the update keeps the old layout; nobody else gets it.
  const old = Storage.getItemSync(LAYOUT_KEY);
  if (old !== null) {
    Storage.setItemSync(key, old);
    Storage.removeItemSync(LAYOUT_KEY);
  }
  return old;
}

function read(): State {
  const user = currentUser();
  if (state && owner === user) return state;
  let saved = defaultLayout();
  try {
    saved = parseLayout(load(user));
  } catch {
    // No storage here: Home shows its default.
  }
  owner = user;
  state = { saved, draft: null };
  return state;
}

function set(patch: Partial<State>) {
  state = { ...read(), ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useHomeLayout(): State {
  return useSyncExternalStore(subscribe, read, read);
}

export function startEditing() {
  const { saved, draft } = read();
  if (!draft) set({ draft: saved });
}

/** Changes the edit copy. Ignored when Home isn't being edited. */
export function editLayout(change: (layout: HomeLayout) => HomeLayout) {
  const { draft } = read();
  if (draft) set({ draft: change(draft) });
}

/** Done: keeps the edit copy and saves it on the phone. */
export function finishEditing() {
  const { draft } = read();
  if (!draft) return;
  set({ saved: draft, draft: null });
  try {
    Storage.setItemSync(layoutKeyFor(owner), serialiseLayout(draft));
  } catch {
    // Kept for this run; Home carries on.
  }
}

/** Puts a whole layout on Home and saves it (the setup's Finish). Ends any edit. */
export function saveLayout(layout: HomeLayout) {
  read();
  set({ saved: layout, draft: null });
  try {
    Storage.setItemSync(layoutKeyFor(owner), serialiseLayout(layout));
  } catch {
    // Kept for this run; Home carries on.
  }
}

/** Whether this account has a Home layout on the phone (it has edited Home before, here or before layouts were per account). */
export function hasSavedLayout(userId: string | null): boolean {
  try {
    return Storage.getItemSync(layoutKeyFor(userId)) !== null || Storage.getItemSync(LAYOUT_KEY) !== null;
  } catch {
    return false;
  }
}

/** Forget the in-memory copy, for tests. */
export function resetHomeLayoutForTests() {
  state = null;
  owner = null;
}
