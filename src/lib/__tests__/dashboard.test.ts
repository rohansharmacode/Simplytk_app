import { formFrom, hiddenCount, isDirty, rowFrom, shownOptions, toggleOption } from '../dashboard/alerts';
import { rollUp } from '../dashboard/application-rounds';
import { badgeText, buildDeadlines, groupDeadlines, urgency, weekSummary } from '../dashboard/deadlines';
import { detectionFrom, formatLag, lagMinutes, median } from '../dashboard/detection';
import { documentLabel, relativeTime, wordCount } from '../dashboard/documents';
import { labelFor, SECTOR_LABELS } from '../dashboard/labels';
import { completeSnapshot, formatPoints, progressFrom } from '../dashboard/progress';
import { nextStageFor, stageFor } from '../dashboard/rewards';
import { canShowSeason, cycleStart, offersLine, parseSeasonReport } from '../dashboard/season-report';
import { badgeLadder, seasonsAvailable, seasonTotals } from '../dashboard/season-stats';
import { emptySnapshot } from '../dashboard/snapshot';
import { trackTarget } from '../dashboard/track';
import { addAnswers, buildQuiz, quizResult, rankWeakTopics, readinessLabel, TOPICS } from '../practice/quiz';

const NOW = new Date('2026-11-10T12:00:00Z');
const ID = '0f8a7c1e-2b3d-4e5f-8a9b-0c1d2e3f4a5b';

function round(id: string, kind: string, status: string, due_on: string | null) {
  return {
    id,
    application_id: 'a',
    kind,
    label: null,
    status,
    due_on,
    scheduled_at: null,
    provider: null,
    position: 0,
    notes: null,
    completed_at: null,
    created_at: '2026-10-01',
    updated_at: '2026-10-01',
  } as never;
}

describe('deadlines', () => {
  const rows = [
    {
      id: 'a',
      status: 'not_started',
      jobs: { title: 'Spring Week', deadline: '2026-11-11T23:59:00Z', apply_url: 'https://x', status: 'open', companies: { name: 'Goldman Sachs' } },
    },
    {
      id: 'b',
      status: 'online_test',
      manual_company: 'Citi',
      application_rounds: [round('r1', 'online_assessment', 'upcoming', '2026-11-09'), round('r2', 'video_interview', 'passed', '2026-11-01')],
    },
    { id: 'c', status: 'not_started', remind_on: '2026-11-20', jobs: { title: 'Grad', deadline: null, companies: { name: 'JPM' } } },
  ];

  it('lists deadlines, rounds and reminders, most urgent first', () => {
    const items = buildDeadlines(rows, { now: NOW });
    expect(items.map((item) => item.key)).toEqual(['round-r1', 'deadline-a', 'reminder-c']);
    expect(items[0]).toMatchObject({ kind: 'test', company: 'Citi', days: -1 });
    expect(buildDeadlines(rows, { now: NOW, includeDone: true })).toHaveLength(4);
  });

  it('groups and labels them as the website does', () => {
    const groups = groupDeadlines(buildDeadlines(rows, { now: NOW }));
    expect(groups.map((group) => group.bucket)).toEqual(['overdue', 'week', 'later']);
    expect(badgeText(0)).toBe('Today');
    expect(badgeText(1)).toBe('Tomorrow');
    expect(badgeText(-2)).toBe('2d ago');
    expect(urgency(2)).toBe('red');
    expect(urgency(5)).toBe('amber');
    expect(weekSummary(buildDeadlines(rows, { now: NOW }))).toBe('1 deadline this week.');
  });

  it('moves an application on when its rounds do', () => {
    expect(rollUp({ status: 'applied' }, [{ kind: 'online_assessment', status: 'submitted' }])).toEqual({
      status: 'online_test',
      completed: true,
    });
    expect(rollUp({ status: 'interview' }, [{ kind: 'final_interview', status: 'failed' }])).toEqual({ status: 'rejected', completed: false });
  });
});

