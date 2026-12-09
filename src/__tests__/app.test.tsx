import { act, cleanup, configure, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as Clipboard from 'expo-clipboard';
import * as Notifications from 'expo-notifications';
import * as WebBrowser from 'expo-web-browser';
import { Alert, AppState, BackHandler, Platform, type AppStateStatus } from 'react-native';

import { NATIVE_DRILLS } from '@/components/drills/registry';
import { DRILL_GROUPS } from '@/lib/drills/catalogue';
import { placeNumbers } from '@/lib/drills/chimp-test';
import { drawCaseExhibits } from '@/lib/interviews/case-exhibits';
import { drawCaseMathsQuestions } from '@/lib/interviews/case-maths';
import { shareFile } from '@/lib/files';
import { openOutside, shareLink } from '@/lib/open';
import { syncPushToken } from '@/lib/push';
import * as Session from '@/lib/session';
import { setSessionForTests } from '@/lib/session';
import * as SiteApi from '@/lib/site-api';
import { supabase } from '@/lib/supabase';
import * as Applications from '@/lib/applications/queries';
import * as DashboardQueries from '@/lib/dashboard/queries';
import * as Boards from '@/lib/openings/queries';
import * as Deck from '@/lib/deck/queries';
import * as Queries from '@/lib/tracker/queries';
import { mountedWebViews, resetWebViews, type MockWebView } from '@/test/mock-webview';
import Storage from 'expo-sqlite/kv-store';
import { featureShown } from '@/lib/home-widgets/catalogue';
import { defaultLayout, LAYOUT_KEY, layoutKeyFor, parseLayout, serialiseLayout, WIDGETS } from '@/lib/home-widgets/layout';
import { resetHomeLayoutForTests } from '@/lib/home-widgets/store';
import { resetWidgetCache } from '@/lib/home-widgets/cache';
import { makeRecord, onboardingKeyFor, parseRecord, serialiseRecord } from '@/lib/onboarding/answers';
import { resetOnboardingForTests } from '@/lib/onboarding/store';
import { pickProfilePhoto } from '@/lib/profile-photo';
import { resetProfileForTests } from '@/lib/profile-store';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't import
jest.mock('react-native-webview', () => require('@/test/mock-webview'));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));
jest.mock('@/lib/files', () => ({ shareFile: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/open', () => ({
  openOutside: jest.fn(() => Promise.resolve()),
  shareLink: jest.fn(() => Promise.resolve()),
  copyText: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
      removeItemSync: (key: string) => store.delete(key),
    },
  };
});
jest.mock('@/lib/push', () => ({
  requestPushToken: jest.fn(() => Promise.resolve({ status: 'granted', token: 'ExponentPushToken[t]' })),
  syncPushToken: jest.fn(() => Promise.resolve({ status: 'denied' })),
  forgetPushToken: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signInWithPassword: jest.fn(() => Promise.resolve({ error: null })),
      signInWithIdToken: jest.fn(() => Promise.resolve({ error: null })),
      signInWithOtp: jest.fn(() => Promise.resolve({ error: null })),
      verifyOtp: jest.fn(() => Promise.resolve({ data: { session: {} }, error: null })),
      setSession: jest.fn(() => Promise.resolve({ data: { session: {} }, error: null })),
      signOut: jest.fn(() => Promise.resolve({ error: null })),
      getUser: jest.fn(() => Promise.resolve({ data: { user: null }, error: null })),
      updateUser: jest.fn((attributes: { data: Record<string, unknown> }) =>
        Promise.resolve({ data: { user: { id: 'user-1', user_metadata: { full_name: 'Rohan Sharma', ...attributes.data } } }, error: null }),
      ),
    },
    storage: {
      from: jest.fn(() => mockAvatars),
    },
  },
}));
// The avatars bucket, the same object each call so a test can read what was sent to it.
const mockAvatars = {
  upload: jest.fn(() => Promise.resolve({ data: { path: 'p' }, error: null })),
  getPublicUrl: jest.fn((path: string) => ({
    data: { publicUrl: `https://kfrlrioicoltydcmkpoi.supabase.co/storage/v1/object/public/avatars/${path}` },
  })),
  list: jest.fn(() => Promise.resolve({ data: [{ name: '1000.jpg' }], error: null })),
  remove: jest.fn(() => Promise.resolve({ data: [], error: null })),
};
jest.mock('@/lib/profile-photo', () => ({ pickProfilePhoto: jest.fn(() => Promise.resolve(new ArrayBuffer(8))) }));
jest.mock('@/lib/tracker/queries', () => ({
  PAGE_SIZE: 30,
  fetchOpenings: jest.fn(),
  fetchOpening: jest.fn(),
  fetchStarred: jest.fn(),
  star: jest.fn(() => Promise.resolve()),
  unstar: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/applications/queries', () => ({
  ...jest.requireActual('@/lib/applications/queries'),
  fetchApplications: jest.fn(),
  fetchApplicationForJob: jest.fn(),
  setStage: jest.fn(() => Promise.resolve()),
  trackOpening: jest.fn(() => Promise.resolve()),
  removeApplication: jest.fn(() => Promise.resolve()),
  fetchSavedOpportunityUrls: jest.fn(),
  saveOpportunity: jest.fn(() => Promise.resolve()),
  unsaveOpportunity: jest.fn(() => Promise.resolve()),
  fetchApplicationDetail: jest.fn(),
  setNotes: jest.fn(() => Promise.resolve()),
  setStarred: jest.fn(() => Promise.resolve()),
  addManualApplication: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/dashboard/queries', () => ({
  ...jest.requireActual('@/lib/dashboard/queries'),
  fetchCvScores: jest.fn(),
  addRound: jest.fn(() => Promise.resolve()),
  updateRound: jest.fn(() => Promise.resolve()),
  removeRound: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/deck/queries', () => ({
  fetchDeck: jest.fn(),
  recordDecision: jest.fn((jobId: string, decision: string) => Promise.resolve({ id: 'd-1', jobId, decision })),
  undoDecision: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/openings/queries', () => ({
  fetchExpected: jest.fn(),
  fetchOpportunities: jest.fn(),
  fetchLiveFeed: jest.fn(),
}));
jest.mock('@/lib/site-api', () => ({
  ...jest.requireActual('@/lib/site-api'),
  getDaily: jest.fn(),
  submitDaily: jest.fn(),
  getStudyStats: jest.fn(),
  getStudyBoard: jest.fn(),
  logStudySession: jest.fn(),
  setStudySharing: jest.fn(),
  getStreak: jest.fn(),
  getLeaderboards: jest.fn(),
  getLeague: jest.fn(),
  savePushToken: jest.fn(() => Promise.resolve({ ok: true })),
  deletePushToken: jest.fn(() => Promise.resolve({ ok: true })),
  getOaPrep: jest.fn(),
  getDuels: jest.fn(),
  createDuel: jest.fn(),
  getDuel: jest.fn(),
  actOnDuel: jest.fn(),
  getCourse: jest.fn(),
  getCourseModule: jest.fn(),
  askTutor: jest.fn(),
  revealSolution: jest.fn(),
  getInterviewPrep: jest.fn(),
  prepQuestions: jest.fn(),
  scoreAnswer: jest.fn(),
  followUp: jest.fn(),
  getMockInterviews: jest.fn(),
  saveMockInterview: jest.fn(),
  getCvRater: jest.fn(),
  rateCv: jest.fn(),
  getCoverLetter: jest.fn(),
  draftLetter: jest.fn(),
  reviewLetter: jest.fn(),
  getPsBuilder: jest.fn(),
  reviewStatement: jest.fn(),
  brainstormStatement: jest.fn(),
  saveStatement: jest.fn(() => Promise.resolve({ ok: true })),
  getStudyCoach: jest.fn(),
  askStudyCoach: jest.fn(),
  markStudyEssay: jest.fn(),
  getCommunity: jest.fn(),
  createPost: jest.fn(),
  getPost: jest.fn(),
  createComment: jest.fn(),
  vote: jest.fn(),
  report: jest.fn(),
  removeOwn: jest.fn(),
  getClans: jest.fn(),
  createClan: jest.fn(),
  previewClan: jest.fn(),
  joinClan: jest.fn(),
  leaveClan: jest.fn(),
  getFriends: jest.fn(),
  searchUsers: jest.fn(),
  addFriend: jest.fn(),
  respondFriend: jest.fn(),
  removeFriend: jest.fn(),
  pinFriend: jest.fn(),
  getPublicProfile: jest.fn(),
  getProfileSettings: jest.fn(),
  saveProfileVisibility: jest.fn(),
  confirmAge: jest.fn(),
  saveHeadline: jest.fn(),
  saveProfileLink: jest.fn(),
  deleteProfileLink: jest.fn(),
  getAccount: jest.fn(),
  saveUsername: jest.fn(),
  deleteAccount: jest.fn(),
  getOaLeaderboard: jest.fn(),
  getHabits: jest.fn(),
  addSiteHabit: jest.fn(),
  updateSiteHabit: jest.fn(),
  archiveSiteHabit: jest.fn(),
  checkinSiteHabit: jest.fn(),
  getDiary: jest.fn(),
  getDiaryDay: jest.fn(),
  saveSiteDiary: jest.fn(),
  removeSiteDiary: jest.fn(),
  submitContribution: jest.fn(),
  getProgress: jest.fn(),
}));
jest.mock('@/lib/pick-cv', () => ({
  pickCv: jest.fn(() => Promise.resolve({ fileName: 'cv.pdf', fileBase64: 'JVBERi0=' })),
}));
jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(false)),
  AppleAuthenticationButton: () => null,
  AppleAuthenticationButtonType: { SIGN_IN: 0 },
  AppleAuthenticationButtonStyle: { WHITE: 0, BLACK: 2 },
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('expo-crypto', () => ({
  randomUUID: () => 'nonce',
  digestStringAsync: () => Promise.resolve('hashed'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

const SESSION = {
  access_token: 'access',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'user-1', user_metadata: { full_name: 'Rohan Sharma' } },
} as never;

const ID = '0f8a7c1e-2b3d-4e5f-8a9b-0c1d2e3f4a5b';

const OPENING = {
  id: ID,
  title: 'Spring Week 2027',
  programme_type: 'spring_week',
  location: 'London',
  deadline: '2099-11-20T23:59:00Z',
  apply_url: 'https://careers.gs.com/spring',
  status: 'open',
  first_seen_at: '2026-10-01T00:00:00Z',
  cover_letter_required: false,
  visa_sponsorship: null,
  companies: { name: 'Goldman Sachs', slug: 'goldman-sachs', logo_url: null },
};

const APPLICATION = {
  id: 'app-1',
  job_id: ID,
  kind: 'internship',
  status: 'applied',
  stage_completed_at: null,
  applied_on: '2026-11-01',
  updated_at: '2026-11-01T00:00:00Z',
  manual_company: null,
  manual_title: null,
  manual_url: null,
  starred: false,
  jobs: { ...OPENING },
};

const EXPECTED = {
  id: 'exp-1',
  company_name: 'Jane Street',
  programme_type: 'spring_week',
  last_opened_at: '2025-09-01T09:00:00Z',
  last_cycle: 2026,
  evidence_source: 'first_party',
  expected_on: '2099-09-01',
  expected_from: '2099-08-22',
  expected_to: '2099-09-11',
  confidence: 'high' as const,
};

const OPPORTUNITY = {
  id: 'opp-1',
  name: 'Iris Hacks IV',
  organiser: 'Iris Hacks',
  kind: 'hackathon' as const,
  description: 'A weekend hackathon.',
  url: 'https://iris-hacks.devpost.com/',
  location: 'Online',
  event_date: null,
  deadline: '2099-08-09T23:59:59Z',
  created_at: '2026-08-09T06:15:13Z',
};

const STREAK = {
  current: 6,
  best: 12,
  playedToday: false,
  atRisk: true,
  freezesLeft: 1,
  week: ['27', '28', '29', '30', '31', '01', '02'].map((d, i) => ({
    day: `2026-${i < 5 ? '10' : '11'}-${d}`,
    played: i < 6,
    frozen: false,
  })),
};

const LEAGUE = {
  weekStart: '2026-11-02',
  endsAt: '2099-11-09T00:00:00Z',
  tier: 'silver',
  cohort: 1,
  members: Array.from({ length: 30 }, (_, i) => ({
    rank: i + 1,
    points: 300 - i * 10,
    zone: i < 8 ? 'promote' : i >= 25 ? 'demote' : 'stay',
    username: i === 3 ? 'rohan' : `player${i + 1}`,
    isYou: i === 3,
    university: null,
  })),
  you: { rank: 4, points: 270, zone: 'promote' },
  lastWeek: null,
};

const PROBLEMS = [
  { kind: 'mental_maths', text: '12 + 30', answer: 42 },
  {
    kind: 'sprint',
    id: 's1',
    type: 'analogy',
    prompt: 'Hot is to cold as up is to?',
    options: ['Down', 'Left', 'Over', 'Under'],
    answer: 0,
    explanation: '',
  },
];

// Native tab screens are marked hidden from accessibility in tests (the native side decides
// what's visible), so queries have to include hidden elements.
configure({ defaultIncludeHiddenElements: true });

/** The first-launch setup, answered: a returning student, who goes straight to Home. */
const SET_UP = serialiseRecord(makeRecord('done', { aims: [], sectors: [], year: null }, new Date('2026-11-01T00:00:00Z')));

beforeEach(() => {
  resetWebViews();
  jest.clearAllMocks();
  resetProfileForTests();
  setSessionForTests(SESSION);
  Storage.setItemSync(onboardingKeyFor('user-1'), SET_UP);
  // The preview routes answer as if the account is not in the preview, unless a test says so.
  const missing = (path: string) => new SiteApi.SiteApiMissing(path);
  jest.mocked(SiteApi.getOaLeaderboard).mockRejectedValue(missing('/api/app/oa-leaderboard'));
  jest.mocked(SiteApi.getHabits).mockRejectedValue(missing('/api/app/habits'));
  jest.mocked(SiteApi.getDiary).mockRejectedValue(missing('/api/app/diary'));
  jest.mocked(SiteApi.getDiaryDay).mockRejectedValue(missing('/api/app/diary'));
  jest.mocked(SiteApi.submitContribution).mockRejectedValue(missing('/api/app/contributions'));
  jest.mocked(SiteApi.getProgress).mockRejectedValue(missing('/api/app/progress'));
  jest.mocked(DashboardQueries.fetchCvScores).mockResolvedValue([]);
  jest.mocked(Queries.fetchOpenings).mockResolvedValue({ rows: [OPENING], total: 1, pageCount: 1 } as never);
  jest.mocked(Queries.fetchOpening).mockResolvedValue(OPENING as never);
  jest.mocked(Queries.fetchStarred).mockResolvedValue([]);
  jest.mocked(Deck.fetchDeck).mockResolvedValue([OPENING] as never);
  jest.mocked(Applications.fetchApplications).mockResolvedValue([APPLICATION] as never);
  jest.mocked(Applications.fetchApplicationForJob).mockResolvedValue(null);
  jest.mocked(Applications.fetchSavedOpportunityUrls).mockResolvedValue(new Set());
  jest.mocked(Boards.fetchExpected).mockResolvedValue([EXPECTED]);
  jest.mocked(Boards.fetchOpportunities).mockResolvedValue([OPPORTUNITY]);
  jest.mocked(Boards.fetchLiveFeed).mockResolvedValue([{ ...OPENING, first_seen_at: new Date().toISOString() }] as never);
  jest.mocked(SiteApi.getDaily).mockResolvedValue({
    day: '2026-11-02',
    number: 210,
    total: 2,
    result: null,
    sessionId: 'session-1',
    problems: PROBLEMS,
  } as never);
  jest.mocked(SiteApi.getStreak).mockResolvedValue(STREAK as never);
  jest.mocked(SiteApi.getLeague).mockResolvedValue(LEAGUE as never);
  jest.mocked(SiteApi.getLeaderboards).mockResolvedValue({
    period: 'today',
    board: {
      day: '2026-11-05',
      number: 213,
      entries: [1, 2, 3].map((rank) => ({
        rank,
        username: `top${rank}`,
        isYou: false,
        university: null,
        linkedin: null,
        score: 20 - rank,
        durationMs: 60_000,
      })),
      players: 812,
      yourRank: 140,
      percentile: 83,
    },
    universities: {
      entries: [
        { rank: 1, university: 'LSE', points: 96, members: 41, isYours: false },
        { rank: 2, university: 'UCL', points: 90, members: 38, isYours: true },
      ],
      yourUniversity: 'UCL',
    },
  });
  jest.mocked(SiteApi.submitDaily).mockResolvedValue({ score: 2, total: 2, durationMs: 4000, detail: ['c', 'c'] });
  // The Community tab mounts with the others.
  jest.mocked(SiteApi.getCommunity).mockResolvedValue(FEED);
  jest.mocked(SiteApi.getFriends).mockResolvedValue({
    me: { username: 'rohan', counts: COUNTS },
    friends: [],
    incoming: [],
    outgoing: [],
  });
});

// Unmount each test's app before the next starts; the router's store is shared.
afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

/** Render the real app (src/app) at `url`. */
async function launch(url = '/') {
  const app = await renderRouter('./src/app', { initialUrl: url });
  await flush();
  return { app };
}

async function flush(ms = 0) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

/** Fire a WebView callback as the native side would, letting effects and timers settle. */
async function call(webView: MockWebView, prop: string, nativeEvent: Record<string, unknown> = {}) {
  let result: unknown;
  await act(async () => {
    result = webView.props[prop]({ nativeEvent });
  });
  return result;
}

function post(webView: MockWebView, message: object, url = 'https://simplytk.com/cv-rater') {
  return call(webView, 'onMessage', { data: JSON.stringify(message), url });
}

async function press(text: string) {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
  await flush();
}

async function pressIn(label: string) {
  await act(async () => {
    fireEvent(screen.getByLabelText(label), 'pressIn');
  });
  await flush();
}

/** A simplytk.com page in a web view, over the tabs. */
async function openPage(path = '/cv-rater') {
  const launched = await launch(`/page?path=${encodeURIComponent(path)}`);
  const page = mountedWebViews().at(-1)!;
  return { ...launched, page };
}

const uris = () => mountedWebViews().map((webView) => webView.props.source.uri);

describe('signing in', () => {
  it('shows the sign-in screen when nobody is signed in, with no way round it', async () => {
    setSessionForTests(null);
    const { app } = await launch('/tracker');
    expect(app.getPathname()).toBe('/sign-in');
    expect(screen.getByText('Sign in to simplytk')).toBeTruthy();
    expect(Queries.fetchOpenings).not.toHaveBeenCalled();
  });

  it('signs in with the website account', async () => {
    setSessionForTests(null);
    await launch();
    await press('Use email or phone');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Email'), ' rohan@example.com ');
      fireEvent.changeText(screen.getByLabelText('Password'), 'hunter22');
    });
    await press('Sign in');
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'rohan@example.com', password: 'hunter22' });
  });

  it('signs in with a texted code', async () => {
    setSessionForTests(null);
    await launch();
    await press('Use email or phone');
    await press('Phone');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Mobile number'), '07700 900123');
    });
    await press('Text me a code');
    expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith({ phone: '+447700900123' });
    expect(screen.getByText('We texted a code to +447700900123.')).toBeTruthy();
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Code'), '123 456');
    });
    await press('Verify and sign in');
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({ phone: '+447700900123', token: '123456', type: 'sms' });
  });

  it('signs in with Google through the website’s sign-in', async () => {
    setSessionForTests(null);
    // Any iOS version: the custom-scheme return needs no iOS 17.4 https callback.
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue('16.0');
    const openAuth = jest
      .spyOn(WebBrowser, 'openAuthSessionAsync')
      .mockResolvedValue({ type: 'success', url: 'simplytk://auth-callback#access_token=a&refresh_token=r&state=nonce' });
    await launch();
    await press('Continue with Google');
    expect(openAuth).toHaveBeenCalledWith(
      expect.stringContaining('https://simplytk.com/~oauth/initiate?provider=google&redirect_uri=simplytk%3A%2F%2Fauth-callback'),
      'simplytk://auth-callback',
    );
    expect(supabase.auth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
  });

  it('keeps the email form tucked away while quicker ways are offered', async () => {
    setSessionForTests(null);
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue('18.2');
    await launch();
    expect(screen.queryByLabelText('Password')).toBeNull();
    await press('Use email or phone');
    expect(screen.getByLabelText('Password')).toBeTruthy();
    await press('Other ways to sign in');
    expect(screen.getByText('Continue with Google')).toBeTruthy();
  });

  it('explains when email sign-in is switched off', async () => {
    setSessionForTests(null);
    jest.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      error: { code: 'email_provider_disabled', message: 'Email logins are disabled' },
    } as never);
    await launch();
    await press('Use email or phone');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Email'), 'rohan@example.com');
      fireEvent.changeText(screen.getByLabelText('Password'), 'hunter22');
    });
    await press('Sign in');
    expect(screen.getByText(/Email sign-in isn’t available right now/)).toBeTruthy();
  });

  it('sends new students to the website to make an account', async () => {
    setSessionForTests(null);
    await launch();
    await press('New here? Create an account');
    expect(openOutside).toHaveBeenCalledWith('https://simplytk.com/auth', 'browser');
  });

  it('keeps the device token in step with the account', async () => {
    await launch();
    expect(syncPushToken).toHaveBeenCalledWith({ ask: false });
  });
});

