import { canSubmitOpening, contributionBody, submitFailure } from '../contributions';
import { SiteApiError, SiteApiMissing } from '../site-api';

jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));

describe('submitting an opening', () => {
  it('needs a link', () => {
    expect(canSubmitOpening('  ')).toBe(false);
    expect(canSubmitOpening('https://example.com/job')).toBe(true);
  });

  it('leaves empty optional fields out', () => {
    expect(contributionBody({ url: ' https://a.com/j ', notes: ' ', email: '' })).toEqual({ url: 'https://a.com/j' });
    expect(contributionBody({ url: 'https://a.com/j', notes: 'Closes Friday', email: 'me@x.com ' })).toEqual({
      url: 'https://a.com/j',
      notes: 'Closes Friday',
      email: 'me@x.com',
    });
  });

  it('shows the site’s own message, or the web form while the route is missing', () => {
    expect(submitFailure(new SiteApiError('Please enter a valid link.', 400))).toEqual({ kind: 'message', text: 'Please enter a valid link.' });
    expect(submitFailure(new SiteApiMissing('/api/app/contributions'))).toEqual({ kind: 'missing' });
    expect(submitFailure(new SiteApiError('boom', 500))).toEqual({ kind: 'message', text: 'Something went wrong. Please try again.' });
    expect(submitFailure(new TypeError('Network request failed')).kind).toBe('message');
  });
});
