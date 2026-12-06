import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { admissionsBank } from '@/lib/admissions/practice';
import { getAdmissionsProgress, resetAdmissionsProgress } from '@/lib/admissions/progress';
import { emptyBook } from '@/lib/grades';
import { openOutside } from '@/lib/open';
import * as Queries from '@/lib/universities/queries';

jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
    },
  };
});
jest.mock('@/lib/open', () => ({
  openOutside: jest.fn(() => Promise.resolve()),
  shareLink: jest.fn(() => Promise.resolve()),
  copyText: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
    },
  },
}));
jest.mock('@/lib/universities/queries', () => ({
  fetchGradeBook: jest.fn(),
  saveGradeBook: jest.fn(() => Promise.resolve()),
  fetchDegreeApprenticeships: jest.fn(),
}));

/* eslint-disable @typescript-eslint/no-require-imports -- the screens are loaded as they are routed */
const SCREENS = {
  _layout: () => <Stack />,
  'universities/index': require('@/app/universities/index').default,
  'universities/imperial': require('@/app/universities/imperial').default,
  'universities/tests': require('@/app/universities/tests').default,
  'universities/questions': require('@/app/universities/questions').default,
  'universities/timed': require('@/app/universities/timed').default,
  'universities/plan': require('@/app/universities/plan').default,
  'universities/grades': require('@/app/universities/grades').default,
  'universities/ps-guide': require('@/app/universities/ps-guide').default,
  'universities/ps-review': require('@/app/universities/ps-review').default,
  'universities/programme': require('@/app/universities/programme').default,
  'universities/parents': require('@/app/universities/parents').default,
  'universities/apprenticeships': require('@/app/universities/apprenticeships').default,
};
/* eslint-enable @typescript-eslint/no-require-imports */

beforeEach(() => {
  jest.useFakeTimers();
  resetAdmissionsProgress();
  jest.mocked(Queries.fetchGradeBook).mockResolvedValue({ book: emptyBook(), where: 'account' });
  jest.mocked(Queries.fetchDegreeApprenticeships).mockResolvedValue({ total: 1, pageCount: 1, rows: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      title: 'Technology Degree Apprenticeship 2027',
      programme_type: 'apprenticeship',
      location: 'London',
      deadline: null,
      apply_url: 'https://example.com/apply',
      status: 'open',
      first_seen_at: null,
      cover_letter_required: null,
      visa_sponsorship: null,
      companies: { name: 'Acme Bank', slug: 'acme-bank', logo_url: null },
    },
  ] });
});

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

async function launch(url: string) {
  await renderRouter(SCREENS, { initialUrl: url });
  await act(async () => {
    jest.advanceTimersByTime(0);
  });
}

async function press(target: string | RegExp) {
  await act(async () => {
    fireEvent.press(screen.getAllByText(target)[0]);
  });
}

describe('the Universities hub', () => {
  it('lists every university page and opens one', async () => {
    await launch('/universities');
    for (const label of ['Applying to Imperial', 'Question bank', 'Timed sets', 'Study plan', 'Grades tracker', 'For parents', 'Degree apprenticeships']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    await press('Study plan');
    expect(screen.getByText('Work on next')).toBeTruthy();
  });

  it('hides the paid review on iOS', async () => {
    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    try {
      await launch('/universities');
      expect(screen.queryByText('Personal statement review')).toBeNull();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    }
  });
});

describe('the guides', () => {
  it('shows Imperial’s courses, filtered by test, with their official pages', async () => {
    await launch('/universities/imperial');
    expect(screen.getByText('Economics, Finance and Data Science')).toBeTruthy();
    await press('ESAT');
    expect(screen.queryByText('Economics, Finance and Data Science')).toBeNull();
    expect(screen.getByText('Key dates')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText("Imperial's page")[0]);
    });
    expect(openOutside).toHaveBeenCalledWith(expect.stringContaining('imperial.ac.uk'), 'browser');
  });

  it('shows the TMUA and ESAT guide', async () => {
    await launch('/universities/tests');
    expect(screen.getByText('Paper 1: Applications of Mathematical Knowledge')).toBeTruthy();
    expect(screen.getByText('Dates and fees')).toBeTruthy();
  });

  it('shows the personal statement guide by subject', async () => {
    await launch('/universities/ps-guide');
    expect(screen.getByText('The format: three questions, one limit')).toBeTruthy();
    expect(screen.getByText('Why do you want to study this course or subject?')).toBeTruthy();
  });

  it('shows the review without a price', async () => {
    await launch('/universities/ps-review');
    expect(screen.getByText('What you get')).toBeTruthy();
    expect(screen.queryByText(/£/)).toBeNull();
  });

  it('shows the parents page', async () => {
    await launch('/universities/parents');
    expect(screen.getByText('What is stored about them')).toBeTruthy();
    await press('Email simplytk');
    expect(openOutside).toHaveBeenCalledWith('mailto:simplytk.business@gmail.com', 'system');
  });

  it('builds a training week', async () => {
    await launch('/universities/programme');
    expect(screen.getByText('Upper 1')).toBeTruthy();
    await press('2 days');
    expect(screen.getByText('Full body A')).toBeTruthy();
  });

  it('lists live degree apprenticeships', async () => {
    await launch('/universities/apprenticeships');
    expect(screen.getByText('Technology Degree Apprenticeship 2027')).toBeTruthy();
    expect(screen.getByText(/including roles at Acme Bank/)).toBeTruthy();
  });
});

