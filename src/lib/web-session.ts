import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config';
import { call } from './site-api';

/** A Supabase session as /auth/v1/verify returns it and the site's client stores it. */
export type WebSession = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number;
  user: { id: string } & Record<string, unknown>;
};

/** Where the site's Supabase client keeps its session: `sb-<project ref>-auth-token`. */
export function siteAuthKey(url: string = SUPABASE_URL): string {
  const ref = /^https:\/\/([^.]+)\./.exec(url)?.[1] ?? '';
  return `sb-${ref}-auth-token`;
}

/** The session with `expires_at` filled in, as supabase-js stores it. */
export function withExpiry(session: WebSession, now: number = Date.now()): WebSession {
  return session.expires_at ? session : { ...session, expires_at: Math.floor(now / 1000) + session.expires_in };
}

/** True when `value` is a session for `userId` that the web view can use. */
export function isSessionFor(value: unknown, userId: string): value is WebSession {
  const session = value as Partial<WebSession> | null;
  return (
    !!session &&
    typeof session.access_token === 'string' &&
    typeof session.refresh_token === 'string' &&
    typeof session.expires_in === 'number' &&
    session.user?.id === userId
  );
}

/**
 * Script that signs the page in: it stores the session where the site's client reads it and
 * reloads. ES5, as the bridge. Runs on simplytk.com only, and only when no session is stored,
 * so it never replaces a sign-in the page already has.
 */
export function signInScript(session: WebSession, siteHosts: readonly string[], key: string = siteAuthKey()): string {
  return `(function () {
  try {
    if (${JSON.stringify(siteHosts)}.indexOf(location.hostname) === -1) return;
    if (localStorage.getItem(${JSON.stringify(key)})) return;
    localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(withExpiry(session)))});
    location.reload();
  } catch (e) {}
})();
true;`;
}

/** One sign-in at a time per student, shared by every web view open at once. */
const pending = new Map<string, { at: number; session: Promise<WebSession | null> }>();
const REUSE_MS = 60_000;

/**
 * A new session for the web views, separate from the app's (docs/app-api.md, web-session).
 * The site makes a one-time token, and the phone trades it with Supabase, so the app's own
 * refresh token is never shared. Null when the account has no email or anything fails: the
 * page then stays as it is, signed out.
 */
export function webSessionFor(userId: string, now: number = Date.now()): Promise<WebSession | null> {
  const recent = pending.get(userId);
  if (recent && now - recent.at < REUSE_MS) return recent.session;
  const session = mint(userId);
  pending.set(userId, { at: now, session });
  return session;
}

async function mint(userId: string): Promise<WebSession | null> {
  try {
    const { tokenHash } = await call<{ tokenHash: string }>('POST', '/api/app/web-session');
    if (!tokenHash) return null;
    const response = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'magiclink', token_hash: tokenHash }),
    });
    if (!response.ok) return null;
    const session: unknown = await response.json();
    return isSessionFor(session, userId) ? session : null;
  } catch {
    return null;
  }
}

/** Forget the shared sign-ins (tests). */
export function resetWebSessionsForTests() {
  pending.clear();
}
