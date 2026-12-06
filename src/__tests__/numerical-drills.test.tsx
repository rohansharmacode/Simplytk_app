/** Numerical Reasoning and the Capp-Style Assessment on fake timers: a tap after time is up never counts. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { CappStyleAssessmentDrill } from '@/components/drills/capp-style-assessment';
import { NumericalReasoningDrill } from '@/components/drills/numerical-reasoning';

// Gesture Handler (the Capp slider) asks Worklets for its UI runtime once it loads, which the
// web build that Jest runs does not have.
// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return { __esModule: true, default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) } };
});
jest.mock('expo-haptics', () => ({ impactAsync: () => Promise.resolve(), notificationAsync: () => Promise.resolve(), performAndroidHapticsAsync: () => Promise.resolve(), ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {} }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const wrap = (node: ReactNode) => <SafeAreaProvider initialMetrics={metrics}>{node}</SafeAreaProvider>;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('numerical reasoning counts a skip in time and ignores one after the clock', async () => {
  await render(wrap(<NumericalReasoningDrill />));
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('1/12')).toBeTruthy();
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('2/12')).toBeTruthy();
  jest.setSystemTime(Date.now() + 1_081_000);
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('2/12')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText('0 wrong, 1 skipped')).toBeTruthy();
});

it('capp-style assessment ignores a skip after the clock', async () => {
  await render(wrap(<CappStyleAssessmentDrill />));
  await fireEvent.press(screen.getByText('Start'));
  await fireEvent.press(screen.getByText('Skip'));
  jest.setSystemTime(Date.now() + 2_401_000);
  await fireEvent.press(screen.getByText('Skip'));
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText('0 exact · 1 skipped')).toBeTruthy();
});
