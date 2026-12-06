import { addSet, EMPTY_LIFT_LOG, MAX_LIFT_ENTRIES, parseLiftLog, removeSet, sortEntries, validateSet } from '../fitness/lift-log-store';
import {
  applicationCounts,
  archiveHabit,
  createHabit,
  deleteDiaryEntry,
  diaryCounts,
  diaryEntry,
  diarySummaries,
  EMPTY_DAILY_LOG,
  habitsWithDays,
  liveHabits,
  parseDailyLog,
  saveDiaryEntry,
  setCheckin,
  syncLinkedHabits,
  updateHabit,
} from '../self-improvement/daily-log';
import { EMPTY_FOCUS, deleteSession, finishTimer, parseFocusState, recentLabels } from '../self-improvement/focus-store';
import { startTimer, pauseTimer } from '../self-improvement/focus-timer';
import { MAX_HABITS } from '../self-improvement/habits';
import {
  addNote,
  createItem,
  createStack,
  deleteItem,
  deleteReview,
  deleteStack,
  EMPTY_STACKS,
  parseStackData,
  renameStack,
  saveReview,
  setItemStatus,
  updateItem,
} from '../self-improvement/stack-store';
import { MAX_STACKS } from '../self-improvement/stacks';
import { newId } from '../uuid';

const TODAY = '2026-06-15';
const NOW = new Date('2026-06-15T10:00:00Z');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newId', () => {
  it('makes v4 uuids', () => {
    for (let i = 0; i < 50; i++) expect(newId()).toMatch(UUID);
    expect(newId(() => 0)).toBe('00000000-0000-4000-8000-000000000000');
    expect(newId(() => 0.9999)).toMatch(UUID);
  });
});

describe('lift log store', () => {
  const set = { exercise: 'squat', weightKg: 100, reps: 5, rpe: 8, performedOn: TODAY };

  it('checks a set with the website’s messages', () => {
    expect(validateSet(set, TODAY)).toEqual({ exercise: 'squat', weightKg: 100, reps: 5, rpe: 8, performedOn: TODAY });
    expect(() => validateSet({ ...set, exercise: 'curl' }, TODAY)).toThrow('Pick one of the listed exercises.');
    expect(() => validateSet({ ...set, weightKg: 0 }, TODAY)).toThrow('Weight must be between 0 and 1000 kg.');
    expect(() => validateSet({ ...set, weightKg: 1001 }, TODAY)).toThrow('Weight must be between 0 and 1000 kg.');
    expect(() => validateSet({ ...set, reps: 2.5 }, TODAY)).toThrow('Reps must be a whole number between 1 and 100.');
    expect(() => validateSet({ ...set, reps: 101 }, TODAY)).toThrow('Reps must be a whole number');
    expect(() => validateSet({ ...set, rpe: 8.3 }, TODAY)).toThrow('RPE must be between 5 and 10, in half points.');
    expect(() => validateSet({ ...set, rpe: 4.5 }, TODAY)).toThrow('RPE must be between 5 and 10');
    expect(validateSet({ ...set, rpe: 7.5 }, TODAY).rpe).toBe(7.5);
    expect(validateSet({ ...set, rpe: null }, TODAY).rpe).toBeNull();
    expect(() => validateSet({ ...set, performedOn: '2026-06-16' }, TODAY)).toThrow('Pick a real date on or before today.');
    expect(() => validateSet({ ...set, performedOn: '2026-02-31' }, TODAY)).toThrow('Pick a real date');
    expect(() => validateSet({ ...set, performedOn: '2025-06-01' }, TODAY)).toThrow('You can only log dates from the last year.');
    expect(validateSet({ ...set, weightKg: 102.555 }, TODAY).weightKg).toBe(102.56);
  });

  it('adds newest first and removes by id', () => {
    let log = addSet(EMPTY_LIFT_LOG, { ...set, performedOn: '2026-06-10' }, TODAY, 'a');
    log = addSet(log, set, TODAY, 'b');
    log = addSet(log, { ...set, performedOn: '2026-06-12' }, TODAY, 'c');
    log = addSet(log, set, TODAY, 'd');
    expect(log.entries.map((entry) => entry.id)).toEqual(['d', 'b', 'c', 'a']);
    expect(removeSet(log, 'b').entries.map((entry) => entry.id)).toEqual(['d', 'c', 'a']);
    expect(() => addSet(log, { ...set, reps: 0 }, TODAY, 'e')).toThrow();
  });

  it('never keeps more than the cap', () => {
    const many = { ...EMPTY_LIFT_LOG, entries: Array.from({ length: MAX_LIFT_ENTRIES }, (_, i) => ({ id: `x${i}`, exercise: 'bench' as const, weightKg: 50, reps: 5, rpe: null, performedOn: '2026-01-01' })) };
    const next = addSet(many, set, TODAY, 'new');
    expect(next.entries).toHaveLength(MAX_LIFT_ENTRIES);
    expect(next.entries[0].id).toBe('new');
  });

  it('reads damaged storage as a valid log', () => {
    expect(parseLiftLog(null)).toEqual(EMPTY_LIFT_LOG);
    expect(parseLiftLog('nonsense')).toEqual(EMPTY_LIFT_LOG);
    const parsed = parseLiftLog({
      entries: [
        { id: 'a', exercise: 'squat', weightKg: 100, reps: 5, rpe: null, performedOn: TODAY },
        { id: 'b', exercise: 'curl', weightKg: 10, reps: 5, performedOn: TODAY },
        { id: 'c', exercise: 'bench', weightKg: -1, reps: 5, performedOn: TODAY },
        { id: 'd', exercise: 'bench', weightKg: 60, reps: 5, rpe: 'x', performedOn: 'yesterday' },
        null,
      ],
      target: 7,
    });
    expect(parsed.entries.map((entry) => entry.id)).toEqual(['a']);
    expect(parsed.target).toBe(EMPTY_LIFT_LOG.target);
    expect(parseLiftLog({ entries: [], target: 3 }).target).toBe(3);
  });

  it('sorts stably by day', () => {
    const rows = [
      { id: '1', performedOn: '2026-06-01' },
      { id: '2', performedOn: '2026-06-03' },
      { id: '3', performedOn: '2026-06-01' },
    ] as Parameters<typeof sortEntries>[0];
    expect(sortEntries(rows).map((row) => row.id)).toEqual(['2', '1', '3']);
  });
});