describe('Home', () => {
  it('shows the streak, today’s challenge, the league place and starred openings', async () => {
    jest.mocked(Queries.fetchStarred).mockResolvedValue([OPENING] as never);
    await launch();
    expect(screen.getAllByText('Day streak').length).toBeGreaterThan(0);
    expect(screen.getByText('Keep your 6-day streak')).toBeTruthy();
    expect(screen.getAllByText('#4').length).toBeGreaterThan(0);
    expect(screen.getAllByText('#210').length).toBeGreaterThan(0);
    // Starred openings show on Home and in the Tracker's starred list.
    expect(screen.getAllByText('Spring Week 2027').length).toBeGreaterThan(0);
    expect(mountedWebViews()).toEqual([]);
  });

  it('starts today’s challenge', async () => {
    const { app } = await launch();
    await press('Start challenge');
    expect(app.getPathname()).toBe('/challenge');
  });

  it('offers a drill until the site serves the app’s endpoints', async () => {
    jest.mocked(SiteApi.getDaily).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/daily'));
    const { app } = await launch();
    await press('Practise a drill');
    expect(app.getPathname()).toBe('/drills');
  });
});

describe('first-launch setup', () => {
  const HOME_KEY = layoutKeyFor('user-1');
  const SETUP_KEY = onboardingKeyFor('user-1');
  beforeEach(() => {
    // A new student: nothing on this phone yet.
    Storage.removeItemSync(SETUP_KEY);
    Storage.removeItemSync(HOME_KEY);
    Storage.removeItemSync(LAYOUT_KEY);
    resetHomeLayoutForTests();
    resetOnboardingForTests();
  });
  afterEach(() => {
    Storage.removeItemSync(HOME_KEY);
    resetHomeLayoutForTests();
    resetOnboardingForTests();
  });

  const option = (label: string) => screen.getByLabelText(new RegExp(`^${label}(,|$)`));
  async function tap(label: string) {
    await act(async () => {
      fireEvent.press(option(label));
    });
    await flush();
  }

  it('opens once for a new student, and Finish puts the suggested Home in place', async () => {
    const { app } = await launch();
    expect(app.getPathname()).toBe('/welcome');
    expect(screen.getByText('What are you aiming for?')).toBeTruthy();
    expect(screen.getByLabelText('Step 1 of 4')).toBeTruthy();

    // Continue waits for an answer.
    await press('Continue');
    expect(screen.getByText('What are you aiming for?')).toBeTruthy();

    await tap('University applications');
    expect(option('University applications').props.accessibilityState).toEqual({ checked: true });
    // No aim that leads to the tracker, so no sectors question.
    expect(screen.getByLabelText('Step 1 of 3')).toBeTruthy();
    await press('Continue');
    expect(screen.getByText('Which year are you in?')).toBeTruthy();
    await tap('Year 12');
    await press('Continue');

    expect(screen.getByText('Your Home')).toBeTruthy();
    expect(screen.getByLabelText(/^Your Home: Daily Challenge, University applications, Academics, TMUA Logic and Proof/)).toBeTruthy();
    // Take a card off and add one.
    await tap('Personal statement builder');
    await tap('Drills');
    await press('Finish');

    expect(app.getPathname()).toBe('/');
    expect(parseLayout(Storage.getItemSync(HOME_KEY)).items.map((item) => item.id)).toEqual([
      'daily',
      'universities',
      'academics',
      'tmua-logic',
      'drills',
    ]);
    const record = parseRecord(Storage.getItemSync(SETUP_KEY))!;
    expect(record.status).toBe('done');
    expect(record.answers).toEqual({ aims: ['university'], sectors: [], year: 'year_12' });
    expect(screen.getByLabelText(/^Drills, /)).toBeTruthy();
  });

  it('asks about sectors for an internship hunt, and Back goes a step back', async () => {
    await launch();
    await tap('Summer internships');
    await press('Continue');
    expect(screen.getByText('Which sectors?')).toBeTruthy();
    await tap('Consulting');
    await press('Back');
    expect(screen.getByText('What are you aiming for?')).toBeTruthy();
    await press('Continue');
    expect(option('Consulting').props.accessibilityState).toEqual({ checked: true });
  });

  it('can be skipped, keeps the default Home and does not come back', async () => {
    const { app } = await launch();
    expect(app.getPathname()).toBe('/welcome');
    await press('Skip');
    expect(app.getPathname()).toBe('/');
    expect(Storage.getItemSync(HOME_KEY)).toBeNull();
    expect(parseRecord(Storage.getItemSync(SETUP_KEY))!.status).toBe('skipped');
    expect(screen.getByText('Start challenge')).toBeTruthy();

    await cleanup();
    resetOnboardingForTests();
    const again = await launch();
    expect(again.app.getPathname()).toBe('/');
  });

  it('does not open for a student who already made Home their own', async () => {
    Storage.setItemSync(HOME_KEY, serialiseLayout(defaultLayout()));
    const { app } = await launch();
    expect(app.getPathname()).toBe('/');
  });

  it('opens again from More with the last answers ticked', async () => {
    Storage.setItemSync(
      SETUP_KEY,
      serialiseRecord(makeRecord('done', { aims: ['graduate'], sectors: ['law'], year: 'final_year' }, new Date())),
    );
    const { app } = await launch('/more');
    await press('Personalise your app');
    expect(app.getPathname()).toBe('/welcome');
    expect(option('Graduate roles').props.accessibilityState).toEqual({ checked: true });
    await press('Continue');
    expect(option('Law').props.accessibilityState).toEqual({ checked: true });
    // Closing a redo leaves the earlier answers alone.
    await press('Close');
    expect(parseRecord(Storage.getItemSync(SETUP_KEY))!.answers.sectors).toEqual(['law']);
  });

  it('starts from the answers given on simplytk.com', async () => {
    setSessionForTests({
      ...(SESSION as object),
      user: {
        id: 'user-1',
        user_metadata: { full_name: 'Rohan Sharma', onboarding: { stage: 'school', year: 'year_13', next: 'university' } },
      },
    } as never);
    await launch();
    expect(screen.getByText('Welcome, Rohan')).toBeTruthy();
    expect(option('University applications').props.accessibilityState).toEqual({ checked: true });
    await press('Continue');
    expect(option('Year 13').props.accessibilityState).toEqual({ checked: true });
  });
});

describe('Edit Home', () => {
  // The signed-in student's own layout.
  const HOME_KEY = layoutKeyFor('user-1');
  afterEach(() => {
    // Each test starts from the default Home.
    Storage.setItemSync(HOME_KEY, serialiseLayout(defaultLayout()));
    Storage.removeItemSync(LAYOUT_KEY);
    resetHomeLayoutForTests();
  });

  const tile = (title: string) => screen.getByLabelText(new RegExp(`^${title}, (small|large) card, `));
  async function editHome() {
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Edit Home'));
    });
    await flush();
    // The grid places its tiles once it knows its width.
    await act(async () => {
      fireEvent(screen.getByTestId('edit-grid'), 'layout', { nativeEvent: { layout: { width: 343, height: 0, x: 0, y: 0 } } });
    });
    await flush();
  }
  async function act11y(title: string, actionName: string) {
    await act(async () => {
      fireEvent(tile(title), 'accessibilityAction', { nativeEvent: { actionName } });
    });
    await flush();
  }

  it('moves, resizes and removes cards without dragging, and Done saves', async () => {
    await launch();
    await editHome();
    expect(tile('League').props.accessibilityLabel).toBe('League, small card, 5 of 6');
    expect(tile('League').props.accessibilityActions.map((a: { name: string }) => a.name)).toEqual([
      'moveUp',
      'moveDown',
      'remove',
      'resize',
    ]);
    await act11y('League', 'moveUp');
    expect(tile('League').props.accessibilityLabel).toBe('League, small card, 4 of 6');
    await act11y('League', 'resize');
    expect(tile('League').props.accessibilityLabel).toBe('League, large card, 4 of 6');
    await act11y('New openings', 'remove');
    expect(screen.queryByLabelText(/^New openings, /)).toBeNull();

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Done'));
    });
    await flush();
    const saved = parseLayout(Storage.getItemSync(HOME_KEY));
    expect(saved.items.map((item) => item.id)).toEqual(['daily', 'attention', 'league', 'week', 'starred']);
    expect(saved.items[2]).toEqual({ id: 'league', size: 'large' });
    // Back on Home, the deck row is gone.
    expect(screen.queryByText('New openings')).toBeNull();
  });

  it('adds a More feature as a live card from the picker', async () => {
    const { app } = await launch();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Edit Home'));
    });
    await flush();
    await press('Add widget');
    expect(app.getPathname()).toBe('/home-widgets');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('My applications, add to Home'));
    });
    await flush();
    expect(screen.getByLabelText('My applications, on Home')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Done').at(-1)!);
    });
    await flush();
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Done').at(-1)!);
    });
    await flush();
    expect(screen.getByLabelText(/^My applications, 1 tracked, /)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^My applications, 1 tracked, /));
    });
    await flush();
    expect(app.getPathname()).toBe('/applications');
  });

  it('carries the layout saved before accounts had their own over to the first one only', async () => {
    Storage.removeItemSync(HOME_KEY);
    Storage.setItemSync(LAYOUT_KEY, JSON.stringify({ version: 1, items: [{ id: 'drills', size: 'small' }] }));
    resetHomeLayoutForTests();
    await launch();
    expect(screen.getByLabelText(/^Drills, /)).toBeTruthy();
    expect(Storage.getItemSync(LAYOUT_KEY)).toBeNull();
    expect(parseLayout(Storage.getItemSync(HOME_KEY)).items.map((item) => item.id)).toEqual(['drills']);
    expect(Storage.getItemSync(layoutKeyFor('user-2'))).toBeNull();
  });

  it('resets to the default Home', async () => {
    Storage.setItemSync(HOME_KEY, JSON.stringify({ version: 1, items: [{ id: 'drills', size: 'small' }, { id: 'gone', size: 'small' }] }));
    resetHomeLayoutForTests();
    await launch();
    expect(screen.queryByText('Start challenge')).toBeNull();
    expect(screen.getByLabelText(/^Drills, /)).toBeTruthy();
    const alert = jest.spyOn(Alert, 'alert');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Edit Home'));
    });
    await flush();
    await press('Reset to default');
    const buttons = alert.mock.calls.at(-1)![2]!;
    await act(async () => {
      buttons.find((button) => button.text === 'Reset')!.onPress!();
    });
    await flush();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Done'));
    });
    await flush();
    expect(screen.getByText('Start challenge')).toBeTruthy();
  });
});

