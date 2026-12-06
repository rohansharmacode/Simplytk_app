/** Plays the native Battery, Neuro and Wonderlic-Style Test screens on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { BATTERY_GAMES, PatternFigureArt } from '@/components/drills/battery-games';
import { BatteryDrill } from '@/components/drills/battery';
import { NeuroDrill } from '@/components/drills/neuro';
import { WonderlicStyleTestDrill } from '@/components/drills/wonderlic-style-test';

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
  await render(<BatteryDrill />);
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('GAME 1 OF 5')).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('1 / 5 · Number Box')).toBeTruthy();
  await advance(151_000);
  expect(screen.getByText('GAME 2 OF 5')).toBeTruthy();
});

it('runs neuro to a result with a breakdown', async () => {
  await render(<NeuroDrill />);
  await fireEvent.press(screen.getByText('Start'));
  for (let game = 1; game <= 4; game += 1) {
    expect(screen.getByText(`GAME ${game} OF 4`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Start'));
    await advance(game === 2 ? 60_000 : 200_000);
  }
  expect(screen.getByText('RESULT')).toBeTruthy();
  expect(screen.getByText('Synchronise')).toBeTruthy();
  expect(screen.getByText('Play again')).toBeTruthy();
});

it('plays the wonderlic paper to the review, logging a departure', async () => {
  const listeners: ((state: string) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.push(listener as (state: string) => void);
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  await render(<WonderlicStyleTestDrill />);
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
  await render(<WonderlicStyleTestDrill />);
  await fireEvent.press(screen.getByText('Start'));
  await advance(721_000);
  expect(screen.getByText('Reached 0 in 12:00. Average is about 20.')).toBeTruthy();
});
