/** Plays the native Motion, Balloons and Situational Strengths screens on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BalloonsDrill } from '@/components/drills/balloons';
import { MotionDrill } from '@/components/drills/motion';
import { SituationalStrengthsDrill } from '@/components/drills/situational-strengths';

// Gesture Handler asks Worklets for its UI runtime once it loads, which the web build that
// Jest runs does not have.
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

// One run can be pinned to the site's example puzzle, so a solve can be played move by move.
const pin = { example: false };
jest.mock('@/lib/drills/site/motion-puzzle', () => {
  const actual = jest.requireActual('@/lib/drills/site/motion-puzzle');
  const example = {
    size: 6,
    walls: [{ row: 2, col: 0 }],
    target: { row: 0, col: 5 },
    pieces: [
      { kind: 'ball', row: 0, col: 0, height: 1, width: 1 },
      { kind: 'block', row: 0, col: 2, height: 2, width: 1 },
    ],
    optimal: 2,
    solution: ['1D1', '0R5'],
  };
  return {
    ...actual,
    generateMotionSession: (rand?: () => number) => (pin.example ? [example] : actual.generateMotionSession(rand)),
  };
});

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  pin.example = false;
  jest.useRealTimers();
});

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function Frame({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={METRICS}>
      <GestureHandlerRootView>{children}</GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

it('motion: skips, runs out of time, and reviews a puzzle', async () => {
  await render(<Frame><MotionDrill /></Frame>);
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('0 moves')).toBeTruthy();
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText(/^2 \/ 40/)).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(361_000);
  });
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText('0 solved, 0 in the fewest moves, 1 skipped')).toBeTruthy();
  await fireEvent.press(screen.getByText('Reveal solution'));
  await fireEvent.press(screen.getByText('Next move'));
  expect(screen.getByText(/^Move 1 of/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Try it again'));
  expect(screen.getByText('0 moves so far.')).toBeTruthy();
});

it('motion: a solve in the fewest moves scores 3', async () => {
  pin.example = true;
  await render(<Frame><MotionDrill /></Frame>);
  await fireEvent.press(screen.getByText('Start'));
  const block = screen.getByLabelText('The 2 by 1 block at row 1, column 3');
  await fireEvent(block, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  await fireEvent.press(screen.getByLabelText('Slide the 2 by 1 block down 1 cell.'));
  expect(screen.getByText('1 move')).toBeTruthy();
  const ball = screen.getByLabelText('The ball at row 1, column 1');
  await fireEvent(ball, 'accessibilityAction', { nativeEvent: { actionName: 'R' } });
  expect(screen.getByText('Solved in 2 moves.')).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(800);
  });
  expect(screen.getByText('1 solved, 1 in the fewest moves, 0 skipped')).toBeTruthy();
  expect(screen.getByLabelText(/^Final score /).props.children).toBe('3');
});

it('motion: a move after time is up does not count', async () => {
  pin.example = true;
  await render(<Frame><MotionDrill /></Frame>);
  await fireEvent.press(screen.getByText('Start'));
  // Past the end of the run, before the clock's next reading ends it on screen.
  jest.setSystemTime(Date.now() + 361_000);
  const block = screen.getByLabelText('The 2 by 1 block at row 1, column 3');
  await fireEvent(block, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  await fireEvent.press(screen.getByLabelText('Slide the 2 by 1 block down 1 cell.'));
  expect(screen.getByText('0 moves')).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(screen.getByText('0 solved, 0 in the fewest moves, 0 skipped')).toBeTruthy();
});

it('balloons: one pump and collect a balloon until the run ends', async () => {
  await render(<Frame><BalloonsDrill /></Frame>);
  await fireEvent.press(screen.getByText('Start'));
  for (let i = 0; i < 39 && !screen.queryByText('Play again'); i++) {
    await fireEvent.press(screen.getByText('Pump'));
    await act(async () => {
      jest.advanceTimersByTime(800);
    });
    if (screen.queryByText('Play again')) break;
    await fireEvent.press(screen.getByText('Collect'));
  }
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText('BY COLOUR')).toBeTruthy();
});

it('situational strengths: ranks or skips all fifteen, then reviews', async () => {
  await render(<Frame><SituationalStrengthsDrill /></Frame>);
  await fireEvent.press(screen.getByText('Start'));
  for (let i = 0; i < 15; i++) {
    if (i % 2) {
      await fireEvent.press(screen.getByText('Skip'));
      continue;
    }
    const cards = screen
      .getAllByRole('button')
      .filter((button) => /Tap to rank it/.test(button.props.accessibilityLabel ?? ''));
    expect(cards).toHaveLength(4);
    for (const card of cards) await fireEvent.press(card);
    expect(screen.getByText('ALL RANKED. CONFIRM, OR TAP TO CHANGE.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Confirm'));
  }
  expect(screen.getByText('Play again')).toBeTruthy();
  expect(screen.getByText(/, 7 skipped$/)).toBeTruthy();
  expect(screen.getByText('REVIEW')).toBeTruthy();
});
