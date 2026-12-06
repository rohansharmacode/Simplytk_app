import { sentThisWeek, startOfWeek, targetLine, weeklyTargetOf } from '@/lib/dashboard/weekly-target';

describe('the weekly target', () => {
  // Wednesday 9 December 2026, midday on the phone.
  const now = new Date(2026, 11, 9, 12);

  it('starts the week on Monday', () => {
    expect(startOfWeek(now)).toBe('2026-12-07');
    expect(startOfWeek(new Date(2026, 11, 13, 23))).toBe('2026-12-07');
    expect(startOfWeek(new Date(2026, 11, 7, 0, 5))).toBe('2026-12-07');
  });

  it('counts applications sent since Monday, as the site does', () => {
    const rows = [
      { status: 'applied', updated_at: '2026-12-08T10:00:00Z' },
      { status: 'interview', updated_at: '2026-12-07T09:00:00Z' },
      { status: 'not_started', updated_at: '2026-12-08T10:00:00Z' },
      { status: 'applied', updated_at: '2026-12-01T10:00:00Z' },
      { status: null, updated_at: '2026-12-08T10:00:00Z' },
      { status: 'offer', updated_at: null },
    ];
    expect(sentThisWeek(rows, now)).toBe(2);
  });

  it('reads the target off the focus, and nothing without a focus', () => {
    expect(weeklyTargetOf(null)).toBeUndefined();
    expect(weeklyTargetOf({ intents: ['applications'], weeklyTarget: 3 })).toBe(3);
    expect(weeklyTargetOf({ intents: ['applications'], weeklyTarget: null })).toBeNull();
    expect(weeklyTargetOf({ intents: ['applications'], weeklyTarget: 40 })).toBeNull();
  });

  it('says how far through the week', () => {
    expect(targetLine(1, 3)).toBe('2 more to send this week.');
    expect(targetLine(4, 3)).toBe('Target hit for this week.');
  });
});
