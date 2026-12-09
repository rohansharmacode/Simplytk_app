import {
  birthDateFrom,
  deleteConfirmed,
  gamesLine,
  headlineProblem,
  isEmptyProfile,
  isNoProfile,
  joinedLine,
  renameWait,
  usernameProblem,
} from '@/lib/community/account';
import { clanNameProblem, clanPlaceLine, displayPoints, endsIn, inviteCodeFrom, inviteLink, ordinal } from '@/lib/community/clans';
import {
  categoryName,
  commentProblem,
  createLikeAnswers,
  communityGate,
  postableCategories,
  postByline,
  postProblem,
  reportProblem,
  sentMessage,
  threadComments,
  timeAgo,
  withPendingVote,
  withVote,
} from '@/lib/community/feed';
import { countsLine, requestSentMessage, searchTerm, sortFriends } from '@/lib/community/friends';
import type { CommunityComment, FriendSummary, PublicProfile } from '@/lib/site-api';

const NOW = new Date('2026-12-06T12:00:00Z');
const author = { userId: 'u1', username: 'rohan', points: 3, staff: false };

const comment = (id: string, parentId: string | null, minute: number): CommunityComment => ({
  id,
  postId: 'p1',
  parentId,
  body: id,
  author,
  createdAt: `2026-12-06T10:${String(minute).padStart(2, '0')}:00Z`,
  votes: 0,
  voted: false,
  status: 'visible',
});

describe('community feed', () => {
  it('names categories and keeps Announcements for the team', () => {
    expect(categoryName('oa-help')).toBe('OA help');
    expect(categoryName('mystery')).toBe('mystery');
    expect(postableCategories(false).map((c) => c.slug)).not.toContain('announcements');
    expect(postableCategories(true).map((c) => c.slug)).toContain('announcements');
  });

  it('checks posts, comments and reports as the site does', () => {
    expect(postProblem('Hi', '')).toBe('Give it a title.');
    expect(postProblem('x'.repeat(141), '')).toBe('Keep the title under 140 characters.');
    expect(postProblem('Which spring weeks?', 'y'.repeat(5001))).toBe('Keep it under 5000 characters.');
    expect(postProblem('Which spring weeks?', '')).toBeNull();
    expect(commentProblem('   ')).toBe('Write something first.');
    expect(commentProblem('Good luck')).toBeNull();
    expect(reportProblem('')).toBe('Say what is wrong with it.');
    expect(reportProblem('Spam')).toBeNull();
  });

  it('reads the site’s refusals that need the student to act', () => {
    expect(communityGate('Confirm your email first. Check your inbox for the confirmation email.')).toBe('email');
    expect(communityGate('Pick a username first.')).toBe('username');
    expect(communityGate('Slow down a little')).toBeNull();
    expect(communityGate(null)).toBeNull();
  });

  it('says how long ago', () => {
    expect(timeAgo('2026-12-06T11:59:30Z', NOW)).toBe('Just now');
    expect(timeAgo('2026-12-06T11:15:00Z', NOW)).toBe('45m');
    expect(timeAgo('2026-12-06T07:00:00Z', NOW)).toBe('5h');
    expect(timeAgo('2026-12-03T12:00:00Z', NOW)).toBe('3d');
    expect(timeAgo('2026-11-01T12:00:00Z', NOW)).toBe('1 Nov');
    expect(timeAgo('2025-11-01T12:00:00Z', NOW)).toBe('1 Nov 2025');
    expect(postByline({ category: 'wins', author, createdAt: '2026-12-06T09:00:00Z' }, NOW)).toBe('Wins · rohan · 3h');
  });

  it('applies the server’s answer to a like', () => {
    const post = { votes: 2, voted: false };
    expect(withVote(post, true)).toEqual({ votes: 3, voted: true });
    expect(withVote({ votes: 0, voted: true }, false)).toEqual({ votes: 0, voted: false });
    expect(withVote(post, false)).toBe(post);
  });

  it('keeps a like on its way over data reloaded before the like finished', () => {
    const reloaded = { votes: 2, voted: false };
    expect(withPendingVote(reloaded, undefined)).toBe(reloaded);
    expect(withPendingVote(reloaded, true)).toEqual({ votes: 3, voted: true });
    // The reload already counted the like: nothing is added twice.
    const counted = { votes: 3, voted: true };
    expect(withPendingVote(counted, true)).toBe(counted);
    expect(withPendingVote(counted, false)).toEqual({ votes: 2, voted: false });
  });

  it('brings a load that started before a like finished up to date with its answer', () => {
    const answers = createLikeAnswers();
    const before = answers.since();
    answers.record('post:p1', true);
    const after = answers.since();
    const stale = { votes: 2, voted: false };
    expect(answers.apply('post:p1', stale, before)).toEqual({ votes: 3, voted: true });
    // A load that started after the answer already has it.
    expect(answers.apply('post:p1', stale, after)).toBe(stale);
    expect(answers.apply('post:p2', stale, before)).toBe(stale);
    const counted = { votes: 3, voted: true };
    expect(answers.apply('post:p1', counted, before)).toBe(counted);
    answers.record('post:p1', false);
    expect(answers.apply('post:p1', counted, after)).toEqual({ votes: 2, voted: false });
  });

  it('says when a post waits for the team', () => {
    expect(sentMessage(false, 'post')).toBeNull();
    expect(sentMessage(true, 'comment')).toContain('Your comment waits');
  });

  it('threads replies under their comment, oldest first, without losing orphans', () => {
    const list = threadComments([
      comment('b', null, 2),
      comment('a', null, 1),
      comment('a2', 'a', 4),
      comment('a1', 'a', 3),
      comment('deep', 'a1', 5),
      comment('deeper', 'deep', 6),
      comment('deepest', 'deeper', 7),
      comment('orphan', 'gone', 8),
    ]);
    expect(list.map((c) => `${c.id}:${c.depth}`)).toEqual([
      'a:0',
      'a1:1',
      'deep:2',
      'deeper:3',
      'deepest:3',
      'a2:1',
      'b:0',
      'orphan:0',
    ]);
  });

  it('still shows replies caught in a loop', () => {
    const list = threadComments([comment('x', 'y', 1), comment('y', 'x', 2)]);
    expect(list.map((c) => c.id).sort()).toEqual(['x', 'y']);
  });
});

