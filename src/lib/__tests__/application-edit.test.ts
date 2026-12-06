import {
  addRoundInput,
  appliedOnRole,
  asksForDivision,
  completedAtFor,
  dayValue,
  DIVISIONS,
  draftOf,
  formatReminderDay,
  isDay,
  isTime,
  joinLocal,
  manualApplicationRow,
  manualCopy,
  manualProblem,
  newRoundRow,
  notesValue,
  reminderDateProblem,
  reminderLine,
  reminderQuickPicks,
  roundChanges,
  roundDateProblem,
  roundPatchRow,
  roundRow,
  splitLocal,
  starredFirst,
} from '@/lib/applications/edit';

const NOW = new Date('2026-12-06T10:00:00Z');

describe('rounds', () => {
  it('writes the columns the site writes, emptying blanks to null', () => {
    expect(roundRow({ kind: 'video_interview', label: '  ', provider: ' HireVue ', dueOn: '', scheduledAt: null, notes: ' x ' })).toEqual({
      kind: 'video_interview',
      label: null,
      provider: 'HireVue',
      due_on: null,
      scheduled_at: null,
      notes: 'x',
    });
    expect(roundRow({})).toEqual({});
  });

  it('stamps completed_at for a sat or decided round and clears it otherwise', () => {
    expect(completedAtFor('submitted', NOW)).toBe(NOW.toISOString());
    expect(completedAtFor('failed', NOW)).toBe(NOW.toISOString());
    expect(completedAtFor('scheduled', NOW)).toBeNull();
    expect(roundPatchRow({ status: 'passed' }, NOW)).toEqual({ status: 'passed', completed_at: NOW.toISOString() });
    expect(roundPatchRow({ status: 'upcoming' }, NOW)).toEqual({ status: 'upcoming', completed_at: null });
    // No status, no stamp: a date change leaves completed_at alone.
    expect(roundPatchRow({ dueOn: '2027-01-02' }, NOW)).toEqual({ due_on: '2027-01-02' });
  });

  it('adds a round after the last one', () => {
    const input = addRoundInput('online_assessment', '2027-01-15', '');
    expect(input).toEqual({ kind: 'online_assessment', dueOn: '2027-01-15', scheduledAt: null, status: 'upcoming' });
    expect(newRoundRow(input, { applicationId: 'a', userId: 'u', lastPosition: 2 }, NOW)).toEqual({
      kind: 'online_assessment',
      status: 'upcoming',
      due_on: '2027-01-15',
      scheduled_at: null,
      application_id: 'a',
      user_id: 'u',
      position: 3,
      completed_at: null,
    });
    expect(newRoundRow(input, { applicationId: 'a', userId: 'u', lastPosition: null }, NOW).position).toBe(0);
  });

  it('schedules a round with a day and a time', () => {
    const input = addRoundInput('assessment_centre', '2027-01-15', '14:30');
    expect(input.status).toBe('scheduled');
    expect(input.scheduledAt).toBe(new Date('2027-01-15T14:30:00').toISOString());
  });

  const ROUND = {
    kind: 'online_assessment' as const,
    status: 'upcoming' as const,
    due_on: '2027-01-15',
    scheduled_at: null,
    provider: null,
    label: null,
  };

  it('sends only what changed, and the status only when it moved', () => {
    const draft = draftOf(ROUND);
    expect(draft).toEqual({ kind: 'online_assessment', status: 'upcoming', day: '2027-01-15', time: '', provider: null, label: '' });
    expect(roundChanges(ROUND, draft)).toBeNull();
    expect(roundChanges(ROUND, { ...draft, status: 'submitted' })).toEqual({ status: 'submitted' });
    expect(roundChanges(ROUND, { ...draft, provider: 'SHL', label: ' Numerical ' })).toEqual({ provider: 'SHL', label: ' Numerical ' });
    expect(roundChanges(ROUND, { ...draft, time: '09:00' })).toEqual({
      dueOn: '2027-01-15',
      scheduledAt: new Date('2027-01-15T09:00:00').toISOString(),
    });
    expect(roundChanges(ROUND, { ...draft, day: '' })).toEqual({ dueOn: null, scheduledAt: null });
  });

  it('checks the date and time', () => {
    expect(roundDateProblem('', '')).toBeNull();
    expect(roundDateProblem('2027-02-30', '')).toMatch(/YYYY-MM-DD/);
    expect(roundDateProblem('2027-02-03', '25:00')).toMatch(/HH:MM/);
    expect(roundDateProblem('', '10:00')).toMatch(/date/);
  });
});

describe('dates', () => {
  it('reads days and times', () => {
    expect(isDay('2028-02-29')).toBe(true);
    expect(isDay('2027-02-29')).toBe(false);
    expect(isDay('27-1-1')).toBe(false);
    expect(isTime('23:59')).toBe(true);
    expect(isTime('24:00')).toBe(false);
    expect(joinLocal('2027-01-15', '')).toBeNull();
    expect(splitLocal(null)).toEqual({ day: '', time: '' });
    const iso = joinLocal('2027-01-15', '08:05')!;
    expect(splitLocal(iso)).toEqual({ day: '2027-01-15', time: '08:05' });
  });

  it('saves a typed day, clears an empty one and refuses anything else', () => {
    expect(dayValue(' 2027-01-15 ')).toBe('2027-01-15');
    expect(dayValue('')).toBeNull();
    expect(dayValue('15/01/2027')).toBeUndefined();
  });

  it('treats applied_on as the due date while there is a test to sit and no rounds, as the site does', () => {
    expect(appliedOnRole({ status: 'online_test' }, 0)).toBe('due');
    expect(appliedOnRole({ status: 'interview' }, 0)).toBe('due');
    expect(appliedOnRole({ status: 'interview' }, 2)).toBe('applied');
    expect(appliedOnRole({ status: 'online_test', stage_completed_at: '2026-12-01T00:00:00Z' }, 0)).toBe('applied');
    expect(appliedOnRole({ status: 'applied' }, 0)).toBe('applied');
    expect(appliedOnRole({ status: 'not_started' }, 0)).toBeNull();
  });
});