describe('Live Home cards', () => {
  const HOME_KEY = layoutKeyFor('user-1');
  function homeWith(items: { id: string; size: 'small' | 'large' }[]) {
    Storage.setItemSync(HOME_KEY, JSON.stringify({ version: 1, items }));
    resetHomeLayoutForTests();
  }
  beforeEach(() => resetWidgetCache());
  afterEach(() => {
    Storage.setItemSync(HOME_KEY, serialiseLayout(defaultLayout()));
    resetHomeLayoutForTests();
    resetWidgetCache();
  });

  it('shows the last CV score, when it was rated and the change, and opens the CV Rater', async () => {
    jest.mocked(DashboardQueries.fetchCvScores).mockResolvedValue([
      { score: 64, created_at: '2026-10-01T09:00:00Z', target_role: null },
      { score: 72, created_at: new Date().toISOString(), target_role: 'IB analyst' },
    ]);
    jest.mocked(SiteApi.getCvRater).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/cv-rater'));
    homeWith([{ id: 'cv-rater', size: 'large' }]);
    const { app } = await launch();
    expect(screen.getByLabelText('CV Rater, last score 72 out of 100, Rated today · +8')).toBeTruthy();
    // A large card adds what the rating was for and the best.
    expect(screen.getByText('For IB analyst')).toBeTruthy();
    expect(screen.getByText('Best 72 across 2 ratings')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^CV Rater, last score/));
    });
    await flush();
    expect(app.getPathname()).toBe('/cv-rater');
  });

  it('says so when nothing is stored yet, instead of a number', async () => {
    jest.mocked(DashboardQueries.fetchCvScores).mockResolvedValue([]);
    homeWith([
      { id: 'cv-rater', size: 'small' },
      { id: 'tmua-logic', size: 'small' },
    ]);
    await launch();
    expect(screen.getByLabelText(/^CV Rater, Not rated yet\./)).toBeTruthy();
    expect(screen.getByLabelText(/^TMUA Logic and Proof, Not tried yet\./)).toBeTruthy();
  });

  it('reads the journey snapshot once for every card built on it', async () => {
    jest.mocked(SiteApi.getProgress).mockResolvedValue({
      journey: {
        tests: { sessions: 9, latestAt: new Date().toISOString(), latestGame: 'mental_maths', dailyPlays: 0, dailyAt: null, duels: 0 },
        applications: { coverLetters: 2, coverLetterAt: new Date().toISOString(), outreachSent: 0, outreachAt: null, applied: 0 },
        week: { sessions: 3 },
      },
      awards: null,
      focus: null,
    } as never);
    homeWith([
      { id: 'drills', size: 'small' },
      { id: 'quest', size: 'small' },
      { id: 'cover-letter', size: 'small' },
    ]);
    const { app } = await launch();
    expect(screen.getByLabelText('Drills, last played Mental Maths, Today · 3 runs this week')).toBeTruthy();
    expect(screen.getByLabelText(/^Quest, Oxbridge, \d+% of the way to /)).toBeTruthy();
    expect(screen.getByLabelText('Cover Letter AI, 2 letters, Last today')).toBeTruthy();
    // Once for the three cards, and once for the Progress tab, which mounts with the others.
    expect(SiteApi.getProgress).toHaveBeenCalledTimes(2);
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^Quest, /));
    });
    await flush();
    expect(app.getPathname()).toBe('/quest');
  });

  it('shows the feature’s own line when its data can’t be read', async () => {
    homeWith([{ id: 'drills', size: 'small' }]);
    await launch();
    // The snapshot route answers "missing" in these tests.
    expect(screen.getByLabelText('Drills, Online test practice against the clock')).toBeTruthy();
  });

  it('says the habits can’t be read, rather than show the phone’s log, when the site fails while signed in', async () => {
    jest.mocked(SiteApi.getHabits).mockRejectedValue(new SiteApi.SiteApiError('Server error', 500));
    homeWith([{ id: 'self-improvement', size: 'small' }]);
    await launch();
    expect(screen.getByLabelText('Self-improvement, Habits, diary and focus')).toBeTruthy();
  });

  it('gives every live card in the picker a card on Home', async () => {
    // Home's own cards (the challenge, the starred list) have their own tests.
    const live = [...WIDGETS.values()].filter(
      (widget) => widget.live && (widget.feature || widget.id === 'quest') && featureShown(widget, Platform.OS),
    );
    homeWith(live.map((widget) => ({ id: widget.id, size: widget.sizes[0] })));
    await launch();
    for (const widget of live) {
      expect(screen.getAllByLabelText(new RegExp(`^${widget.title.replace(/[()]/g, '\\$&')}(,|$)`)).length).toBeGreaterThan(0);
    }
  });
});

describe('Tracker', () => {
  it('lists openings and filters them', async () => {
    await launch('/tracker');
    expect(screen.getByText('Spring Week 2027')).toBeTruthy();
    expect(Queries.fetchOpenings).toHaveBeenLastCalledWith({ region: 'uk', types: [], q: '' }, 0);
    // The first "Spring week" is the filter chip; cards below show the type too.
    await act(async () => {
      fireEvent.press(screen.getAllByText('Spring week')[0]);
    });
    await flush();
    await press('Deadline soon');
    await press('Closing soonest');
    // The first "US" picks the lead market; the second, under More markets, adds one.
    await act(async () => {
      fireEvent.press(screen.getAllByText('US')[0]);
    });
    await flush();
    await act(async () => {
      fireEvent.press(screen.getAllByText('Switzerland')[1]);
    });
    await flush();
    await press('Risk');
    expect(Queries.fetchOpenings).toHaveBeenLastCalledWith(
      { region: 'us', markets: ['ch'], types: ['spring_week'], q: '', deadlineSoon: true, sort: 'deadline', roles: ['Risk'] },
      0,
    );
    expect(screen.getByLabelText('Filters: US +1 · Closing soonest · 2 filters')).toBeTruthy();
  });

  it('stars an opening, and asks for notifications the first time', async () => {
    await launch('/tracker');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Star for alerts')[0]);
    });
    await flush();
    expect(Queries.star).toHaveBeenCalledWith(ID);
    expect(syncPushToken).toHaveBeenCalledWith({ ask: true });
    expect(screen.getAllByLabelText('Remove star').length).toBeGreaterThan(0);
  });

  it('opens an opening with its apply link', async () => {
    const { app } = await launch('/tracker');
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^Goldman Sachs Spring Week 2027, /));
    });
    await flush();
    expect(app.getPathname()).toBe(`/opening/${ID}`);
    await press('Apply on the firm’s site');
    expect(openOutside).toHaveBeenCalledWith('https://careers.gs.com/spring', 'browser');
  });

  it('holds the same actions in the card menu and its screen reader actions', async () => {
    const { app } = await launch('/tracker');
    const card = screen.getByLabelText(/^Goldman Sachs Spring Week 2027, /);
    expect(card.props.accessibilityActions.map((action: { name: string }) => action.name)).toEqual(['star', 'apply', 'share']);
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Menu: Share')[0]);
    });
    expect(shareLink).toHaveBeenCalledWith({
      title: 'Goldman Sachs Spring Week 2027',
      url: expect.stringMatching(new RegExp(`^https://simplytk\\.com/openings/.+-${ID}$`)),
    });
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Menu: Open apply link')[0]);
    });
    expect(openOutside).toHaveBeenCalledWith('https://careers.gs.com/spring', 'browser');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Menu: Star')[0]);
    });
    await flush();
    expect(Queries.star).toHaveBeenCalledWith(ID);
    expect(screen.getAllByLabelText('Menu: Unstar').length).toBeGreaterThan(0);
    expect(app.getPathname()).toBe('/tracker');
  });
});

describe('My applications', () => {
  it('lists tracked applications by stage and moves one on', async () => {
    const { app } = await launch('/more');
    await press('My applications');
    expect(app.getPathname()).toBe('/applications');
    // The section header and the row's stage pill.
    expect(screen.getAllByText('Applied').length).toBeGreaterThanOrEqual(2);
    await act(async () => {
      fireEvent.press(screen.getAllByText('Applied').at(-1)!);
    });
    await flush();
    await press('Interview');
    expect(Applications.setStage).toHaveBeenCalledWith(expect.objectContaining({ id: 'app-1' }), 'interview');
  });

  it('opens an application and saves its notes and a new round', async () => {
    jest.mocked(Applications.fetchApplicationDetail).mockResolvedValue({
      ...APPLICATION,
      notes: null,
      application_rounds: [],
    } as never);
    const { app } = await launch('/applications');
    await act(async () => {
      fireEvent.press(screen.getAllByText('Goldman Sachs').at(-1)!);
    });
    await flush();
    expect(app.getPathname()).toBe('/application/app-1');
    expect(screen.getByText('Applied on')).toBeTruthy();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Notes'), '  Spoke to Sam  ');
    });
    await press('Save notes');
    expect(Applications.setNotes).toHaveBeenCalledWith('app-1', '  Spoke to Sam  ');

    await press('Add a round');
    expect(app.getPathname()).toBe('/application/round');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Date'), '2099-01-15');
    });
    await press('Add round');
    expect(DashboardQueries.addRound).toHaveBeenCalledWith('app-1', {
      kind: 'online_assessment',
      dueOn: '2099-01-15',
      scheduledAt: null,
      status: 'upcoming',
    });
  });

  it('adds an application by hand', async () => {
    const { app } = await launch('/applications');
    await press('Add an application');
    expect(app.getPathname()).toBe('/add-application');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Company'), 'Rothschild');
      fireEvent.changeText(screen.getByLabelText('Role'), 'Spring Week');
    });
    await press('Add to tracker');
    expect(Applications.addManualApplication).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'internship', company: 'Rothschild', title: 'Spring Week', stage: 'applied', remindOn: null }),
    );
  });

  it('tracks an opening from its screen', async () => {
    await launch(`/opening/${ID}`);
    await press('Track application');
    // The Progress tab, mounted under this screen, also says "Applied".
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Applied' }));
    });
    await flush();
    expect(Applications.trackOpening).toHaveBeenCalledWith(ID, 'applied');
  });

  it('forgets the tracker row once the star goes, and a stage pick then makes it again', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(Queries.fetchStarred).mockResolvedValue([OPENING] as never);
    jest.mocked(Applications.fetchApplicationForJob).mockResolvedValue(APPLICATION as never);
    // The row is only gone once the unstar is saved; a lookup before then still finds it.
    let saved!: () => void;
    jest.mocked(Queries.unstar).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          saved = () => {
            jest.mocked(Applications.fetchApplicationForJob).mockResolvedValue(null);
            resolve();
          };
        }),
    );
    await launch(`/opening/${ID}`);
    expect(screen.getByText('In your tracker')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getAllByLabelText('Remove star')[0]);
    });
    await flush();
    await answerAlert('Remove from tracker?', 'Remove');
    expect(screen.queryByText('In your tracker')).toBeNull();
    await act(async () => saved());
    await flush();

    await press('Track application');
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Interview' }));
    });
    await flush();
    expect(Applications.setStage).not.toHaveBeenCalled();
    expect(Applications.trackOpening).toHaveBeenCalledWith(ID, 'interview');
  });

  it('waits for the stage sheet to close before an alert or a push on iOS', async () => {
    const os = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    try {
      jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      const { app } = await launch('/applications');
      const openRow = async () => {
        await act(async () => {
          fireEvent.press(screen.getAllByText('Applied').at(-1)!);
        });
        await flush();
      };

      await openRow();
      await press('Remove from tracker');
      expect(Alert.alert).not.toHaveBeenCalled();
      await flush(700);
      expect(Alert.alert).toHaveBeenCalledWith('Remove from your tracker?', 'Goldman Sachs', expect.any(Array));

      await openRow();
      await press('See the opening');
      expect(app.getPathname()).toBe('/applications');
      await flush(700);
      expect(app.getPathname()).toBe(`/opening/${ID}`);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
    }
  });
});

describe('boards', () => {
  it('shows when programmes are expected to open', async () => {
    await launch('/opening-soon');
    expect(screen.getByText('Jane Street')).toBeTruthy();
    expect(screen.getByText('22 Aug to 11 Sep')).toBeTruthy();
  });

  it('shows the live feed', async () => {
    await launch('/live');
    expect(screen.getAllByText('Today').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Detected \d\d:\d\d · New$/).length).toBe(1);
  });

  it('saves a startup opportunity to the tracker', async () => {
    await launch('/opportunities');
    expect(screen.getByText('Iris Hacks IV')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Save Iris Hacks IV'));
    });
    await flush();
    expect(Applications.saveOpportunity).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://iris-hacks.devpost.com/' }));
  });

  it('opens the pre-uni tracker from More, and leaves the Tracker tab on university openings', async () => {
    await launch('/more');
    await press('Pre-uni tracker');
    expect(Queries.fetchOpenings).toHaveBeenLastCalledWith(expect.objectContaining({ stage: 'preuni', types: [] }), 0);
    jest.mocked(Queries.fetchOpenings).mockClear();
    await launch('/tracker');
    expect(Queries.fetchOpenings).toHaveBeenLastCalledWith(expect.not.objectContaining({ stage: 'preuni' }), 0);
  });

  it('shows progress', async () => {
    await launch('/progress');
    // The Community tab's category chips have an Interviews too.
    expect(screen.getAllByText('Interviews').length).toBeGreaterThan(1);
    expect(screen.getByText('#4 in the Silver league')).toBeTruthy();
  });
});

const DUEL = {
  code: 'ab12cd34',
  game: 'mental-maths',
  label: 'Mental maths',
  path: '/drills/mental-maths',
  lowerIsBetter: false,
  createdAt: '2026-11-10T09:00:00Z',
  acceptedAt: null,
  cancelledAt: null,
  expiresAt: '2099-01-01T00:00:00Z',
  status: 'open' as const,
  result: null,
  walkover: false,
  challenger: { username: 'sam', isYou: false, score: 41, scoreText: '41 correct', playedAt: '2026-11-10T09:05:00Z' },
  opponent: null,
  yourRole: 'spectator' as const,
  link: 'https://simplytk.com/1v1/ab12cd34',
};