describe('ESAT and TMUA practice', () => {
  it('checks an answer in the question bank and keeps it on the phone', async () => {
    await launch('/universities/questions?module=esat_maths1&topic=Number');
    const first = admissionsBank('esat_maths1').find((q) => q.topic === 'Number' && q.id === 'EM1-001')!;
    expect(screen.getByText(first.stem)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(`E, ${first.options[first.answer]}`));
    });
    await press('Check answer');
    expect(screen.getByText('Correct')).toBeTruthy();
    expect(screen.getByText('Worked solution')).toBeTruthy();
    expect(getAdmissionsProgress()['EM1-001']).toMatchObject({ attempts: 1, lastCorrect: true });
  });

  it('sits a starter check against the clock and marks it', async () => {
    await launch('/universities/timed?module=tmua_paper1');
    await press('Start starter check');
    expect(screen.getByLabelText('Question 1 of 10')).toBeTruthy();
    await press('Finish');
    expect(screen.getByText('Finish the set?')).toBeTruthy();
    await press('Finish and mark it');
    expect(screen.getByText('0 of 10 correct')).toBeTruthy();
    expect(screen.getByText('Where the marks went')).toBeTruthy();
  });

  it('marks itself when the time runs out', async () => {
    await launch('/universities/timed?module=esat_maths1&set=check');
    await press('Start starter check');
    await act(async () => {
      jest.advanceTimersByTime(16 * 60_000);
    });
    expect(screen.getByText(/Time ran out at \d+ minutes/)).toBeTruthy();
  });

  it('keeps no choice made after the end time', async () => {
    await launch('/universities/timed?module=esat_maths1&set=check');
    await press('Start starter check');
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^A, /));
    });
    expect(screen.getByLabelText(/^A, /).props.accessibilityState.selected).toBe(true);
    // Past the end time, before the clock's next reading ends the set.
    jest.setSystemTime(Date.now() + 16 * 60_000);
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^B, /));
    });
    expect(screen.getByLabelText(/^A, /).props.accessibilityState.selected).toBe(true);
    expect(screen.getByLabelText(/^B, /).props.accessibilityState.selected).toBe(false);
  });

  it('asks for a starter check before there is a plan', async () => {
    await launch('/universities/plan');
    expect(screen.getByText('No ESAT answers on this phone yet.')).toBeTruthy();
    expect(screen.getByText('ESAT Mathematics 1')).toBeTruthy();
  });
});

describe('the grades tracker', () => {
  it('adds a module, works out the classification and saves it', async () => {
    await launch('/universities/grades');
    expect(screen.getByText('No marks yet')).toBeTruthy();
    await press('Add your first module');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Mark for module'), '72');
    });
    expect(screen.getAllByText('First').length).toBeGreaterThan(0);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(Queries.saveGradeBook).toHaveBeenCalledWith(expect.objectContaining({ modules: [expect.objectContaining({ year: 1 })] }), 'account');
  });
});
