/** Plays the native Arctic Shores-Style Tasks battery and each of its tasks on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ArcticShoresStyleTasksDrill } from '@/components/drills/arctic-shores-style-tasks';
import { ArrowsTask } from '@/components/drills/arctic/arctic-arrows';
import { BalanceTask } from '@/components/drills/arctic/arctic-balance';
import { BalloonTask } from '@/components/drills/arctic/arctic-balloon';
import { DoorTask } from '@/components/drills/arctic/arctic-door';
import { GeneratorTask } from '@/components/drills/arctic/arctic-generator';
import type { ArcticTaskProps } from '@/components/drills/arctic/arctic-kit';
import { OrderTask } from '@/components/drills/arctic/arctic-order';
import { PatternsTask } from '@/components/drills/arctic/arctic-patterns';
import { PredictionTask } from '@/components/drills/arctic/arctic-prediction';
import { SequenceTask } from '@/components/drills/arctic/arctic-sequence';
import { TeamSalesTask } from '@/components/drills/arctic/arctic-team-sales';
import { TicketsTask } from '@/components/drills/arctic/arctic-tickets';
import { TokenSearchTask } from '@/components/drills/arctic/arctic-token-search';
import { ARCTIC_TASKS } from '@/lib/drills/arctic-shores-style-tasks';
import {
  ARCTIC_CEILINGS,
  SEQUENCE_COLS,
  SEQUENCE_START,
  TOKEN_GRID,
  generateArcticSession,
  type ArcticSession,
} from '@/lib/drills/site/arctic-tasks';
import type { ComponentType, ReactNode } from 'react';

/** The play screens pad their scroll views by the home indicator's inset. */
const SAFE_METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 34 } };
const Safe = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={SAFE_METRICS}>{children}</SafeAreaProvider>
);

// Each test runs a whole task on fake timers, which can pass 5 seconds when every suite runs at once.
jest.setTimeout(30_000);

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) },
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

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const advance = async (ms: number) => {
  for (let left = ms; left > 0; left -= 1000) {
    await act(async () => {
      jest.advanceTimersByTime(Math.min(1000, left));
    });
  }
};

const tap = async (label: string) => {
  await fireEvent(screen.getByLabelText(label), 'pressIn');
};

async function playUntilDone(Task: ComponentType<ArcticTaskProps>, session: ArcticSession, ms: number) {
  const onDone = jest.fn();
  const { unmount } = await render(<Task session={session} onDone={onDone} />);
  await advance(ms);
  await unmount();
  return onDone;
}

it('ends every clocked task on its own, once, inside its ceiling', async () => {
  const session = generateArcticSession(seeded(3));
  const cases: [string, ComponentType<ArcticTaskProps>, number][] = [
    ['balloon', BalloonTask, 121_000],
    ['arrows', ArrowsTask, 105_000],
    ['tickets', TicketsTask, 110_000],
    ['door', DoorTask, 320_000],
    ['token_search', TokenSearchTask, 300_000],
    ['generator', GeneratorTask, 180_000],
    ['order', OrderTask, 640_000],
    ['balance', BalanceTask, 520_000],
    ['patterns', PatternsTask, 360_000],
  ];
  for (const [key, Task, ms] of cases) {
    const onDone = await playUntilDone(Task, session, ms);
    expect([key, onDone.mock.calls.length]).toEqual([key, 1]);
    const [points, readout] = onDone.mock.calls[0];
    expect(points).toBeGreaterThanOrEqual(0);
    expect(points).toBeLessThanOrEqual(ARCTIC_CEILINGS[key as keyof typeof ARCTIC_CEILINGS]);
    expect(typeof readout).toBe('string');
  }
});

it('scores answered arrows: all right pays the full ceiling', async () => {
  const session = generateArcticSession(seeded(4));
  const onDone = jest.fn();
  await render(<ArrowsTask session={session} onDone={onDone} />);
  for (const trial of session.arrows) {
    await tap(trial.answer === 'left' ? 'Left' : 'Right');
    await tap(trial.answer === 'left' ? 'Right' : 'Left'); // A second answer is ignored.
    await advance(900);
  }
  await advance(1000);
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone.mock.calls[0][0]).toBe(ARCTIC_CEILINGS.arrows);
});

