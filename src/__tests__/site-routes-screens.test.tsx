import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Storage from 'expo-sqlite/kv-store';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DiaryScreen from '@/app/diary';
import HabitTrackerScreen from '@/app/habit-tracker';
import OaLeaderboardScreen from '@/app/oa-leaderboard';
import QuestScreen from '@/app/quest';
import SubmitOpeningScreen from '@/app/submit-opening';
import { resetDeviceLogsForTests } from '@/hooks/use-device-log';
import { setSessionForTests } from '@/lib/session';
import * as Api from '@/lib/site-api';
import { openWebPage } from '@/lib/web-pages';

/** The screens on the site's preview routes: habits, the diary, submitting, the OA board, the road. */

// Gesture Handler binds its gestures to the UI runtime, which the test environment does not have.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
  useNavigation: () => ({ setOptions: jest.fn() }),
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  router: { push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
      clear: () => store.clear(),
    },
  };
});
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn() } } }));
jest.mock('@/lib/splash', () => ({ hideSplash: jest.fn() }));
jest.mock('@/lib/web-pages', () => ({ openWebPage: jest.fn(), openSitePath: jest.fn() }));
jest.mock('@/lib/applications/queries', () => ({ fetchApplications: jest.fn(() => Promise.resolve([])) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/site-api', () => ({
  ...jest.requireActual('@/lib/site-api'),
  getHabits: jest.fn(),
  addSiteHabit: jest.fn(),
  checkinSiteHabit: jest.fn(),
  updateSiteHabit: jest.fn(),
  archiveSiteHabit: jest.fn(),
  getDiary: jest.fn(),
  getDiaryDay: jest.fn(),
  saveSiteDiary: jest.fn(),
  removeSiteDiary: jest.fn(),
  submitContribution: jest.fn(),
  getOaLeaderboard: jest.fn(),
  getProgress: jest.fn(),
}));

const USER = 'user-1';
const SESSION = { access_token: 't', expires_at: 9_999_999_999, user: { id: USER } } as never;

const PHONE_HABIT = {
  id: 'phone-1',
  name: 'Read',
  targetPerWeek: 3,
  category: 'mind',
  weight: 2,
  scheduleMask: 0,
  linkedSource: null,
  linkedCount: 1,
  sortOrder: 0,
  archivedAt: null,
  createdAt: '2026-11-01T00:00:00.000Z',
};
const SITE_HABIT = { ...PHONE_HABIT, id: 'site-1', name: 'Run', days: ['2026-12-05'], skipped: [], linkedToday: null };

function phoneLog(log: object) {
  Storage.setItemSync(`log:daily-log:${USER}`, JSON.stringify(log));
}

async function show(element: ReactElement) {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <GestureHandlerRootView>{element}</GestureHandlerRootView>
    </SafeAreaProvider>,
  );
  await settle();
}

