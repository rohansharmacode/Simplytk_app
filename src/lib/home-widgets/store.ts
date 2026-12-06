import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { defaultLayout, LAYOUT_KEY, parseLayout, serialiseLayout, type HomeLayout } from './layout';

/**
 * Home's layout on this phone, and the copy being edited. The edit copy is shared so the
 * "Add widget" sheet (its own route) and Home see the same one; Done saves it.
 */
type State = { saved: HomeLayout; draft: HomeLayout | null };

let state: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (state) return state;
  let saved = defaultLayout();
  try {
    saved = parseLayout(Storage.getItemSync(LAYOUT_KEY));
  } catch {
    // No storage here: Home shows its default.
  }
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
    Storage.setItemSync(LAYOUT_KEY, serialiseLayout(draft));
  } catch {
    // Kept for this run; Home carries on.
  }
}

/** Forget the in-memory copy, for tests. */
export function resetHomeLayoutForTests() {
  state = null;
}
