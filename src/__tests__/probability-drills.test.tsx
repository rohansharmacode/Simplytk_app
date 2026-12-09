/** Plays the native Probability, Probability (Hard) and Logical Statements screens end to end on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { LogicalStatementsDrill } from '@/components/drills/logical-statements';
import { ProbabilityDrill } from '@/components/drills/probability';
import { ProbabilityHardDrill } from '@/components/drills/probability-hard';

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return { __esModule: true, default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) } };
});
jest.mock('expo-haptics', () => ({ impactAsync: () => Promise.resolve(), notificationAsync: () => Promise.resolve(), performAndroidHapticsAsync: () => Promise.resolve(), ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {} }));


beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('standard probability plays and ends on the clock', async () => {
  await render(<ProbabilityDrill />);
  await act(async () => { jest.advanceTimersByTime(10); });
  await fireEvent.press(screen.getByText('Start'));
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText(/^1 · 0 right, 0 wrong/)).toBeTruthy();
  expect(screen.getByText('6:00')).toBeTruthy();
  const buttons = screen.getAllByRole('button');
  await fireEvent.press(buttons[0]);
  await act(async () => { jest.advanceTimersByTime(600); });
  expect(screen.getByText(/^2 · /)).toBeTruthy();
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText(/^3 · /)).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(361_000); });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText(/correct, .* wrong, 1 skipped/)).toBeTruthy();
  expect(screen.getByText('Missed')).toBeTruthy();
  screen.toJSON();
});

it('a pick after the run clock is out is not counted', async () => {
  await render(<ProbabilityDrill />);
  await fireEvent.press(screen.getByText('Start'));
  await act(async () => { jest.advanceTimersByTime(300); });
  jest.setSystemTime(Date.now() + 361_000);
  await fireEvent.press(screen.getAllByRole('button')[0]);
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText('0 correct, 0 wrong, 0 skipped')).toBeTruthy();
});

it('hard probability expires questions and gives no feedback', async () => {
  await render(<ProbabilityHardDrill />);
  await fireEvent.press(screen.getByText('Start'));
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('1/30')).toBeTruthy();
  expect(screen.getByText('Pick the closest. The exact answer may not be listed.')).toBeTruthy();
  await fireEvent.press(screen.getAllByRole('button')[1]);
  expect(screen.getByText('2/30')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(90_300); });
  expect(screen.getByText('3/30')).toBeTruthy();
  // App away for five question clocks.
  jest.setSystemTime(Date.now() + 5 * 90_000);
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('8/30')).toBeTruthy();
  for (let i = 0; i < 30; i += 1) await act(async () => { jest.advanceTimersByTime(90_300); });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getAllByText(/timed out/).length).toBeGreaterThan(5);
});

it('logical statements plays 16 items', async () => {
  await render(<LogicalStatementsDrill />);
  expect(screen.getByText('HOW ONE IS SOLVED')).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));
  await act(async () => { jest.advanceTimersByTime(300); });
  for (let i = 1; i <= 16; i += 1) {
    expect(screen.getByText(`${i} / 16`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Always true'));
    await act(async () => { jest.advanceTimersByTime(700); });
  }
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByLabelText(/Final score \d+ out of 16/)).toBeTruthy();
});

it('exam mode counts leaving the app and keeps its own best', async () => {
  const listeners: ((s: string) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((...args: unknown[]) => {
    listeners.push(args[1] as (s: string) => void);
    return { remove: () => {} };
  });
  await render(<LogicalStatementsDrill />);
  await fireEvent(screen.getByLabelText('Exam conditions'), 'valueChange', true);
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('Still in the app')).toBeTruthy();
  await act(async () => { listeners.forEach((l) => l('inactive')); listeners.forEach((l) => l('background')); });
  expect(screen.getByText('Left the app 1 time')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(601_000); });
  expect(screen.getByText(/You left the test once/)).toBeTruthy();
  expect(screen.getByText('Result, exam conditions')).toBeTruthy();
});