const COURSE_MODULE = {
  id: 'accounting-linkage',
  title: 'Linking the three statements',
  objectives: ['Walk a change through all three statements'],
  explainer: 'Every IB interview tests the three statements.',
  drills: [{ label: 'Accounting MCQ drill', to: '/practice', practiceTopic: 'accounting' }],
  questions: [{ id: 'acc-1', difficulty: 'easy' as const, prompt: 'Depreciation goes up by 10. Walk me through it.' }],
};

describe('practice', () => {
  beforeEach(() => {
    jest.mocked(SiteApi.getOaPrep).mockResolvedValue({
      since: '2026-09-01',
      firms: [{ firm: 'Goldman Sachs', provider: 'HireVue', sends: 'A numerical test', games: [], reported: null }],
      providers: [],
      assessments: [],
      plan: [],
      faqs: [],
    });
    jest.mocked(SiteApi.getDuels).mockResolvedValue({
      games: [{ key: 'mental-maths', label: 'Mental maths', path: '/drills/mental-maths', lowerIsBetter: false }],
      duels: [],
    });
    jest.mocked(SiteApi.createDuel).mockResolvedValue({ code: 'ab12cd34' });
    jest.mocked(SiteApi.getDuel).mockResolvedValue(DUEL);
    jest.mocked(SiteApi.actOnDuel).mockResolvedValue({
      ...DUEL,
      status: 'live',
      yourRole: 'opponent',
      opponent: { username: 'you', isYou: true, score: null, scoreText: null, playedAt: null },
    });
    jest.mocked(SiteApi.getCourse).mockResolvedValue({
      tracks: [
        {
          id: 'ib',
          label: 'Investment banking',
          description: 'Technical and fit questions.',
          modules: [{ id: COURSE_MODULE.id, title: COURSE_MODULE.title, objectives: [], drills: [], questionCount: 1 }],
        },
      ],
      progress: [],
    });
    jest.mocked(SiteApi.getCourseModule).mockResolvedValue(COURSE_MODULE);
    jest.mocked(SiteApi.askTutor).mockResolvedValue({ band: 4, feedback: 'Right order, check the tax.', socraticQuestion: null, hint: 'Think about tax.' });
  });

  it('shows the OA prep guide', async () => {
    await launch('/oa-prep');
    expect(screen.getAllByText('Goldman Sachs').length).toBeGreaterThan(0);
  });

  it('starts a 1v1 and opens it', async () => {
    await launch('/duels');
    await press('Challenge on Mental maths');
    expect(SiteApi.createDuel).toHaveBeenCalledWith('mental-maths');
    expect(SiteApi.getDuel).toHaveBeenCalledWith('ab12cd34');
  });

  it('accepts a 1v1 from its link', async () => {
    await launch('/duels/ab12cd34');
    expect(screen.getByText('41 correct')).toBeTruthy();
    await press('Accept the challenge');
    expect(SiteApi.actOnDuel).toHaveBeenCalledWith('ab12cd34', 'accept');
    expect(screen.getByText('Play Mental maths')).toBeTruthy();
  });

  it('falls back to the web page while the website lacks the route', async () => {
    jest.mocked(SiteApi.getDuels).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/duels'));
    await launch('/duels');
    expect(screen.getByText('Not here yet')).toBeTruthy();
  });

  it('marks a course answer with the tutor', async () => {
    await launch('/course');
    await press('Linking the three statements');
    expect(screen.getByText('Every IB interview tests the three statements.')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(/^Question 1,/));
    });
    await flush();
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Your answer to question 1'), 'Net income falls by 6 after tax.');
    });
    await press('Get AI feedback');
    expect(SiteApi.askTutor).toHaveBeenCalledWith('acc-1', 'Net income falls by 6 after tax.');
    expect(screen.getByText('Band 4/5 · Nearly there')).toBeTruthy();
  });
});

const QUOTA = { pass: false, freePerDay: 1, freeLeft: 1, credits: 0, quickPerDay: 2, quickLeft: 3 };
const MOCK_ANSWER =
  'I led a team of four on a fundraising project for a local charity. We planned three events, split the work by strength, tracked every pound in a shared sheet and raised two thousand pounds in six weeks.';
const LONG_ANSWER = 'I led a team of four on a fundraising project and we raised two thousand pounds for charity.';

async function type(label: string, text: string) {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText(label), text);
  });
}

describe('AI tools', () => {
  beforeEach(() => {
    jest.mocked(SiteApi.getInterviewPrep).mockResolvedValue({
      programmes: [{ key: 'spring_week', label: 'Spring week' }],
      sectors: [{ key: 'investment_banking', label: 'Investment banking' }],
      bank: { investment_banking: [{ category: 'fit', question: 'Why banking?', whatTheyTest: 'Motivation', tip: 'Be specific.' }] },
    });
    jest.mocked(SiteApi.prepQuestions).mockResolvedValue([
      { question: 'Why Goldman Sachs?', whatTheyTest: 'Motivation for the firm', tip: 'Name a deal.' },
    ]);
    jest.mocked(SiteApi.scoreAnswer).mockResolvedValue({
      score: 7,
      verdict: 'Clear, but generic.',
      feedback: ['Name the firm’s business.'],
      improvedAnswer: 'A stronger answer.',
    });
    jest.mocked(SiteApi.followUp).mockResolvedValue({ question: 'What did you do yourself?', why: 'Ownership' });
    jest.mocked(SiteApi.getMockInterviews).mockResolvedValue({ pass: false, sessions: [] });
    jest.mocked(SiteApi.saveMockInterview).mockResolvedValue({ saved: false });
    jest.mocked(SiteApi.getCvRater).mockResolvedValue({
      quota: QUOTA,
      history: [],
      sectors: [{ key: 'investment_banking', label: 'Investment banking' }],
      username: 'sam',
    });
    jest.mocked(SiteApi.rateCv).mockResolvedValue({
      ratingId: 'r1',
      score: 74,
      categories: [{ name: 'Impact', score: 6, comment: 'Add numbers.' }],
      strengths: ['Clear layout'],
      improvements: ['Quantify results'],
      bulletRewrites: [],
      atsChecks: [],
      jobMatch: null,
      ranked: true,
      previousBest: null,
      percentile: 81,
      rank: 12,
      totalStudents: 300,
    });
    jest.mocked(SiteApi.getCoverLetter).mockResolvedValue({
      quota: { drafts: QUOTA, reviews: QUOTA },
      sectors: [{ key: 'general', label: 'General' }],
      levels: [{ key: 'internship', label: 'Internship' }],
      cvs: [{ id: 'r1', fileName: 'cv.pdf', targetRole: 'Spring week', score: 74, createdAt: '2026-11-01T00:00:00Z' }],
      username: 'sam',
    });
    jest.mocked(SiteApi.draftLetter).mockResolvedValue({
      letter: 'Dear Hiring Team, ...',
      wordCount: 4,
      openings: [],
      usedFromCv: ['Fundraising project'],
      gaps: ['[name a recent deal]'],
    });
    jest.mocked(SiteApi.getPsBuilder).mockResolvedValue({
      questions: ['Why this course?', 'How have your studies prepared you?', 'What else have you done?'],
      totalLimit: 4000,
      minPerAnswer: 350,
      quota: QUOTA,
      draft: { course: 'Economics', universities: 'LSE', answers: ['a'.repeat(400), '', ''], updatedAt: '2026-11-01T00:00:00Z' },
    });
    jest.mocked(SiteApi.reviewStatement).mockResolvedValue({
      overallScore: 6,
      tutorSummary: 'A solid start.',
      questionFeedback: [],
      cohesion: null,
      repetition: [],
      courseFit: [],
      nextActions: ['Add a book you read.'],
    });
    jest.mocked(SiteApi.getStudyCoach).mockResolvedValue({
      levels: [{ key: 'a_level', label: 'A-Level' }],
      subjects: ['Economics'],
      boards: ['AQA'],
      progress: { recent: [], weakTopics: [] },
    });
    jest.mocked(SiteApi.askStudyCoach).mockResolvedValue({ reply: 'Start with a judgement.' });
  });

  it('marks a firm prep answer', async () => {
    await launch('/interview-prep');
    await type('Firm', 'Goldman Sachs');
    await press('Generate my questions');
    expect(SiteApi.prepQuestions).toHaveBeenCalledWith('Goldman Sachs', 'spring_week', 'investment_banking');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText(/^Question 1: Why Goldman Sachs\?/)[0]);
    });
    await type('Your answer', LONG_ANSWER);
    await press('Get feedback');
    expect(SiteApi.scoreAnswer).toHaveBeenCalledWith('Goldman Sachs', 'Why Goldman Sachs?', LONG_ANSWER);
    expect(screen.getByText('Clear, but generic.')).toBeTruthy();
  });

  it('runs a mock interview with its follow-up', async () => {
    await launch('/mock-interview');
    await type('Firm (optional)', 'Goldman Sachs');
    await press('Start the interview');
    expect(screen.getByText('Why Goldman Sachs?')).toBeTruthy();
    await press('Answer now');
    await type('Your answer', MOCK_ANSWER);
    await press('Finish answer');
    await press('Score this answer');
    expect(SiteApi.scoreAnswer).toHaveBeenCalledWith('Goldman Sachs', 'Why Goldman Sachs?', MOCK_ANSWER);
    await press('Take the follow-up');
    expect(screen.getByText('What did you do yourself?')).toBeTruthy();
    await press('Answer now');
    await press('Finish answer');
    await press('Skip marking');
    expect(SiteApi.saveMockInterview).toHaveBeenCalledWith(
      expect.objectContaining({ company: 'Goldman Sachs', rounds: [expect.objectContaining({ score: 7, transcript: MOCK_ANSWER })] }),
    );
  });

  it('rates a CV picked from Files', async () => {
    await launch('/cv-rater');
    await press('Choose your CV');
    await type('Role', 'Spring week');
    await press('Rate my CV');
    expect(SiteApi.rateCv).toHaveBeenCalledWith(expect.objectContaining({ fileName: 'cv.pdf', targetRole: 'Spring week' }));
    expect(screen.getByText('Add numbers.')).toBeTruthy();
  });

  it('drafts a cover letter from a rated CV', async () => {
    await launch('/cover-letter');
    await type('Firm', 'Deloitte');
    await type('Role', 'Audit intern');
    await press('Write my draft');
    expect(SiteApi.draftLetter).toHaveBeenCalledWith(expect.objectContaining({ company: 'Deloitte', cvRatingId: 'r1' }));
    expect(screen.getByDisplayValue('Dear Hiring Team, ...')).toBeTruthy();
  });

  it('loads the saved statement and reviews it', async () => {
    await launch('/ps-builder');
    expect(screen.getByDisplayValue('Economics')).toBeTruthy();
    await press('Review my statement');
    expect(SiteApi.reviewStatement).toHaveBeenCalledWith(expect.objectContaining({ course: 'Economics' }));
    expect(screen.getByText('A solid start.')).toBeTruthy();
  });

  it('asks the study coach', async () => {
    await launch('/study-coach');
    await type('Ask anything on AQA Economics', 'How do I evaluate?');
    await press('Send');
    expect(SiteApi.askStudyCoach).toHaveBeenCalledWith({ level: 'a_level', subject: 'Economics', board: 'AQA' }, [
      { role: 'user', content: 'How do I evaluate?' },
    ]);
    expect(screen.getByText('Start with a judgement.')).toBeTruthy();
  });
});

describe('daily challenge', () => {
  beforeEach(() => jest.useFakeTimers());
  // Unmount while the fake clock still drives React's timers, or the next test waits on them.
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it('plays today’s set on the keypad and posts the run for the site to mark', async () => {
    await launch('/challenge');
    expect(screen.getByText('12 + 30')).toBeTruthy();
    await pressIn('4');
    await pressIn('2');
    await flush(500);
    await pressIn('Submit answer');
    await flush(300);
    expect(screen.getByText('Hot is to cold as up is to?')).toBeTruthy();
    await flush(500);
    await act(async () => {
      fireEvent.press(screen.getByText('Down'));
    });
    await flush(300);

    expect(SiteApi.submitDaily).toHaveBeenCalledWith('session-1', [
      { i: 0, a: '42', t: expect.any(Number) },
      { i: 1, a: 'Down', t: expect.any(Number) },
    ]);
    const [, events] = jest.mocked(SiteApi.submitDaily).mock.calls[0];
    expect(events[1].t - events[0].t).toBeGreaterThanOrEqual(200);
    expect(screen.getByText('See the leaderboard')).toBeTruthy();
  });

});

describe('daily challenge, already played', () => {
  it('shows today’s result when the student has already played', async () => {
    jest.mocked(SiteApi.getDaily).mockResolvedValue({
      day: '2026-11-02',
      number: 210,
      total: 2,
      result: { score: 1, total: 2, durationMs: 61_000, detail: ['c', 'w'] },
      sessionId: null,
      problems: PROBLEMS,
    } as never);
    await launch('/challenge');
    expect(screen.getByText('Answer: 42')).toBeTruthy();
    expect(SiteApi.submitDaily).not.toHaveBeenCalled();
  });
});

describe('Ranks', () => {
  it('pins your own place under the board', async () => {
    await launch('/ranks');
    expect(screen.getByText('top1')).toBeTruthy();
    expect(screen.getByLabelText('You: rank 140, Anonymous, –')).toBeTruthy();
    expect(screen.getByText('Ahead of 83% of players')).toBeTruthy();
    expect(SiteApi.getLeaderboards).toHaveBeenCalledWith('today');
  });

  it('switches to the university board', async () => {
    await launch('/ranks?board=universities');
    expect(screen.getByText('LSE')).toBeTruthy();
    expect(screen.getByLabelText('You: rank 2, UCL, 90 pts')).toBeTruthy();
  });

  it('shows each university’s logo from simplytk.com, and its initials when it fails to load', async () => {
    await launch('/ranks?board=universities');
    const logo = screen.getByTestId('uni-logo-image:LSE');
    expect(logo.props.source).toEqual({ uri: 'https://simplytk.com/uni-logos/lse.png' });
    expect(screen.getAllByTestId('uni-logo:UCL').length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent(logo, 'error');
    });
    expect(screen.getByTestId('uni-monogram:LSE')).toBeTruthy();
    expect(screen.getAllByTestId('uni-logo:UCL').length).toBeGreaterThan(0);
  });

  it('shows the weekly league from a link', async () => {
    await launch('/ranks?board=league');
    expect(screen.getByText('rohan (you)')).toBeTruthy();
    expect(screen.getByLabelText('You: rank 4, rohan, 270 pts')).toBeTruthy();
  });
});

