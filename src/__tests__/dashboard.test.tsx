import { act, cleanup, configure, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { setSessionForTests } from '@/lib/session';
import * as SiteApi from '@/lib/site-api';
import * as Applications from '@/lib/applications/queries';
import * as Boards from '@/lib/openings/queries';
import * as Dashboard from '@/lib/dashboard/queries';
import * as Deck from '@/lib/deck/queries';
import * as Queries from '@/lib/tracker/queries';
import { resetWebViews } from '@/test/mock-webview';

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
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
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
    },
  },
}));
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
  getProgress: jest.fn(),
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
}));
jest.mock('@/lib/dashboard/queries', () => ({
  fetchTrackerRows: jest.fn(),
  markRoundDone: jest.fn(() => Promise.resolve()),
  fetchAlertSubscription: jest.fn(),
  saveAlertSubscription: jest.fn(() => Promise.resolve()),
  fetchDocumentLibrary: jest.fn(),
  saveDocument: jest.fn(() => Promise.resolve({ version: 3, updated_at: '2026-11-10T12:00:00Z' })),
  fetchSeasonAverages: jest.fn(() => Promise.resolve(null)),
  fetchCvVersions: jest.fn(() => Promise.resolve([])),
  fetchSeasonReport: jest.fn(),
  fetchDetectionStats: jest.fn(),
  fetchCvScores: jest.fn(() => Promise.resolve([])),
  resolveJobId: jest.fn(),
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

beforeEach(() => {
  resetWebViews();
  jest.clearAllMocks();
  setSessionForTests(SESSION);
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

async function press(text: string) {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
  await flush();
}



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
const FEED = { available: true, posts: [POST], hasMore: false, viewer: { userId: 'user-1', staff: false }, me: null };
const COUNTS = { applied: 3, inProgress: 1, offers: 0, rejected: 0, rejectedPct: 0 };

const DAY = 24 * 3600_000;
const iso = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const TRACKER_ROWS = [
  {
    ...APPLICATION,
    id: 'app-2',
    status: 'online_test',
    created_at: '2026-10-01T00:00:00Z',
    application_rounds: [
      {
        id: 'round-1',
        application_id: 'app-2',
        kind: 'online_assessment',
        label: null,
        status: 'upcoming',
        due_on: iso(1).slice(0, 10),
        scheduled_at: null,
        provider: 'SHL',
        position: 0,
        notes: null,
        completed_at: null,
        created_at: '2026-10-01',
        updated_at: '2026-10-01',
      },
    ],
  },
  { ...APPLICATION, id: 'app-3', kind: 'event', status: 'not_started', manual_company: 'Iris Hacks', manual_title: 'Iris Hacks IV', job_id: null, jobs: null },
];

const JOURNEY = {
  cv: { ratings: 1, tailored: 0, latestScore: 72, latestAt: null },
  applications: { coverLetters: 0, coverLetterAt: null, outreachSent: 0, outreachAt: null, applied: 1 },
  tests: { sessions: 3, latestAt: null, latestGame: null, dailyPlays: 7, dailyAt: null, duels: 0 },
  interviews: { practiceAttempts: 0, practiceAt: null, courseAnswers: 0, lessonsDone: 0, mockRounds: 0, mockAt: null },
  openings: { tracked: 1, alertsOn: true, pushOn: false },
  personalStatement: { draftAt: null, studyMarks: 0 },
  week: {},
  recorded: [],
  takenAt: '2026-11-10T00:00:00Z',
};

beforeEach(() => {
  jest.mocked(Dashboard.fetchTrackerRows).mockResolvedValue(TRACKER_ROWS as never);
  jest.mocked(SiteApi.getProgress).mockResolvedValue({ journey: JOURNEY, awards: null, focus: null } as never);
  jest.mocked(Dashboard.fetchCvScores).mockResolvedValue([{ score: 72, created_at: '2026-11-01T00:00:00Z', target_role: 'IB' }]);
});

describe('the dashboard, natively', () => {
  it('shows readiness, badges, the quest and the CV score on Progress', async () => {
    await launch('/progress');
    expect(screen.getByText('Application readiness')).toBeTruthy();
    expect(screen.getByText(/of 15 earned/)).toBeTruthy();
    expect(screen.getByText('7 Daily Challenges')).toBeTruthy();
    expect(screen.getByText('CV score')).toBeTruthy();
    expect(screen.queryByText('Drill scores and readiness')).toBeNull();
  });

  it('hides the snapshot cards while the site lacks the route', async () => {
    jest.mocked(SiteApi.getProgress).mockRejectedValue(new SiteApi.SiteApiMissing('/api/app/progress'));
    await launch('/progress');
    expect(screen.queryByText('Application readiness')).toBeNull();
    expect(screen.getByText('#4 in the Silver league')).toBeTruthy();
  });

  it('lists deadlines and marks a round done', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await launch('/deadlines');
    expect(screen.getByText('Goldman Sachs · Online assessment')).toBeTruthy();
    // Events are on their own tab.
    expect(screen.queryByText(/Iris Hacks/)).toBeNull();
    await press('Goldman Sachs · Online assessment');
    const buttons = alert.mock.calls.at(-1)![2]!;
    expect(buttons.map((b) => b.text)).toEqual(['Prepare', 'Mark done', 'Close']);
    await act(async () => buttons[1].onPress!());
    expect(Dashboard.markRoundDone).toHaveBeenCalledWith('round-1', 'app-2');
  });

  it('shows the startups tab with event rows only', async () => {
    jest.mocked(Applications.fetchApplications).mockResolvedValue(TRACKER_ROWS as never);
    await launch('/applications?kind=event');
    expect(screen.getByText('Iris Hacks')).toBeTruthy();
    expect(screen.getByText('Accelerators, hackathons, insight days and events you’re applying to.')).toBeTruthy();
  });

  it('edits and saves alert filters', async () => {
    jest.mocked(Dashboard.fetchAlertSubscription).mockResolvedValue({ sectors: [], programme_types: [], regions: ['uk'], is_active: true });
    await launch('/alerts');
    expect(screen.getByText('Every sector')).toBeTruthy();
    // The Tracker tab's filter menu, drawn as plain buttons under Jest, names it too.
    await act(async () => {
      fireEvent.press(screen.getAllByText('Investment banking').at(-1)!);
    });
    await flush();
    await press('Save changes');
    expect(Dashboard.saveAlertSubscription).toHaveBeenCalledWith(
      expect.objectContaining({ sectors: ['investment_banking'], regions: ['uk'] }),
    );
  });

  it('opens a document, edits it and saves the next version', async () => {
    jest.mocked(Dashboard.fetchDocumentLibrary).mockResolvedValue([
      {
        id: 'doc-1',
        application_id: 'app-1',
        kind: 'cover_letter',
        content: 'Dear Goldman',
        version: 2,
        updated_at: '2026-11-01T00:00:00Z',
        job_title: 'Spring Week 2027',
        company_name: 'Goldman Sachs',
      },
    ]);
    await launch('/documents');
    await press('Cover letter · Goldman Sachs');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Cover letter'), 'Dear Goldman Sachs');
    });
    await press('Save');
    expect(Dashboard.saveDocument).toHaveBeenCalledWith(expect.objectContaining({ id: 'doc-1' }), 'Dear Goldman Sachs');
  });

  it('counts the season on My stats', async () => {
    await launch('/my-stats');
    expect(screen.getByText('Where every application stands')).toBeTruthy();
    expect(screen.getByText('Pass rate by test provider')).toBeTruthy();
  });

  it('shows the season report and detection stats', async () => {
    jest.mocked(Dashboard.fetchSeasonReport).mockResolvedValue(null);
    await launch('/season');
    expect(screen.getByText('Opens at 50 tracked applications')).toBeTruthy();
    await cleanup();
    jest.mocked(Dashboard.fetchDetectionStats).mockResolvedValue({
      medianLagMinutes: 42,
      fastestLagMinutes: 3,
      sampleSize: 80,
      openCount: 912,
      detectedLast7Days: 140,
      companiesTracked: 420,
      corrections: null,
    });
    await launch('/detection');
    expect(screen.getByText('42 min')).toBeTruthy();
    expect(screen.getByText('912')).toBeTruthy();
  });

  it('shows the reward stage', async () => {
    await launch('/rewards');
    expect(screen.getByText('Your stage')).toBeTruthy();
    expect(screen.getByText('You are here')).toBeTruthy();
  });

  it('plays a practice quiz and shows the result', async () => {
    await launch('/practice?topic=accounting');
    expect(screen.getByText('Question 1 of 8')).toBeTruthy();
    for (let i = 0; i < 8; i++) {
      const options = screen.getAllByRole('button').filter((b) => b.props.accessibilityState?.disabled === false && b.props.accessibilityState?.selected === false);
      await act(async () => fireEvent.press(options[0]));
      await press(i === 7 ? 'See my results' : 'Next question');
    }
    expect(screen.getByText('Your result')).toBeTruthy();
  });

  it('adds an opening from an alert email link', async () => {
    const { app } = await launch(`/track?job=${ID}&applied=true`);
    expect(Applications.trackOpening).toHaveBeenCalledWith(ID, 'applied');
    expect(app.getPathname()).toBe('/applications');
  });

  it('opens 1v1 natively from Ranks', async () => {
    jest.mocked(SiteApi.getDuels).mockResolvedValue({ games: [], duels: [] });
    const { app } = await launch('/ranks');
    await press('Challenge a friend 1v1');
    expect(app.getPathname()).toBe('/duels');
  });
});