describe('the application', () => {
  it('trims notes and empties them to null', () => {
    expect(notesValue('  spoke to Sam  ')).toBe('spoke to Sam');
    expect(notesValue('   ')).toBeNull();
  });

  it('asks for the division only when the listing does not say and never for an event', () => {
    expect(asksForDivision({ kind: 'internship', jobs: null })).toBe(true);
    expect(asksForDivision({ kind: 'internship', jobs: { division: null } })).toBe(true);
    expect(asksForDivision({ kind: 'internship', jobs: { division: 'Risk' } })).toBe(false);
    expect(asksForDivision({ kind: 'event', jobs: null })).toBe(false);
    expect(DIVISIONS).toContain('Investment Banking');
  });

  it('puts starred rows first and keeps the order otherwise', () => {
    const rows = [{ id: 1 }, { id: 2, starred: true }, { id: 3, starred: false }, { id: 4, starred: true }];
    expect(starredFirst(rows).map((row) => row.id)).toEqual([2, 4, 1, 3]);
  });
});

describe('adding by hand', () => {
  it('inserts the row the site inserts', () => {
    expect(
      manualApplicationRow({ kind: 'internship', company: ' Goldman Sachs ', title: ' Summer Analyst ', url: ' ', stage: 'applied' }, 'u', NOW),
    ).toEqual({
      user_id: 'u',
      job_id: null,
      kind: 'internship',
      manual_company: 'Goldman Sachs',
      manual_title: 'Summer Analyst',
      manual_url: null,
      status: 'applied',
      applied_on: '2026-12-06',
      updated_at: NOW.toISOString(),
    });
  });

  it('stamps a done stage and keeps a reminder only before applying', () => {
    const done = manualApplicationRow(
      { kind: 'internship', company: 'A', title: 'B', url: '', stage: 'interview_done', remindOn: '2027-01-01' },
      'u',
      NOW,
    );
    expect(done).toMatchObject({ status: 'interview', applied_on: null, stage_completed_at: NOW.toISOString() });
    expect(done).not.toHaveProperty('remind_on');
    const later = manualApplicationRow(
      { kind: 'event', company: 'YC', title: 'Batch', url: 'https://yc.com', stage: 'not_started', remindOn: '2027-01-01' },
      'u',
      NOW,
    );
    expect(later).toMatchObject({ kind: 'event', status: 'not_started', remind_on: '2027-01-01', manual_url: 'https://yc.com' });
  });

  it('needs a company and a role, and a link that looks like one', () => {
    expect(manualProblem({ company: '', title: 'x', url: '' })).toMatch(/company/);
    expect(manualProblem({ company: 'x', title: ' ', url: '' })).toMatch(/role/);
    expect(manualProblem({ company: 'x', title: 'y', url: 'goldman' })).toMatch(/https/);
    expect(manualProblem({ company: 'x', title: 'y', url: 'https://gs.com/careers' })).toBeNull();
    expect(manualCopy('event').company).toBe('Organiser');
    expect(manualCopy('internship').role).toBe('Role');
  });
});

describe('the reminder to apply', () => {
  it('refuses a past day, a day after the deadline and a bad date', () => {
    expect(reminderDateProblem('2026-12-06', '2026-12-06', null)).toBeNull();
    expect(reminderDateProblem('2026-12-05', '2026-12-06', null)).toBe('past');
    expect(reminderDateProblem('2027-01-10', '2026-12-06', '2027-01-01T23:00:00Z')).toBe('after_deadline');
    expect(reminderDateProblem('soon', '2026-12-06', null)).toBe('invalid');
  });

  it('offers days before the deadline, or tomorrow and next week', () => {
    expect(reminderQuickPicks('2026-12-06', null)).toEqual([
      { label: 'Tomorrow', day: '2026-12-07' },
      { label: 'In a week', day: '2026-12-13' },
    ]);
    expect(reminderQuickPicks('2026-12-06', '2026-12-20T12:00:00Z').map((pick) => pick.day)).toEqual([
      '2026-12-13',
      '2026-12-18',
      '2026-12-07',
    ]);
  });

  it('says when it is set or sent', () => {
    expect(formatReminderDay('2026-12-18', '2026-12-06')).toBe('18 Dec');
    expect(formatReminderDay('2027-01-02', '2026-12-06')).toBe('2 Jan 2027');
    expect(reminderLine('2026-12-18', null, '2026-12-06')).toBe('Reminder 18 Dec');
    expect(reminderLine('2026-12-18', '2026-12-18T08:00:00Z', '2026-12-06')).toBe('Reminded 18 Dec');
    expect(reminderLine(null, null, '2026-12-06')).toBe('No reminder set');
  });
});
