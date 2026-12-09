/// <reference types="node" />

import vm from 'node:vm';

import { isSessionFor, resetWebSessionsForTests, siteAuthKey, signInScript, webSessionFor, withExpiry, type WebSession } from '../web-session';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })) } } }));

const ME = 'user-1';
const SESSION: WebSession = {
  access_token: 'access',
  refresh_token: 'refresh',
  token_type: 'bearer',
  expires_in: 3600,
  user: { id: ME },
};
const HOSTS = ['simplytk.com', 'www.simplytk.com'];

/** Run the script with a fake page: its hostname and storage, and whether it reloaded. */
function run(script: string, hostname: string, storage: Record<string, string> = {}) {
  let reloaded = false;
  const localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => {
      storage[key] = value;
    },
  };
  vm.runInNewContext(script, { localStorage, location: { hostname, reload: () => (reloaded = true) } });
  return { storage, reloaded };
}

describe('web view sign-in', () => {
  afterEach(() => {
    resetWebSessionsForTests();
    jest.restoreAllMocks();
  });

  it('names the site client storage key from the project url', () => {
    expect(siteAuthKey('https://kfrlrioicoltydcmkpoi.supabase.co')).toBe('sb-kfrlrioicoltydcmkpoi-auth-token');
  });

  it('fills in expires_at as supabase-js stores it', () => {
    expect(withExpiry(SESSION, 1_000_000).expires_at).toBe(1000 + 3600);
    expect(withExpiry({ ...SESSION, expires_at: 5 }).expires_at).toBe(5);
  });

  it('only accepts a session for the same student', () => {
    expect(isSessionFor(SESSION, ME)).toBe(true);
    expect(isSessionFor(SESSION, 'someone-else')).toBe(false);
    expect(isSessionFor({ error: 'bad' }, ME)).toBe(false);
  });

  it('stores the session on the site and reloads', () => {
    const key = siteAuthKey();
    const { storage, reloaded } = run(signInScript(SESSION, HOSTS), 'simplytk.com');
    expect(reloaded).toBe(true);
    expect(JSON.parse(storage[key])).toMatchObject({ access_token: 'access', refresh_token: 'refresh', user: { id: ME } });
  });

  it('leaves another site and an existing sign-in alone', () => {
    const key = siteAuthKey();
    expect(run(signInScript(SESSION, HOSTS), 'evil.example')).toEqual({ storage: {}, reloaded: false });
    const kept = run(signInScript(SESSION, HOSTS), 'simplytk.com', { [key]: 'mine' });
    expect(kept).toEqual({ storage: { [key]: 'mine' }, reloaded: false });
  });

  it('trades the site token with Supabase from the phone, once for every web view', async () => {
    const fetchMock = jest.fn(async (url: string) =>
      url.endsWith('/api/app/web-session')
        ? new Response(JSON.stringify({ tokenHash: 'hash' }), { status: 200, headers: { 'content-type': 'application/json' } })
        : new Response(JSON.stringify(SESSION), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    global.fetch = fetchMock as unknown as typeof fetch;
    const [a, b] = await Promise.all([webSessionFor(ME), webSessionFor(ME)]);
    expect(a).toEqual(SESSION);
    expect(b).toBe(a);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const verify = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(verify[0]).toMatch(/\/auth\/v1\/verify$/);
    expect(JSON.parse(verify[1].body as string)).toEqual({ type: 'magiclink', token_hash: 'hash' });
  });

  it('gives up quietly when the account has no email', async () => {
    global.fetch = jest.fn(
      async () => new Response(JSON.stringify({ error: 'no email' }), { status: 409, headers: { 'content-type': 'application/json' } }),
    ) as unknown as typeof fetch;
    await expect(webSessionFor(ME)).resolves.toBeNull();
  });
});