describe('links inside a page', () => {
  it('keeps simplytk pages and iframes in the app and sends the rest out', async () => {
    const { page } = await openPage();
    // Unlike the other callbacks, this one gets the request itself, not { nativeEvent }.
    const request = (url: string, isTopFrame = true) =>
      page.props.onShouldStartLoadWithRequest({ url, isTopFrame }) as boolean;

    expect(request('https://simplytk.com/companies/optiver')).toBe(true);
    expect(request('https://js.stripe.com/v3/elements-inner.html', false)).toBe(true);
    expect(request('https://calendly.com/tanuj-kakumani/kickstarter')).toBe(false);
    expect(openOutside).toHaveBeenLastCalledWith('https://calendly.com/tanuj-kakumani/kickstarter', 'browser');
    expect(request('mailto:hello@simplytk.com')).toBe(false);
    expect(openOutside).toHaveBeenLastCalledWith('mailto:hello@simplytk.com', 'system');
    expect(request('javascript:alert(1)')).toBe(false);
    expect(openOutside).toHaveBeenCalledTimes(2);
  });

  it('opens target=_blank links in place or outside', async () => {
    const { page } = await openPage();
    await call(page, 'onOpenWindow', { targetUrl: 'https://simplytk.com/pricing' });
    expect(page.injectJavaScript).toHaveBeenCalledWith(
      'window.location.assign("https://simplytk.com/pricing"); true;',
    );
    await call(page, 'onOpenWindow', { targetUrl: 'https://calendar.google.com/calendar/render' });
    expect(openOutside).toHaveBeenCalledWith('https://calendar.google.com/calendar/render', 'browser');
  });

  it('injects the bridge', async () => {
    const { page } = await openPage();
    expect(page.props.injectedJavaScriptBeforeContentLoaded).toContain('window.SimplytkNative');
    expect(page.props.applicationNameForUserAgent).toMatch(/^simplytk-app\/\d+\.\d+\.\d+ simplytk-ios-app$/);
  });
});

describe('deep links', () => {
  it('opens other pages over the tabs', async () => {
    const { app } = await launch('/page?path=%2Fcv-rater');
    expect(app.getPathname()).toBe('/page');
    expect(uris()).toContain('https://simplytk.com/cv-rater');
  });

  it('opens an opening natively', async () => {
    const { app } = await launch(`/opening/${ID}`);
    expect(app.getPathname()).toBe(`/opening/${ID}`);
    expect(screen.getByText('Apply on the firm’s site')).toBeTruthy();
    expect(Queries.fetchOpening).toHaveBeenCalledWith(ID);
  });
});

describe('New openings deck', () => {
  it('saves with the button: the tracker, the star and the log', async () => {
    await launch('/deck');
    expect(screen.getByText('1 of 1')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Save'));
    });
    await flush(400);
    expect(Deck.recordDecision).toHaveBeenCalledWith(ID, 'saved', 0);
    expect(Queries.star).toHaveBeenCalledWith(ID);
    expect(screen.getByText('You’re up to date')).toBeTruthy();
    await press('Undo');
    expect(Deck.undoDecision).toHaveBeenCalled();
    expect(Queries.unstar).toHaveBeenCalledWith(ID);
  });

  it('shows the next card after a skip', async () => {
    const second = { ...OPENING, id: 'b2c3d4e5-0000-4000-8000-000000000002', title: 'Second card title' };
    jest.mocked(Deck.fetchDeck).mockResolvedValue([OPENING, second] as never);
    await launch('/deck');
    expect(screen.getByText('1 of 2')).toBeTruthy();
    // Screens under the deck in the stack can show the same title, so count instead.
    const before = screen.getAllByText(OPENING.title).length;
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Skip'));
    });
    await flush(400);
    expect(Deck.recordDecision).toHaveBeenCalledWith(ID, 'skipped', 0);
    expect(screen.getByText('2 of 2')).toBeTruthy();
    expect(screen.getAllByText('Second card title').length).toBe(1);
    expect(screen.getAllByText(OPENING.title).length).toBe(before - 1);
  });

  it('opens the apply link and saves', async () => {
    await launch('/deck');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Apply'));
    });
    await flush(400);
    expect(openOutside).toHaveBeenCalledWith(OPENING.apply_url, 'browser');
    expect(Deck.recordDecision).toHaveBeenCalledWith(ID, 'saved', 0);
  });
});

const POST_ID = '1a2b3c4d-1111-4222-8333-444455556666';
const AUTHOR = { userId: 'user-2', username: 'sam_k', points: 4, staff: false };
const POST = {
  id: POST_ID,
  category: 'wins',
  title: 'Got the Goldman spring week',
  body: 'The HireVue was all motivation questions.',
  image: null,
  author: AUTHOR,
  createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  votes: 2,
  voted: false,
  comments: 1,
  status: 'visible' as const,
  reports: 0,
};
const COMMENT = {
  id: 'c-1',
  postId: POST_ID,
  parentId: null,
  body: 'Congratulations, well deserved',
  author: { userId: 'user-3', username: 'amy_r', points: 1, staff: false },
  createdAt: new Date(Date.now() - 3600_000).toISOString(),
  votes: 0,
  voted: false,
  status: 'visible' as const,
};
const FEED = { available: true, posts: [POST], hasMore: false, viewer: { userId: 'user-1', staff: false }, me: null };
const ACCOUNT = {
  username: 'rohan',
  university: null,
  universityVerified: false,
  usernameChangedAt: null,
  linkedinName: null,
  linkedinConnectedAt: null,
  linkedinUrl: null,
  linkedinPublic: false,
};
const PROFILE_SETTINGS = {
  username: 'rohan',
  isPublic: false,
  adultConfirmed: false,
  headline: null,
  showGames: true,
  showCv: false,
  showStreak: true,
  links: [],
  linkedProviders: [],
};
const COUNTS = { applied: 3, inProgress: 1, offers: 0, rejected: 0, rejectedPct: 0 };

/** Presses a button on the last alert with this title, as the person would. */
async function answerAlert(title: string, button: string) {
  const shown = jest.mocked(Alert.alert).mock.calls.filter(([t]) => t === title).at(-1);
  const choice = (shown?.[2] ?? []).find((b) => b.text === button);
  if (!choice?.onPress) throw new Error(`No "${button}" on the "${title}" alert`);
  await act(async () => {
    await choice.onPress!();
  });
  await flush();
}

describe('Community tab', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(SiteApi.getCommunity).mockResolvedValue(FEED);
    jest.mocked(SiteApi.getPost).mockResolvedValue({ available: true, post: POST, comments: [COMMENT], viewer: FEED.viewer });
    jest.mocked(SiteApi.vote).mockResolvedValue({ voted: true });
    jest.mocked(SiteApi.createComment).mockResolvedValue({ id: 'c-2', held: false });
    jest.mocked(SiteApi.createPost).mockResolvedValue({ id: POST_ID, held: false });
    jest.mocked(SiteApi.report).mockResolvedValue({ ok: true });
  });

  it('shows the feed and likes a post', async () => {
    await launch('/community');
    expect(screen.getByText('Got the Goldman spring week')).toBeTruthy();
    expect(screen.getByText('WhatsApp community')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Like Got the Goldman spring week'));
    });
    await flush();
    expect(SiteApi.vote).toHaveBeenCalledWith('post', POST_ID);
    expect(screen.getByLabelText('Unlike Got the Goldman spring week')).toBeTruthy();
  });

  it('filters by category', async () => {
    await launch('/community');
    await press('OA help');
    expect(SiteApi.getCommunity).toHaveBeenLastCalledWith('oa-help', 'new', 0);
  });

  it('opens a post, comments and reports a comment', async () => {
    const { app } = await launch('/community');
    await press('Got the Goldman spring week');
    expect(app.getPathname()).toBe(`/post/${POST_ID}`);
    expect(screen.getByText('Congratulations, well deserved')).toBeTruthy();

    await act(async () => {
      fireEvent.press(screen.getByLabelText('Reply to amy_r'));
    });
    await type('Your reply to amy_r', 'Thank you!');
    await press('Send reply');
    expect(SiteApi.createComment).toHaveBeenCalledWith(POST_ID, 'Thank you!', 'c-1');

    await act(async () => {
      fireEvent.press(screen.getByLabelText("Report amy_r's comment"));
    });
    await type('What is wrong with it', 'Spam');
    await press('Send report');
    expect(SiteApi.report).toHaveBeenCalledWith('comment', 'c-1', 'Spam');
  });

  it('writes a post', async () => {
    const { app } = await launch('/new-post');
    await act(async () => {
      fireEvent.press(screen.getAllByText('Interviews').at(-1)!);
    });
    await type('Title', 'How long is a JPM superday?');
    await press('Post');
    expect(SiteApi.createPost).toHaveBeenCalledWith({ category: 'interviews', title: 'How long is a JPM superday?', body: '' });
    expect(app.getPathname()).toBe(`/post/${POST_ID}`);
  });

  it('asks for a username before the community', async () => {
    jest.mocked(SiteApi.getCommunity).mockRejectedValue(new Error('Pick a username first.'));
    const { app } = await launch('/community');
    await press('Pick a username');
    expect(app.getPathname()).toBe('/account');
  });

  it('says plainly when the email needs confirming', async () => {
    setSessionForTests({
      ...(SESSION as object),
      user: { id: 'user-1', email: 'rohan@example.com', user_metadata: { full_name: 'Rohan Sharma' } },
    } as never);
    jest.mocked(SiteApi.getCommunity).mockRejectedValue(
      new Error('Confirm your email first. Check your inbox for the confirmation email.'),
    );
    await launch('/community');
    expect(screen.getByText('Confirm your email first')).toBeTruthy();
    expect(screen.getByText('Check your inbox for the confirmation email, then try again.')).toBeTruthy();
    jest.mocked(SiteApi.getCommunity).mockResolvedValue(FEED);
    await press('Try again');
    expect(screen.getByText('Got the Goldman spring week')).toBeTruthy();
  });

  it('gives a phone-only account a next step instead of the email gate', async () => {
    jest.mocked(SiteApi.getCommunity).mockRejectedValue(
      new Error('Confirm your email first. Check your inbox for the confirmation email.'),
    );
    const { app } = await launch('/community');
    expect(screen.getByText('Posting needs an email address')).toBeTruthy();
    await press('Contact the simplytk team');
    expect(app.getPathname()).toBe('/contact');
  });

  it('asks for a username on a post too', async () => {
    jest.mocked(SiteApi.getPost).mockRejectedValue(new Error('Pick a username first.'));
    const { app } = await launch(`/post/${POST_ID}`);
    await press('Pick a username');
    expect(app.getPathname()).toBe('/account');
  });

  it('says a failed like plainly and offers the website when the route is missing', async () => {
    jest.mocked(SiteApi.vote).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/community/vote'));
    await launch('/community');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText(/^Like/)[0]);
    });
    await flush();
    const [, body, buttons] = jest.mocked(Alert.alert).mock.calls.find(([title]) => title === 'Couldn’t like that')!;
    expect(body).not.toMatch(/api/);
    expect((buttons ?? []).map((b) => b.text)).toContain('Open on simplytk.com');
  });

  it('sends one like for a double tap', async () => {
    let answer: (value: { voted: boolean }) => void = () => {};
    jest.mocked(SiteApi.vote).mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    await launch('/community');
    const likeButton = screen.getAllByLabelText(/^Like/)[0];
    await act(async () => {
      fireEvent.press(likeButton);
      fireEvent.press(likeButton);
    });
    expect(SiteApi.vote).toHaveBeenCalledTimes(1);
    await act(async () => answer({ voted: true }));
  });

  it('keeps a half-written comment when the post closes', async () => {
    await launch(`/post/${POST_ID}`);
    await type('Your comment', 'Half a thought');
    await cleanup();
    await launch(`/post/${POST_ID}`);
    expect(screen.getByDisplayValue('Half a thought')).toBeTruthy();
    // Emptied, the draft is forgotten, so later tests start clean.
    await type('Your comment', '');
  });

  it('offers the web page while the website lacks the route', async () => {
    jest.mocked(SiteApi.getCommunity).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/community'));
    await launch('/community');
    expect(screen.getByText('Coming to the app soon')).toBeTruthy();
  });

  it('opens the author’s profile', async () => {
    jest.mocked(SiteApi.getPublicProfile).mockResolvedValue({
      username: 'sam_k',
      headline: 'Economics at LSE',
      university: null,
      joined: null,
      games: null,
      cv: { label: 'Strong', range: '70 to 84' },
      streak: { current: 5, activeDays: 30 },
      links: [],
    });
    const { app } = await launch('/community');
    await act(async () => {
      fireEvent.press(screen.getByLabelText("sam_k's profile"));
    });
    await flush();
    expect(app.getPathname()).toBe('/profile/sam_k');
    expect(SiteApi.getPublicProfile).toHaveBeenCalledWith('sam_k');
    expect(screen.getByText('Strong')).toBeTruthy();
    expect(screen.getByText('5 day streak')).toBeTruthy();
  });

  it('offers to add a stranger but not yourself or a friend', async () => {
    const profile = {
      username: 'sam_k',
      headline: null,
      university: null,
      joined: null,
      games: null,
      cv: null,
      streak: null,
      links: [],
    };
    jest.mocked(SiteApi.getPublicProfile).mockResolvedValue(profile);
    await launch('/profile/sam_k');
    expect(screen.getByText('Add friend')).toBeTruthy();
    await cleanup();

    jest.mocked(SiteApi.getPublicProfile).mockResolvedValue({ ...profile, username: 'rohan' });
    await launch('/profile/rohan');
    expect(screen.queryByText('Add friend')).toBeNull();
    await cleanup();

    jest.mocked(SiteApi.getFriends).mockResolvedValue({
      me: { username: 'rohan', counts: COUNTS },
      friends: [],
      incoming: [],
      outgoing: [{ userId: 'user-5', username: 'sam_k', createdAt: '2026-12-01T00:00:00Z' }],
    });
    jest.mocked(SiteApi.getPublicProfile).mockResolvedValue(profile);
    await launch('/profile/sam_k');
    expect(screen.queryByText('Add friend')).toBeNull();
  });

  it('drops a page of posts loaded for a filter that has since changed', async () => {
    let finish: (feed: typeof FEED) => void = () => {};
    jest.mocked(SiteApi.getCommunity).mockImplementation((category, _sort, offset) =>
      offset
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve(category ? { ...FEED, posts: [], hasMore: false } : { ...FEED, hasMore: true }),
    );
    await launch('/community');
    await press('Load more posts');
    await press('OA help');
    await act(async () => {
      finish({ ...FEED, posts: [{ ...POST, id: 'old-page', title: 'A post from the old filter' }], hasMore: false });
    });
    await flush();
    expect(screen.queryByText('A post from the old filter')).toBeNull();
    expect(screen.getByText('No posts here yet')).toBeTruthy();
  });

  it('says when someone has no public profile', async () => {
    jest.mocked(SiteApi.getPublicProfile).mockRejectedValue(new Error('Nobody has a public profile with that name.'));
    await launch('/profile/ghost_1');
    expect(screen.getByText('No public profile')).toBeTruthy();
  });
});

