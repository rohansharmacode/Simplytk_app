import type { FriendCounts, FriendSummary } from '@/lib/site-api';

/** Friends' wording, as the website's /dashboard/friends shows it (src/lib/friends.ts there). */

/** Friends pinned to the top, at most. */
export const MAX_PINS = 6;

/** Usernames are searched by prefix from two characters. */
export function searchTerm(input: string): string | null {
  const term = input.trim().replace(/^@/, '');
  return term.length >= 2 ? term : null;
}

/** "4 applied · 1 in progress · 1 offer", or that nothing is sent yet. */
export function countsLine(counts: FriendCounts): string {
  if (!counts.applied) return 'No applications sent yet';
  const parts = [`${counts.applied} applied`];
  if (counts.inProgress) parts.push(`${counts.inProgress} in progress`);
  if (counts.offers) parts.push(`${counts.offers} ${counts.offers === 1 ? 'offer' : 'offers'}`);
  return parts.join(' · ');
}

/** Pinned first, then by name, as the site lists them. */
export function sortFriends(friends: readonly FriendSummary[]): FriendSummary[] {
  return [...friends].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.username.localeCompare(b.username));
}

export function pinnedCount(friends: readonly FriendSummary[]): number {
  return friends.filter((f) => f.pinned).length;
}

/** What a sent request turned into. */
export function requestSentMessage(username: string, status: 'pending' | 'accepted'): string {
  return status === 'accepted' ? `You and ${username} are friends now.` : `Request sent to ${username}.`;
}

/**
 * The member a username belongs to, from a search's results. Search is by prefix, so only an
 * exact match (any letter case) counts; null when they aren't in it (it leaves out the student).
 */
export function memberIdFor(results: readonly { userId: string; username: string }[], username: string): string | null {
  const wanted = username.trim().replace(/^@/, '').toLowerCase();
  return results.find((r) => r.username.toLowerCase() === wanted)?.userId ?? null;
}

/** The confirm before blocking someone. */
export function blockPrompt(username: string): { title: string; message: string } {
  return {
    title: `Block ${username}?`,
    message: 'You will not see each other’s posts, comments or profile. They are not told.',
  };
}
