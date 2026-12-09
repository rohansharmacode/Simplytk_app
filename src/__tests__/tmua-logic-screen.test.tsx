/** The TMUA Logic screen on fake timers: a tap after the clock never counts, and back asks first. */
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router, Stack } from 'expo-router';
import { Alert, Text } from 'react-native';

// Signed out: runs stay on the phone and nothing reaches the network.
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }) } },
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
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/open', () => ({
  openOutside: jest.fn(() => Promise.resolve()),
  shareLink: jest.fn(() => Promise.resolve()),
  copyText: jest.fn(() => Promise.resolve()),
}));

/* eslint-disable @typescript-eslint/no-require-imports -- the screen is loaded as it is routed */
const SCREENS = {
  _layout: () => <Stack />,
  index: () => <Text>Home screen</Text>,
  'tmua-logic': require('@/app/tmua-logic').default,
};
/* eslint-enable @typescript-eslint/no-require-imports */

beforeEach(() => jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function startRun() {
  await renderRouter(SCREENS, { initialUrl: '/' });
  await act(async () => {
    router.push('/tmua-logic');
    jest.advanceTimersByTime(0);
  });
  await act(async () => {
    fireEvent.press(screen.getAllByText('Start')[0]);
  });
  expect(screen.getByLabelText('Item 1 of 16, 0 right')).toBeTruthy();
}

it('ignores a skip after the clock runs out', async () => {
  await startRun();
  await act(async () => {
    fireEvent.press(screen.getByLabelText('Skip this item'));
  });
  expect(screen.getByLabelText('Item 2 of 16, 0 right')).toBeTruthy();
  // Past the end of the run, before the clock's next reading ends it on screen.
  jest.setSystemTime(Date.now() + 31 * 60_000);
  await act(async () => {
    fireEvent.press(screen.getByLabelText('Skip this item'));
  });
  expect(screen.getByLabelText('Item 2 of 16, 0 right')).toBeTruthy();
});

it('asks before back ends a run, and leaves on Leave', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await startRun();
  await act(async () => {
    router.back();
  });
  expect(alert).toHaveBeenCalledWith('Leave the test?', 'This run will not count.', expect.any(Array));
  expect(screen.getByLabelText('Item 1 of 16, 0 right')).toBeTruthy();
  const buttons = alert.mock.calls[0][2] ?? [];
  await act(async () => {
    buttons.find((button) => button.text === 'Leave')?.onPress?.();
  });
  expect(screen.getByText('Home screen')).toBeTruthy();
});
