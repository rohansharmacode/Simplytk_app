import { EMPTY_DAILY_LOG, type DailyLog } from '../self-improvement/daily-log';
import {
  checkinsToUpload,
  diaryToUpload,
  diaryUploadStep,
  EMPTY_UPLOAD,
  habitsToCreate,
  habitUploadStep,
  parseSiteHabits,
  parseUploadState,
  siteHabitInput,
  withCheckin,
} from '../self-improvement/site-sync';
import type { Habit } from '../self-improvement/habits';

const HABIT: Habit = {
  id: 'h1',
  name: 'Run',
  targetPerWeek: 3,
  category: 'health',
  weight: 2,
  scheduleMask: 0,
  linkedSource: null,
  linkedCount: 1,
  sortOrder: 0,
  archivedAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
};

const LOG: DailyLog = {
  habits: [
    HABIT,
    { ...HABIT, id: 'h2', name: 'Rota', scheduleMask: 0b0100010, targetPerWeek: 2, sortOrder: 1 },
    { ...HABIT, id: 'h3', name: 'Old', archivedAt: '2026-11-02T00:00:00.000Z', sortOrder: 2 },
    { ...HABIT, id: 'h4', name: 'Diary', linkedSource: 'diary', sortOrder: 3 },
  ],
  checkins: [
    { habitId: 'h1', day: '2026-12-05', status: 'done' },
    { habitId: 'h1', day: '2026-12-01', status: 'skipped' },
    { habitId: 'h1', day: '2026-10-01', status: 'done' },
    { habitId: 'h4', day: '2026-12-05', status: 'done' },
  ],
  diary: [
    { id: 'd1', day: '2026-12-05', body: 'Good day', mood: 4, updatedAt: '2026-12-05T20:00:00.000Z' },
    { id: 'd2', day: '2024-01-01', body: 'Long ago', mood: null, updatedAt: '2024-01-01T20:00:00.000Z' },
    { id: 'd3', day: '2026-11-20', body: 'Earlier', mood: null, updatedAt: '2026-11-20T20:00:00.000Z' },
  ],
};
const UTC_TODAY = '2026-12-06';

describe('reading the site’s habits', () => {
  it('keeps live, readable habits in list order with their days', () => {
    const habits = parseSiteHabits([
      { ...HABIT, id: 'b', sortOrder: 1, days: ['2026-12-05', 'nope'], skipped: [], linkedToday: null },
      { ...HABIT, id: 'a', sortOrder: 0, days: [], skipped: ['2026-12-04'] },
      { ...HABIT, id: 'gone', archivedAt: '2026-12-01T00:00:00Z' },
      { id: 'broken' },
      null,
    ]);
    expect(habits.map((h) => h.id)).toEqual(['a', 'b']);
    expect(habits[1].days).toEqual(['2026-12-05']);
    expect(habits[0].skipped).toEqual(['2026-12-04']);
    expect(habits[0].linkedToday).toBeNull();
  });

  it('reads a linked habit’s count for today, zero when missing', () => {
    const [habit] = parseSiteHabits([{ ...HABIT, linkedSource: 'oa_prep', linkedCount: 2, days: [], skipped: [] }]);
    expect(habit.linkedSource).toBe('oa_prep');
    expect(habit.linkedToday).toBe(0);
  });

  it('answers an empty list for anything that is not one', () => {
    expect(parseSiteHabits(undefined)).toEqual([]);
    expect(parseSiteHabits({ habits: [] })).toEqual([]);
  });
});

