import {
  canRate,
  compareRatings,
  cvMimeType,
  cvScoreTone,
  defaultBaseline,
  deleteQuestion,
  deltaLine,
  feedbackStatusLine,
  feedbackThanks,
  gapToBoard,
  gapToRankAbove,
  heldRating,
  holdRating,
  isUsername,
  pointLabel,
  progressHeadline,
  rescoredLine,
  shareMessage,
  shownPercentile,
  signed,
  standingLine,
  summariseComparison,
  toggleFlag,
} from '@/lib/cv-rater';
import type { CvHistoryPoint } from '@/lib/site-api';

function point(overrides: Partial<CvHistoryPoint> & { id: string; score: number }): CvHistoryPoint {
  return {
    targetRole: 'Spring week',
    fileName: 'cv.pdf',
    createdAt: '2026-11-02T10:00:00Z',
    againstAdvert: false,
    rubricVersion: 4,
    categories: [],
    ...overrides,
  };
}

describe('CV rater: the score and where it stands', () => {
  it('colours a score as the site does, with the mid 70s amber', () => {
    expect(cvScoreTone(85)).toBe('green');
    expect(cvScoreTone(80)).toBe('green');
    expect(cvScoreTone(74)).toBe('amber');
    expect(cvScoreTone(59)).toBe('red');
  });

  it('only rates once a file, a role and, the first time, a valid username are there', () => {
    const base = { hasFile: true, targetRole: 'IBD', needsUsername: false, username: '' };
    expect(canRate(base)).toBe(true);
    expect(canRate({ ...base, hasFile: false })).toBe(false);
    expect(canRate({ ...base, targetRole: ' a ' })).toBe(false);
    expect(canRate({ ...base, needsUsername: true, username: 'ab' })).toBe(false);
    expect(canRate({ ...base, needsUsername: true, username: 'quant_hopeful' })).toBe(true);
    expect(isUsername('has space')).toBe(false);
    expect(isUsername('a'.repeat(21))).toBe(false);
  });

  it('says how the score compares with the previous best', () => {
    expect(deltaLine(72, 66)).toEqual({ text: 'Up 6 on your previous best', up: true });
    expect(deltaLine(60, 63)).toEqual({ text: '-3 vs your previous best', up: false });
    expect(deltaLine(60, 60)).toBeNull();
    expect(deltaLine(60, null)).toBeNull();
  });

  it('leaves the percentile out while the pool is small', () => {
    expect(shownPercentile({ percentile: 0, totalStudents: 1 })).toBeNull();
    expect(standingLine({ percentile: 0, rank: 1, totalStudents: 1, ranked: true })).toBe(
      'Among the first CVs rated on the current scale. You rank #1.',
    );
    expect(standingLine({ percentile: 62, rank: 40, totalStudents: 120, ranked: true })).toBe(
      'Better than 62% of the 120 students rated on the current scale. You rank #40.',
    );
    expect(standingLine({ percentile: 62, rank: 40, totalStudents: 120, ranked: false })).toContain(
      'It would place #40, but a CV scored against a pasted advert stays off the leaderboard.',
    );
  });

  it('puts only a drop on a re-score down to the scale', () => {
    expect(rescoredLine(70, 78)).toContain('the scale moved, not your CV');
    expect(rescoredLine(78, 70)).toBe('Re-scored on the current scale. It was 70 before.');
    expect(rescoredLine(70, 70)).toBeNull();
    expect(rescoredLine(70, null)).toBeNull();
  });

  it('shares the same words as the site', () => {
    expect(shareMessage(74, 81)).toBe(
      'I scored 74/100 on the simplytk CV Rater, better than 81% of students. Rate yours free at https://simplytk.com/cv-rater',
    );
    expect(shareMessage(74, null)).toBe('I scored 74/100 on the simplytk CV Rater. Rate yours free at https://simplytk.com/cv-rater');
  });
});