async function settle() {
  for (let i = 0; i < 5; i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(0);
    });
  }
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-12-06T12:00:00Z') });
  (Storage as unknown as { clear: () => void }).clear();
  resetDeviceLogsForTests();
  setSessionForTests(SESSION);
  jest.mocked(Api.checkinSiteHabit).mockResolvedValue({ day: '2026-12-05', status: 'done' });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the habit tracker', () => {
  it('keeps the phone’s habits while the route is missing', async () => {
    phoneLog({ habits: [PHONE_HABIT], checkins: [], diary: [] });
    jest.mocked(Api.getHabits).mockRejectedValue(new Api.SiteApiMissing('/api/app/habits'));
    await show(<HabitTrackerScreen />);
    expect(screen.getByText('Read')).toBeTruthy();
    expect(Api.addSiteHabit).not.toHaveBeenCalled();
  });

  it('uploads the phone’s habits once when the site has none, then shows the site’s', async () => {
    phoneLog({ habits: [PHONE_HABIT], checkins: [{ habitId: 'phone-1', day: '2026-12-05', status: 'done' }], diary: [] });
    jest
      .mocked(Api.getHabits)
      .mockResolvedValueOnce({ habits: [] })
      .mockResolvedValue({ habits: [{ ...SITE_HABIT, id: 'site-9', name: 'Read' }] });
    jest.mocked(Api.addSiteHabit).mockResolvedValue({ habit: { id: 'site-9' } });
    await show(<HabitTrackerScreen />);
    expect(Api.addSiteHabit).toHaveBeenCalledTimes(1);
    expect(Api.addSiteHabit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Read', targetPerWeek: 3, scheduleDays: [] }));
    expect(Api.checkinSiteHabit).toHaveBeenCalledWith('site-9', '2026-12-05', 'done');
    expect(screen.getByText('Read')).toBeTruthy();
    expect(JSON.parse(Storage.getItemSync(`log:site-upload:${USER}`) ?? '{}').habits).toBe('done');
  });

  it('uploads nothing when the site already has habits, and saves a tick there', async () => {
    phoneLog({ habits: [PHONE_HABIT], checkins: [], diary: [] });
    jest.mocked(Api.getHabits).mockResolvedValue({ habits: [SITE_HABIT] });
    await show(<HabitTrackerScreen />);
    expect(Api.addSiteHabit).not.toHaveBeenCalled();
    expect(screen.getByText('Run')).toBeTruthy();
    expect(screen.queryByText('Read')).toBeNull();
    // The site has no "delete everything", so the button is the phone copy's only.
    expect(screen.queryByText('Delete my daily log')).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^Run on today: /));
    });
    await settle();
    expect(Api.checkinSiteHabit).toHaveBeenCalledWith('site-1', '2026-12-06', 'done');
  });
});

describe('the diary', () => {
  it('uploads the phone’s entries once, then reads and writes the site’s', async () => {
    phoneLog({
      habits: [],
      checkins: [],
      diary: [{ id: 'd1', day: '2026-12-04', body: 'Phone entry', mood: 3, updatedAt: '2026-12-04T20:00:00Z' }],
    });
    jest.mocked(Api.getDiary).mockResolvedValue({ entries: [] });
    jest.mocked(Api.getDiaryDay).mockResolvedValue({ entry: null });
    jest.mocked(Api.saveSiteDiary).mockImplementation(async (day, body, mood) => ({
      entry: { id: 's', day, body, mood, updatedAt: '2026-12-06T12:00:00Z' },
    }));
    await show(<DiaryScreen />);
    expect(Api.saveSiteDiary).toHaveBeenCalledWith('2026-12-04', 'Phone entry', 3);
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(/^Your entry for/), 'Revision went well.');
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Save entry'));
    });
    await settle();
    expect(Api.saveSiteDiary).toHaveBeenLastCalledWith('2026-12-06', 'Revision went well.', null);
    expect(screen.getByText('Save changes')).toBeTruthy();
  });
});

describe('submitting an opening', () => {
  async function fillAndSend() {
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Link to the opening'), 'notalink');
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Submit opening'));
    });
    await settle();
  }

  it('shows the site’s own message', async () => {
    jest.mocked(Api.submitContribution).mockRejectedValue(new Api.SiteApiError('Please enter a valid link.', 400));
    await show(<SubmitOpeningScreen />);
    await fillAndSend();
    expect(Api.submitContribution).toHaveBeenCalledWith({ url: 'notalink' });
    expect(screen.getByText('Please enter a valid link.')).toBeTruthy();
  });

  it('thanks the student once it is queued', async () => {
    jest.mocked(Api.submitContribution).mockResolvedValue({ ok: true, extracted: null });
    await show(<SubmitOpeningScreen />);
    await fillAndSend();
    expect(screen.getByText('Thanks, it’s in the review queue')).toBeTruthy();
  });

  it('opens the site’s form while the route is missing', async () => {
    jest.mocked(Api.submitContribution).mockRejectedValue(new Api.SiteApiMissing('/api/app/contributions'));
    await show(<SubmitOpeningScreen />);
    await fillAndSend();
    await act(async () => {
      fireEvent.press(screen.getByText('Open the form'));
    });
    expect(openWebPage).toHaveBeenCalledWith('/submit-opening', 'Submit an opening');
  });
});