describe('clans', () => {
  it('shows points ten times bigger, as the site does', () => {
    expect(displayPoints(12.34)).toBe('123');
    expect(displayPoints(150)).toBe('1,500');
    expect(displayPoints(NaN)).toBe('0');
  });

  it('checks clan names', () => {
    expect(clanNameProblem('ab')).toMatch(/^Clan names are 3 to 24/);
    expect(clanNameProblem('The Quants!')).toMatch(/^Clan names are/);
    expect(clanNameProblem('- - -')).toBe('A clan name needs at least 3 letters or numbers.');
    expect(clanNameProblem('  The   Quants ')).toBeNull();
  });

  it('reads an invite code from a code or a link', () => {
    expect(inviteCodeFrom('abcd-2345')).toBe('ABCD2345');
    expect(inviteCodeFrom('https://simplytk.com/clans?join=ABCD2345')).toBe('ABCD2345');
    expect(inviteCodeFrom('ABCD1234')).toBeNull(); // 1 is not in the alphabet
    expect(inviteCodeFrom('short')).toBeNull();
    expect(inviteLink('https://simplytk.com/', 'ABCD2345')).toBe('https://simplytk.com/clans?join=ABCD2345');
  });

  it('words the place and the end of the week', () => {
    expect(clanPlaceLine(null)).toBe('Not placed yet this week');
    expect(clanPlaceLine(2)).toBe('2nd this week');
    expect([1, 3, 11, 12, 22, 104].map(ordinal)).toEqual(['1st', '3rd', '11th', '12th', '22nd', '104th']);
    expect(endsIn('2026-12-06T11:00:00Z', NOW)).toBe('Ending now');
    expect(endsIn('2026-12-06T12:30:00Z', NOW)).toBe('Ends within the hour');
    expect(endsIn('2026-12-07T13:00:00Z', NOW)).toBe('Ends in 25 hours');
    expect(endsIn('2026-12-10T12:00:00Z', NOW)).toBe('Ends in 4 days');
  });
});