describe('alerts', () => {
  const ALL = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

  it('starts from the saved row or the defaults', () => {
    expect(formFrom(null)).toEqual({
      sectors: [],
      programmes: [],
      regions: ['uk'],
      isActive: true,
      opportunityAlerts: false,
      opportunityKinds: [],
      weeklyDigest: true,
    });
    expect(formFrom({ regions: [], is_active: false, weekly_digest: false }).regions).toEqual(['uk']);
  });

  it('collapses every option picked back to everything', () => {
    expect(toggleOption([], 'a', ['a', 'b'])).toEqual(['a']);
    expect(toggleOption(['a'], 'b', ['a', 'b'])).toEqual([]);
    expect(toggleOption(['a', 'b'], 'a', ALL)).toEqual(['b']);
  });

  it('folds options after five, keeping picked ones in view', () => {
    expect(shownOptions(ALL, ['g'], false)).toEqual(['a', 'b', 'c', 'd', 'e', 'g']);
    expect(hiddenCount(ALL, ['g'])).toBe(1);
    expect(shownOptions(ALL, [], true)).toEqual(ALL);
  });

  it('knows when there is something to save, and what', () => {
    const saved = { sectors: ['law'], programme_types: [], regions: ['uk'], is_active: true, weekly_digest: true };
    const form = formFrom(saved);
    expect(isDirty(form, saved)).toBe(false);
    expect(isDirty({ ...form, sectors: [] }, saved)).toBe(true);
    expect(isDirty(form, null)).toBe(true);
    expect(rowFrom({ ...form, regions: [] }, saved)).toMatchObject({ regions: ['uk'], sectors: ['law'] });
    expect(rowFrom(form, saved)).not.toHaveProperty('opportunity_kinds');
    expect(rowFrom({ ...form, opportunityKinds: ['hackathon'] }, saved)).toHaveProperty('opportunity_kinds', ['hackathon']);
  });
});

describe('documents, labels and detection', () => {
  it('words a document', () => {
    expect(documentLabel('cover_letter')).toBe('Cover letter');
    expect(documentLabel('nope')).toBe('Document');
    expect(wordCount('  two words ')).toBe(2);
    expect(wordCount('')).toBe(0);
    expect(relativeTime('2026-11-10T11:58:00Z', NOW)).toBe('2 min ago');
    expect(relativeTime('2026-11-09T12:00:00Z', NOW)).toBe('Yesterday');
    expect(labelFor(SECTOR_LABELS, 'law')).toBe('Law');
    expect(labelFor(SECTOR_LABELS, 'space_mining')).toBe('space mining');
  });

  it('measures detection lag within a day', () => {
    expect(lagMinutes('2026-11-10T10:00:00Z', '2026-11-10T10:30:00Z')).toBe(30);
    expect(lagMinutes('2026-11-08T10:00:00Z', '2026-11-10T10:30:00Z')).toBeNull();
    expect(lagMinutes(null, '2026-11-10T10:30:00Z')).toBeNull();
    expect(median([5, 1, 3, 9])).toBe(4);
    expect(formatLag(45)).toBe('45 min');
    expect(formatLag(90)).toBe('2 hours');
    expect(formatLag(null)).toBe('n/a');
    const stats = detectionFrom({
      lags: [
        { source_posted_at: '2026-11-10T10:00:00Z', first_seen_at: '2026-11-10T10:10:00Z' },
        { source_posted_at: '2026-11-10T10:00:00Z', first_seen_at: '2026-11-10T11:00:00Z' },
      ],
      openCount: 900,
      detectedLast7Days: 120,
      companiesTracked: 400,
      corrections: { received: 12, resolved: 9, median_hours_to_check: 4 },
    });
    expect(stats).toMatchObject({ medianLagMinutes: 35, fastestLagMinutes: 10, sampleSize: 2, corrections: { received: 12, open: 0 } });
  });
});

describe('track links', () => {
  it('reads the opening from an alert email link', () => {
    expect(trackTarget({ job: ID.toUpperCase(), applied: 'true' })).toEqual({ kind: 'job', jobId: ID, applied: true });
    expect(trackTarget({ company: ID, key: 'gs-spring' })).toEqual({ kind: 'key', companyId: ID, key: 'gs-spring', applied: false });
    expect(trackTarget({ job: 'nope' })).toBeNull();
    expect(trackTarget({})).toBeNull();
  });
});