describe('daily log: habits', () => {
  const habit = { name: 'Read 20 pages', targetPerWeek: 5 };

  it('creates, edits and archives a habit', () => {
    let log = createHabit(EMPTY_DAILY_LOG, habit, 'h1', NOW);
    expect(liveHabits(log)).toHaveLength(1);
    expect(liveHabits(log)[0]).toMatchObject({ name: 'Read 20 pages', targetPerWeek: 5, linkedSource: null, archivedAt: null });
    log = updateHabit(log, 'h1', { ...habit, name: 'Read 30 pages', scheduleDays: [1, 3, 5] });
    expect(liveHabits(log)[0]).toMatchObject({ name: 'Read 30 pages', targetPerWeek: 3 });
    log = archiveHabit(log, 'h1', NOW);
    expect(liveHabits(log)).toHaveLength(0);
    expect(log.habits).toHaveLength(1);
    expect(() => updateHabit(log, 'h1', habit)).toThrow('That habit is not on your list.');
  });

  it('refuses a blank name and more than the cap', () => {
    expect(() => createHabit(EMPTY_DAILY_LOG, { ...habit, name: '  ' }, 'h', NOW)).toThrow('Give the habit a name, up to 60 characters.');
    let log = EMPTY_DAILY_LOG;
    for (let i = 0; i < MAX_HABITS; i++) log = createHabit(log, habit, `h${i}`, NOW);
    expect(() => createHabit(log, habit, 'over', NOW)).toThrow(`You are tracking ${MAX_HABITS} habits, which is the limit.`);
  });

  it('ticks, skips and clears days inside the fortnight', () => {
    let log = createHabit(EMPTY_DAILY_LOG, habit, 'h1', NOW);
    log = setCheckin(log, 'h1', TODAY, 'done', TODAY);
    log = setCheckin(log, 'h1', '2026-06-14', 'skipped', TODAY);
    let [row] = habitsWithDays(log, {}, TODAY);
    expect(row.days).toEqual([TODAY]);
    expect(row.skipped).toEqual(['2026-06-14']);
    log = setCheckin(log, 'h1', TODAY, 'none', TODAY);
    [row] = habitsWithDays(log, {}, TODAY);
    expect(row.days).toEqual([]);
    expect(() => setCheckin(log, 'h1', '2026-05-01', 'done', TODAY)).toThrow('That day is too far back to change.');
    expect(() => setCheckin(log, 'h1', '2026-06-20', 'done', TODAY)).toThrow('You cannot log a day that has not happened yet.');
    expect(() => setCheckin(log, 'nope', TODAY, 'done', TODAY)).toThrow('That habit is not on your list.');
  });

  it('ticks linked habits from the diary and applications, never over a skip', () => {
    let log = createHabit(EMPTY_DAILY_LOG, { ...habit, name: 'Write the diary', linkedSource: 'diary' }, 'd', NOW);
    log = createHabit(log, { ...habit, name: 'Apply', linkedSource: 'applications', linkedCount: 2 }, 'a', NOW);
    log = saveDiaryEntry(log, { day: TODAY, body: 'Good day.', mood: 4 }, 'e1', NOW, TODAY);
    log = saveDiaryEntry(log, { day: '2026-06-13', body: 'Fine.', mood: null }, 'e2', NOW, TODAY);
    log = setCheckin(log, 'd', '2026-06-13', 'skipped', TODAY);
    const counts = {
      diary: diaryCounts(log),
      applications: applicationCounts(
        [
          { applied_on: TODAY, status: 'applied', updated_at: null },
          { applied_on: null, status: 'applied', updated_at: '2026-06-15T09:00:00Z' },
          { applied_on: '2026-06-14', status: 'applied', updated_at: null },
          { applied_on: null, status: 'rejected', updated_at: '2026-06-14T09:00:00Z' },
        ],
        (iso) => iso.slice(0, 10),
      ),
    };
    const synced = syncLinkedHabits(log, counts, TODAY);
    const rows = habitsWithDays(synced, counts, TODAY);
    expect(rows.find((row) => row.id === 'd')).toMatchObject({ days: [TODAY], skipped: ['2026-06-13'], linkedToday: 1 });
    expect(rows.find((row) => row.id === 'a')).toMatchObject({ days: [TODAY], linkedToday: 2 });
    expect(syncLinkedHabits(synced, counts, TODAY)).toBe(synced);
  });

  it('reads damaged storage as a valid log', () => {
    expect(parseDailyLog(undefined)).toEqual(EMPTY_DAILY_LOG);
    const parsed = parseDailyLog({
      habits: [{ id: 'h', name: 'Run', targetPerWeek: 99, scheduleMask: 0 }, { id: 'x', name: '' }],
      checkins: [{ habitId: 'h', day: TODAY, status: 'done' }, { habitId: 'h', day: 'bad', status: 'done' }, { habitId: 'h', day: TODAY, status: 'maybe' }],
      diary: [{ id: 'e', day: TODAY, body: 'Hi', mood: 9 }, { id: 'f', day: TODAY, body: '  ' }],
    });
    expect(parsed.habits).toHaveLength(1);
    expect(parsed.habits[0].targetPerWeek).toBeLessThanOrEqual(7);
    expect(parsed.checkins).toHaveLength(1);
    expect(parsed.diary).toEqual([expect.objectContaining({ id: 'e', mood: null })]);
  });
});