it('plays the sequence back and ends after three misses', async () => {
  const session = generateArcticSession(seeded(5));
  const onDone = jest.fn();
  await render(<SequenceTask session={session} onDone={onDone} />);
  const label = (cell: number) => `Row ${Math.floor(cell / SEQUENCE_COLS) + 1} column ${(cell % SEQUENCE_COLS) + 1}`;
  // Replay the first sequence right.
  await advance(5000);
  for (const cell of session.sequences[0].slice(0, SEQUENCE_START)) await tap(label(cell));
  expect(screen.getByText(`Length ${SEQUENCE_START} replayed.`)).toBeTruthy();
  // Then miss three times, each on the first cell.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    await advance(6000);
    const wrong = (session.sequences[attempt][0] + 1) % 12;
    await tap(label(wrong));
  }
  await advance(1000);
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone.mock.calls[0][0]).toBe(SEQUENCE_START);
  expect(onDone.mock.calls[0][1]).toBe(`Longest replayed ${SEQUENCE_START}. 3 misses at length 5, 5, 5.`);
});

it('finds every token with no errors for a clean round', async () => {
  const session = generateArcticSession(seeded(6));
  const onDone = jest.fn();
  await render(<TokenSearchTask session={session} onDone={onDone} />);
  for (const round of session.tokens) {
    for (const box of round.order) {
      const cell = round.cells[box];
      await tap(`Box at row ${Math.floor(cell / TOKEN_GRID) + 1} column ${(cell % TOKEN_GRID) + 1}`);
      await advance(400);
    }
    await advance(400);
  }
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone.mock.calls[0][0]).toBe(ARCTIC_CEILINGS.token_search);
});

it('plays team sales and prediction to the end', async () => {
  const session = generateArcticSession(seeded(7));
  const sales = jest.fn();
  const { unmount } = await render(<TeamSalesTask session={session} onDone={sales} />);
  for (let round = 0; round < 15; round += 1) await fireEvent.press(screen.getByLabelText('Price high'));
  await advance(1000);
  expect(sales).toHaveBeenCalledTimes(1);
  expect(sales.mock.calls[0][1]).toMatch(/^Priced high 15 of 15 rounds/);
  await unmount();

  const prediction = jest.fn();
  await render(<PredictionTask session={session} onDone={prediction} />);
  for (let trial = 0; trial < 50; trial += 1) {
    await fireEvent.press(screen.getByLabelText('Door 1'));
    await advance(600);
  }
  expect(prediction).toHaveBeenCalledTimes(1);
  expect(prediction.mock.calls[0][1]).toMatch(/^\d+ hits of 50\./);
});

it('runs the battery from the setup card through every brief to a result', async () => {
  await render(<ArcticShoresStyleTasksDrill />, { wrapper: Safe });
  expect(screen.getByText('Twelve tasks, about 25 minutes')).toBeTruthy();
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('TASK 1 OF 12')).toBeTruthy();
  // Play the first task to its clock, then skip the rest.
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('1 / 12')).toBeTruthy();
  await advance(121_000);
  for (let task = 2; task <= ARCTIC_TASKS.length; task += 1) {
    expect(screen.getByText(`TASK ${task} OF 12`)).toBeTruthy();
    await fireEvent.press(screen.getByText('Skip this task'));
  }
  expect(screen.getByText('RESULT')).toBeTruthy();
  expect(screen.getAllByText('Skipped.')).toHaveLength(ARCTIC_TASKS.length - 1);
  expect(screen.getByText('Play again')).toBeTruthy();
  await fireEvent.press(screen.getByText('Play again'));
  expect(screen.getByText('Twelve tasks, about 25 minutes')).toBeTruthy();
});

