import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';

import { FACE_IMAGES } from '@/components/batteries/face-images';
import { PymetricsDrill } from '@/components/batteries/pymetrics-battery';
import { TowersDrill } from '@/components/batteries/towers-drill';
import { BatteryDrill, NeuroDrill } from '@/components/batteries/trading-battery';
import { FACE_PHOTOS } from '@/lib/batteries/faces-bank';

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

describe('Towers', () => {
  it('lifts and drops floors, and scores nothing for levels that time out', async () => {
    await render(<TowersDrill />);
    await press('Start');
    expect(screen.getByLabelText(/^Target\. Tower 1/)).toBeTruthy();
    const tower = screen.getAllByLabelText(/Pick up the top floor$/).find((t) => !/: empty\./.test(t.props.accessibilityLabel));
    await act(async () => {
      fireEvent.press(tower!);
    });
    expect(screen.getByText(/^Holding the top floor of tower/)).toBeTruthy();
    for (let level = 0; level < 10; level += 1) await flush(61_000);
    expect(screen.getByText('0/10 solved, 0 optimal.')).toBeTruthy();
    expect(screen.getByText('No score this time')).toBeTruthy();
  });
});

describe('Pymetrics-Style Games', () => {
  it('bundles a photograph for every face in the bank', () => {
    for (const photo of FACE_PHOTOS) expect(FACE_IMAGES[photo.file]).toBeTruthy();
  });

  it('runs the nine games back to back with a readout for each', async () => {
    await render(<PymetricsDrill />);
    expect(screen.getByText(/^Nine games, about \d+ minutes$/)).toBeTruthy();
    await press('Start');

    await startGame('Towers');
    for (let puzzle = 0; puzzle < 6; puzzle += 1) {
      await flush(120_000);
      await flush(1000);
    }

    await startGame('Cards');
    for (let draw = 0; draw < 80; draw += 1) await pressLabel(/^Deck 1, drawn/);
    await flush(1000);

    await startGame('Keypresses');
    for (let i = 0; i < 3; i += 1) await pressLabel('Press', 'pressIn');
    await flush(10_000);
    await flush(5000);
    await flush(10_000);

    await startGame('Easy or Hard');
    for (let round = 0; round < 8; round += 1) {
      await act(async () => {
        fireEvent.press(screen.getByText(/^Easy: /));
      });
      for (let i = 0; i < 5; i += 1) await pressLabel('Press', 'pressIn');
      await flush(1400);
    }

    await startGame('Lengths');
    for (let trial = 0; trial < 40; trial += 1) {
      await press('Short');
      await flush(650);
    }

    await startGame('Magnitudes');
    for (let trial = 0; trial < 30; trial += 1) {
      await flush(5000);
      await flush(250);
    }

    await startGame('Stop');
    for (let trial = 0; trial < 60; trial += 1) await flush(2000);

    await startGame('Money Exchange');
    for (let partner = 0; partner < 3; partner += 1) {
      await press('Send 5');
      await press(partner < 2 ? 'Next partner' : 'Round 2');
    }
    for (let partner = 0; partner < 3; partner += 1) {
      await press(screen.getByText(/^Send back \d+$/).props.children as string);
      await press(partner < 2 ? 'Next partner' : 'Finish');
    }

    await startGame('Faces');
    expect(screen.getByLabelText("A photograph of a person's face")).toBeTruthy();
    for (let trial = 0; trial < 14; trial += 1) {
      await flush(30_000);
      await flush(350);
    }

    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByLabelText(/^Money Exchange: 10 of 10\. Sent 50% of your ten/)).toBeTruthy();
    expect(screen.getByLabelText(/^Towers: 0 of 14\. 0 of 6 in the fewest moves, 0 solved/)).toBeTruthy();
    expect(screen.getByLabelText(/^Keypresses: 0 of 32\. 3 then 0 presses/)).toBeTruthy();
    expect(screen.getByLabelText(/^Lengths: 20 of 34\. 20 of 40/)).toBeTruthy();
    expect(screen.getByLabelText(/^Stop: 0 of 16\. 0 of 18 reds hit, 0 presses on green/)).toBeTruthy();
    expect(screen.getByLabelText(/^Faces: 0 of 12\. 0 of 14\./)).toBeTruthy();
  });
});
