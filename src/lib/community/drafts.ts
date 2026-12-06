/**
 * Unsent community writing, kept in memory so a back swipe (which unmounts the screen) does
 * not lose it: the new post's title and body, and each post's unsent comment. Sign-out
 * clears it all, so the next student on the phone never finds the last one's words.
 */

export type PostDraft = { title: string; body: string };

const EMPTY_POST: PostDraft = { title: '', body: '' };

let post: PostDraft = EMPTY_POST;
const comments = new Map<string, string>();

export function getPostDraft(): PostDraft {
  return post;
}

export function setPostDraft(patch: Partial<PostDraft>) {
  post = { ...post, ...patch };
}

export function clearPostDraft() {
  post = EMPTY_POST;
}

export function getCommentDraft(postId: string): string {
  return comments.get(postId) ?? '';
}

export function setCommentDraft(postId: string, text: string) {
  if (text.trim()) comments.set(postId, text);
  else comments.delete(postId);
}

/** On sign-out or a change of student. */
export function clearCommunityDrafts() {
  post = EMPTY_POST;
  comments.clear();
}

/**
 * What the comment box keeps once `sent` has posted, given its text now (`latest`). Text
 * typed while it was sending stays; the sent text goes, so a second tap can't post it again.
 * If the student changed the sent part meanwhile, the box is theirs and is left alone.
 */
export function afterSend(latest: string, sent: string): string {
  if (latest.trim() === sent.trim()) return '';
  if (latest.startsWith(sent)) return latest.slice(sent.length).replace(/^\s+/, '');
  return latest;
}