describe('daily log: diary', () => {
  it('keeps one entry a day and rewrites it in place', () => {
    let log = saveDiaryEntry(EMPTY_DAILY_LOG, { day: TODAY, body: 'First.  \n', mood: 3 }, 'e1', NOW, TODAY);
    log = saveDiaryEntry(log, { day: TODAY, body: 'Second.', mood: null }, 'e2', NOW, TODAY);
    expect(log.diary).toHaveLength(1);
    expect(diaryEntry(log, TODAY)).toMatchObject({ id: 'e1', body: 'Second.', mood: null });
    log = saveDiaryEntry(log, { day: '2026-06-01', body: 'Older.', mood: 5 }, 'e3', NOW, TODAY);
    expect(diarySummaries(log).map((row) => row.day)).toEqual([TODAY, '2026-06-01']);
    expect(deleteDiaryEntry(log, TODAY).diary.map((row) => row.day)).toEqual(['2026-06-01']);
  });

  it('refuses empty entries, bad moods and dates out of range', () => {
    expect(() => saveDiaryEntry(EMPTY_DAILY_LOG, { day: TODAY, body: '   ', mood: null }, 'e', NOW, TODAY)).toThrow('Write something first.');
    expect(() => saveDiaryEntry(EMPTY_DAILY_LOG, { day: TODAY, body: 'Hi', mood: 6 }, 'e', NOW, TODAY)).toThrow('Pick a mood from the five offered.');
    expect(() => saveDiaryEntry(EMPTY_DAILY_LOG, { day: '2025-01-01', body: 'Hi', mood: null }, 'e', NOW, TODAY)).toThrow('That day is too far back to change.');
  });
});