describe('friends', () => {
  const counts = { applied: 0, inProgress: 0, offers: 0, rejected: 0, rejectedPct: null };
  const friend = (username: string, pinned: boolean): FriendSummary => ({ userId: username, username, pinned, since: null, counts });

  it('searches from two characters', () => {
    expect(searchTerm(' r ')).toBeNull();
    expect(searchTerm('@ro')).toBe('ro');
  });

  it('sums up a friend’s applications', () => {
    expect(countsLine(counts)).toBe('No applications sent yet');
    expect(countsLine({ ...counts, applied: 4, inProgress: 2, offers: 1 })).toBe('4 applied · 2 in progress · 1 offer');
  });

  it('lists pinned friends first', () => {
    expect(sortFriends([friend('zed', false), friend('amy', false), friend('max', true)]).map((f) => f.username)).toEqual([
      'max',
      'amy',
      'zed',
    ]);
  });

  it('says what a request did', () => {
    expect(requestSentMessage('sam', 'pending')).toBe('Request sent to sam.');
    expect(requestSentMessage('sam', 'accepted')).toBe('You and sam are friends now.');
  });
});

describe('account', () => {
  it('checks usernames and headlines', () => {
    expect(usernameProblem('ro')).toMatch(/3 to 20/);
    expect(usernameProblem('rohan k')).toMatch(/3 to 20/);
    expect(usernameProblem(' rohan_k ')).toBeNull();
    expect(headlineProblem('x'.repeat(81))).toBe('Keep your headline to 80 characters or fewer.');
    expect(headlineProblem('Economics at UCL')).toBeNull();
  });

  it('says when the next rename is allowed', () => {
    expect(renameWait(null, NOW)).toBeNull();
    expect(renameWait('2026-10-01T00:00:00Z', NOW)).toBeNull();
    expect(renameWait('2026-12-01T00:00:00Z', NOW)).toBe('You can change it again on 31 December 2026.');
  });

  it('only deletes on the exact word', () => {
    expect(deleteConfirmed('DELETE')).toBe(true);
    expect(deleteConfirmed(' DELETE ')).toBe(true);
    expect(deleteConfirmed('delete')).toBe(false);
  });

  it('reads a date of birth', () => {
    expect(birthDateFrom('7', '3', '2004')).toEqual({ day: 7, month: 3, year: 2004 });
    expect(birthDateFrom('31', '2', '2004')).toEqual({ error: 'That date does not exist.' });
    expect(birthDateFrom('', '3', '2004')).toHaveProperty('error');
    expect(birthDateFrom('1', '13', '2004')).toHaveProperty('error');
  });

  it('words a public profile', () => {
    const empty: PublicProfile = {
      username: 'rohan',
      headline: null,
      university: null,
      joined: '2026-03-04T00:00:00Z',
      games: null,
      cv: null,
      streak: null,
      links: [],
    };
    expect(isEmptyProfile(empty)).toBe(true);
    expect(isEmptyProfile({ ...empty, streak: { current: 2, activeDays: 9 } })).toBe(false);
    expect(joinedLine(empty.joined)).toBe('Joined March 2026');
    expect(joinedLine(null)).toBeNull();
    expect(gamesLine({ rank: 120, total: 3400, gamesPlayed: 1, players: 4812, best: [] })).toBe('#120 of 4,812 players · 1 game');
    expect(isNoProfile('Nobody has a public profile with that name.')).toBe(true);
    expect(isNoProfile('Request failed (500)')).toBe(false);
  });
});
