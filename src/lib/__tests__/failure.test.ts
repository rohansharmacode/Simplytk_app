import {
  describeFailure,
  FORBIDDEN_TEXT,
  GENERIC_TEXT,
  MISSING_TEXT,
  OFFLINE_TEXT,
  SERVER_TEXT,
  SIGNED_OUT_TEXT,
} from '@/lib/failure';

function named(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

describe('describeFailure', () => {
  it('turns a route the site does not serve yet into the website fallback', () => {
    expect(describeFailure(named('SiteApiMissing', '/api/app/clans/join is not on simplytk.com yet'))).toEqual({
      text: MISSING_TEXT,
      missing: true,
    });
  });

  it('never shows an API path', () => {
    for (const failure of [
      named('SiteApiMissing', '/api/app/community/vote is not on simplytk.com yet'),
      new Error('/api/app/friends/search answered badly.'),
      named('SiteApiUnreadable', '/api/app/clans answered with a page, not data'),
    ]) {
      expect(describeFailure(failure).text).not.toMatch(/\/api\//);
    }
  });

  it('reads a network fault as a connection problem', () => {
    expect(describeFailure(new TypeError('Network request failed'))).toEqual({ text: OFFLINE_TEXT, missing: false });
    expect(describeFailure(new TypeError('Failed to fetch')).text).toBe(OFFLINE_TEXT);
    expect(describeFailure(new Error('The request timed out')).text).toBe(OFFLINE_TEXT);
  });

  it('reads a page in place of data (a Wi-Fi login page) as a connection problem', () => {
    expect(describeFailure(named('SiteApiUnreadable', '/api/app/clans answered with a page, not data')).text).toBe(OFFLINE_TEXT);
  });

  it('gives a fixed sentence for a bare status', () => {
    expect(describeFailure(new Error('Request failed (500)')).text).toBe(SERVER_TEXT);
    expect(describeFailure(new Error('Request failed (503)')).text).toBe(SERVER_TEXT);
    expect(describeFailure(new Error('Request failed (401)')).text).toBe(SIGNED_OUT_TEXT);
    expect(describeFailure(new Error('Request failed (403)')).text).toBe(FORBIDDEN_TEXT);
    expect(describeFailure(new Error('Request failed (409)')).text).toBe(GENERIC_TEXT);
  });

  it('keeps the site’s own sentences', () => {
    expect(describeFailure(new Error('Keep the title under 140 characters.')).text).toBe('Keep the title under 140 characters.');
    expect(describeFailure(new Error('That clan is full.')).text).toBe('That clan is full.');
    expect(describeFailure(new Error('Slow down a little!')).text).toBe('Slow down a little!');
  });

  it('hides a program’s errors', () => {
    expect(describeFailure(new TypeError("undefined is not an object (evaluating 'a.b')")).text).toBe(GENERIC_TEXT);
    expect(describeFailure(new Error('JSON Parse error: Unexpected character: <')).text).toBe(GENERIC_TEXT);
    expect(describeFailure(new Error('SyntaxError: bad token.')).text).toBe(GENERIC_TEXT);
    expect(describeFailure(new Error('')).text).toBe(GENERIC_TEXT);
    expect(describeFailure(undefined).text).toBe(GENERIC_TEXT);
    expect(describeFailure({ code: '42P01' }).text).toBe(GENERIC_TEXT);
  });

  it('reads a thrown string like a message', () => {
    expect(describeFailure('That is you.').text).toBe('That is you.');
  });

  it('shows the site refusal in its own words, and maps its status otherwise', () => {
    const site = (message: string, status: number) => Object.assign(new Error(message), { name: 'SiteApiError', status });
    expect(describeFailure(site('Username taken', 400)).text).toBe('Username taken');
    expect(describeFailure(site('Unauthorized', 401)).text).toBe(SIGNED_OUT_TEXT);
    expect(describeFailure(site('Only clan leaders can invite.', 403)).text).toBe('Only clan leaders can invite.');
    expect(describeFailure(site('Forbidden', 403)).text).toBe(FORBIDDEN_TEXT);
    expect(describeFailure(site('', 403)).text).toBe(FORBIDDEN_TEXT);
    expect(describeFailure(site('Request failed (403)', 403)).text).toBe(FORBIDDEN_TEXT);
    expect(describeFailure(site('Database said no', 500)).text).toBe(SERVER_TEXT);
    expect(describeFailure(site('Request failed (400)', 400)).text).toBe(GENERIC_TEXT);
    expect(describeFailure(site('/api/app/clans is busy', 409)).text).toBe(GENERIC_TEXT);
  });

  it('writes no em dashes', () => {
    for (const text of [MISSING_TEXT, OFFLINE_TEXT, SERVER_TEXT, SIGNED_OUT_TEXT, GENERIC_TEXT]) {
      expect(text).not.toContain(String.fromCharCode(0x2014));
    }
  });
});