describe('the overall OA leaderboard', () => {
  it('shows the board, your row and your points game by game', async () => {
    jest.mocked(Api.getOaLeaderboard).mockResolvedValue({
      view: 'players',
      period: 'month',
      games: [
        { key: 'mm', label: 'Mental Maths', path: '/mental-maths' },
        { key: 'ar', label: 'Arrows', path: '/arrows' },
      ],
      maxPointsPerGame: 1000,
      entries: [
        { rank: 1, username: 'ada', isYou: false, total: 1900, gamesPlayed: 2, university: 'Imperial' },
        { rank: 2, username: 'rohan', isYou: true, total: 800, gamesPlayed: 1, university: null },
      ],
      near: [],
      totalPlayers: 2,
      you: {
        rank: 2,
        username: 'rohan',
        total: 800,
        gamesPlayed: 1,
        breakdown: [
          { game: 'mm', label: 'Mental Maths', path: '/mental-maths', best: 41, points: 800, players: 2 },
          { game: 'ar', label: 'Arrows', path: '/arrows', best: null, points: 0, players: 1 },
        ],
      },
    });
    await show(<OaLeaderboardScreen />);
    expect(Api.getOaLeaderboard).toHaveBeenCalledWith('players', 'month');
    expect(screen.getByText('ada')).toBeTruthy();
    expect(screen.getByText('Best 41 · 2 players')).toBeTruthy();
    expect(screen.getByText('Not played yet')).toBeTruthy();
    expect(screen.getByLabelText('You: rank 2, You, 800 pts')).toBeTruthy();
  });

  it('offers the web page until the route is live', async () => {
    jest.mocked(Api.getOaLeaderboard).mockRejectedValue(new Api.SiteApiMissing('/api/app/oa-leaderboard'));
    await show(<OaLeaderboardScreen />);
    expect(screen.getByText('Coming to the app soon')).toBeTruthy();
  });
});

describe('the quest road', () => {
  it('shows the eight universities as islands, opening on yours', async () => {
    jest.mocked(Api.getProgress).mockResolvedValue({
      journey: { tests: { sessions: 0, dailyPlays: 40, duels: 0 } } as never,
      awards: null,
      focus: null,
    });
    await show(<QuestScreen />);
    // 40 Daily Challenges: 10,000 points, in Oxbrimp, 6,000 short of Woxbridge.
    expect(screen.getByText('6,000 points to Woxbridge')).toBeTruthy();
    // Under the islands: the one in view (yours) and what it took.
    expect(screen.getByText('7,500 points')).toBeTruthy();
    await act(async () => {
      fireEvent(screen.getByTestId('quest-islands'), 'layout', { nativeEvent: { layout: { width: 340, height: 400 } } });
    });
    expect(screen.getByLabelText('Derbypool, locked, 115,000 points to go, gives the title Chancellor')).toBeTruthy();
    expect(screen.getByLabelText('Oxbrimp, your university, title Scholar')).toBeTruthy();
    expect(screen.getByLabelText('Oxbridge, unlocked, title Fresher')).toBeTruthy();
    // Tapping an island ahead brings it into view, with the points still to go.
    await act(async () => fireEvent.press(screen.getByLabelText('Woxbridge, locked, 6,000 points to go, gives the title Fellow')));
    expect(screen.getByText('6,000 points to go')).toBeTruthy();
    // A first visit records where you are without playing an unlock.
    expect(screen.queryByText('You got in')).toBeNull();
  });

  it('plays the unlock moment for a university reached since last time', async () => {
    Storage.setItemSync(`log:quest-seen-points:${USER}`, JSON.stringify(1_000));
    jest.mocked(Api.getProgress).mockResolvedValue({
      journey: { tests: { sessions: 0, dailyPlays: 40, duels: 0 } } as never,
      awards: null,
      focus: null,
    });
    await show(<QuestScreen />);
    expect(screen.getByText('You got in')).toBeTruthy();
    expect(screen.getByText(/^You are now a Scholar\. .* You passed 1 other university on the way\.$/)).toBeTruthy();
    expect(screen.getByText('Reached at 7,500 quest points')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Continue the climb')));
    expect(screen.queryByText('You got in')).toBeNull();
  });
});
