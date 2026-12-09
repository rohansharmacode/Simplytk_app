import { describeFailure } from '@/lib/failure';
import { blockPrompt, memberIdFor } from '@/lib/community/friends';
import { blockMember, getBlocks, SiteApiMissing, unblockMember } from '@/lib/site-api';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })) } } }));

function reply(status: number, body: unknown, contentType = 'application/json') {
  const fetchMock = jest.fn(
    async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': contentType } }),
  );
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

function sent(fetchMock: jest.Mock) {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url, method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined };
}

describe('blocking a member', () => {
  it('posts the user id to /api/app/blocks', async () => {
    const fetchMock = reply(200, { ok: true, blocked: true });
    await expect(blockMember('u-1')).resolves.toEqual({ ok: true, blocked: true });
    expect(sent(fetchMock)).toMatchObject({ method: 'POST', body: { userId: 'u-1' } });
    expect(sent(fetchMock).url).toMatch(/\/api\/app\/blocks$/);
  });

  it('unblocks through POST /api/app/blocks/remove', async () => {
    const fetchMock = reply(200, { ok: true, blocked: false });
    await expect(unblockMember('u-1')).resolves.toEqual({ ok: true, blocked: false });
    expect(sent(fetchMock)).toMatchObject({ method: 'POST', body: { userId: 'u-1' } });
    expect(sent(fetchMock).url).toMatch(/\/api\/app\/blocks\/remove$/);
  });

  it('reads the list of blocks', async () => {
    const blocks = [{ userId: 'u-1', username: 'ana', createdAt: '2026-12-01T00:00:00Z' }];
    const fetchMock = reply(200, { blocks });
    await expect(getBlocks()).resolves.toEqual({ blocks });
    expect(sent(fetchMock).method).toBe('GET');
  });

  it('shows the site’s refusal as it is', async () => {
    reply(400, { error: 'You cannot block yourself.' });
    const failure = await blockMember('me').catch((e: unknown) => e);
    expect(describeFailure(failure)).toEqual({ text: 'You cannot block yourself.', missing: false });
  });

  it('reads a route that is not live yet as missing', async () => {
    reply(406, { error: 'Only HTML requests are supported here' });
    await expect(blockMember('u-1')).rejects.toBeInstanceOf(SiteApiMissing);
    reply(404, '<html></html>', 'text/html');
    const failure = await unblockMember('u-1').catch((e: unknown) => e);
    expect(describeFailure(failure).missing).toBe(true);
  });
});

describe('memberIdFor', () => {
  const results = [
    { userId: 'a', username: 'Ana' },
    { userId: 'b', username: 'Anabel' },
  ];

  it('finds the exact username in any letter case', () => {
    expect(memberIdFor(results, 'ana')).toBe('a');
    expect(memberIdFor(results, '@ANABEL')).toBe('b');
  });

  it('ignores a prefix match', () => {
    expect(memberIdFor(results, 'an')).toBeNull();
    expect(memberIdFor([], 'ana')).toBeNull();
  });
});

describe('blockPrompt', () => {
  it('names the member and says they are not told', () => {
    expect(blockPrompt('ana')).toEqual({
      title: 'Block ana?',
      message: 'You will not see each other’s posts, comments or profile. They are not told.',
    });
  });
});
