import {
  afterSend,
  clearCommunityDrafts,
  getCommentDraft,
  getPostDraft,
  setCommentDraft,
  setPostDraft,
} from '../community/drafts';

describe('community drafts', () => {
  it('forgets every unsent post and comment', () => {
    setPostDraft({ title: 'Spring weeks', body: 'Which ones?' });
    setCommentDraft('p1', 'Same here');
    clearCommunityDrafts();
    expect(getPostDraft()).toEqual({ title: '', body: '' });
    expect(getCommentDraft('p1')).toBe('');
  });

  it('drops a blank comment draft', () => {
    setCommentDraft('p2', 'Hi');
    setCommentDraft('p2', '   ');
    expect(getCommentDraft('p2')).toBe('');
  });
});

describe('afterSend', () => {
  it('empties the box when nothing was typed while sending', () => {
    expect(afterSend('Thanks!', 'Thanks!')).toBe('');
    expect(afterSend('Thanks! ', 'Thanks!')).toBe('');
  });

  it('keeps only what was typed while sending, never the sent text', () => {
    expect(afterSend('Thanks! Also, when is it?', 'Thanks!')).toBe('Also, when is it?');
  });

  it('leaves the box alone when the sent part was changed meanwhile', () => {
    expect(afterSend('Thank you!', 'Thanks!')).toBe('Thank you!');
  });
});