describe('CV rater: comparing two ratings', () => {
  const before = point({
    id: 'a',
    score: 70,
    categories: [
      { name: 'Tailoring', score: 8 },
      { name: 'Academics', score: 5 },
      { name: 'Clarity & concision', score: 5 },
    ],
  });
  const after = point({
    id: 'b',
    score: 66,
    createdAt: '2026-11-20T10:00:00Z',
    categories: [
      { name: 'Tailoring', score: 3 },
      { name: 'Academics', score: 8 },
      { name: 'Clarity & concision', score: 10 },
      { name: 'Leadership & initiative', score: 5 },
    ],
  });

  it('calls only moves of more than a step clear, worst first', () => {
    const comparison = compareRatings(before, after);
    expect(comparison.scoreDelta).toBe(-4);
    expect(comparison.categories.find((c) => c.name === 'Academics')).toMatchObject({ delta: 3, clear: false, verdict: 'up' });
    expect(comparison.categories.find((c) => c.name === 'Leadership & initiative')).toMatchObject({ before: null, verdict: 'new' });
    expect(comparison.clearChanges.map((c) => c.name)).toEqual(['Tailoring', 'Clarity & concision']);
    expect(summariseComparison(comparison)).toBe(
      'Clearly better on clarity & concision. Clearly worse on tailoring: that is a real change, so check what you cut or rewrote there.',
    );
  });

  it('calls nothing clear across a change of scale', () => {
    const comparison = compareRatings({ ...before, rubricVersion: 3 }, after);
    expect(comparison.scaleChanged).toBe(true);
    expect(comparison.clearChanges).toEqual([]);
    expect(summariseComparison(comparison)).toMatch(/^These two were scored on different versions of the scale/);
  });

  it('reads small moves as the model, not the CV', () => {
    const steady = compareRatings(before, { ...before, id: 'c', score: 72 });
    expect(summariseComparison(steady)).toMatch(/^Nothing moved by more than a step/);
    const drift = compareRatings(before, { ...before, id: 'd', score: 62 });
    expect(summariseComparison(drift)).toMatch(/^The headline is down/);
  });

  it('picks the nearest earlier rating on the same scale and footing', () => {
    const points = [
      point({ id: '1', score: 60, rubricVersion: 4 }),
      point({ id: '2', score: 61, rubricVersion: 4, againstAdvert: true }),
      point({ id: '3', score: 62, rubricVersion: 3 }),
      point({ id: '4', score: 64, rubricVersion: 4 }),
    ];
    expect(defaultBaseline(points)?.id).toBe('1');
    expect(defaultBaseline(points.slice(0, 1))).toBeNull();
  });

  it('counts the progress headline from the first rating on the latest scale', () => {
    const points = [point({ id: '1', score: 80, rubricVersion: 3 }), point({ id: '2', score: 60 }), point({ id: '3', score: 66 })];
    expect(progressHeadline(points)).toBe('Up 6 points since your first upload. Keep fixing and re-scoring.');
    expect(progressHeadline([point({ id: '1', score: 70 }), point({ id: '2', score: 65 })])).toBe(
      'Fix the flagged issues and re-upload to push your score up.',
    );
  });

  it('names a rating with its date, score and scale', () => {
    expect(pointLabel(point({ id: '1', score: 61, rubricVersion: 3 }), 4)).toBe('2 Nov · 61 · cv.pdf · earlier scale');
    expect(pointLabel(point({ id: '1', score: 61 }), 4)).toBe('2 Nov · 61 · cv.pdf');
    expect(signed(3)).toBe('+3');
    expect(signed(-2)).toBe('-2');
    expect(signed(0)).toBe('0');
  });
});

describe('CV rater: boards, feedback and files', () => {
  it('gives the gap to the row above, and to the board from below it', () => {
    const rows = [
      { rank: 1, score: 90, isYou: false },
      { rank: 2, score: 81, isYou: true },
    ];
    expect(gapToRankAbove(rows)).toBe('9 points behind #1');
    expect(gapToRankAbove([{ rank: 1, score: 81, isYou: true }])).toBeNull();
    expect(gapToRankAbove([{ rank: 1, score: 81, isYou: false }, { rank: 2, score: 81, isYou: true }])).toBeNull();
    expect(gapToBoard(rows, 80)).toBe('1 point behind #2');
    expect(gapToBoard([], 80)).toBeNull();
  });

  it('flags a criterion one way and clears it on a second tap', () => {
    const once = toggleFlag<string>({}, 'tailoring', 'too_high');
    expect(once).toEqual({ tailoring: 'too_high' });
    expect(toggleFlag(once, 'tailoring', 'too_high')).toEqual({});
    expect(toggleFlag(once, 'tailoring', 'too_low')).toEqual({ tailoring: 'too_low' });
  });

  it('thanks the student in the site’s words', () => {
    expect(feedbackThanks({ verdict: 'about_right', criteria: {} })).toBe('Thanks. You said the score felt about right.');
    expect(feedbackThanks({ verdict: 'too_low', criteria: { tailoring: 'too_low', academics: 'too_low' } })).toBe(
      'Thanks. You said the score felt too harsh, with 2 criteria marked.',
    );
    expect(feedbackStatusLine('open')).toContain('Your score stays as it is.');
    expect(feedbackStatusLine('labelled')).toBe('Tanuj has checked this rating against the rubric.');
  });

  it('names a stored CV’s type and asks before deleting it', () => {
    expect(cvMimeType('CV.PDF')).toBe('application/pdf');
    expect(cvMimeType('cv.docx')).toMatch(/wordprocessingml/);
    expect(cvMimeType('cv.txt')).toBe('text/plain');
    expect(deleteQuestion('cv.pdf')).toBe('Delete “cv.pdf”? Its file, feedback and score go for good.');
  });
});

describe('CV rater: the rating just made', () => {
  const rating = {
    ratingId: 'r1',
    score: 71,
    categories: [],
    strengths: [],
    improvements: [],
    bulletRewrites: [],
    atsChecks: [],
    jobMatch: null,
    ranked: true,
    previousBest: null,
    percentile: 50,
    rank: 3,
    totalStudents: 40,
  };

  it('holds only the newest rating for its result screen', () => {
    expect(holdRating({ rating, targetRole: 'IBD', targetCompany: '' })).toBe('r1');
    expect(heldRating('r1')?.targetRole).toBe('IBD');
    expect(holdRating({ rating: { ...rating, ratingId: null }, targetRole: 'S&T', targetCompany: '' })).toBe('latest');
    expect(heldRating('r1')).toBeNull();
    expect(heldRating('latest')?.targetRole).toBe('S&T');
    expect(heldRating(undefined)).toBeNull();
  });
});
