import { useEffect, useSyncExternalStore } from 'react';

import { clearCommunityDrafts } from '@/lib/community/drafts';
import { supabase, type Session } from '@/lib/supabase';

/**
 * The signed-in student, shared by every screen. `undefined` until the stored session has
 * been read at launch, then a session or `null`.
 */
type State = { session: Session | null | undefined };

let state: State = { session: undefined };
const listeners = new Set<() => void>();
const accountListeners = new Set<() => void>();

/**
 * Calls `listener` when the student signs out or another account signs in, so stores that
 * hold the last student's data (Home's card cache, the profile) can forget it.
 */
export function onAccountChange(listener: () => void): () => void {
  accountListeners.add(listener);
  return () => {
    accountListeners.delete(listener);
  };
}

function set(session: Session | null) {
  if (state.session === session) return;
  const before = state.session;
  state = { session };
  // Signed out, or someone else now (also when the server ended the session): the previous
  // student's unsent posts and comments go with them.
  if (before !== undefined && before?.user.id !== session?.user.id) {
    clearCommunityDrafts();
    accountListeners.forEach((listener) => listener());
  }
  listeners.forEach((listener) => listener());
}

let started = false;

/** Read the stored session and follow sign-ins, sign-outs and token refreshes. */
export function startSession() {
  if (started) return;
  started = true;
  supabase.auth
    .getSession()
    .then(({ data }) => set(data.session))
    .catch(() => set(null));
  supabase.auth.onAuthStateChange((_event, session) => set(session));
}

export function getSession(): Session | null {
  return state.session ?? null;
}

export function useSession(): Session | null | undefined {
  useEffect(startSession, []);
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => state.session,
  );
}

/** For tests: start from a known session without touching storage. */
export function setSessionForTests(session: Session | null) {
  started = true;
  set(session);
}

/** How long sign-out waits for the push token to come off the account. */
const FORGET_PUSH_MS = 4000;

/** Settles when `work` does or after `ms`, whichever is first; never rejects. */
function atMost(work: () => Promise<unknown>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  return Promise.race([work().then(() => undefined, () => undefined), timeUp]).then(() => clearTimeout(timer));
}

/**
 * Sign this phone out, always. Never rejects, and never waits on the network for more than
 * a few seconds.
 */
export async function signOut() {
  // The push token comes off the account first, while the request can still say whose it
  // is. Offline or slow, sign-out goes on without it.
  await atMost(() => import('@/lib/push').then(({ forgetPushToken }) => forgetPushToken()), FORGET_PUSH_MS);
  clearCommunityDrafts();
  // 'local' removes the stored session before it asks the server to end it. The default
  // ('global') keeps the session when that request fails (offline, a 5xx), and the next
  // token refresh then signs the previous student back in.
  // Bounded too: it can wait on the auth lock behind a stuck token refresh.
  await atMost(() => supabase.auth.signOut({ scope: 'local' }), FORGET_PUSH_MS);
  set(null);
}
