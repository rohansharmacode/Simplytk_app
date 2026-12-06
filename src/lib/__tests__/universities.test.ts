import { coursesSitting, OFFICIAL_STEPS, PRACTICE_TOOLS, testEvents } from '@/lib/universities/admissions-tests';
import { countdownLabel, daysBetween, isoDay, isOnNow } from '@/lib/universities/dates';
import { coursesFor, practicePathFor, shortFacts, STAGES, TEST_FILTERS } from '@/lib/universities/hub';
import * as imperial from '@/lib/universities/imperial';
import {
  ADMISSIONS_TESTS,
  DRILLS_FOR_TESTS,
  formatEventDate,
  formatIsoDate,
  IMPERIAL_COURSES,
  IMPERIAL_TIMELINE,
  isPastEvent,
  nextTimelineEvent,
} from '@/lib/universities/imperial';
import * as method from '@/lib/universities/interview-method';
import { PRACTICE } from '@/lib/universities/interview-method';
import { GUIDE_APP_PATHS, guideTarget, leavesApp, officialTarget } from '@/lib/universities/links';
import * as psGuide from '@/lib/universities/personal-statement-guide';
import { PS_QUESTIONS, PS_SUBJECTS, psSubject } from '@/lib/universities/personal-statement-guide';

describe('university guide dates', () => {
  it('formats single days and windows', () => {
    expect(formatEventDate({ date: '2027-01-13' })).toBe('13 January 2027');
    expect(formatEventDate({ date: '2027-01-04', endDate: '2027-01-08' })).toBe('4 to 8 January 2027');
    expect(formatEventDate({ date: '2026-12-30', endDate: '2027-01-02' })).toBe('30 December 2026 to 2 January 2027');
    expect(formatIsoDate('2026-11-10')).toBe('10 November 2026');
  });

  it('keeps the timeline in date order', () => {
    const dates = IMPERIAL_TIMELINE.map((event) => event.date);
    expect([...dates].sort()).toEqual(dates);
    expect(new Set(IMPERIAL_TIMELINE.map((event) => event.id)).size).toBe(IMPERIAL_TIMELINE.length);
  });

  it('finds the next event, counting a window until its last day', () => {
    expect(nextTimelineEvent('2026-10-01')?.id).toBe('oct-sitting');
    // On the third day of the October sitting it is still the next thing.
    expect(nextTimelineEvent('2026-10-14')?.id).toBe('oct-sitting');
    expect(nextTimelineEvent('2026-12-06')?.id).toBe('jan-access');
    expect(nextTimelineEvent('2026-12-07')?.id).toBe('jan-access');
    expect(nextTimelineEvent('2026-12-08')?.id).toBe('jan-bursary');
    expect(nextTimelineEvent('2027-12-01')).toBeNull();
  });

  it('marks an event passed only after its last day', () => {
    const window = IMPERIAL_TIMELINE.find((event) => event.id === 'jan-sitting')!;
    expect(isPastEvent(window, '2027-01-08')).toBe(false);
    expect(isPastEvent(window, '2027-01-09')).toBe(true);
  });

  it("reads today's date on the phone's own clock", () => {
    expect(isoDay(new Date(2026, 11, 6, 23, 59))).toBe('2026-12-06');
    expect(isoDay(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });

  it('counts whole days across months and the clock change', () => {
    expect(daysBetween('2026-12-06', '2026-12-07')).toBe(1);
    expect(daysBetween('2026-12-06', '2027-01-13')).toBe(38);
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
    expect(daysBetween('2026-12-07', '2026-12-06')).toBe(-1);
  });

  it('labels how far off an event is', () => {
    const day = { date: '2026-12-14' };
    expect(countdownLabel(day, '2026-12-14')).toBe('Today');
    expect(countdownLabel(day, '2026-12-13')).toBe('Tomorrow');
    expect(countdownLabel(day, '2026-12-06')).toBe('In 8 days');
    expect(countdownLabel(day, '2026-12-15')).toBeNull();
    const window = { date: '2027-01-04', endDate: '2027-01-08' };
    expect(isOnNow(window, '2027-01-04')).toBe(true);
    expect(countdownLabel(window, '2027-01-06')).toBe('On now');
    expect(countdownLabel(window, '2027-01-03')).toBe('Tomorrow');
    expect(countdownLabel(window, '2027-01-09')).toBeNull();
  });
});

describe('the course finder', () => {
  it('filters by test and keeps every course under All', () => {
    expect(coursesFor('all')).toHaveLength(IMPERIAL_COURSES.length);
    const counted = TEST_FILTERS.filter(([id]) => id !== 'all').reduce((n, [id]) => n + coursesFor(id).length, 0);
    expect(counted).toBe(IMPERIAL_COURSES.length);
    expect(coursesFor('tmua').map((course) => course.id)).toEqual(['efds', 'mathematics', 'computing']);
    expect(coursesFor('ucat').map((course) => course.id)).toEqual(['medicine']);
  });

  it('gives every course its facts in a few words', () => {
    for (const course of IMPERIAL_COURSES) {
      const facts = shortFacts(course);
      expect(facts.test.length).toBeGreaterThan(0);
      expect(facts.interview.length).toBeGreaterThan(0);
    }
    expect(shortFacts({ ...IMPERIAL_COURSES[0], id: 'unknown', test: 'none', interviews: 'no' })).toEqual({
      test: 'No test',
      interview: 'No interview',
    });
  });

  it('links interview practice only where it was written for the course', () => {
    expect(practicePathFor({ id: 'efds' })).toBe('/efds-interview');
    expect(practicePathFor({ id: 'mechanical' })).toBe('/engineering-interview');
    expect(practicePathFor({ id: 'civil' })).toBeNull();
  });
});

describe('the admissions tests guide', () => {
  it('lists only the test dates from UAT-UK', () => {
    const events = testEvents();
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((event) => event.source === 'UAT-UK')).toBe(true);
  });

  it('shows the departments that sit each test', () => {
    expect(coursesSitting('esat').map((course) => course.id)).toContain('design');
    expect(coursesSitting('tmua').every((course) => course.test === 'tmua')).toBe(true);
  });

  it('describes both tests with their papers', () => {
    expect(ADMISSIONS_TESTS.map((test) => test.id)).toEqual(['tmua', 'esat']);
    for (const test of ADMISSIONS_TESTS) {
      expect(test.papers.every((paper) => paper.questions > 0 && paper.minutes > 0)).toBe(true);
    }
  });
});

describe('guide links', () => {
  it("opens the section's own pages and the other universities tools natively", () => {
    expect(guideTarget('/admissions-tests', 'x')).toEqual({ kind: 'app', href: '/universities/admissions-tests' });
    expect(guideTarget('/admissions-questions', 'x')).toEqual({ kind: 'app', href: '/admissions' });
    expect(guideTarget('/admissions-timed', 'x')).toEqual({ kind: 'app', href: '/admissions/timed' });
    expect(guideTarget('/admissions-plan', 'x')).toEqual({ kind: 'app', href: '/admissions/plan' });
    expect(guideTarget('/ps-builder', 'x')).toEqual({ kind: 'app', href: '/ps-builder' });
  });

  it('keeps the spoken EFDS mock a web page', () => {
    expect(guideTarget('/efds-mock', 'EFDS mock interview')).toEqual({
      kind: 'web',
      path: '/efds-mock',
      title: 'EFDS mock interview',
    });
  });

  it('lets the app route drills and the trackers itself', () => {
    expect(guideTarget('/mental-maths', 'Mental Maths')).toEqual({ kind: 'site', path: '/mental-maths', title: 'Mental Maths' });
    expect(guideTarget('/pre-uni-tracker', 'Pre-uni Tracker').kind).toBe('site');
  });

  it('opens official pages in the browser', () => {
    const target = officialTarget(imperial.OFFICIAL_LINKS.uatDates);
    expect(leavesApp(target)).toBe(true);
    expect(leavesApp(guideTarget('/universities', 'x'))).toBe(false);
  });

  it('only links to website paths it knows how to open', () => {
    const paths = [
      ...STAGES.flatMap((stage) => stage.tools.map((tool) => tool.to)),
      ...PRACTICE_TOOLS.map((tool) => tool.to),
      ...OFFICIAL_STEPS.flatMap((step) => (step.link ? [step.link.to] : [])),
      ...PRACTICE.map((item) => item.to),
    ];
    for (const path of paths) {
      const target = guideTarget(path, 'x');
      if (target.kind === 'site') expect(['/pre-uni-tracker']).toContain(path);
    }
    for (const drill of DRILLS_FOR_TESTS) {
      expect(drill.to.startsWith('/')).toBe(true);
    }
    expect(Object.values(GUIDE_APP_PATHS).every((href) => href.startsWith('/'))).toBe(true);
  });
});

describe('the personal statement guide', () => {
  it('has the three UCAS questions and the limits the builder marks against', () => {
    expect(PS_QUESTIONS).toHaveLength(3);
    expect(psGuide.PS_QUESTION_NOTES).toHaveLength(3);
    expect(psGuide.PS_TOTAL_LIMIT).toBe(4000);
    expect(psGuide.PS_MIN_PER_ANSWER * 3).toBeLessThan(psGuide.PS_TOTAL_LIMIT);
  });

  it('finds a subject, falling back to the first', () => {
    expect(psSubject('physics').name).toBe('Physics');
    expect(psSubject('nope').id).toBe(PS_SUBJECTS[0].id);
    expect(new Set(PS_SUBJECTS.map((subject) => subject.id)).size).toBe(PS_SUBJECTS.length);
  });
});

describe('copy', () => {
  const strings = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(strings);
    if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
    return [];
  };
  const all = [imperial, psGuide, method, { STAGES, TEST_FILTERS, PRACTICE_TOOLS, OFFICIAL_STEPS }].flatMap(strings);

  it('has no em or en dashes', () => {
    expect(all.filter((text) => /[\u2013\u2014]/.test(text))).toEqual([]);
  });

  it('sells nothing', () => {
    expect(all.filter((text) => /\bpaid\b|checkout|playbook|PS Review/i.test(text) && !/paid preparation/i.test(text))).toEqual([]);
  });
});
