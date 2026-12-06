import { LAUNCH_PASS_KICKER, launchPassLine } from '@/lib/launch-pass';
import { ensureLaunchPass, resetLaunchPassForTests } from '@/lib/launch-pass/store';
import { claimLaunchPass, SiteApiMissing, type LaunchPass } from '@/lib/site-api';

jest.mock('@/lib/site-api', () => {
  const actual = jest.requireActual('@/lib/site-api');
  return { ...actual, claimLaunchPass: jest.fn() };
});
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));

const claim = claimLaunchPass as jest.Mock;

const NOW = new Date('2026-12-09T12:00:00Z');
const ENDS = '2026-12-16T12:00:00.000Z';
const held: LaunchPass = { eligible: false, claimed: true, remaining: 42, expiresAt: ENDS };

describe('launchPassLine', () => {
  it('says the day the free week ends while it runs', () => {
    expect(launchPassLine(held, NOW)).toBe('Your free week of simplytk+ ends Wednesday 16 December.');
  });

  it('says nothing without a seat, once the seats are gone, or after the week', () => {
    expect(launchPassLine(null, NOW)).toBeNull();
    expect(launchPassLine({ eligible: true, claimed: false, remaining: 3, expiresAt: null }, NOW)).toBeNull();
    expect(launchPassLine({ eligible: false, claimed: false, remaining: 0, expiresAt: null }, NOW)).toBeNull();
    expect(launchPassLine({ ...held, expiresAt: null }, NOW)).toBeNull();
    expect(launchPassLine(held, new Date('2026-12-16T12:00:01Z'))).toBeNull();
    expect(launchPassLine({ ...held, expiresAt: 'soon' }, NOW)).toBeNull();
  });

  it('sells nothing: no price, plan, purchase or link (App Store guideline 3.1.1)', () => {
    for (const text of [launchPassLine(held, NOW) ?? '', LAUNCH_PASS_KICKER]) {
      expect(text).not.toMatch(/£|\$|price|buy|upgrade|subscribe|plan|pricing|checkout|https?:|simplytk\.com/i);
      expect(text).not.toMatch(/\u2014/);
    }
  });
});

describe('ensureLaunchPass', () => {
  beforeEach(() => {
    resetLaunchPassForTests();
    claim.mockReset();
  });

  it('claims once per account each run', async () => {
    claim.mockResolvedValue(held);
    await ensureLaunchPass('a');
    await ensureLaunchPass('a');
    expect(claim).toHaveBeenCalledTimes(1);
    await ensureLaunchPass('b');
    expect(claim).toHaveBeenCalledTimes(2);
  });

  it('claims nothing signed out', async () => {
    await ensureLaunchPass(null);
    expect(claim).not.toHaveBeenCalled();
  });

  it('tries again after a failure, but not when the site lacks the route', async () => {
    claim.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(held);
    await ensureLaunchPass('a');
    await ensureLaunchPass('a');
    expect(claim).toHaveBeenCalledTimes(2);

    claim.mockReset().mockRejectedValue(new SiteApiMissing('/api/app/launch-pass'));
    await ensureLaunchPass('c');
    await ensureLaunchPass('c');
    expect(claim).toHaveBeenCalledTimes(1);
  });
});
