import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';

import { BatteryDrill, NeuroDrill } from '@/components/batteries/trading-battery';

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

beforeEach(() => jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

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

async function pressLabel(label: string | RegExp, event: 'press' | 'pressIn' = 'press') {
  await act(async () => {
    fireEvent(screen.getByLabelText(label), event);
  });
  await flush();
}

/** Plays the ready screen's Start for the next game. */
async function startGame(name: string) {
  expect(screen.getByText(name)).toBeTruthy();
  await press('Start');
}

describe('Battery', () => {
  it('runs the five trading games back to back and keeps the best', async () => {
    await render(<BatteryDrill />);
    expect(screen.getByText('Five games, back to back')).toBeTruthy();
    await press('Start');

    // Number Box: built with the keys, checked by the site's rule.
    await startGame('Number Box');
    const numbers = screen.getAllByLabelText(/^Number \d+$/);
    await act(async () => {
      fireEvent.press(numbers[0]);
    });
    expect(screen.getByLabelText(/Your expression: \d+/)).toBeTruthy();
    await press('Check');
    expect(screen.getByText('Use each of the four numbers exactly once.')).toBeTruthy();
    await flush(150_000);

    await startGame('Code Compare');
    await flush(60_000);

    await startGame('Pattern Guess');
    await press('Guess');
    await flush(150_000);

    // Balloon bursts at 24 with random at the top, so one pump then a bank each round.
    jest.spyOn(Math, 'random').mockReturnValue(0.99);
    await startGame('Balloon');
    for (let round = 0; round < 10; round += 1) {
      await press('Pump');
      await press('Bank it');
    }

    // Indicator: tap each time the panel goes green.
    await startGame('Indicator');
    for (let round = 0; round < 12; round += 1) {
      await flush(2500);
      await pressLabel('Panel is green, tap now', 'pressIn');
    }

    // 10 rounds banking 5p is 50p, a point per 5p: 10. Twelve hits at 3: 36.
    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByLabelText('Final score 46')).toBeTruthy();
    expect(screen.getByText('New personal best')).toBeTruthy();
    expect(screen.getByLabelText(/^Indicator: 36 of 36/)).toBeTruthy();
  });
});

describe('Neuro', () => {
  it('runs the four tasks and scores hits less false alarms', async () => {
    await render(<NeuroDrill />);
    await press('Start');

    await startGame('Collect');
    // Pressing on every trial scores nothing: as many false alarms as hits, or more.
    for (let i = 0; i < 60; i += 1) {
      await pressLabel('Respond', 'pressIn');
      await flush(2000);
    }

    await startGame('Activate');
    for (let i = 0; i < 12; i += 1) await flush(4000);

    await startGame('Connect');
    for (let i = 0; i < 70; i += 1) await flush(1600);

    await startGame('Synchronise');
    for (let i = 0; i < 90; i += 1) await flush(1100);

    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByLabelText(/^Collect: 0 of 18/)).toBeTruthy();
    expect(screen.getByLabelText(/^Activate: 0 of 36/)).toBeTruthy();
  });
});