it('marks a built order figure and a balanced pan right', async () => {
  const session = generateArcticSession(seeded(8));
  const order = jest.fn();
  const sizes = { small: 'Small', medium: 'Medium', large: 'Large' } as const;
  const first = await render(<OrderTask session={session} onDone={order} />);
  for (const round of session.order) {
    const { shape, colour, size, rotation } = round.answer;
    await fireEvent.press(screen.getByLabelText(shape));
    await fireEvent.press(screen.getByLabelText(colour));
    await fireEvent.press(screen.getByLabelText(sizes[size]));
    await fireEvent.press(screen.getByLabelText(`${rotation} degrees`));
    await fireEvent.press(screen.getByText('Submit figure'));
    expect(screen.getByText('Right.')).toBeTruthy();
    await advance(1300);
  }
  expect(order).toHaveBeenCalledTimes(1);
  expect(order.mock.calls[0]).toEqual([ARCTIC_CEILINGS.order, '12 of 12 right, 0 out of time.']);
  await first.unmount();

  const balance = jest.fn();
  await render(<BalanceTask session={session} onDone={balance} />);
  const shapes = ['circle', 'square', 'triangle'] as const;
  for (const round of session.balance) {
    for (let i = 0; i < 3; i += 1) {
      const n = round.answer[i];
      await fireEvent.press(screen.getByLabelText(`${n} ${shapes[i]}${n === 1 ? '' : 's'}`));
    }
    await fireEvent.press(screen.getByText('Balance it'));
    expect(screen.getByText('Balanced.')).toBeTruthy();
    await advance(1300);
  }
  expect(balance).toHaveBeenCalledTimes(1);
  expect(balance.mock.calls[0][0]).toBe(ARCTIC_CEILINGS.balance);
});

it('picks the odd tile in patterns', async () => {
  const session = generateArcticSession(seeded(9));
  const onDone = jest.fn();
  await render(<PatternsTask session={session} onDone={onDone} />);
  await fireEvent(screen.getByTestId('arctic-patterns-grid'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 360 } },
  });
  for (const item of session.patterns) {
    const at = item.tiles.findIndex((tile) => tile.id === item.answerId);
    await fireEvent.press(screen.getByLabelText(new RegExp(`^Tile ${at + 1}: `)));
    expect(screen.getByText('Right.')).toBeTruthy();
    await advance(1200);
  }
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(onDone.mock.calls[0][0]).toBe(ARCTIC_CEILINGS.patterns);
});

it('banks a balloon, reaches a generator target and stops the door', async () => {
  const session = generateArcticSession(seeded(10));
  const balloon = jest.fn();
  const first = await render(<BalloonTask session={session} onDone={balloon} />);
  await tap('Bank 0p');
  expect(screen.getByText('Pump at least once before banking.')).toBeTruthy();
  const burstAt = session.balloon.balloons[0].burstAt;
  if (burstAt > 1) {
    await tap('Pump');
    await tap('Bank 5p');
    expect(screen.getByText('Banked 5p.')).toBeTruthy();
  } else {
    await tap('Pump');
    expect(screen.getByText(/^Burst on pump 1\./)).toBeTruthy();
  }
  await advance(121_000);
  expect(balloon).toHaveBeenCalledTimes(1);
  await first.unmount();

  const door = jest.fn();
  const second = await render(<DoorTask session={session} onDone={door} />);
  await tap('Stop');
  expect(screen.getByText(/^(Exact: 3 points\.|One off: 1 point\.|Stopped on \d+, target \d+\. Nothing\.)$/)).toBeTruthy();
  await tap('Stop'); // A second tap in the same round does nothing.
  await advance(320_000);
  expect(door).toHaveBeenCalledTimes(1);
  await second.unmount();

  const generator = jest.fn();
  await render(<GeneratorTask session={session} onDone={generator} />);
  await tap('Button A');
  expect(screen.getByText(/^A: [+-]?\d+$/)).toBeTruthy();
  await advance(180_000);
  expect(generator).toHaveBeenCalledTimes(1);
  expect(generator.mock.calls[0][1]).toMatch(/^Reached 300 on \d of 4/);
});