describe('a tap before the site answers', () => {
  const list = parseSiteHabits([{ ...HABIT, days: ['2026-12-05'], skipped: ['2026-12-04'] }]);
  it('moves the day between done, skipped and clear', () => {
    expect(withCheckin(list, 'h1', '2026-12-04', 'done')[0]).toMatchObject({ days: ['2026-12-05', '2026-12-04'], skipped: [] });
    expect(withCheckin(list, 'h1', '2026-12-05', 'skipped')[0]).toMatchObject({ days: [], skipped: ['2026-12-04', '2026-12-05'] });
    expect(withCheckin(list, 'h1', '2026-12-05', 'none')[0]).toMatchObject({ days: [], skipped: ['2026-12-04'] });
    expect(withCheckin(list, 'other', '2026-12-05', 'none')).toEqual(list);
  });
});

describe('uploading the phone’s log once', () => {
  it('sends a phone habit as the site’s form does', () => {
    expect(siteHabitInput(LOG.habits[1])).toEqual({
      name: 'Rota',
      targetPerWeek: 2,
      category: 'health',
      weight: 2,
      scheduleDays: [1, 5],
      linkedSource: null,
      linkedCount: 1,
    });
  });

  it('uploads only when the site has none and the phone has some', () => {
    expect(habitUploadStep(EMPTY_UPLOAD, 0, LOG)).toBe('upload');
    expect(habitUploadStep(EMPTY_UPLOAD, 2, LOG)).toBe('done');
    expect(habitUploadStep(EMPTY_UPLOAD, 0, EMPTY_DAILY_LOG)).toBe('wait');
    // A run cut short carries on, even though the site now has some.
    expect(habitUploadStep({ ...EMPTY_UPLOAD, habits: 'uploading' }, 2, LOG)).toBe('upload');
    expect(habitUploadStep({ ...EMPTY_UPLOAD, habits: 'done' }, 0, LOG)).toBe('done');
  });

  it('does the same for the diary', () => {
    expect(diaryUploadStep(EMPTY_UPLOAD, 0, LOG)).toBe('upload');
    expect(diaryUploadStep(EMPTY_UPLOAD, 1, LOG)).toBe('done');
    expect(diaryUploadStep(EMPTY_UPLOAD, 0, EMPTY_DAILY_LOG)).toBe('wait');
    expect(diaryUploadStep({ ...EMPTY_UPLOAD, diary: 'uploading' }, 3, LOG)).toBe('upload');
  });

  it('creates live habits not yet sent, skipping ones the site refused', () => {
    expect(habitsToCreate(LOG, EMPTY_UPLOAD).map((h) => h.id)).toEqual(['h1', 'h2', 'h4']);
    expect(habitsToCreate(LOG, { ...EMPTY_UPLOAD, created: { h1: 's1', h2: '' } }).map((h) => h.id)).toEqual(['h4']);
  });

  it('sends a fortnight of days, and none for a linked habit', () => {
    expect(checkinsToUpload(LOG, LOG.habits[0], UTC_TODAY)).toEqual([
      { habitId: 'h1', day: '2026-12-01', status: 'skipped' },
      { habitId: 'h1', day: '2026-12-05', status: 'done' },
    ]);
    expect(checkinsToUpload(LOG, LOG.habits[3], UTC_TODAY)).toEqual([]);
  });

  it('sends the diary’s last year, oldest first, skipping days already sent', () => {
    expect(diaryToUpload(LOG, EMPTY_UPLOAD, UTC_TODAY).map((e) => e.day)).toEqual(['2026-11-20', '2026-12-05']);
    expect(diaryToUpload(LOG, { ...EMPTY_UPLOAD, diaryDays: ['2026-11-20'] }, UTC_TODAY).map((e) => e.day)).toEqual(['2026-12-05']);
  });

  it('reads a stored state, damaged or not', () => {
    expect(parseUploadState(null)).toEqual(EMPTY_UPLOAD);
    expect(parseUploadState({ habits: 'uploading', created: { h1: 's1', h2: 3 }, ticked: ['h1', 4], diary: 'odd' })).toEqual({
      habits: 'uploading',
      created: { h1: 's1' },
      ticked: ['h1'],
      diary: 'pending',
      diaryDays: [],
    });
  });
});