describe('Clans', () => {
  const CLANS = {
    available: true,
    weekStart: '2026-11-30',
    endsAt: '2099-12-07T00:00:00Z',
    signedIn: true,
    clan: null,
    standings: [{ rank: 1, name: 'The Quants', points: 40.5, contributors: 6, prizePlace: 1, isYours: false }],
    allTime: [],
    clansScoring: 1,
    lastWeek: null,
  };

  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(SiteApi.getClans).mockResolvedValue(CLANS);
    jest.mocked(SiteApi.previewClan).mockResolvedValue({ name: 'The Quants', members: 6, full: false });
    jest.mocked(SiteApi.joinClan).mockResolvedValue({ ok: true, name: 'The Quants' });
    jest.mocked(SiteApi.createClan).mockResolvedValue({ ok: true });
    jest.mocked(SiteApi.leaveClan).mockResolvedValue({ ok: true });
  });

  it('opens from the Community tab and shows the standings', async () => {
    const { app } = await launch('/community');
    jest.mocked(SiteApi.getCommunity).mockResolvedValue(FEED);
    await press('Clans');
    expect(app.getPathname()).toBe('/clans');
    expect(screen.getByText('405 pts')).toBeTruthy();
  });

  it('joins a clan from its invite link', async () => {
    await launch('/clans?join=ABCD2345');
    expect(SiteApi.previewClan).toHaveBeenCalledWith('ABCD2345');
    await press('Join The Quants');
    expect(SiteApi.joinClan).toHaveBeenCalledWith('ABCD2345');
  });

  it('says why an invite link didn’t open', async () => {
    jest.mocked(SiteApi.previewClan).mockRejectedValue(new Error('No clan has that invite code.'));
    await launch('/clans?join=ABCD2345');
    expect(screen.getByText('Couldn’t open that invite. No clan has that invite code.')).toBeTruthy();
  });

  it('starts a clan', async () => {
    await launch('/clans');
    await type('Clan name', 'Night  Owls');
    await press('Start clan');
    expect(SiteApi.createClan).toHaveBeenCalledWith('Night Owls');
  });

  it('shows your clan and leaves it', async () => {
    jest.mocked(SiteApi.getClans).mockResolvedValue({
      ...CLANS,
      clan: {
        id: 'clan-1',
        name: 'Night Owls',
        inviteCode: 'ABCD2345',
        rank: 2,
        points: 12,
        prizePlace: 2,
        members: [
          { username: 'rohan', university: 'UCL', points: 7, isYou: true },
          { username: 'amy_r', university: null, points: 5, isYou: false },
        ],
      },
    });
    await launch('/clans');
    expect(screen.getByText('ABCD2345')).toBeTruthy();
    expect(screen.getByText('amy_r')).toBeTruthy();
    await press('Leave the clan');
    await answerAlert('Leave Night Owls?', 'Leave');
    expect(SiteApi.leaveClan).toHaveBeenCalled();
  });
});

describe('Friends', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(SiteApi.getFriends).mockResolvedValue({
      me: { username: 'rohan', counts: COUNTS },
      friends: [{ userId: 'user-3', username: 'amy_r', pinned: false, since: null, counts: COUNTS }],
      incoming: [{ userId: 'user-4', username: 'jo_b', createdAt: '2026-12-01T00:00:00Z' }],
      outgoing: [],
    });
    jest.mocked(SiteApi.searchUsers).mockResolvedValue({ results: [{ userId: 'user-5', username: 'sam_k' }] });
    jest.mocked(SiteApi.addFriend).mockResolvedValue({ status: 'pending' });
    jest.mocked(SiteApi.respondFriend).mockResolvedValue({ ok: true });
    jest.mocked(SiteApi.pinFriend).mockResolvedValue({ ok: true });
    jest.mocked(SiteApi.removeFriend).mockResolvedValue({ ok: true });
  });

  it('searches by username and sends a request', async () => {
    await launch('/friends');
    await type('Search usernames', 'sa');
    await press('Search');
    expect(SiteApi.searchUsers).toHaveBeenCalledWith('sa');
    await press('Add');
    expect(SiteApi.addFriend).toHaveBeenCalledWith('sam_k');
  });

  it('accepts a request, pins and removes a friend', async () => {
    await launch('/friends');
    expect(screen.getByText('3 applied · 1 in progress')).toBeTruthy();
    await press('Accept');
    expect(SiteApi.respondFriend).toHaveBeenCalledWith('user-4', true);
    await press('amy_r');
    await answerAlert('amy_r', 'Pin to the top');
    expect(SiteApi.pinFriend).toHaveBeenCalledWith('user-3', true);
    await answerAlert('amy_r', 'Remove friend');
    expect(SiteApi.removeFriend).toHaveBeenCalledWith('user-3');
  });

  it('offers a row’s pill to screen readers as an action', async () => {
    await launch('/friends');
    await act(async () => {
      fireEvent(screen.getByText('jo_b'), 'accessibilityAction', { nativeEvent: { actionName: 'pill' } });
    });
    await flush();
    expect(SiteApi.respondFriend).toHaveBeenCalledWith('user-4', true);
  });
});

describe('Account settings', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(SiteApi.getAccount).mockResolvedValue(ACCOUNT);
    jest.mocked(SiteApi.getProfileSettings).mockResolvedValue(PROFILE_SETTINGS);
    jest.mocked(SiteApi.saveUsername).mockResolvedValue({ ...ACCOUNT, username: 'rohan_k' });
    jest.mocked(SiteApi.saveHeadline).mockResolvedValue({ headline: 'Maths at Warwick' });
    jest.mocked(SiteApi.confirmAge).mockResolvedValue({ adultConfirmed: true });
    jest.mocked(SiteApi.saveProfileVisibility).mockResolvedValue({ ...PROFILE_SETTINGS, isPublic: true, adultConfirmed: true });
    jest.mocked(SiteApi.saveProfileLink).mockResolvedValue({ platform: 'github', url: 'https://github.com/rohan' });
    jest.mocked(SiteApi.deleteAccount).mockResolvedValue({ ok: true });
  });

  it('changes the username and the headline', async () => {
    await launch('/account');
    await type('New username', 'rohan_k');
    await press('Change username');
    expect(SiteApi.saveUsername).toHaveBeenCalledWith('rohan_k');
    expect(screen.getByText('You are rohan_k on the boards, in the community and to friends.')).toBeTruthy();
    await type('Headline', 'Maths at Warwick');
    await press('Save headline');
    expect(SiteApi.saveHeadline).toHaveBeenCalledWith('Maths at Warwick');
  });

  it('checks the age before publishing the profile', async () => {
    await launch('/account');
    await act(async () => {
      fireEvent(screen.getByLabelText('Public profile'), 'valueChange', true);
    });
    await flush();
    expect(SiteApi.saveProfileVisibility).not.toHaveBeenCalled();
    await type('Day', '7');
    await type('Month', '3');
    await type('Year', '2004');
    await press('Confirm and publish');
    expect(SiteApi.confirmAge).toHaveBeenCalledWith({ day: 7, month: 3, year: 2004 });
    expect(SiteApi.saveProfileVisibility).toHaveBeenCalledWith({ isPublic: true, showGames: true, showCv: false, showStreak: true });
  });

  it('saves a profile link', async () => {
    await launch('/account');
    await type('GitHub link', 'rohan');
    await press('Save GitHub');
    expect(SiteApi.saveProfileLink).toHaveBeenCalledWith('github', 'rohan');
  });

  it('does not ask the site to save the username already saved', async () => {
    await launch('/account');
    await type('New username', 'rohan');
    expect(screen.getByText('Change username')).toBeTruthy();
    await press('Change username');
    expect(SiteApi.saveUsername).not.toHaveBeenCalled();
  });

  it('shows a new username at once and puts the old one back when the site refuses it', async () => {
    let refuse: (failure: Error) => void = () => {};
    jest.mocked(SiteApi.saveUsername).mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    await launch('/account');
    await type('New username', 'taken_name');
    await press('Change username');
    expect(screen.getByText('You are taken_name on the boards, in the community and to friends.')).toBeTruthy();
    await act(async () => refuse(new SiteApi.SiteApiError('That username is taken, try another one.', 400)));
    await flush();
    expect(screen.getByText('You are rohan on the boards, in the community and to friends.')).toBeTruthy();
    expect(screen.getByLabelText('New username').props.value).toBe('taken_name');
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t change your username', 'That username is taken, try another one.', expect.anything());
  });

  it('refuses a malformed username before asking the site', async () => {
    await launch('/account');
    await type('New username', 'rohan k');
    await press('Change username');
    expect(SiteApi.saveUsername).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Pick another username', expect.stringMatching(/^Usernames are 3 to 20 characters/));
  });

  /** Account settings, then each step of deleting the account up to the final alert. */
  async function startDelete() {
    const launched = await launch('/account');
    await press('Delete account…');
    expect(launched.app.getPathname()).toBe('/delete-account');
    await press('Continue');
    await type('Type DELETE to confirm', 'DELETE');
    await press('Delete my account');
    return launched;
  }

  it('deletes the account only after all three steps, then signs out', async () => {
    // signOut's dynamic import of the push module can't run under Jest.
    const signingOut = jest.spyOn(Session, 'signOut').mockResolvedValue();
    const { app } = await launch('/account');
    expect(screen.queryByText('Delete my account')).toBeNull();
    await press('Delete account…');
    expect(app.getPathname()).toBe('/delete-account');
    // Step 1: what is lost.
    expect(screen.getByText('Your applications and their stages')).toBeTruthy();
    expect(screen.getByText('It is deleted on simplytk.com too, and it can’t be undone.')).toBeTruthy();
    await press('Continue');
    // Step 2: the button does nothing until DELETE is typed.
    await press('Delete my account');
    expect(Alert.alert).not.toHaveBeenCalled();
    await type('Type DELETE to confirm', 'DELETE');
    await press('Delete my account');
    expect(SiteApi.deleteAccount).not.toHaveBeenCalled();
    // Step 3: a final alert, whose Cancel does nothing.
    expect(Alert.alert).toHaveBeenCalledWith('Delete your account for good?', expect.any(String), [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: expect.any(Function) },
    ]);
    await answerAlert('Delete your account for good?', 'Delete');
    expect(SiteApi.deleteAccount).toHaveBeenCalledTimes(1);
    expect(signingOut).toHaveBeenCalled();
  });

  it('goes back to Account settings from Keep my account', async () => {
    const { app } = await launch('/account');
    await press('Delete account…');
    await press('Keep my account');
    expect(app.getPathname()).toBe('/account');
    expect(SiteApi.deleteAccount).not.toHaveBeenCalled();
  });

  it('keeps the account and says why when the plan cannot be cancelled', async () => {
    const refusal = 'Your plan could not be cancelled, so the account was kept. Email us and we will sort it out.';
    jest.mocked(SiteApi.deleteAccount).mockRejectedValue(new Error(refusal));
    const { app } = await startDelete();
    await answerAlert('Delete your account for good?', 'Delete');
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t delete your account', refusal);
    expect(app.getPathname()).toBe('/delete-account');
  });

  it('hands deletion to the website while the app route is missing', async () => {
    jest.mocked(SiteApi.deleteAccount).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/account/delete'));
    const { app } = await startDelete();
    await answerAlert('Delete your account for good?', 'Delete');
    await answerAlert('Delete it on simplytk.com', 'Open Settings');
    expect(app.getPathname()).toBe('/page');
  });

  it('never reports a delete as failed once it went through', async () => {
    jest.spyOn(Session, 'signOut').mockRejectedValue(new Error('push token'));
    await startDelete();
    await answerAlert('Delete your account for good?', 'Delete');
    expect(Alert.alert).not.toHaveBeenCalledWith('Couldn’t delete your account', expect.anything());
    expect(Alert.alert).toHaveBeenCalledWith('Your account is deleted', expect.any(String));
  });
});

describe('Progress tab', () => {
  it('opens the leaderboards', async () => {
    const { app } = await launch('/progress');
    await press('Leaderboards');
    expect(app.getPathname()).toBe('/ranks');
  });
});

describe('More tab', () => {
  it('opens menu entries as pages', async () => {
    const { app } = await launch('/more');
    await press('1:1 mentoring');
    expect(app.getPathname()).toBe('/page');
    expect(app.getSearchParams()).toMatchObject({ path: '/', title: '1:1 mentoring' });
  });

  it('opens account settings natively, where accounts can be deleted', async () => {
    jest.mocked(SiteApi.getAccount).mockResolvedValue(ACCOUNT);
    jest.mocked(SiteApi.getProfileSettings).mockResolvedValue(PROFILE_SETTINGS);
    const { app } = await launch('/more');
    await press('Account settings');
    expect(app.getPathname()).toBe('/account');
    expect(screen.getByText('Delete account…')).toBeTruthy();
  });

  it('opens the drills', async () => {
    const { app } = await launch('/more');
    await press('Drills');
    expect(app.getPathname()).toBe('/drills');
  });
});

describe('Drills', () => {
  it('plays the ported drills natively', async () => {
    const { app } = await launch('/drills');
    await press('Sequences');
    expect(app.getPathname()).toBe('/play/sequences');
  });

  it('plays native drills in the app', async () => {
    const { app } = await launch('/drills');
    await press('Mental Maths');
    expect(app.getPathname()).toBe('/play/mental-maths');
    expect(screen.getByText('Start')).toBeTruthy();
  });

  it('opens native drills from simplytk.com links', async () => {
    const { app } = await launch('/play/fast-fractions');
    expect(app.getPathname()).toBe('/play/fast-fractions');
    expect(mountedWebViews()).toEqual([]);
  });

  it('has a game for every drill the catalogue marks native', () => {
    const native = DRILL_GROUPS.flatMap((g) => g.drills).filter((d) => d.native).map((d) => d.slug);
    expect(Object.keys(NATIVE_DRILLS).sort()).toEqual(native.sort());
  });
});

describe('Mental Maths', () => {
  beforeEach(() => jest.useFakeTimers());
  // Unmount while the fake clock still drives React's timers, or the next test waits on them.
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  /** The answer to the question on screen. */
  function answer() {
    const label = screen.getByLabelText(/^\d+ [+−×÷] \d+$/).props.accessibilityLabel as string;
    const [left, op, right] = label.split(' ');
    const [a, b] = [Number(left), Number(right)];
    return String({ '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[op]);
  }

  async function type(text: string) {
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Answer'), text);
    });
  }

  it('scores answers as they are typed and keeps the best when time runs out', async () => {
    await launch('/play/mental-maths');
    await press('30s');
    await press('Start');

    await type('1');
    expect(screen.getByLabelText(/^Score /).props.children).toBe(0);
    await type(answer());
    await type(answer());
    expect(screen.getByLabelText(/^Score /).props.children).toBe(2);
    expect(screen.getByLabelText('Answer').props.value).toBe('');

    await flush(31_000);
    expect(screen.getByLabelText(/^Final score /).props.children).toBe(2);
    expect(screen.getByText('New personal best')).toBeTruthy();
    expect(screen.getByText('Your best at this length: 2')).toBeTruthy();
  });
});

/** The level games and the Arrow Game run on timers: drive them with the fake clock. */
function useDrillClock() {
  beforeEach(() => jest.useFakeTimers());
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });
}

async function tap(element: Parameters<typeof fireEvent.press>[0]) {
  await act(async () => {
    fireEvent.press(element);
  });
}

/** The tiles lit right now, by their accessibility label. */
function litTiles(pattern: RegExp) {
  return screen
    .getAllByLabelText(pattern)
    .filter((tile) => tile.props.accessibilityState?.selected)
    .map((tile) => tile.props.accessibilityLabel as string);
}

