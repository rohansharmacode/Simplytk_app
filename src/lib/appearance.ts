import { useSyncExternalStore } from 'react';
import { Appearance as NativeAppearance } from 'react-native';
import Storage from 'expo-sqlite/kv-store';

/** Light, dark, or follow the phone. Saved on the phone, for every account on it. */
export type AppearanceMode = 'light' | 'dark' | 'auto';

export const APPEARANCE_KEY = 'appearance';

export const APPEARANCE_OPTIONS = [
  ['auto', 'Auto'],
  ['light', 'Light'],
  ['dark', 'Dark'],
] as const;

export function parseAppearance(raw: string | null | undefined): AppearanceMode {
  return raw === 'light' || raw === 'dark' ? raw : 'auto';
}

let mode: AppearanceMode = 'auto';
const listeners = new Set<() => void>();

function apply(next: AppearanceMode) {
  // The native override also sets the system bars, sheets, menus and web pages' colour scheme.
  NativeAppearance.setColorScheme(next === 'auto' ? 'unspecified' : next);
}

/** Reads the saved choice and applies it. Run once at start, before the first screen. */
export function loadAppearance() {
  try {
    mode = parseAppearance(Storage.getItemSync(APPEARANCE_KEY));
  } catch {
    mode = 'auto';
  }
  if (mode !== 'auto') apply(mode);
}

export function setAppearance(next: AppearanceMode) {
  mode = next;
  apply(next);
  try {
    Storage.setItemSync(APPEARANCE_KEY, next);
  } catch {
    // The choice still holds until the app closes.
  }
  listeners.forEach((listener) => listener());
}

export function useAppearance(): AppearanceMode {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => mode,
  );
}
