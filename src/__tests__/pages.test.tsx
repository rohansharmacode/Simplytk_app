import { act, cleanup, configure, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import * as Companies from '@/lib/companies';
import * as GuidesLive from '@/lib/guides/live';
import { copyText, openOutside } from '@/lib/open';
import { setSessionForTests } from '@/lib/session';
import * as Queries from '@/lib/tracker/queries';

/**
 * The guides, resources, legal and info pages, firm pages and tracker landing links, rendered
 * in the real app. Everything the tabs load underneath stays pending, so only these screens
 * have data.
 */

/** Every function a module exports, replaced by one that never settles. */
function mockPendingModule(path: string, keep: string[] = []) {
  const pending = () => new Promise(() => {});
  const actual = jest.requireActual(path);
  const out: Record<string, unknown> = { ...actual };
  for (const [key, value] of Object.entries(actual)) {
    if (typeof value === 'function' && /^[a-z]/.test(key) && !keep.includes(key)) out[key] = jest.fn(pending);
  }
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports -- jest.mock factories can't import
jest.mock('react-native-webview', () => require('@/test/mock-webview'));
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
    },
  };
});
jest.mock('@/lib/push', () => ({
  requestPushToken: jest.fn(() => Promise.resolve({ status: 'denied' })),
  syncPushToken: jest.fn(() => Promise.resolve({ status: 'denied' })),
  forgetPushToken: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
      signOut: jest.fn(() => Promise.resolve({ error: null })),
    },
  },
}));
jest.mock('@/lib/site-api', () => mockPendingModule('@/lib/site-api', ['withZone', 'phoneTimeZone']));
jest.mock('@/lib/tracker/queries', () => ({ ...mockPendingModule('@/lib/tracker/queries'), PAGE_SIZE: 30 }));
jest.mock('@/lib/applications/queries', () => mockPendingModule('@/lib/applications/queries'));
jest.mock('@/lib/deck/queries', () => mockPendingModule('@/lib/deck/queries'));
jest.mock('@/lib/openings/queries', () => mockPendingModule('@/lib/openings/queries'));
jest.mock('@/lib/guides/live', () => ({ fetchGuideLive: jest.fn() }));
jest.mock('@/lib/research/live', () => ({ fetchResearchLive: jest.fn(() => Promise.resolve({})) }));
jest.mock('@/lib/companies', () => ({ ...jest.requireActual('@/lib/companies'), fetchCompanyPage: jest.fn() }));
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

configure({ defaultIncludeHiddenElements: true });
// The first render compiles the whole app.
jest.setTimeout(30_000);

const SESSION = {
  access_token: 'access',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'user-1', user_metadata: { full_name: 'Rohan Sharma' } },
} as never;

const OPENING = {
  id: '0f8a7c1e-2b3d-4e5f-8a9b-0c1d2e3f4a5b',
  title: 'Spring Insight Week',
  programme_type: 'spring_week',
  location: 'London',
  deadline: '2099-11-20T23:59:00Z',
  apply_url: 'https://careers.example.com/1',
  status: 'open',
  first_seen_at: '2026-11-01T09:00:00Z',
  cover_letter_required: false,
  visa_sponsorship: null,
  companies: { name: 'Goldman Sachs', slug: 'goldman-sachs', logo_url: null },
};

beforeEach(() => {
  jest.clearAllMocks();
  setSessionForTests(SESSION);
  jest.mocked(GuidesLive.fetchGuideLive).mockResolvedValue({ openings: [OPENING as never], total: 42 });
});

afterEach(async () => {
  await cleanup();
});

async function launch(url: string) {
  const app = await renderRouter('./src/app', { initialUrl: url });
  await act(async () => {});
  return { app };
}

async function press(text: string) {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
}

describe('More tab rows', () => {
  it.each([
    ['Submit an opening', '/submit-opening', 'Submit opening'],
    ['Spring Week Playbook', '/playbook-free', 'The whole system in eight rules'],
    ['Resources', '/resources', 'Read the free edition'],
    ['Leave a review', '/leave-a-review', 'Post it on Trustpilot'],
    ['Privacy', '/privacy', 'What we collect'],
    ['Terms', '/terms', 'Your account'],
  ])('opens %s natively', async (label, path, shown) => {
    const { app } = await launch('/more');
    await press(label);
    expect(app.getPathname()).toBe(path);
    expect(screen.getAllByText(shown).length).toBeGreaterThan(0);
  });
});