describe('progress and rewards', () => {
  it('turns the journey snapshot into readiness, badges, a stage and the quest', () => {
    const journey = emptySnapshot();
    journey.cv = { ratings: 2, tailored: 1, latestScore: 80, latestAt: null };
    journey.tests = { ...journey.tests, sessions: 10, dailyPlays: 7, duels: 1 };
    const summary = progressFrom({ journey, awards: { community_post: 2 }, focus: null });
    expect(summary.readiness.components.find((c) => c.track === 'cv')?.score).toBe(84);
    expect(summary.badges.filter((badge) => badge.earned).map((badge) => badge.key)).toEqual(
      expect.arrayContaining(['cv_first', 'cv_70', 'cv_tailored', 'drill_first', 'daily_7', 'duel_first']),
    );
    // 10 drills x 10 + 7 dailies x 25 + 1 duel x 20 = 295 raw, plus 2 posts x 15 raw, shown x10.
    expect(summary.quest.points).toBe(3250);
    expect(summary.quest.kingdom.name).toBe('Koxbridge');
    expect(formatPoints(summary.quest.points)).toBe('3,250');
  });

  it('replays quest days with the daily cap when the site sends them', () => {
    const now = new Date('2026-12-08T12:00:00Z');
    const questDays = [
      { day: '2026-12-07', raw: 100 },
      { day: '2026-12-08', raw: 20, bonusRaw: 15 },
    ];
    // Day one: 1,000 shown, capped at 600. Day two: 200 plus a 150 clan prize, never capped.
    expect(progressFrom({ journey: emptySnapshot(), awards: null, questDays, focus: null }, now).quest.points).toBe(950);
  });

  it('reads an empty or partial answer as nothing done yet', () => {
    expect(progressFrom(null).readiness.score).toBe(0);
    expect(completeSnapshot({ cv: { ratings: 1 } } as never).cv).toMatchObject({ ratings: 1, tailored: 0 });
  });

  it('names the stage and the points to the next', () => {
    expect(stageFor(0).label).toBe('Cooked');
    expect(stageFor(80).label).toBe('Cracked');
    expect(nextStageFor(70)).toMatchObject({ points: 5 });
    expect(nextStageFor(100)).toBeNull();
  });
});

describe('season', () => {
  it('counts the season the site way', () => {
    expect(cycleStart(new Date('2026-08-01T00:00:00Z')).toISOString()).toBe('2026-09-01T00:00:00.000Z');
    expect(cycleStart(new Date('2026-03-01T00:00:00Z')).toISOString()).toBe('2025-09-01T00:00:00.000Z');
    expect(seasonsAvailable([], NOW)).toEqual(['2026/27']);
    expect(badgeLadder(12)).toMatchObject({ earned: [1, 10], next: 25 });
    const totals = seasonTotals([{ status: 'offer', applied_on: '2026-10-01' }, { status: 'rejected', applied_on: '2026-10-02' }], NOW);
    expect(totals).toMatchObject({ applications: 2, offers: 1, rejections: 1 });
  });

  it('only shows the public report once enough is tracked', () => {
    expect(canShowSeason(parseSeasonReport({ applications: 10, students: 3 }))).toBe(false);
    const report = parseSeasonReport({ applications: 200, students: 40, offers: 5 });
    expect(canShowSeason(report)).toBe(true);
    expect(offersLine(report!)).toBe('1 offer per 40 applications (5 offers across 200 tracked applications from 40 students).');
  });
});

describe('practice questions', () => {
  const random = () => 0.42;

  it('builds the diagnostic, a topic quiz and the weak-topics quiz', () => {
    expect(buildQuiz('diagnostic', [], random)).toHaveLength(TOPICS.length * 2);
    const topic = buildQuiz('valuation', [], random);
    expect(topic).toHaveLength(8);
    expect(topic.every((q) => q.topic === 'valuation')).toBe(true);
    const stats = TOPICS.map((t) => ({ topic: t, attempts: 10, correct: t === 'markets' ? 1 : 9 }));
    expect(rankWeakTopics(stats)[0]).toBe('markets');
    expect(buildQuiz('adaptive', stats, random)).toHaveLength(8);
  });

  it('keeps the answer pointing at the right option after shuffling', () => {
    for (const question of buildQuiz('diagnostic')) {
      expect(question.options[question.correct]).toBeTruthy();
    }
  });

  it('marks a quiz and keeps a tally by topic', () => {
    const [a, b] = buildQuiz('accounting', [], random);
    const answers = [
      { question: a, correct: true },
      { question: b, correct: false },
    ];
    expect(quizResult(answers)).toMatchObject({ correct: 1, total: 2, pct: 50, verdict: 'Solid base, with gaps.', weakTopics: [] });
    expect(addAnswers([{ topic: 'accounting', attempts: 2, correct: 2 }], answers)).toEqual([
      { topic: 'accounting', attempts: 4, correct: 3 },
    ]);
    expect(readinessLabel(2, 2).label).toBe('Not enough data');
    expect(readinessLabel(4, 3).label).toBe('Good');
    expect(readinessLabel(4, 1).label).toBe('Needs work');
  });
});