describe('Arrow Game', () => {
  useDrillClock();

  it('scores +1 right and -1 wrong over 60 seconds', async () => {
    await launch('/play/arrows');
    expect(screen.queryByText('TIME')).toBeNull();
    await press('Start');

    const answer = () => {
      const label = screen.getByLabelText(/Centre arrow points/).props.accessibilityLabel as string;
      const centre = label.endsWith('left') ? 'Left' : 'Right';
      const reversed = label.startsWith('Red round');
      return { right: reversed ? (centre === 'Left' ? 'Right' : 'Left') : centre, wrong: reversed ? centre : centre === 'Left' ? 'Right' : 'Left' };
    };
    await tap(screen.getByLabelText(answer().right));
    await tap(screen.getByLabelText(answer().right));
    expect(screen.getByLabelText(/^Score /).props.children).toBe(2);
    await tap(screen.getByLabelText(answer().wrong));
    expect(screen.getByLabelText(/^Score /).props.children).toBe(1);

    await flush(61_000);
    expect(screen.getByLabelText(/^Final score /).props.children).toBe(1);
    expect(screen.getByText('3 answers, 67% correct. Strong is 60+ at 95%.')).toBeTruthy();
  });
});

describe('Reaction Time', () => {
  useDrillClock();

  it('restarts a round tapped too soon and averages five', async () => {
    await launch('/play/reaction-time');
    // Green after the shortest wait, 1.5 seconds.
    jest.spyOn(Math, 'random').mockReturnValue(0);
    await press('Start');
    await tap(screen.getByLabelText('Wait for green'));
    expect(screen.getByLabelText('Too soon. Tap to retry.')).toBeTruthy();
    await tap(screen.getByLabelText('Too soon. Tap to retry.'));

    for (let round = 1; round <= 5; round++) {
      await flush(1_500);
      await flush(250);
      await tap(screen.getByLabelText('Tap!'));
      if (round < 5) {
        expect(screen.getByText(`${round} of 5. Tap to continue`)).toBeTruthy();
        await tap(screen.getByLabelText(/Tap to continue$/));
      }
    }
    expect(screen.getByLabelText(/^Final score /).props.children).toBe(250);
    expect(screen.getByText('250 · 250 · 250 · 250 · 250 ms. Median is about 270.')).toBeTruthy();
    expect(screen.getByText('New personal best')).toBeTruthy();
  });
});

describe('Memory Digits', () => {
  useDrillClock();

  /** Watches a sequence of `length` digits flash, then returns it. */
  async function watch(length: number) {
    let digits = '';
    await flush(200);
    for (let i = 0; i < length; i++) {
      digits += screen.getByLabelText(/^Digit \d$/).props.children;
      await flush(750);
    }
    return digits;
  }

  async function type(text: string) {
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('The digit sequence you memorised'), text);
    });
  }

  it('adds a digit for each sequence typed back and ends on a mistake', async () => {
    await launch('/play/memory-digits');
    await press('Start');
    expect(screen.getByText('3 DIGITS')).toBeTruthy();
    const first = await watch(3);
    expect(first).toMatch(/^\d{3}$/);
    await type(first.slice(0, 2));
    await type(first);
    expect(screen.getByText('4 DIGITS')).toBeTruthy();

    const second = await watch(4);
    await type(second.slice(0, 3) + String((Number(second[3]) + 1) % 10));
    expect(screen.getByLabelText(/^Final score /).props.children).toBe(3);
    expect(screen.getByText('Average is 7.')).toBeTruthy();
  });
});

describe('Sequence Memory', () => {
  useDrillClock();

  it('adds a square each level and ends on a wrong one', async () => {
    await launch('/play/sequence-memory');
    await press('Start');
    await flush(180);
    const [first] = litTiles(/^Square \d$/);
    expect(first).toBeDefined();
    await flush(680);
    expect(screen.getByText('Repeat 0/1')).toBeTruthy();
    await tap(screen.getByLabelText(first));
    expect(screen.getByLabelText('Level 2').props.children).toBe(2);
    expect(screen.getByText('Watch')).toBeTruthy();

    await flush(180);
    const [a] = litTiles(/^Square \d$/);
    await flush(680);
    const [b] = litTiles(/^Square \d$/);
    await flush(680);
    expect(a).toBe(first);
    await tap(screen.getByLabelText(a));
    expect(screen.getByText('Repeat 1/2')).toBeTruthy();
    const wrong = b === 'Square 1' ? 'Square 2' : 'Square 1';
    await tap(screen.getByLabelText(wrong));
    expect(screen.getByLabelText(/^Final score /).props.children).toBe(1);
    expect(screen.getByText(`Next was square ${b.split(' ')[1]}. Average is about 8.`)).toBeTruthy();
  });
});

describe('Visual Memory', () => {
  useDrillClock();

  it('levels up when every flashed tile is found and costs a life for three wrong ones', async () => {
    await launch('/play/visual-memory');
    await press('Start');
    const targets = litTiles(/^Tile \d+$/);
    expect(targets).toHaveLength(3);
    expect(screen.getByText('Memorise')).toBeTruthy();
    await flush(1_200);
    expect(litTiles(/^Tile \d+$/)).toEqual([]);
    for (const target of targets) await tap(screen.getByLabelText(target));
    await flush(350);
    expect(screen.getByLabelText('Level 2').props.children).toBe(2);
    expect(screen.getAllByLabelText(/^Tile \d+$/)).toHaveLength(16);

    const level2 = litTiles(/^Tile \d+$/);
    await flush(1_200);
    const misses = screen
      .getAllByLabelText(/^Tile \d+$/)
      .map((tile) => tile.props.accessibilityLabel as string)
      .filter((label) => !level2.includes(label))
      .slice(0, 3);
    for (const miss of misses) await tap(screen.getByLabelText(miss));
    expect(screen.getByLabelText('2 of 3 lives left')).toBeTruthy();
  });
});

describe('Chimp Test', () => {
  useDrillClock();

  it('hides the numbers after 1, adds one a round and counts strikes', async () => {
    await launch('/play/chimp-test');
    const random = jest.spyOn(Math, 'random').mockReturnValue(0);
    await press('Start');
    random.mockRestore();
    const cells = placeNumbers(4, () => 0);
    expect(screen.getByText('Tap 1')).toBeTruthy();

    await tap(screen.getByLabelText('Number 1'));
    expect(screen.queryByText('Tap 1')).toBeNull();
    for (const number of [2, 3, 4]) {
      // Hidden squares are in board order, and cleared ones leave the board.
      const left = cells.filter((cell) => cell.number >= number).sort((x, y) => x.position - y.position);
      const index = left.findIndex((cell) => cell.number === number);
      await tap(screen.getAllByLabelText('Hidden number')[index]);
    }
    expect(screen.getByLabelText('Numbers 5').props.children).toBe(5);

    await tap(screen.getByLabelText('Number 3'));
    expect(screen.getByText('Strikes 1/3')).toBeTruthy();
  });
});

describe('messages from the page', () => {
  it('copies to the system clipboard', async () => {
    const { page } = await openPage();
    await post(page, { type: 'copy', text: 'Dear Optiver,' });
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('Dear Optiver,');
  });

  it('saves downloads through the share sheet', async () => {
    const { page } = await openPage();
    const file = {
      type: 'file',
      action: 'save',
      filename: 'deadline.ics',
      mimeType: 'text/calendar',
      base64: 'QkVHSU4=',
    };
    await post(page, file);
    expect(shareFile).toHaveBeenCalledWith({ ...file, text: undefined });
  });

  it('ignores clipboard and file requests from other sites', async () => {
    const { page } = await openPage();
    await post(page, { type: 'copy', text: 'x' }, 'https://evil.example/');
    await post(
      page,
      { type: 'file', action: 'save', filename: 'a', mimeType: 'text/plain', base64: 'QQ==' },
      'https://evil.example/',
    );
    expect(Clipboard.setStringAsync).not.toHaveBeenCalled();
    expect(shareFile).not.toHaveBeenCalled();
  });

  it('answers push token requests', async () => {
    const { page } = await openPage();
    await post(page, { type: 'push:request', id: 7 });
    await flush();
    expect(page.injectJavaScript).toHaveBeenCalledWith(
      'window.__simplytkNativeReply && window.__simplytkNativeReply(7, {"status":"granted","token":"ExponentPushToken[t]"}); true;',
    );
  });
});

describe('load failures', () => {
  it('shows a retry screen that reloads the failed page', async () => {
    const { page } = await openPage();
    await call(page, 'onError', {
      url: 'https://simplytk.com/cv-rater',
      code: -1009,
      domain: 'NSURLErrorDomain',
      description: 'The Internet connection appears to be offline.',
    });
    expect(screen.getByText('Can’t reach simplytk')).toBeTruthy();

    await press('Try again');
    expect(screen.queryByText('Can’t reach simplytk')).toBeNull();
    expect(page.mounted).toBe(false);
    expect(uris()).toEqual(['https://simplytk.com/cv-rater']);
  });

  it('retries by itself when the app comes back to the foreground', async () => {
    const listeners: ((state: AppStateStatus) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      listeners.push(listener);
      return { remove: () => listeners.splice(listeners.indexOf(listener), 1) } as never;
    });
    const { page } = await openPage();
    await call(page, 'onError', { url: 'https://simplytk.com/cv-rater', code: -1009 });
    expect(screen.getByText('Can’t reach simplytk')).toBeTruthy();

    await act(async () => listeners.forEach((listener) => listener('active')));
    await flush();
    expect(screen.queryByText('Can’t reach simplytk')).toBeNull();
    expect(uris()).toEqual(['https://simplytk.com/cv-rater']);
  });

  it('ignores navigations the app cancelled itself', async () => {
    const { page } = await openPage();
    await call(page, 'onError', { url: 'https://calendly.com', code: -999, domain: 'NSURLErrorDomain' });
    expect(screen.queryByText('Can’t reach simplytk')).toBeNull();
  });
});

describe('notifications', () => {
  const tap = (data: object) => ({
    notification: { request: { content: { data } } },
  });

  it('opens the opening an alert is about, with its apply link', async () => {
    const { app } = await launch();
    const listener = jest.mocked(Notifications.addNotificationResponseReceivedListener).mock.calls[0][0];
    await act(async () => {
      listener(tap({ jobId: ID, url: 'https://careers.gs.com/spring' }) as never);
    });
    await flush();
    expect(app.getPathname()).toBe(`/opening/${ID}`);
    expect(screen.getByText('Apply on the firm’s site')).toBeTruthy();
  });

  it('opens the linked page when a notification launched the app', async () => {
    jest
      .mocked(Notifications.getLastNotificationResponse)
      .mockReturnValueOnce(tap({ url: 'https://simplytk.com/efds-playbook' }) as never);
    const { app } = await launch();
    expect(app.getPathname()).toBe('/page');
    expect(uris()).toContain('https://simplytk.com/efds-playbook');
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('ignores notifications without a link', async () => {
    const { app } = await launch();
    const listener = jest.mocked(Notifications.addNotificationResponseReceivedListener).mock.calls[0][0];
    await act(async () => {
      listener(tap({}) as never);
    });
    expect(app.getPathname()).toBe('/');
  });
});

describe('Android back button', () => {
  it('goes back in the page before leaving the screen', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    type Handler = Parameters<typeof BackHandler.addEventListener>[1];
    const handlers: Handler[] = [];
    const pressBack = () => handlers.at(-1)?.({} as Parameters<Handler>[0]);
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      handlers.push(handler);
      return { remove: () => handlers.splice(handlers.indexOf(handler), 1) };
    });

    const { page } = await openPage();
    const navigation = (canGoBack: boolean) =>
      act(async () => {
        page.props.onNavigationStateChange({ canGoBack, url: 'https://simplytk.com/cv-rater' });
      });

    await navigation(false);
    expect(pressBack()).toBe(false);
    expect(page.goBack).not.toHaveBeenCalled();

    await navigation(true);
    expect(pressBack()).toBe(true);
    expect(page.goBack).toHaveBeenCalledTimes(1);
  });
});

describe('Interviews', () => {
  beforeEach(() => {
    jest.mocked(SiteApi.getCourse).mockResolvedValue({
      tracks: [],
      progress: [
        { questionId: 'eng-mot-1', band: 5 },
        { questionId: 'efds-dat-2', band: 3 },
      ],
    });
  });
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('groups the interview pages under one screen in More', async () => {
    const { app } = await launch('/more');
    await press('All interview prep');
    expect(app.getPathname()).toBe('/interviews');
    await press('EFDS mock interview');
    expect(app.getPathname()).toBe('/page');
    expect(app.getSearchParams()).toMatchObject({ path: '/efds-mock', title: 'EFDS mock interview' });
  });

  it('opens the native interview pages from the hub', async () => {
    const { app } = await launch('/interviews');
    await press('Case maths');
    expect(app.getPathname()).toBe('/interviews/case-maths');
    expect(mountedWebViews()).toEqual([]);
  });

  it('plays Case Maths with points for speed and a miss on time out', async () => {
    jest.useFakeTimers();
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const questions = drawCaseMathsQuestions(10, () => 0);
    await launch('/interviews/case-maths');
    await press('Start');
    expect(screen.getByText(questions[0].prompt)).toBeTruthy();
    await type('Your answer', String(questions[0].answer));
    await press('Lock in');
    expect(screen.getByText('Correct · +15')).toBeTruthy();
    await press('Next question');
    await flush(41_000);
    expect(screen.getByText('Out of time · +0')).toBeTruthy();
    expect(screen.getByText('Score 15')).toBeTruthy();
  });

  it('plays Case Exhibits and explains each answer', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const [first] = drawCaseExhibits(10, () => 0);
    await launch('/interviews/case-exhibits');
    await press('Start');
    expect(screen.getByText(first.question)).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByLabelText(`${String.fromCharCode(65 + first.correct)}. ${first.options[first.correct]}`));
    });
    expect(screen.getByText('Correct.')).toBeTruthy();
    expect(screen.getByText(first.explanation)).toBeTruthy();
  });

  it('shows case prep and the interview method natively', async () => {
    await launch('/case-prep');
    expect(screen.getByText('What each firm does')).toBeTruthy();
    expect(screen.getByText('McKinsey')).toBeTruthy();
    await cleanup();
    await launch('/interviews/method');
    expect(screen.getByText('How to approach an academic interview problem')).toBeTruthy();
    expect(screen.getByText('What sinks strong candidates')).toBeTruthy();
  });

  it('opens the engineering and EFDS practice modules in the course', async () => {
    const { app } = await launch('/interviews/engineering');
    expect(screen.getByText('1 of 8 answered')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getAllByText('1. Motivation and your personal statement (engineering)')[0]);
    });
    await flush();
    expect(app.getPathname()).toBe('/course/eng-motivation');
    await cleanup();
    await launch('/interviews/efds');
    expect(screen.getByText('The facts for 2027 entry')).toBeTruthy();
    expect(screen.getByText('1 of 10 answered')).toBeTruthy();
  });
});

describe('universities', () => {
  it('opens the Universities hub from More', async () => {
    await launch('/more');
    await press('University applications');
    expect(screen.getByText('Applying to Imperial')).toBeTruthy();
  });
});

