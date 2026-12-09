/** A drill run in progress asks before back throws it away; the intro and results do not. */
import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router, Stack } from 'expo-router';
import { Alert, Text } from 'react-native';

import { LEAVE_MESSAGE, LEAVE_TITLE } from '@/hooks/use-leave-guard';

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

/* eslint-disable @typescript-eslint/no-require-imports -- the screen is loaded as it is routed */
const SCREENS = {
  _layout: () => <Stack />,
  index: () => <Text>Home screen</Text>,
  'play/[slug]': require('@/app/play/[slug]').default,
};
/* eslint-enable @typescript-eslint/no-require-imports */

beforeEach(() => jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function openDrill() {
  await renderRouter(SCREENS, { initialUrl: '/' });
  await act(async () => {
    router.push('/play/mental-maths');
    jest.advanceTimersByTime(0);
  });
  expect(screen.getByText('Start')).toBeTruthy();
}

async function startRun() {
  await act(async () => {
    fireEvent.press(screen.getByText('Start'));
  });
  expect(screen.getByLabelText(/^Time left /)).toBeTruthy();
}

async function back() {
  await act(async () => {
    router.back();
    jest.advanceTimersByTime(0);
  });
}

function pressAlertButton(alert: jest.SpyInstance, call: number, text: string) {
  const buttons = (alert.mock.calls[call][2] ?? []) as { text: string; onPress?: () => void }[];
  return act(async () => {
    buttons.find((button) => button.text === text)?.onPress?.();
    jest.advanceTimersByTime(0);
  });
}

it('asks on back during a run, stays on Keep going, and leaves once on Leave', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await openDrill();
  await startRun();

  await back();
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledWith(LEAVE_TITLE, LEAVE_MESSAGE, expect.any(Array));
  expect(screen.getByLabelText(/^Time left /)).toBeTruthy();

  await pressAlertButton(alert, 0, 'Keep going');
  expect(screen.getByLabelText(/^Time left /)).toBeTruthy();

  await back();
  expect(alert).toHaveBeenCalledTimes(2);
  await pressAlertButton(alert, 1, 'Leave');
  // The held back action goes through at once, without asking again.
  expect(alert).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Home screen')).toBeTruthy();
  expect(screen.queryByLabelText(/^Time left /)).toBeNull();
});

it('does not ask on the intro', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await openDrill();
  await back();
  expect(alert).not.toHaveBeenCalled();
  expect(screen.getByText('Home screen')).toBeTruthy();
});

it('does not ask on the results screen', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await openDrill();
  await startRun();
  await act(async () => {
    jest.advanceTimersByTime(10 * 60_000);
  });
  expect(screen.getByLabelText(/^Final score /)).toBeTruthy();

  await back();
  expect(alert).not.toHaveBeenCalled();
  expect(screen.getByText('Home screen')).toBeTruthy();
});
