import { call, SiteApiMissing, SiteApiUnreadable } from '@/lib/site-api';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn(async () => ({ data: { session: null } })) } } }));

function reply(status: number, contentType: string, body: string) {
  global.fetch = jest.fn(async () => new Response(body, { status, headers: { 'content-type': contentType } })) as jest.Mock;
}

describe('a site route that is not deployed yet', () => {
  it('reads the HTML 404 page as missing', async () => {
    reply(404, 'text/html', '<html></html>');
    await expect(call('GET', '/api/app/clans')).rejects.toBeInstanceOf(SiteApiMissing);
  });

  it('reads the JSON 406 "Only HTML requests" answer as missing', async () => {
    reply(406, 'application/json', JSON.stringify({ error: 'Only HTML requests are supported here' }));
    await expect(call('GET', '/api/app/clans')).rejects.toBeInstanceOf(SiteApiMissing);
  });

  it('keeps a real route error as an error', async () => {
    reply(400, 'application/json', JSON.stringify({ error: 'Give it a title.' }));
    await expect(call('POST', '/api/app/community/post', {})).rejects.toThrow('Give it a title.');
  });

  it('reads an HTML 404 to a POST or DELETE as missing', async () => {
    reply(404, 'text/html', '<html></html>');
    await expect(call('POST', '/api/app/community/vote', { id: 'x' })).rejects.toBeInstanceOf(SiteApiMissing);
    reply(404, 'text/html', '<html></html>');
    await expect(call('DELETE', '/api/app/push-token', { token: 'x' })).rejects.toBeInstanceOf(SiteApiMissing);
  });

  it('reads a 405 page (the route is live for GET only) as missing', async () => {
    reply(405, 'text/html', '');
    await expect(call('POST', '/api/app/clans/leave', {})).rejects.toBeInstanceOf(SiteApiMissing);
  });

  it('keeps a JSON 406 to a POST as missing', async () => {
    reply(406, 'application/json', JSON.stringify({ error: 'Only HTML requests are supported here' }));
    await expect(call('POST', '/api/app/account/delete', {})).rejects.toBeInstanceOf(SiteApiMissing);
  });
});

describe('a success that is not the site’s data', () => {
  it('throws on a 200 page (a Wi-Fi login page) instead of returning nothing', async () => {
    reply(200, 'text/html', '<html>Sign in to the Wi-Fi</html>');
    await expect(call('GET', '/api/app/clans')).rejects.toBeInstanceOf(SiteApiUnreadable);
  });

  it('throws on JSON that does not parse', async () => {
    reply(200, 'application/json', '<html>');
    await expect(call('GET', '/api/app/clans')).rejects.toBeInstanceOf(SiteApiUnreadable);
  });

  it('still reads good JSON', async () => {
    reply(200, 'application/json; charset=utf-8', JSON.stringify({ ok: true }));
    await expect(call('GET', '/api/app/clans')).resolves.toEqual({ ok: true });
  });
});
