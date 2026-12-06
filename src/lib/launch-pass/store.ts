import { useSyncExternalStore } from 'react';

import { claimLaunchPass, SiteApiMissing, type LaunchPass } from '@/lib/site-api';

/**
 * This account's launch week, claimed once per account each time the app runs. The claim is
 * safe to repeat on the site (it never takes a second seat), so a fresh run asks again and
 * picks up the end date. A failed claim shows nothing: offline, it is tried again the next time
 * Home comes into view; with the route not on the site, not until the next run.
 */
type State = { userId: string | null; pass: LaunchPass | null };

let state: State = { userId: null, pass: null };
const listeners = new Set<() => void>();
const asked = new Set<string>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The launch week of the signed-in account, or null until known. */
export function useLaunchPass(userId: string | null): LaunchPass | null {
  return useSyncExternalStore(subscribe, () => (userId && state.userId === userId ? state.pass : null));
}

export async function ensureLaunchPass(userId: string | null): Promise<void> {
  if (!userId || asked.has(userId)) return;
  asked.add(userId);
  try {
    const pass = await claimLaunchPass();
    state = { userId, pass };
    listeners.forEach((listener) => listener());
  } catch (error) {
    // A route the site doesn't serve stays unasked about until the next run.
    if (!(error instanceof SiteApiMissing)) asked.delete(userId);
  }
}

/** For tests: forget every claim. */
export function resetLaunchPassForTests() {
  state = { userId: null, pass: null };
  asked.clear();
}