describe('stack store', () => {
  const today = { utc: TODAY, local: TODAY };
  const fields = { name: 'Creatine', detail: '5 g daily', expectation: 'Better reps by week four', startedOn: '2026-06-01', judgeAfterDays: 28 };

  function withItem() {
    let data = createStack(EMPTY_STACKS, { name: 'Supplements', kind: 'supplements' }, 's1', NOW);
    data = createItem(data, 's1', fields, { item: 'i1', note: 'n1' }, today, NOW);
    return data;
  }

  it('creates a stack and an item with a started note', () => {
    const data = withItem();
    expect(data.stacks).toEqual([expect.objectContaining({ id: 's1', kind: 'supplements' })]);
    expect(data.items[0]).toMatchObject({ id: 'i1', status: 'trying', stoppedOn: null, judgeAfterDays: 28 });
    expect(data.notes).toEqual([expect.objectContaining({ id: 'n1', kind: 'started', day: '2026-06-01', body: 'Better reps by week four' })]);
  });

  it('checks names, kinds and the caps', () => {
    expect(() => createStack(EMPTY_STACKS, { name: ' ', kind: 'sleep' }, 's', NOW)).toThrow('Give the stack a name, up to 60 characters.');
    expect(createStack(EMPTY_STACKS, { name: 'X', kind: 'banana' }, 's', NOW).stacks[0].kind).toBe('other');
    let data = EMPTY_STACKS;
    for (let i = 0; i < MAX_STACKS; i++) data = createStack(data, { name: `S${i}`, kind: 'other' }, `s${i}`, NOW);
    expect(() => createStack(data, { name: 'One more', kind: 'other' }, 'x', NOW)).toThrow(`You have ${MAX_STACKS} stacks, which is the limit.`);
    expect(() => createItem(withItem(), 'nope', fields, { item: 'i', note: 'n' }, today, NOW)).toThrow('That stack is not on your account.');
    expect(() => createItem(withItem(), 's1', { ...fields, name: '' }, { item: 'i', note: 'n' }, today, NOW)).toThrow('Give it a name, up to 80 characters.');
    expect(() => createItem(withItem(), 's1', { ...fields, startedOn: '2026-07-01' }, { item: 'i', note: 'n' }, today, NOW)).toThrow('You cannot log a day that has not happened yet.');
  });

  it('renames, and deletes a stack with everything in it', () => {
    let data = withItem();
    data = saveReview(data, { itemId: 'i1', day: TODAY, rating: 4, note: '' }, today, NOW);
    expect(renameStack(data, 's1', 'Pills').stacks[0].name).toBe('Pills');
    expect(deleteStack(data, 's1')).toEqual(EMPTY_STACKS);
  });

  it('keeps one review a day per item, after the start only', () => {
    let data = withItem();
    data = saveReview(data, { itemId: 'i1', day: TODAY, rating: 2, note: 'meh' }, today, NOW);
    data = saveReview(data, { itemId: 'i1', day: TODAY, rating: 4, note: 'better' }, today, NOW);
    expect(data.reviews).toEqual([expect.objectContaining({ day: TODAY, rating: 4, note: 'better' })]);
    expect(() => saveReview(data, { itemId: 'i1', day: '2026-05-30', rating: 3, note: '' }, today, NOW)).toThrow('You cannot review something before the day you started it.');
    expect(() => saveReview(data, { itemId: 'i1', day: TODAY, rating: 6, note: '' }, today, NOW)).toThrow('Pick one of the five ratings.');
    expect(() => saveReview(data, { itemId: 'gone', day: TODAY, rating: 3, note: '' }, today, NOW)).toThrow('That item is not on your account.');
    expect(deleteReview(data, 'i1', TODAY).reviews).toEqual([]);
  });

  it('moves between statuses, needs a reason to drop, and logs each move', () => {
    let data = withItem();
    expect(() => setItemStatus(data, 'i1', { status: 'dropped', day: TODAY, note: ' ' }, 'n2', today, NOW)).toThrow('Say why you are dropping it');
    data = setItemStatus(data, 'i1', { status: 'dropped', day: TODAY, note: 'No effect' }, 'n2', today, NOW);
    expect(data.items[0]).toMatchObject({ status: 'dropped', stoppedOn: TODAY });
    data = setItemStatus(data, 'i1', { status: 'trying', day: TODAY, note: '' }, 'n3', today, NOW);
    expect(data.items[0]).toMatchObject({ status: 'trying', stoppedOn: null });
    expect(data.notes.map((note) => note.kind)).toEqual(['started', 'dropped', 'trying']);
    expect(setItemStatus(data, 'i1', { status: 'trying', day: TODAY, note: '' }, 'n4', today, NOW)).toBe(data);
    expect(() => setItemStatus(data, 'i1', { status: 'gone', day: TODAY, note: '' }, 'n4', today, NOW)).toThrow('Pick one of the four statuses.');
  });

  it('edits an item without moving its start past its reviews', () => {
    let data = withItem();
    data = saveReview(data, { itemId: 'i1', day: '2026-06-05', rating: 3, note: '' }, today, NOW);
    expect(updateItem(data, 'i1', { ...fields, detail: '3 g' }, today, NOW).items[0].detail).toBe('3 g');
    expect(() => updateItem(data, 'i1', { ...fields, startedOn: '2026-06-10' }, today, NOW)).toThrow('You rated this on 2026-06-05.');
  });

  it('adds stack notes and deletes an item with its history', () => {
    let data = withItem();
    data = addNote(data, { stackId: 's1', itemId: null, day: TODAY, body: 'Calmer week.' }, 'n9', today, NOW);
    expect(() => addNote(data, { stackId: 's1', itemId: null, day: TODAY, body: '  ' }, 'n10', today, NOW)).toThrow('Write something first.');
    data = saveReview(data, { itemId: 'i1', day: TODAY, rating: 5, note: '' }, today, NOW);
    data = deleteItem(data, 'i1');
    expect(data.items).toEqual([]);
    expect(data.reviews).toEqual([]);
    expect(data.notes.map((note) => note.id)).toEqual(['n9']);
  });

  it('round-trips through storage and drops what cannot be read', () => {
    const data = withItem();
    expect(parseStackData(JSON.parse(JSON.stringify(data)))).toEqual(data);
    expect(parseStackData(null)).toEqual(EMPTY_STACKS);
    expect(parseStackData({ stacks: [{ id: 1 }], items: 'x' }).items).toEqual([]);
  });
});

