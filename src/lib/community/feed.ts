import type { CommunityComment, CommunityPost } from '@/lib/site-api';

/**
 * The community feed's wording and rules, the same as the website's /community
 * (src/lib/community/community.ts there). Posts and comments only: the app has no
 * private messages.
 */

export type CommunityCategory = { slug: string; name: string; staffOnly: boolean };

/** The site's categories, in its order. Only the team starts posts in Announcements. */
export const COMMUNITY_CATEGORIES: readonly CommunityCategory[] = [
  { slug: 'announcements', name: 'Announcements', staffOnly: true },
  { slug: 'wins', name: 'Wins', staffOnly: false },
  { slug: 'questions', name: 'Questions', staffOnly: false },
  { slug: 'oa-help', name: 'OA help', staffOnly: false },
  { slug: 'interviews', name: 'Interviews', staffOnly: false },
  { slug: 'ask-the-team', name: 'Ask the team', staffOnly: false },
];

export const COMMUNITY_PAGE_SIZE = 20;
export const TITLE_MIN = 4;
export const TITLE_MAX = 140;
export const BODY_MAX = 5000;
export const COMMENT_MAX = 2000;
export const REPORT_MAX = 300;
/** How deep replies indent; a deeper reply sits beside its parent. */
export const MAX_DEPTH = 3;

export function categoryName(slug: string): string {
  return COMMUNITY_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

/** The categories the caller may start a post in. */
export function postableCategories(staff: boolean): CommunityCategory[] {
  return COMMUNITY_CATEGORIES.filter((c) => staff || !c.staffOnly);
}

function clean(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Null when a post can be sent, else what to fix (the site's own sentences). */
export function postProblem(title: string, body: string): string | null {
  const t = clean(title).replace(/\s+/g, ' ');
  if (t.length < TITLE_MIN) return 'Give it a title.';
  if (t.length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`;
  if (clean(body).length > BODY_MAX) return `Keep it under ${BODY_MAX} characters.`;
  return null;
}

export function commentProblem(body: string): string | null {
  const text = clean(body);
  if (!text) return 'Write something first.';
  if (text.length > COMMENT_MAX) return `Keep it under ${COMMENT_MAX} characters.`;
  return null;
}

export function reportProblem(reason: string): string | null {
  const text = reason.trim();
  if (!text) return 'Say what is wrong with it.';
  if (text.length > REPORT_MAX) return `Keep it under ${REPORT_MAX} characters.`;
  return null;
}

/**
 * What stops the caller using the community, read from the site's refusal: an account
 * without a confirmed email (a phone-only one has none), or without a username yet.
 */
export function communityGate(message: string | null | undefined): 'email' | 'username' | null {
  if (!message) return null;
  if (/confirm your email/i.test(message)) return 'email';
  if (/pick a username/i.test(message)) return 'username';
  return null;
}

/** "Just now", "5m", "3h", "2d", then the date. */
export function timeAgo(iso: string, now: Date): string {
  const then = new Date(iso);
  const seconds = Math.max(0, (now.getTime() - then.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return '';
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 7 * 86_400) return `${Math.floor(seconds / 86_400)}d`;
  return then.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(then.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "Questions · rohan · 3h", the line over a post. */
export function postByline(post: Pick<CommunityPost, 'category' | 'author' | 'createdAt'>, now: Date): string {
  return [categoryName(post.category), post.author.username, timeAgo(post.createdAt, now)].filter(Boolean).join(' · ');
}

/** A like or unlike as the server answered it, applied to the item on screen. */
export function withVote<T extends { votes: number; voted: boolean }>(item: T, voted: boolean): T {
  if (item.voted === voted) return item;
  return { ...item, voted, votes: Math.max(0, item.votes + (voted ? 1 : -1)) };
}

/**
 * An item as shown while a like on it is on its way: the like the student asked for, even
 * when a reload that started before the like finished has since replaced the item.
 */
export function withPendingVote<T extends { votes: number; voted: boolean }>(item: T, pending: boolean | undefined): T {
  return pending === undefined ? item : withVote(item, pending);
}

export type LikeAnswers = {
  /** Taken when a load starts: the answers after it are the ones the load may predate. */
  since(): number;
  /** Keeps the server's answer to a like on `key`. */
  record(key: string, voted: boolean): void;
  /** `item` as loaded, with any answer on `key` that came after the load started. */
  apply<T extends { votes: number; voted: boolean }>(key: string, item: T, since: number): T;
};

/**
 * The server's answers to likes, so a load that started before a like finished can't put
 * back what the server said before it. The answer is the student's own vote, so applying
 * it to data that already counts it changes nothing.
 */
export function createLikeAnswers(): LikeAnswers {
  let count = 0;
  const answers = new Map<string, { voted: boolean; at: number }>();
  return {
    since: () => count,
    record(key, voted) {
      count += 1;
      answers.set(key, { voted, at: count });
    },
    apply(key, item, since) {
      const answer = answers.get(key);
      return answer && answer.at > since ? withVote(item, answer.voted) : item;
    },
  };
}

/** What to say after a post or comment is sent. */
export function sentMessage(held: boolean, what: 'post' | 'comment'): string | null {
  return held ? `Your ${what} waits for the simplytk team to check it before anyone else sees it.` : null;
}

export type ThreadedComment = CommunityComment & { depth: number };

/**
 * Comments in reading order: each followed by its replies, oldest first at every level.
 * A reply whose parent is missing shows at the top level rather than being dropped, and
 * depth stops at MAX_DEPTH so a long back and forth stays on the screen.
 */
export function threadComments(comments: readonly CommunityComment[]): ThreadedComment[] {
  const byTime = [...comments].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const ids = new Set(byTime.map((c) => c.id));
  const children = new Map<string, CommunityComment[]>();
  const roots: CommunityComment[] = [];
  for (const comment of byTime) {
    if (comment.parentId && ids.has(comment.parentId) && comment.parentId !== comment.id) {
      const list = children.get(comment.parentId) ?? [];
      list.push(comment);
      children.set(comment.parentId, list);
    } else {
      roots.push(comment);
    }
  }
  const out: ThreadedComment[] = [];
  const seen = new Set<string>();
  const walk = (comment: CommunityComment, depth: number) => {
    if (seen.has(comment.id)) return;
    seen.add(comment.id);
    out.push({ ...comment, depth: Math.min(depth, MAX_DEPTH) });
    for (const reply of children.get(comment.id) ?? []) walk(reply, depth + 1);
  };
  for (const root of roots) walk(root, 0);
  // Replies caught in a loop of parents still show.
  for (const comment of byTime) walk(comment, 0);
  return out;
}
