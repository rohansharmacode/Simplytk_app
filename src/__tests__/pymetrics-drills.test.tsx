/** Plays the native Pymetrics-Style Games battery end to end on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PymetricsStyleGamesDrill } from '@/components/drills/pymetrics-style-games';
import { generatePymetricsSession, STOP_TRIALS } from '@/lib/drills/site/pymetrics-games';

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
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
  impactAsync: () => Promise.resolve(),
  notificationAsync: () => Promise.resolve(),
  performAndroidHapticsAsync: () => Promise.resolve(),
  ImpactFeedbackStyle: {},
  NotificationFeedbackType: {},
  AndroidHaptics: {},
}));
// Every run draws the same seeded battery, so the test knows each puzzle's solution.
jest.mock('@/lib/drills/site/pymetrics-games', () => {
  const actual = jest.requireActual('@/lib/drills/site/pymetrics-games');
  const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { ...actual, generatePymetricsSession: () => actual.generatePymetricsSession(seeded(7)) };
});

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

function Frame({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={METRICS}>{children}</SafeAreaProvider>;
}

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

/** Taps on the shared tap pad, `fingers` at once. */
async function tapPad(label: RegExp, fingers = 1) {
  await fireEvent(screen.getByLabelText(label), 'touchStart', {
    nativeEvent: { changedTouches: Array.from({ length: fingers }, () => ({})) },
  });
}

async function beginGame(name: string, position: number) {
  expect(screen.getByText(`GAME ${position}/9`)).toBeTruthy();
  expect(screen.getByText(name)).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));
}

it('plays all nine games and keeps the best on the phone', async () => {
  const session = generatePymetricsSession();
  await render(
    <Frame>
      <PymetricsStyleGamesDrill />
    </Frame>,
  );
  expect(screen.getByText('No score yet')).toBeTruthy();
  expect(screen.getByText('Money Exchange')).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));

  // Towers: the first puzzle times out, the rest are solved in the fewest moves.
  await beginGame('Towers', 1);
  expect(screen.getByText('120s')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText(/^Peg 1, holds 5/));
  await advance(120_000);
  expect(screen.getByText(`Out of time. Fewest possible was ${session.towers[0].optimal}.`)).toBeTruthy();
  await advance(900);
  for (const puzzle of session.towers.slice(1)) {
    for (const move of puzzle.solution) {
      await fireEvent.press(screen.getByLabelText(new RegExp(`^Peg ${move.from + 1}, holds`)));
      expect(screen.getByText(`Holding the top disc of peg ${move.from + 1}.`)).toBeTruthy();
      await fireEvent.press(screen.getByLabelText(new RegExp(`^Peg ${move.to + 1}, holds`)));
    }
    expect(
      screen.getByText(`Solved in ${puzzle.optimal}. Fewest possible: ${puzzle.optimal}. 3 points.`),
    ).toBeTruthy();
    await advance(900);
  }

  // Cards: eighty draws from deck 1.
  await beginGame('Cards', 2);
  for (let draw = 0; draw < 80; draw++) await fireEvent.press(screen.getByLabelText(/^Deck 1, drawn/));
  expect(screen.getByText('80 drawn')).toBeTruthy();
  await advance(900);

  // Keypresses: two thumbs at once count twice, rests count nothing.
  await beginGame('Keypresses', 3);
  await tapPad(/^Tap\./, 2);
  await tapPad(/^Tap\./);
  expect(screen.getByText('3')).toBeTruthy();
  await advance(10_000);
  expect(screen.getByText('rest')).toBeTruthy();
  await tapPad(/^Resting/);
  await advance(5_000);
  await tapPad(/^Tap\./, 2);
  await advance(10_000);

  // Easy or Hard: easy completed every round but the last, where hard runs out of time.
  await beginGame('Easy or Hard', 4);
  for (let round = 0; round < 7; round++) {
    await fireEvent.press(screen.getByText('Easy: 1.00'));
    for (let tap = 0; tap < 5; tap++) await tapPad(/^Tap\./);
    expect(
      screen.getByText(session.easyHard[round].pays ? 'Completed, and it paid: +1.00.' : 'Completed, but this one did not pay out.'),
    ).toBeTruthy();
    await advance(1400);
  }
  await fireEvent.press(screen.getByText(/^Hard: /));
  await advance(12_000);
  expect(screen.getByText('Not enough taps in time. Nothing this round.')).toBeTruthy();
  await advance(1400);

  // Lengths: every answer right.
  await beginGame('Lengths', 5);
  for (const trial of session.lengths) {
    await fireEvent.press(screen.getByLabelText(trial.kind === 'short' ? 'Short' : 'Long'));
    expect(screen.getByText(/^Right/)).toBeTruthy();
    await advance(650);
  }

  // Magnitudes: the first trial times out, the rest are answered right.
  await beginGame('Magnitudes', 6);
  await advance(1500);
  expect(screen.getByText(/too slow$/)).toBeTruthy();
  await advance(250);
  for (const trial of session.magnitudes.slice(1)) {
    const panel = screen.getAllByRole('button')[trial.answer === 'left' ? 0 : 1];
    await fireEvent.press(panel);
    await advance(250);
  }

  // Stop: tap once on every circle, red or green.
  await beginGame('Stop', 7);
  for (let trial = 0; trial < STOP_TRIALS; trial++) {
    await advance(session.stop[trial].gapMs);
    await tapPad(/^(Red|Green)$/);
    await advance(700);
  }

  // Money Exchange: send half to each partner, return half to each.
  await beginGame('Money Exchange', 8);
  for (let exchange = 0; exchange < 3; exchange++) {
    await fireEvent.press(screen.getByText('Send 5'));
    await fireEvent.press(screen.getByText(exchange < 2 ? 'Next partner' : 'Round 2'));
  }
  for (let exchange = 0; exchange < 3; exchange++) {
    await fireEvent.press(screen.getByText('All'));
    await fireEvent.press(screen.getByText(/^Send back /));
    expect(screen.getByText(/^You returned/)).toBeTruthy();
    await fireEvent.press(screen.getByText(exchange < 2 ? 'Next partner' : 'Finish'));
  }

  // Faces: the face's own word every time but the last, which runs out of time.
  await beginGame('Faces', 9);
  for (const trial of session.faces.slice(0, -1)) {
    const word = trial.photo.emotion[0].toUpperCase() + trial.photo.emotion.slice(1);
    await fireEvent.press(screen.getByText(word));
    await advance(350);
  }
  await advance(session.faces[session.faces.length - 1].ms);
  await advance(350);

  expect(screen.getByText('SCORE')).toBeTruthy();
  expect(screen.getByText('New personal best')).toBeTruthy();
  expect(screen.getByText(/^5 of 6 in the fewest moves, 5 solved\./)).toBeTruthy();
  expect(screen.getByText(/^3 then 2 taps/)).toBeTruthy();
  expect(screen.getByText(/^40 of 40\./)).toBeTruthy();
  expect(screen.getByText('Dots 14 of 15, fractions 15 of 15, 1 timed out.')).toBeTruthy();
  expect(screen.getByText(/^18 of 18 reds hit, 42 taps on green/)).toBeTruthy();
  expect(screen.getByText(/^13 of 14\./)).toBeTruthy();
  expect(screen.getByText(/Returned 100% of what you were sent\.$/)).toBeTruthy();

  await fireEvent.press(screen.getByText('Play again'));
  expect(screen.getByText('GAME 1/9')).toBeTruthy();
});