describe('Academics', () => {
  it('opens the hub from More, and each tool from the hub', async () => {
    await launch('/more');
    await press('Academics');
    expect(screen.getByText('Technicals lessons and revision tools, all in the app.')).toBeTruthy();
    await press('Physics equations');
    expect(screen.getByLabelText('Search equations by name, symbol or meaning')).toBeTruthy();
  }, 20_000);

  it('shows the learning path and plays a lesson', async () => {
    const { trackSummary } = jest.requireActual('@/lib/learn') as typeof import('@/lib/learn');
    const first = trackSummary('ib').units[0].lessons[0];
    await launch('/learn');
    expect(screen.getByText('Interview technicals as short lessons, with spaced reviews.')).toBeTruthy();
    expect(screen.getByLabelText(`${first.title}: start`)).toBeTruthy();
    await cleanup();
    await launch(`/learn/lesson/${first.id}`);
    await press('Start the exercises');
    expect(screen.getByText('Check')).toBeTruthy();
    expect(screen.getByLabelText('Quit lesson')).toBeTruthy();
  });

  it('says when nothing is due for review', async () => {
    await launch('/learn/review/quant');
    expect(screen.getByText('Nothing due on this track')).toBeTruthy();
  });

  it('makes a deck on the device and studies it', async () => {
    await launch('/flashcards');
    await press('Add the sample deck');
    // The list stays mounted under the deck.
    expect(screen.getAllByText('Starter: how to remember').length).toBeGreaterThan(1);
    await press('Study now');
    await press('Show answer');
    await act(async () => {
      fireEvent.press(screen.getAllByLabelText(/^Good, /)[0]);
    });
    await flush();
    expect(screen.getByText(/^2 \/ /)).toBeTruthy();
  });

  it('shows the A Level Computer Science samples and topics, with the full deck on the site', async () => {
    await launch('/a-level-computer-science-flashcards');
    expect(screen.getByText('What the deck covers')).toBeTruthy();
    await press('Show answer');
    await press('Open on simplytk.com');
    expect(uris().at(-1)).toBe('https://simplytk.com/a-level-computer-science-flashcards');
  });

  it('shows the periodic table and starts the quiz', async () => {
    await launch('/periodic-table');
    expect(screen.getByLabelText(/^Iron, /)).toBeTruthy();
    await press('Learn');
    expect(screen.getByText('Learn the symbols')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('Check')).toBeTruthy();
  });
});

describe('Health & Fitness and Self-improvement', () => {
  const SCREENS: [path: string, line: string][] = [
    ['/health-fitness', 'Training and nutrition calculators that explain their maths.'],
    ['/one-rep-max', 'Your max from one set, by reps alone or by reps and RPE.'],
    ['/tdee-calculator', 'Maintenance calories and macros from your real week.'],
    ['/body-fat-calculator', 'How much muscle you carry for your height, from a tape measure.'],
    ['/plate-calculator', 'What goes on each side, using only the plates your gym has.'],
    ['/cut-or-bulk', 'How long it takes, what to eat each week, and the fat and muscle split.'],
    ['/lift-log', 'Log the set that mattered and watch your estimated max move.'],
    ['/strength-score', 'One total in, DOTS, IPF GL and Wilks out, and lifters ranked across bodyweights.'],
    ['/self-improvement', 'Habits, a diary, a stack tracker and a focus timer, private to your account.'],
    ['/habit-tracker', 'Up to 8 habits, scored on consistency rather than streaks.'],
    ['/diary', 'One private entry a day, never read by anyone else.'],
    ['/stacks', 'What you are trying, what you expect, and a verdict after a fair trial.'],
    ['/focus', 'Set the dial, press play.'],
  ];

  it.each(SCREENS)('opens %s natively', async (path, line) => {
    const { app } = await launch(path);
    expect(app.getPathname()).toBe(path);
    expect(screen.getByText(line)).toBeTruthy();
    expect(mountedWebViews()).toHaveLength(0);
  });

  it('reaches both hubs from the More tab', async () => {
    const { app } = await launch('/more');
    await press('Health & Fitness');
    expect(app.getPathname()).toBe('/health-fitness');
    const more = await launch('/more');
    await press('Self-improvement');
    expect(more.app.getPathname()).toBe('/self-improvement');
  });

  it('saves a diary entry on the phone', async () => {
    await launch('/diary');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText(/^Your entry for/), 'A good day of revision.');
    });
    await press('Save entry');
    expect(screen.getByText('Save changes')).toBeTruthy();
  });

  it('starts a stack from a preset and adds an item to it', async () => {
    await launch('/stacks');
    await press('+ Sleep');
    expect(screen.getAllByText('Sleep').length).toBeGreaterThan(0);
    await press('Add to Sleep');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('What is it?'), 'Phone out of the room');
    });
    await press('Add it');
    expect(screen.getByLabelText(/^Phone out of the room, /)).toBeTruthy();
    expect(screen.getByText('On, and not yet judged.')).toBeTruthy();
  });

  it('runs the focus timer and logs nothing under a minute', async () => {
    await launch('/focus');
    await press('Start');
    expect(screen.getByText('Finish now')).toBeTruthy();
    await flush(30_000);
    await press('Finish now');
    expect(screen.getByText('Under a minute, not logged')).toBeTruthy();
  });

  it('times a study session through a pause and uploads it on stop', async () => {
    jest.mocked(SiteApi.getStudyStats).mockResolvedValue({
      today: '2026-12-06',
      todayMinutes: 0,
      weekMinutes: 90,
      totalMinutes: 600,
      days: [],
      streak: 2,
      sharing: true,
    });
    jest.mocked(SiteApi.getStudyBoard).mockResolvedValue({
      period: 'week',
      since: '2026-11-30',
      sharing: true,
      entries: [
        { userId: 'f', username: 'ana', minutes: 120, rank: 1, isMe: false },
        { userId: 'me', username: 'rohan', minutes: 90, rank: 2, isMe: true },
      ],
    });
    jest.mocked(SiteApi.logStudySession).mockResolvedValue({ session: { id: 'x', minutes: 25, day: '2026-12-06', subject: 'Maths' } });
    await launch('/study');
    expect(screen.getByText('31m more to pass ana')).toBeTruthy();
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Subject (optional)'), 'Maths');
    });
    await press('Start');
    jest.setSystemTime(Date.now() + 20 * 60_000);
    await flush(1000);
    await press('Pause');
    // An hour away while paused adds nothing.
    jest.setSystemTime(Date.now() + 60 * 60_000);
    await flush(1000);
    await press('Resume');
    jest.setSystemTime(Date.now() + 5 * 60_000 + 10_000);
    await flush(1000);
    await press('Stop and save');
    expect(screen.getByText('25m logged')).toBeTruthy();
    expect(SiteApi.logStudySession).toHaveBeenCalledWith(expect.objectContaining({ minutes: 25, subject: 'Maths' }));
  });

  it('keeps a study session on the phone while the site is out of reach', async () => {
    jest.mocked(SiteApi.getStudyStats).mockRejectedValue(new Error('Network request failed'));
    jest.mocked(SiteApi.getStudyBoard).mockRejectedValue(new Error('Network request failed'));
    jest.mocked(SiteApi.logStudySession).mockRejectedValue(new TypeError('Network request failed'));
    await launch('/study');
    await press('Start');
    jest.setSystemTime(Date.now() + 15 * 60_000);
    await flush(1000);
    await press('Stop and save');
    expect(screen.getByText('15m logged. It uploads when you are back online')).toBeTruthy();
    expect(screen.getByText('1 session waiting to upload')).toBeTruthy();
  });

  it('logs a focus session by itself when the time is up', async () => {
    await launch('/focus');
    await press('10 min');
    await press('Start');
    jest.setSystemTime(Date.now() + 10 * 60_000 + 500);
    await flush(300);
    expect(screen.getByText('10 min logged')).toBeTruthy();
    expect(screen.getByText('Recent sessions')).toBeTruthy();
  });
});

describe('Profile picture and name', () => {
  const BUCKET = 'https://kfrlrioicoltydcmkpoi.supabase.co/storage/v1/object/public/avatars/';
  const PHOTO = `${BUCKET}user-1/1700000000000.jpg`;

  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    jest.mocked(SiteApi.getAccount).mockResolvedValue(ACCOUNT);
    jest.mocked(SiteApi.getProfileSettings).mockResolvedValue(PROFILE_SETTINGS);
  });

  function signedInWith(metadata: Record<string, unknown>) {
    setSessionForTests({ ...(SESSION as object), user: { id: 'user-1', user_metadata: metadata } } as never);
  }

  it('shows the account’s photo at the top of Home, and the initials when it fails to load', async () => {
    signedInWith({ full_name: 'Rohan Sharma', avatar: { color: 'rose', glyph: null, image: PHOTO } });
    await launch('/');
    expect(screen.getByLabelText('Account')).toBeTruthy();
    const images = screen.getAllByTestId('avatar-image');
    expect(images[0].props.source).toEqual({ uri: PHOTO });
    await act(async () => {
      for (const image of images) fireEvent(image, 'error');
    });
    expect(screen.queryAllByTestId('avatar-photo')).toHaveLength(0);
    expect(screen.getAllByText('RS').length).toBeGreaterThan(0);
  });

  it('shows the initials when the account has no picture, and never a photo from another host', async () => {
    signedInWith({ full_name: 'Rohan Sharma', avatar: { color: 'blue', glyph: null, image: 'https://evil.example/a.jpg' } });
    await launch('/');
    expect(screen.queryAllByTestId('avatar-photo')).toHaveLength(0);
    expect(screen.getAllByTestId('avatar-initials').length).toBeGreaterThan(0);
  });

  it('saves a colour to the account’s metadata, as the website does, and only once', async () => {
    await launch('/account');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Rose'));
    });
    await flush();
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({ data: { avatar: { color: 'rose', glyph: null, image: null } } });
    expect(screen.getByLabelText('Rose').props.accessibilityState).toMatchObject({ selected: true });
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Rose'));
    });
    await flush();
    expect(supabase.auth.updateUser).toHaveBeenCalledTimes(1);
  });

  it('shows a new picture at once and puts the old one back when the save fails', async () => {
    let answer: (result: unknown) => void = () => {};
    jest.mocked(supabase.auth.updateUser).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)) as never);
    await launch('/account');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('🦊'));
    });
    expect(screen.getByLabelText('🦊').props.accessibilityState).toMatchObject({ selected: true });
    await act(async () => answer({ data: { user: null }, error: { message: 'offline' } }));
    await flush();
    expect(screen.getByLabelText('Your initials').props.accessibilityState).toMatchObject({ selected: true });
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t save your picture', 'Couldn’t save your picture. Check your connection and try again.');
  });

  it('uploads a photo to the student’s own folder, saves it on the account and clears the old one', async () => {
    await launch('/account');
    await press('Choose a photo');
    await flush();
    expect(pickProfilePhoto).toHaveBeenCalled();
    expect(supabase.storage.from).toHaveBeenCalledWith('avatars');
    const [path, , options] = jest.mocked(mockAvatars.upload).mock.calls[0] as unknown as [string, ArrayBuffer, object];
    expect(path).toMatch(/^user-1\/\d+\.jpg$/);
    expect(options).toEqual({ contentType: 'image/jpeg' });
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({ data: { avatar: { color: 'blue', glyph: null, image: `${BUCKET}${path}` } } });
    expect(mockAvatars.list).toHaveBeenCalledWith('user-1');
    expect(mockAvatars.remove).toHaveBeenCalledWith(['user-1/1000.jpg']);
    expect(screen.getByText('Change photo')).toBeTruthy();
  });

  it('keeps the new photo file when the save gets no answer, since the account may point at it', async () => {
    jest.mocked(supabase.auth.updateUser).mockRejectedValueOnce(new Error('Network request failed'));
    await launch('/account');
    await press('Choose a photo');
    await flush();
    expect(mockAvatars.upload).toHaveBeenCalled();
    expect(mockAvatars.remove).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t change your photo', 'Couldn’t save your picture. Check your connection and try again.');
  });

  it('removes the new photo file when the account clearly refuses it', async () => {
    jest.mocked(supabase.auth.updateUser).mockResolvedValueOnce({ data: { user: null }, error: { name: 'AuthApiError', status: 422 } } as never);
    await launch('/account');
    await press('Choose a photo');
    await flush();
    const [path] = jest.mocked(mockAvatars.upload).mock.calls[0] as unknown as [string];
    expect(mockAvatars.remove).toHaveBeenCalledWith([path]);
    expect(mockAvatars.list).not.toHaveBeenCalled();
  });

  it('holds the colours and pictures still while a photo uploads', async () => {
    jest.mocked(pickProfilePhoto).mockReturnValueOnce(new Promise(() => {}));
    await launch('/account');
    await press('Choose a photo');
    expect(screen.getByLabelText('Rose').props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByLabelText('🦊').props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('keeps a name still being saved when a picture save fails meanwhile', async () => {
    let answerName: (result: unknown) => void = () => {};
    jest
      .mocked(supabase.auth.updateUser)
      .mockReturnValueOnce(new Promise((resolve) => (answerName = resolve)) as never)
      .mockResolvedValueOnce({ data: { user: null }, error: { message: 'offline' } } as never);
    await launch('/account');
    await type('Name', 'Ada Lovelace');
    await press('Save name');
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Rose'));
    });
    await flush();
    expect(screen.getByLabelText('Your initials').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByLabelText('Rose').props.accessibilityState).toMatchObject({ selected: false });
    expect(screen.getByLabelText('Name').props.value).toBe('Ada Lovelace');
    await act(async () =>
      answerName({ data: { user: { id: 'user-1', user_metadata: { full_name: 'Ada Lovelace' } } }, error: null }),
    );
    await flush();
    expect(screen.getByLabelText('Name').props.value).toBe('Ada Lovelace');
  });

  it('changes nothing when the photo picker is cancelled', async () => {
    jest.mocked(pickProfilePhoto).mockResolvedValueOnce(null);
    await launch('/account');
    await press('Choose a photo');
    expect(mockAvatars.upload).not.toHaveBeenCalled();
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('keeps the old photo when the upload fails, and says so plainly', async () => {
    jest.mocked(mockAvatars.upload).mockResolvedValueOnce({ data: null, error: { message: 'Payload too large' } } as never);
    await launch('/account');
    await press('Choose a photo');
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t change your photo', 'Couldn’t upload that picture. Check your connection and try again.');
  });

  it('saves the name where the website greets you from, and keeps the typed one if it fails', async () => {
    await launch('/account');
    await type('Name', '  Ada   Lovelace ');
    await press('Save name');
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({ data: { full_name: 'Ada Lovelace' } });
    expect(screen.getByLabelText('Name').props.value).toBe('Ada Lovelace');

    jest.mocked(supabase.auth.updateUser).mockResolvedValueOnce({ data: { user: null }, error: { message: 'offline' } } as never);
    await type('Name', 'Grace Hopper');
    await press('Save name');
    expect(screen.getByLabelText('Name').props.value).toBe('Grace Hopper');
    expect(Alert.alert).toHaveBeenCalledWith('Couldn’t save your name', 'Couldn’t save your name. Check your connection and try again.');
  });

  it('does not save a name that has not changed, or an empty one', async () => {
    await launch('/account');
    await type('Name', 'Rohan Sharma ');
    await press('Save name');
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    await type('Name', '   ');
    await press('Save name');
    expect(supabase.auth.updateUser).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Check your name', 'Enter your name.');
  });

  it('picks up a picture changed on the website when Account settings opens', async () => {
    jest.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'user-1', user_metadata: { full_name: 'Rohan Sharma', avatar: { color: 'lime', glyph: '🚀', image: null } } } },
      error: null,
    } as never);
    await launch('/account');
    await flush();
    expect(screen.getByLabelText('🚀').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByLabelText('Lime').props.accessibilityState).toMatchObject({ selected: true });
  });
});
