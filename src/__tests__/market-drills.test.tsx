import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import { NATIVE_DRILLS } from '@/components/drills/registry';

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

async function play(slug: string) {
  const Drill = NATIVE_DRILLS[slug] as ComponentType;
  await render(<Drill />);
  await press('Start');
}

async function flush(ms = 0) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function press(text: string) {
  await fireEvent.press(screen.getByText(text));
  await flush();
}

async function tap(label: string) {
  await fireEvent.press(screen.getByLabelText(label));
  await flush();
}

async function type(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

const score = () => screen.getByLabelText('Score').props.children;

describe('Pot Odds', () => {
  it('submits a right percentage by itself and reviews the skipped ones', async () => {
    // Every draw at 0: "Pot is 20. They bet 7.", needing 7/34 = 20.6%.
    jest.spyOn(Math, 'random').mockReturnValue(0);
    await play('pot-odds');
    expect(screen.getByText('Pot is 20. They bet 7. What equity do you need to call?')).toBeTruthy();
    await type('Your answer as a percentage', '2');
    expect(score()).toBe(0);
    await type('Your answer as a percentage', '21');
    expect(score()).toBe(1);
    await tap('Skip this question');

    await flush(121_000);
    expect(screen.getByLabelText('Final score').props.children).toBe(1);
    expect(screen.getByText('Correct in 120 seconds')).toBeTruthy();
    expect(screen.getByText('Skipped')).toBeTruthy();
    expect(screen.getByText('7 / (20 + 7 + 7) = 7/34 = 20.6%.')).toBeTruthy();
  });
});

describe('Switch', () => {
  /** The symbol names of a row, read from its accessibility label. */
  const names = (label: RegExp) =>
    (screen.getByLabelText(label).props.accessibilityLabel as string)
      .split(': ')[1]
      .split('; ')
      .map((part) => part.split(', ')[1]);

  it('scores right minus wrong, never below zero, and walks the ladder', async () => {
    await play('switch');
    expect(screen.getByLabelText('Level').props.children).toBe('LEVEL 1/9');
    const input = names(/^Input row/);
    const operator = names(/^Output row/).map((name) => input.indexOf(name) + 1);
    await tap(operator.join(' '));
    expect(score()).toBe(1);
    await flush(550);
    expect(screen.getByLabelText('Level').props.children).toBe('LEVEL 2/9');

    // Two wrong answers: back to level one, and the score stops at zero.
    for (let i = 0; i < 2; i++) {
      const tiles = screen.getAllByRole('button').filter((b) => /^\d \d \d \d$/.test(b.props.accessibilityLabel));
      const hidden = screen.queryByLabelText('Hidden middle row');
      expect(hidden).toBeNull();
      const top = names(/^Input row/);
      const right = names(/^Output row/).map((name) => top.indexOf(name) + 1).join(' ');
      const wrong = tiles.find((t) => t.props.accessibilityLabel !== right)!;
      await fireEvent.press(wrong);
      await flush(550);
    }
    expect(score()).toBe(0);
    expect(screen.getByLabelText('Level').props.children).toBe('LEVEL 1/9');

    await flush(360_000);
    expect(screen.getByLabelText('Final score').props.children).toBe(0);
    expect(screen.getByText('1 right, 2 wrong, ended on level 1')).toBeTruthy();
  });
});

describe('Operators', () => {
  it('shows the panel and scores the deepest level solved', async () => {
    await play('operators');
    expect(screen.getByLabelText('Level').props.children).toBe('LEVEL 1/9');
    expect(screen.getByText('What comes out of the bottom?')).toBeTruthy();
    const options = screen
      .getAllByRole('button')
      .filter((b) => /^(solid|hollow) /.test(b.props.accessibilityLabel ?? ''));
    expect(options).toHaveLength(3);
    await fireEvent.press(options[0]);
    const marked = options.filter((o) => o.props.accessibilityState?.selected);
    // The right answer always shows; a wrong pick shows too.
    expect(marked.length).toBeGreaterThanOrEqual(1);
    const solved = marked.length === 1 ? 1 : 0;
    expect(score()).toBe(solved);
    await flush(650);
    expect(screen.getByLabelText('Level').props.children).toBe(`LEVEL ${solved ? 2 : 1}/9`);

    await flush(360_000);
    expect(screen.getByLabelText('Final score').props.children).toBe(solved);
    expect(screen.getByText(`Deepest level, out of 9. ${solved} correct.`)).toBeTruthy();
  });
});

describe('Balloons', () => {
  it('loses a burst balloon and banks a collected one', async () => {
    // At 0 every balloon bursts on its first pump.
    jest.spyOn(Math, 'random').mockReturnValue(0);
    await play('balloons');
    for (let i = 0; i < 39; i++) {
      await press('Pump');
      expect(screen.getByText('POP')).toBeTruthy();
      await flush(700);
    }
    expect(screen.getByLabelText('Final score').props.children).toBe('$0.00');
    expect(screen.getByText('0 collected · 39 burst · typical $17, best about $27.30')).toBeTruthy();
  });

  it('collects what the balloon holds', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.99);
    await play('balloons');
    await press('Pump');
    await press('Pump');
    expect(screen.getByLabelText('In this balloon').props.children[0]).toBe('$0.10');
    await press('Collect');
    expect(screen.getByLabelText('Banked').props.children).toBe('$0.10');
    expect(screen.getByText(/^2 \/ 39/)).toBeTruthy();
  });
});