describe('Legal and info pages', () => {
  it('leaves paying and refunds out of the terms on iOS, and says so', async () => {
    await launch('/terms');
    expect(screen.queryByText('Paying us')).toBeNull();
    expect(screen.queryByText('Cancelling and refunds')).toBeNull();
    expect(screen.getByText('This app sells nothing, so the sections on paying and refunds are left out here.')).toBeTruthy();
    // The Tracker tab's filter menu, drawn as plain buttons under Jest, names it too.
    expect(screen.getAllByText('Law').at(-1)).toBeTruthy();
  });

  it('opens the privacy policy’s links in the app and mail in the mail app', async () => {
    const { app } = await launch('/privacy');
    await act(async () => {
      fireEvent.press(screen.getAllByText('simplytk.business@gmail.com')[0]);
    });
    expect(openOutside).toHaveBeenCalledWith('mailto:simplytk.business@gmail.com', 'system');
    await press('Terms of Service');
    expect(app.getPathname()).toBe('/terms');
  });

  it('mails the topic picked on the contact page', async () => {
    await launch('/contact');
    expect(screen.queryByText('Billing or a refund')).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Email about A wrong or missing listing'));
    });
    expect(openOutside).toHaveBeenCalledWith(
      'mailto:simplytk.business@gmail.com?subject=simplytk%3A%20Listing%20correction',
      'system',
    );
  });

  it('shows the Trackr comparison and the listing policy', async () => {
    await launch('/why-simplytk');
    expect(screen.getByText('Price for instant alerts')).toBeTruthy();
    await cleanup();
    await launch('/how-we-list');
    expect(screen.getByText('Where openings come from')).toBeTruthy();
  });

  it('builds the society embed from the filters picked', async () => {
    await launch('/societies');
    // The Tracker tab's filter menu, drawn as plain buttons under Jest, names it too.
    await act(async () => {
      fireEvent.press(screen.getAllByText('Law').at(-1)!);
    });
    await press('Copy the code');
    expect(copyText).toHaveBeenCalledWith(expect.stringContaining('https://simplytk.com/embed/tracker?sector=law&limit=10'));
  });
});

describe('Guides', () => {
  it('lists the guides and opens one with what is live now', async () => {
    const { app } = await launch('/guides');
    expect(screen.getByText('Spring weeks and internships')).toBeTruthy();
    await press('When do spring weeks open? UK dates and deadlines');
    expect(app.getPathname()).toBe('/guides/when-do-spring-weeks-open');
    expect(GuidesLive.fetchGuideLive).toHaveBeenCalled();
    expect(screen.getByText('Common questions')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByLabelText(/^Goldman Sachs Spring Insight Week, /)).toBeTruthy();
  });

  it('reads the playbook’s free edition without anything for sale on iOS', async () => {
    await launch('/playbook-free');
    expect(screen.getByText('The CV kill-list')).toBeTruthy();
    expect(screen.queryByText('See the full playbook')).toBeNull();
  });
});

describe('Research internships', () => {
  it('lists the schemes by closing month and filters them', async () => {
    await launch('/research-internships');
    expect(screen.getByText('How to approach a supervisor')).toBeTruthy();
    expect(screen.getAllByText('Official page').length).toBeGreaterThan(0);
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Search research internships'), 'zzzz');
    });
    expect(screen.getByText('Nothing matches these filters.')).toBeTruthy();
    await press('Copy');
    expect(copyText).toHaveBeenCalledWith(expect.stringContaining('Dear Dr [surname]'));
  });
});

describe('Explore', () => {
  it('searches every tool and opens native ones natively', async () => {
    const { app } = await launch('/explore');
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Search tools'), 'free edition');
    });
    expect(screen.queryByText('Application Limits')).toBeNull();
    await press('Playbook free edition');
    expect(app.getPathname()).toBe('/playbook-free');
  });
});

describe('Firm pages and tracker links', () => {
  it('shows a firm with what it has open', async () => {
    jest.mocked(Companies.fetchCompanyPage).mockResolvedValue({
      company: {
        id: 'c1',
        name: 'Goldman Sachs',
        slug: 'goldman-sachs',
        sector: 'investment_banking',
        logo_url: null,
        careers_page_url: 'https://www.goldmansachs.com/careers',
      },
      open: [{ ...OPENING, variant_of: null, closed_at: null } as never],
      recentlyClosed: [],
    });
    await launch('/company/goldman-sachs');
    expect(Companies.fetchCompanyPage).toHaveBeenCalledWith('goldman-sachs');
    // The Tracker tab's filter menu, drawn as plain buttons under Jest, names it too.
    expect(screen.getAllByText('Investment banking').at(-1)).toBeTruthy();
    expect(screen.getByLabelText(/^Goldman Sachs Spring Insight Week, /)).toBeTruthy();
    await press('Careers page');
    expect(openOutside).toHaveBeenCalledWith('https://www.goldmansachs.com/careers', 'browser');
  });

  it('opens the tracker on a sector from a sector page link', async () => {
    await launch('/tracker?sector=law&region=us');
    expect(screen.getByLabelText('Clear Law')).toBeTruthy();
    expect(screen.getByLabelText('Filters: US')).toBeTruthy();
    expect(Queries.fetchOpenings).toHaveBeenLastCalledWith(
      expect.objectContaining({ sectors: ['law'], region: 'us', types: [] }),
      0,
    );
  });
});
