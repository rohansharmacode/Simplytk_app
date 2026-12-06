import type { LaunchPass } from '@/lib/site-api';

/**
 * The app launch offer: the first 100 accounts to claim from the app get a free week of
 * simplytk+ (the site's pass). Home claims it once signed in and says when the week ends.
 *
 * The iOS app sells nothing (App Store guideline 3.1.1), so nothing here names a price, a plan
 * to buy or a link to one, on any platform: the week is a gift, and when it ends the line goes.
 */

/** "Wednesday 16 December", the day the week ends, in the phone's own zone. */
export function launchPassEndDay(expiresAt: string): string {
  return new Date(expiresAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Home's line while this account's free week runs, else null. */
export function launchPassLine(pass: LaunchPass | null | undefined, now: Date): string | null {
  if (!pass?.claimed || !pass.expiresAt) return null;
  const ends = Date.parse(pass.expiresAt);
  if (!Number.isFinite(ends) || ends <= now.getTime()) return null;
  return `Your free week of simplytk+ ends ${launchPassEndDay(pass.expiresAt)}.`;
}

/** The label above that line. */
export const LAUNCH_PASS_KICKER = 'One of the first 100 on the app';
