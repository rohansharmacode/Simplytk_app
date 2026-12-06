import { getCommentDraft, setCommentDraft } from '../community/drafts';
import { getSession, setSessionForTests, signOut } from '../session';
import { supabase, type Session } from '../supabase';

jest.mock('../supabase', () => ({
  supabase: { auth: { signOut: jest.fn(async () => ({ error: null })) } },
}));
jest.mock('../push', () => ({ forgetPushToken: jest.fn(async () => undefined) }));

const student = { user: { id: 'u1' } } as Session;

beforeEach(() => {
  jest.clearAllMocks();
  setSessionForTests(student);
});

describe('signOut', () => {
  it('signs this phone out locally, so a failed request cannot keep the session', async () => {
    jest.mocked(supabase.auth.signOut).mockResolvedValueOnce({ error: new Error('Failed to fetch') } as never);
    await signOut();
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(getSession()).toBeNull();
  });

  it('still signs out when the push token cannot come off the account', async () => {
    // Under Jest the push module's dynamic import rejects, like a failed request would.
    await signOut();
    expect(getSession()).toBeNull();
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('clears the student’s unsent comments', async () => {
    setCommentDraft('p1', 'Half a thought');
    await signOut();
    expect(getCommentDraft('p1')).toBe('');
  });
});
