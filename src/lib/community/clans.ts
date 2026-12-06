/**
 * Clans' wording, as the website's /clans shows it (src/lib/clans.ts and
 * src/lib/points-scale.ts there).
 */

/** The site stores points raw and shows them ten times bigger. */
export const POINT_SCALE = 10;

export function displayPoints(raw: number): string {
  const shown = Math.round((Number.isFinite(raw) ? raw : 0) * POINT_SCALE);
  return shown.toLocaleString('en-GB');
}

export const CLAN_NAME_MIN = 3;
export const CLAN_NAME_MAX = 24;
const CLAN_NAME_PATTERN = /^[A-Za-z0-9 \-'&.]+$/;
const CLAN_NAME_RULES = `${CLAN_NAME_MIN} to ${CLAN_NAME_MAX} characters: letters, numbers, spaces and - ' & .`;

export function tidyClanName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/** Null when a name may be sent; the site also screens it for abuse. */
export function clanNameProblem(raw: string): string | null {
  const name = tidyClanName(raw);
  if (name.length < CLAN_NAME_MIN || name.length > CLAN_NAME_MAX || !CLAN_NAME_PATTERN.test(name)) {
    return `Clan names are ${CLAN_NAME_RULES}`;
  }
  if (name.toLowerCase().replace(/[^a-z0-9]/g, '').length < CLAN_NAME_MIN) {
    return `A clan name needs at least ${CLAN_NAME_MIN} letters or numbers.`;
  }
  return null;
}

const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const INVITE_LENGTH = 8;

/**
 * The invite code from whatever was pasted: the code in any case, with spaces or dashes,
 * or a whole invite link (simplytk.com/clans?join=CODE). Null when it cannot be one.
 */
export function inviteCodeFrom(input: string): string | null {
  let raw = input.trim();
  const fromLink = /[?&]join=([^&#\s]+)/i.exec(raw);
  if (fromLink) {
    try {
      raw = decodeURIComponent(fromLink[1]);
    } catch {
      return null;
    }
  }
  const code = raw.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== INVITE_LENGTH) return null;
  for (const ch of code) if (!INVITE_ALPHABET.includes(ch)) return null;
  return code;
}

export function inviteLink(origin: string, code: string): string {
  return `${origin.replace(/\/$/, '')}/clans?join=${code}`;
}

/** "3rd this week" or "Not placed yet", the line under the clan's name. */
export function clanPlaceLine(rank: number | null): string {
  if (rank == null) return 'Not placed yet this week';
  return `${ordinal(rank)} this week`;
}

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** "Ends Monday at midnight": the weekly tournament's end, in days and hours left. */
export function endsIn(endsAt: string, now: Date): string {
  const ms = new Date(endsAt).getTime() - now.getTime();
  if (!Number.isFinite(ms) || ms <= 0) return 'Ending now';
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 1) return 'Ends within the hour';
  if (hours < 48) return `Ends in ${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return `Ends in ${Math.floor(hours / 24)} days`;
}
