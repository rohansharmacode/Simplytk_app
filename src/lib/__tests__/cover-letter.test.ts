import {
  bandFor,
  canDraft,
  canReview,
  clicheHeading,
  compileCliches,
  draftKey,
  findCliches,
  letterFileName,
  letterScoreTone,
  lockerVerb,
  rankLine,
  STANDARD_BAND,
  weightingLine,
  wordCountLine,
} from '@/lib/cover-letter';
import type { ClicheRule } from '@/lib/site-api';

/** Two of the site's rules, as GET /api/app/cover-letter sends them. */
const RULES: ClicheRule[] = [
  {
    pattern: '\\bi am writing to (apply|express|submit|formally)\\b',
    flags: 'i',
    phrase: 'I am writing to apply',
    kind: 'ai',
    fix: 'Open with the reason you are worth reading.',
  },
  { pattern: '\\bteam player\\b', flags: 'gi', phrase: 'team player', kind: 'cliche', fix: 'Name the team.' },
  { pattern: '(unclosed', flags: 'i', phrase: 'broken', kind: 'cliche', fix: 'Never shown.' },
];

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');

describe('cover letter: length and stock phrases', () => {
  it('holds a letter to its sector’s band', () => {
    const law = { hardMin: 180, min: 300, ideal: 380, max: 500, hardMax: 650 };
    expect(bandFor({ law }, 'law')).toBe(law);
    expect(bandFor(undefined, 'law')).toBe(STANDARD_BAND);
    expect(wordCountLine(words(320), law)).toEqual({ text: '320 words', warn: false });
    expect(wordCountLine(words(520), law)).toEqual({ text: '520 words (over 500, cut it back)', warn: true });
    expect(wordCountLine(words(120), law)).toEqual({
      text: '120 words (under 300, too thin for this kind of application)',
      warn: true,
    });
    expect(wordCountLine('', law)).toEqual({ text: '0 words', warn: false });
  });

  it('rebuilds the site’s patterns, skipping one it cannot read', () => {
    const compiled = compileCliches(RULES);
    expect(compiled).toHaveLength(2);
    // The global flag is dropped, so testing the same letter twice gives the same answer.
    expect(compiled[1].pattern.flags).toBe('i');
    const letter = 'Dear Hiring Manager, I am writing to apply. I am a team player.';
    expect(findCliches(letter, compiled).map((c) => c.phrase)).toEqual(['I am writing to apply', 'team player']);
    expect(findCliches(letter, compiled).map((c) => c.phrase)).toEqual(['I am writing to apply', 'team player']);
    expect(findCliches('   ', compiled)).toEqual([]);
    expect(compileCliches(undefined)).toEqual([]);
    expect(clicheHeading(1)).toBe('1 stock phrase to cut');
    expect(clicheHeading(3)).toBe('3 stock phrases to cut');
  });
});

describe('cover letter: the form and the review', () => {
  const target = { company: 'Optiver', role: 'Trading intern' };

  it('drafts once the target and a CV are there', () => {
    expect(canDraft(target, true)).toBe(true);
    expect(canDraft(target, false)).toBe(false);
    expect(canDraft({ company: 'O', role: 'Trading intern' }, true)).toBe(false);
  });

  it('reviews 60 words or more, under a leaderboard name', () => {
    expect(canReview(target, words(60), true)).toBe(true);
    expect(canReview(target, words(59), true)).toBe(false);
    expect(canReview(target, words(60), false)).toBe(false);
  });

  it('colours and ranks a review as the site does', () => {
    expect(letterScoreTone(75)).toBe('green');
    expect(letterScoreTone(55)).toBe('amber');
    expect(letterScoreTone(54)).toBe('red');
    expect(rankLine({ rank: 4, totalReviewed: 120, percentile: 80 })).toBe(
      '#4 of 120 letters reviewed, better than 80 per cent of them.',
    );
    expect(rankLine({ rank: 1, totalReviewed: 1, percentile: 0 })).toBeNull();
    expect(rankLine({ rank: 0, totalReviewed: 0, percentile: 0 })).toBeNull();
    expect(weightingLine('Law', 'Summer or off-cycle internship', STANDARD_BAND)).toBe(
      'Weighted for law at summer or off-cycle internship stage, where a strong letter runs 250 to 400 words.',
    );
    expect(weightingLine('Law', null, STANDARD_BAND)).toBe('Weighted for law, where a strong letter runs 250 to 400 words.');
  });

  it('names the exported file after the employer', () => {
    expect(letterFileName('Jane Street')).toBe('jane-street-cover-letter.txt');
    expect(letterFileName('  ')).toBe('cover-letter.txt');
    expect(lockerVerb('review')).toBe('Reviewed');
    expect(lockerVerb('draft')).toBe('Drafted');
  });

  it('sees a changed form, and only a changed one, as worth saving', () => {
    const draft = { ...target, sector: 'general', level: 'internship', jobDescription: '', notes: '', letter: 'Dear' };
    expect(draftKey(draft)).toBe(draftKey({ ...draft }));
    expect(draftKey(draft)).not.toBe(draftKey({ ...draft, letter: 'Dear Sir' }));
  });
});
