import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/feedback';
import { openDocLink } from '@/components/doc-view';
import { setSessionForTests } from '@/lib/session';
import * as Api from '@/lib/site-api';

/** Report a bug or send feedback: it sends to the site, shows its 400s, and falls back to email. */

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({ from: 'Account' })),
  useNavigation: () => ({ setOptions: jest.fn() }),
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({ ImageManipulator: { manipulate: jest.fn() }, SaveFormat: { JPEG: 'jpeg' } }));
jest.mock('expo-device', () => ({ brand: 'Apple', modelName: 'iPhone 15', osName: 'iOS', osVersion: '19.0' }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn(), onAuthStateChange: jest.fn() } } }));
jest.mock('@/lib/splash', () => ({ hideSplash: jest.fn() }));
jest.mock('@/components/doc-view', () => ({ openDocLink: jest.fn() }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/site-api', () => ({ ...jest.requireActual('@/lib/site-api'), sendFeedback: jest.fn() }));

const sendFeedback = Api.sendFeedback as jest.Mock;

async function show() {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
}

async function write(text: string) {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText('What happened'), text);
  });
  await act(async () => {
    fireEvent.press(screen.getByText('Send'));
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  setSessionForTests({ access_token: 't', expires_at: Date.now() / 1000 + 3600, user: { id: 'u' } } as never);
});

it('sends the report with the screen and the phone', async () => {
  sendFeedback.mockResolvedValue({ ok: true, id: 'r', screenshotSaved: false });
  await show();
  await write('The tracker froze');
  expect(sendFeedback).toHaveBeenCalledWith(
    expect.objectContaining({ kind: 'bug', message: 'The tracker froze', screen: 'Account', device: 'Apple iPhone 15, iOS 19.0' }),
  );
  expect(screen.getByText('Thanks, the team has it')).toBeTruthy();
});

it('shows the site’s 400 message', async () => {
  sendFeedback.mockRejectedValue(new Api.SiteApiError('Write what happened first.', 400));
  await show();
  await write('x');
  expect(screen.getByText('Write what happened first.')).toBeTruthy();
});

it('offers an email while the route is missing', async () => {
  sendFeedback.mockRejectedValue(new Api.SiteApiMissing('/api/app/feedback'));
  await show();
  await act(async () => {
    fireEvent.press(screen.getByText('Idea'));
  });
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText('Your feedback'), 'Dark mode');
  });
  await act(async () => {
    fireEvent.press(screen.getByText('Send'));
  });
  await act(async () => {
    fireEvent.press(screen.getByText('Email it to us'));
  });
  expect((openDocLink as jest.Mock).mock.calls[0][0]).toMatch(/^mailto:.*subject=simplytk%3A%20Idea&body=Dark%20mode/);
});
