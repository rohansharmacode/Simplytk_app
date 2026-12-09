import { SITE_ORIGIN } from '@/lib/site';

/**
 * Google sign-in, through the same Lovable Cloud sign-in broker the website uses
 * (`/~oauth/initiate`), since the project's Google provider is the one Lovable manages and
 * lives there, not in its auth service (`/auth/v1/authorize?provider=google` answers "missing
 * OAuth secret").
 *
 * The broker comes back to the app's own scheme, which an iOS auth session catches on any
 * iOS version with no associated-domain check. The broker only returns to addresses on the
 * project's Redirect URLs list, so this one must be on it (Lovable: Cloud, Users, Auth
 * settings, Advanced, Redirect URLs). Until it is, the broker shows "redirect_uri is not
 * allowed" in the sheet.
 */
export const GOOGLE_RETURN_URL = 'simplytk://auth-callback';

/** The broker's address for one sign-in, with `state` to match on the way back. */
export function googleSignInUrl(state: string): string {
  const params = new URLSearchParams({
    provider: 'google',
    redirect_uri: GOOGLE_RETURN_URL,
    state,
    // Always show the account chooser, as the website does: phones get shared too.
    prompt: 'select_account',
  });
  return `${SITE_ORIGIN}/~oauth/initiate?${params.toString()}`;
}

export type OAuthReturn =
  | { tokens: { access_token: string; refresh_token: string } }
  | { error: string };

/**
 * The query and fragment of a return address, read by hand. React Native's own `URL` stops a
 * fragment at the first `/` and parses custom schemes loosely, so it can drop a token.
 */
function returnValues(url: string): Map<string, string> | null {
  const values = new Map<string, string>();
  const hashAt = url.indexOf('#');
  const beforeHash = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = beforeHash.indexOf('?');
  const parts = [queryAt === -1 ? '' : beforeHash.slice(queryAt + 1), hashAt === -1 ? '' : url.slice(hashAt + 1)];
  try {
    for (const part of parts) {
      for (const pair of part.split('&')) {
        if (!pair) continue;
        const equals = pair.indexOf('=');
        const key = equals === -1 ? pair : pair.slice(0, equals);
        const value = equals === -1 ? '' : pair.slice(equals + 1);
        // The fragment wins over the query, as the broker puts the session there.
        values.set(decodeURIComponent(key.replace(/\+/g, ' ')), decodeURIComponent(value.replace(/\+/g, ' ')));
      }
    }
  } catch {
    return null;
  }
  return values;
}

/**
 * Reads the broker's return address. The answer can be in the query or the fragment, so
 * both are read. A state that doesn't match is refused, so a stray link can't sign anyone in.
 */
export function readOAuthReturn(url: string, expectedState: string): OAuthReturn {
  const values = /^[a-z][a-z0-9+.-]*:/i.test(url) ? returnValues(url) : null;
  if (!values) return { error: 'Google sign-in came back in a form the app doesn’t understand.' };
  const error = values.get('error');
  if (error) return { error: values.get('error_description') || 'Google sign-in didn’t finish. Try again.' };
  if (values.get('state') !== expectedState) return { error: 'Google sign-in didn’t match this request. Try again.' };
  const access = values.get('access_token');
  const refresh = values.get('refresh_token');
  if (!access || !refresh) return { error: 'Google sign-in came back without a session. Try again.' };
  return { tokens: { access_token: access, refresh_token: refresh } };
}

/** True for the broker's return to the app, which only the sign-in sheet should read. */
export function isOAuthReturn(url: string): boolean {
  return url.trim().toLowerCase().startsWith(GOOGLE_RETURN_URL);
}

/**
 * What to tell the person when the iOS sign-in sheet ends without a sign-in. A plain cancel
 * (ASWebAuthenticationSession error 1, or no error) says nothing; anything else is shown,
 * since otherwise the Google button looks like it did nothing.
 */
export function googleSessionError(error: string | null | undefined): string | null {
  if (!error) return null;
  if (/error 1\.\)|cancel/i.test(error)) return null;
  return `Google sign-in couldn’t open (${error}). Try again, or sign in another way.`;
}