describe('Dice and Card Markets', () => {
  it('passes when the clock runs out and finishes on the balance', async () => {
    await play('dice-markets');
    expect(screen.getByText('Total of 5 dice')).toBeTruthy();
    for (let round = 1; round <= 10; round++) {
      if (round % 2) await press('Pass');
      else await flush(15_250);
      expect(screen.getByLabelText('Round P&L').props.children).toBe('0');
      await press(round === 10 ? 'See results' : 'Next round');
    }
    expect(screen.getByLabelText('Final score').props.children).toBe('1000');
    expect(screen.getByText(/^0 P&L · \d+\/10 on the EV side$/)).toBeTruthy();
  });

  it('settles a trade at the quote', async () => {
    await play('card-markets');
    expect(screen.getByText('Total of 5 cards')).toBeTruthy();
    await fireEvent.press(screen.getAllByText('10').at(-1)!);
    const buy = screen.getByText(/^Buy /);
    await fireEvent.press(buy);
    expect(screen.getByText(/^Total \d+ · EV [\d.]+ · Buy 10$/)).toBeTruthy();
  });

  it('builds a custom setup that keeps no best', async () => {
    const Drill = NATIVE_DRILLS['dice-markets'];
    await render(<Drill />);
    await press('Custom');
    await tap('More rounds');
    expect(screen.getByLabelText('Rounds').props.children).toBe(11);
    expect(screen.getByText('Only the preset setups keep a best.')).toBeTruthy();
  });
});

describe('Make a Market', () => {
  it('checks the quote, settles each round and scores out of 1000', async () => {
    await play('make-market');
    expect(screen.getByText('Quote on the total of all 5 dice.')).toBeTruthy();
    await type('Bid (you buy)', '18');
    await type('Ask (you sell)', '17');
    await press('Quote');
    expect(screen.getByText('Your ask has to be above your bid.')).toBeTruthy();

    for (let round = 1; round <= 3; round++) {
      await type('Bid (you buy)', '16');
      await type('Ask (you sell)', '20');
      await press('Quote');
      expect(screen.getByText('Your market')).toBeTruthy();
      await press(round === 3 ? 'See results' : 'Next quote');
    }
    expect(screen.getByText('QUOTING SCORE')).toBeTruthy();
    expect(screen.getByLabelText('Final score').props.children).toMatch(/^\d+\/1000$/);
    expect(screen.getByText('Dice settled at')).toBeTruthy();
  });

  it('forfeits a round when time runs out', async () => {
    await play('make-market');
    await flush(35_250);
    expect(screen.getByText('Out of time. Round forfeited.')).toBeTruthy();
  });
});
