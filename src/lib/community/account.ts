import type { PublicProfile } from '@/lib/site-api';

/**
 * Account settings' rules and wording, the same as the website's /dashboard/settings
 * (src/lib/account.ts, src/lib/profile.ts and src/lib/username-moderation.ts there).
 */

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
export const USERNAME_MAX = 20;
export const HEADLINE_MAX = 80;
export const RENAME_COOLDOWN_DAYS = 30;

/** The site's USERNAME_FORMAT_MESSAGE. */
export const USERNAME_FORMAT_MESSAGE =
  'Usernames are 3 to 20 characters: letters, numbers and underscores only, no spaces. Join words with an underscore, like first_last.';
const RESERVED_MESSAGE = 'That username is reserved. Pick another one.';

// The site's impersonation guard (src/lib/text-moderation.ts there). Its list of abusive terms
// is left to the site, which screens every name it is sent and answers with its own message.
const RESERVED_SUBSTRINGS = ['simplytk', 'tanuj', 'kakumani'];
const RESERVED_SEGMENTS = new Set(['admin', 'administrator', 'moderator', 'support', 'staff', 'official', 'system']);
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '6': 'g', '7': 't', '8': 'b', '9': 'g' };

/** Lowercase, digits read as the letters they stand in for, everything else dropped. */
function normaliseLetters(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase()) {
    const mapped = LEET[ch] ?? ch;
    if (mapped >= 'a' && mapped <= 'z') out += mapped;
  }
  return out;
}

/**
 * Null when a username may be sent, otherwise why not, in the site's words. The site checks
 * again, and alone knows whether the name is taken: it answers "That username is taken, try
 * another one." and limits how often it is asked, so the app never looks names up itself.
 */
export function usernameProblem(raw: string): string | null {
  const username = raw.trim();
  if (!USERNAME_PATTERN.test(username)) return USERNAME_FORMAT_MESSAGE;
  const whole = normaliseLetters(username);
  if (RESERVED_SUBSTRINGS.some((reserved) => whole.includes(reserved))) return RESERVED_MESSAGE;
  const segments = username.toLowerCase().split('_').map(normaliseLetters).filter(Boolean);
  if (segments.some((segment) => RESERVED_SEGMENTS.has(segment))) return RESERVED_MESSAGE;
  return null;
}

/** True when a typed username is the one already saved, so saving it would change nothing. */
export function sameUsername(current: string | null, typed: string): boolean {
  return current !== null && current === typed.trim();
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
