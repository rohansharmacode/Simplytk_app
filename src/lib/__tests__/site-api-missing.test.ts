import { call, SiteApiMissing } from '@/lib/site-api';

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
});
