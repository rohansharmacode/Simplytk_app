/** Plays the native Battery, Neuro and Wonderlic-Style Test screens on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BATTERY_GAMES, PatternFigureArt } from '@/components/drills/battery-games';
import { BatteryDrill } from '@/components/drills/battery';
import { NeuroDrill } from '@/components/drills/neuro';
import { WonderlicStyleTestDrill } from '@/components/drills/wonderlic-style-test';

/** The play screens pad their scroll views by the home indicator's inset. */
const SAFE_METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 34 } };
const Safe = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={SAFE_METRICS}>{children}</SafeAreaProvider>
);

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return { __esModule: true, default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) } };
});
jest.mock('expo-haptics', () => ({ impactAsync: () => Promise.resolve(), notificationAsync: () => Promise.resolve(), performAndroidHapticsAsync: () => Promise.resolve(), ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {} }));
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({ exam: '1' }) }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const advance = async (ms: number) => {
  for (let left = ms; left > 0; left -= 1000) {
    await act(async () => {
      jest.advanceTimersByTime(Math.min(1000, left));
    });
  }
};

it('every game but Balloon ends on its own and reports once', async () => {
  for (const [key, Game] of Object.entries(BATTERY_GAMES)) {
    if (key === 'balloon') continue;
    const onDone = jest.fn();
    const { unmount } = await render(<Game onDone={onDone} seconds={5} />);
    await advance(key === 'activate' ? 60_000 : 200_000);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onDone.mock.calls[0][0]).toBeGreaterThanOrEqual(0);
    await unmount();
  }
});

it('balloon ends after ten balloons', async () => {
  const onDone = jest.fn();
  await render(<BATTERY_GAMES.balloon onDone={onDone} seconds={120} />);
  // Pumping without banking bursts every balloon within 24 pumps, so it banks nothing.
  for (let i = 0; i < 240 && onDone.mock.calls.length === 0; i += 1) {
    await fireEvent.press(screen.getByText('Pump'));
  }
  expect(onDone).toHaveBeenCalledWith(0);
});

it('draws every figure', async () => {
  for (const shape of ['circle', 'square', 'triangle'])
    for (const fill of ['solid', 'hollow', 'striped']) {
      const { unmount } = await render(<PatternFigureArt figure={{ shape, colour: 'red', fill, count: 'three' }} />);
      expect(screen.getByLabelText(`three ${fill} red ${shape}s`)).toBeTruthy();
      await unmount();
    }
});

it('runs the battery game by game', async () => {
  await render(<BatteryDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('GAME 1 OF 5')).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('1 / 5 · Number Box')).toBeTruthy();
  await advance(151_000);
  expect(screen.getByText('GAME 2 OF 5')).toBeTruthy();
});

it('runs neuro to a result with a breakdown', async () => {
  await render(<NeuroDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  for (let game = 1; game <= 4; game += 1) {
    expect(screen.getByText(`GAME ${game} OF 4`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Start'));
    await advance(game === 2 ? 60_000 : 200_000);
  }
  expect(screen.getByText('Result')).toBeTruthy();
  expect(screen.getByText('Synchronise')).toBeTruthy();
  expect(screen.getByText('Play again')).toBeTruthy();
});

it('plays the wonderlic paper to the review, logging a departure', async () => {
  const listeners: ((state: string) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.push(listener as (state: string) => void);
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  await render(<WonderlicStyleTestDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('1/50')).toBeTruthy();
  expect(screen.getByText('12:00')).toBeTruthy();
  await act(async () => listeners.forEach((listener) => listener('background')));
  expect(screen.getByText('Left the app 1 time')).toBeTruthy();
  for (let i = 0; i < 50; i += 1) await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('Answers')).toBeTruthy();
  expect(screen.getByText(/You left the test once/)).toBeTruthy();
  expect(screen.getByText('Again')).toBeTruthy();
});

it('ends the wonderlic paper on the clock', async () => {
  await render(<WonderlicStyleTestDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  await advance(721_000);
  expect(screen.getByText('Reached 0 in 12:00. Average is about 20.')).toBeTruthy();
});

it('keeps the last answer of the wonderlic paper in the review', async () => {
  await render(<WonderlicStyleTestDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  for (let i = 0; i < 49; i += 1) await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('50/50')).toBeTruthy();
  // The first option of the last question, then the review: only 49 skipped.
  await fireEvent.press(screen.getAllByRole('button')[0]);
  expect(screen.getByText('Answers')).toBeTruthy();
  expect(screen.getAllByText(/\(skipped\)$/)).toHaveLength(49);
});

it('ignores a wonderlic answer after the clock', async () => {
  await render(<WonderlicStyleTestDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('2/50')).toBeTruthy();
  // Past 12:00, before the clock's next reading ends the paper on screen.
  jest.setSystemTime(Date.now() + 721_000);
  await fireEvent.press(screen.getByText('Skip'));
  expect(screen.getByText('2/50')).toBeTruthy();
});

it('reads each response trial to a screen reader', async () => {
  const labels: Record<string, RegExp> = {
    collect: /^Respond\. Letter [A-Z]$/,
    connect: /^Respond\. Letter [A-Z]\. Rule now: respond on a (vowel|consonant)$/,
    synchronise: /^Respond\. Digit \d$/,
  };
  for (const [key, label] of Object.entries(labels)) {
    const Game = BATTERY_GAMES[key as keyof typeof BATTERY_GAMES];
    const { unmount } = await render(<Game onDone={jest.fn()} seconds={60} />);
    expect(screen.getByLabelText(label)).toBeTruthy();
    await unmount();
  }
});

/** Two activations of one panel in the same frame, as two fingers landing together. */
const activateTwice = async (label: string) => {
  const panel = screen.getByLabelText(label);
  const event = { nativeEvent: { actionName: 'activate' } };
  await act(async () => {
    panel.props.onAccessibilityAction(event);
    panel.props.onAccessibilityAction(event);
  });
};

it('counts one Indicator hit however many fingers land at once', async () => {
  await render(<BATTERY_GAMES.indicator onDone={jest.fn()} seconds={60} />);
  for (let i = 0; i < 100 && !screen.queryByLabelText('Panel is green, tap now'); i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(50);
    });
  }
  await activateTwice('Panel is green, tap now');
  expect(screen.getByText(/^Round 2 of \d+ · 1 hit/)).toBeTruthy();
});

it('judges each Activate round once however many fingers land at once', async () => {
  await render(<BATTERY_GAMES.activate onDone={jest.fn()} seconds={60} />);
  await activateTwice('Now');
  expect(screen.getByText(/^Round 2 of /)).toBeTruthy();
});
