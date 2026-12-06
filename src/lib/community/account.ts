import type { PublicProfile } from '@/lib/site-api';

/**
 * Account settings' rules and wording, the same as the website's /dashboard/settings
 * (src/lib/account.ts, src/lib/profile.ts and src/lib/username-moderation.ts there).
 */

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
export const HEADLINE_MAX = 80;
export const RENAME_COOLDOWN_DAYS = 30;

/** Null when a username may be sent; the site also screens it. */
export function usernameProblem(raw: string): string | null {
  return USERNAME_PATTERN.test(raw.trim()) ? null : 'Usernames are 3 to 20 letters, numbers or underscores.';
}

export function headlineProblem(raw: string): string | null {
  return raw.trim().length > HEADLINE_MAX ? `Keep your headline to ${HEADLINE_MAX} characters or fewer.` : null;
}

/** When the next rename is allowed, in words, or null when it is allowed now. */
export function renameWait(changedAt: string | null, now: Date): string | null {
  if (!changedAt) return null;
  const last = new Date(changedAt).getTime();
  if (!Number.isFinite(last)) return null;
  const available = new Date(last + RENAME_COOLDOWN_DAYS * 86_400_000);
  if (available.getTime() <= now.getTime()) return null;
  return `You can change it again on ${available.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
}

/** The platforms a profile may link to, in the site's order. */
export const PROFILE_LINK_PLATFORMS = [
  { key: 'github', label: 'GitHub', placeholder: 'github.com/you' },
  { key: 'instagram', label: 'Instagram', placeholder: '@you' },
  { key: 'x', label: 'X', placeholder: '@you' },
  { key: 'youtube', label: 'YouTube', placeholder: '@you' },
  { key: 'website', label: 'Website', placeholder: 'https://' },
] as const;

/** The typed word that confirms deleting the account. */
export const DELETE_WORD = 'DELETE';

export function deleteConfirmed(typed: string): boolean {
  return typed.trim() === DELETE_WORD;
}

/** A typed date of birth for the 18 and over check, or what is wrong with it. */
export function birthDateFrom(
  day: string,
  month: string,
  year: string,
): { day: number; month: number; year: number } | { error: string } {
  const d = Number(day.trim());
  const m = Number(month.trim());
  const y = Number(year.trim());
  if (![d, m, y].every(Number.isInteger) || y < 1900 || m < 1 || m > 12 || d < 1) {
    return { error: 'Enter your date of birth as day, month and year.' };
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCDate() !== d) return { error: 'That date does not exist.' };
  return { day: d, month: m, year: y };
}

/** "Joined March 2026", month and year only, as the site dates a profile. */
export function joinedLine(joined: string | null): string | null {
  if (!joined) return null;
  const date = new Date(joined);
  if (!Number.isFinite(date.getTime())) return null;
  return `Joined ${date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`;
}

/** True when a public profile has nothing on it but a name. */
export function isEmptyProfile(view: PublicProfile): boolean {
  return !view.games && !view.cv && !view.streak && view.links.length === 0 && !view.university;
}

/** "#120 of 4,812 players · 6 games", a profile's place across the drills. */
export function gamesLine(games: NonNullable<PublicProfile['games']>): string {
  const played = `${games.gamesPlayed} ${games.gamesPlayed === 1 ? 'game' : 'games'}`;
  return `#${games.rank.toLocaleString('en-GB')} of ${games.players.toLocaleString('en-GB')} players · ${played}`;
}

/** The site's 404 for a name with no published profile. */
export function isNoProfile(message: string | null | undefined): boolean {
  return !!message && /no(body has a)? public profile/i.test(message);
}