describe('focus store', () => {
  const START = Date.parse('2026-06-15T09:00:00Z');
  const id = '11111111-2222-4333-8444-555555555555';

  it('logs the whole minutes a timer ran, paused time left out', () => {
    let timer = startTimer({ id, label: 'Maths', lengthMinutes: 25, now: START });
    timer = pauseTimer(timer, START + 10 * 60_000);
    const { state, outcome } = finishTimer({ ...EMPTY_FOCUS, timer }, START + 40 * 60_000, TODAY);
    expect(outcome).toEqual({ kind: 'logged', session: expect.objectContaining({ id, label: 'Maths', minutes: 10, day: TODAY }) });
    expect(state.timer).toBeNull();
    expect(state.sessions).toHaveLength(1);
    expect(deleteSession(state, id).sessions).toEqual([]);
  });

  it('logs nothing under a minute, and nothing when no timer runs', () => {
    const timer = startTimer({ id, label: 'Maths', lengthMinutes: 25, now: START });
    const { state, outcome } = finishTimer({ ...EMPTY_FOCUS, timer }, START + 59_000, TODAY);
    expect(outcome).toEqual({ kind: 'short' });
    expect(state.sessions).toEqual([]);
    expect(finishTimer(EMPTY_FOCUS, START, TODAY)).toEqual({ state: EMPTY_FOCUS, outcome: null });
  });

  it('never logs the same timer twice', () => {
    const timer = startTimer({ id, label: 'Maths', lengthMinutes: 25, now: START });
    const once = finishTimer({ ...EMPTY_FOCUS, timer }, START + 30 * 60_000, TODAY).state;
    const twice = finishTimer({ ...once, timer }, START + 30 * 60_000, TODAY).state;
    expect(twice.sessions).toHaveLength(1);
  });

  it('reads damaged storage, keeping a running timer that is valid', () => {
    expect(parseFocusState(null)).toEqual(EMPTY_FOCUS);
    const timer = startTimer({ id, label: 'Physics', lengthMinutes: 45, now: START });
    const parsed = parseFocusState(JSON.parse(JSON.stringify({ sessions: [{ id: 'bad' }], goal: 9999, lengthMinutes: 2, label: '', timer })));
    expect(parsed.sessions).toEqual([]);
    expect(parsed.goal).toBe(600);
    expect(parsed.lengthMinutes).toBe(5);
    expect(parsed.label).toBe('Focus');
    expect(parsed.timer).toEqual(timer);
    expect(parseFocusState({ timer: { id: 'x' } }).timer).toBeNull();
  });

  it('lists recent labels once each, newest first', () => {
    const session = (n: number, label: string) => ({
      id: `00000000-0000-4000-8000-00000000000${n}`,
      label,
      minutes: 10,
      day: TODAY,
      startedAt: new Date(START + n * 60_000).toISOString(),
    });
    expect(recentLabels([session(1, 'Maths'), session(2, 'physics'), session(3, 'maths')])).toEqual(['maths', 'physics']);
  });
});
