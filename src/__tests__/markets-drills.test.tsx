/** Plays the native markets drills (Make a Market, Dice and Card Markets, Fermi, Pot Odds) end to end on fake timers. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { CardMarketsDrill } from '@/components/drills/card-markets';
import { DiceMarketsDrill } from '@/components/drills/dice-markets';
import { FermiDrill } from '@/components/drills/fermi';
import { MakeMarketDrill } from '@/components/drills/make-market';
import { PotOddsDrill } from '@/components/drills/pot-odds';

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
// Signed out: runs stay on the phone and nothing reaches the network.
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }) } },
}));
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return { __esModule: true, default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) } };
});
jest.mock('expo-haptics', () => ({
  impactAsync: () => Promise.resolve(), notificationAsync: () => Promise.resolve(), performAndroidHapticsAsync: () => Promise.resolve(),
  ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {},
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('make a market plays through', async () => {
  await render(<MakeMarketDrill />);
  await fireEvent.press(screen.getByText('Easy'));
  await fireEvent.press(screen.getByText('Start'));
  await fireEvent.press(screen.getByText('Quote'));
  expect(screen.getByText('Enter both a bid and an ask.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Bid, the price you buy at'), '12');
  await fireEvent.changeText(screen.getByLabelText('Ask, the price you sell at'), '15');
  await fireEvent.press(screen.getByText('Quote'));
  expect(screen.getByText('Fair value was')).toBeTruthy();
  await fireEvent.press(screen.getByText('Next quote'));
  await act(async () => { jest.advanceTimersByTime(46000); });
  expect(screen.getByText('Out of time. Round forfeited.')).toBeTruthy();
  await fireEvent.press(screen.getByText('See results'));
  expect(screen.getByText('Quoting score')).toBeTruthy();
  expect(screen.getByText('Play again')).toBeTruthy();
});

it.each([['dice', DiceMarketsDrill], ['cards', CardMarketsDrill]] as const)('%s market plays through', async (_, Drill) => {
  await render(<Drill />);
  await fireEvent.press(screen.getByText('Custom'));
  await fireEvent.press(screen.getByLabelText('Fewer rounds'));
  for (let i = 0; i < 10; i++) await fireEvent.press(screen.getByLabelText('Fewer rounds'));
  await fireEvent.press(screen.getByText('Start'));
  for (let r = 0; r < 5; r++) {
    if (r % 2) await fireEvent.press(screen.getByText('Buy'));
    else await act(async () => { jest.advanceTimersByTime(16000); });
    await fireEvent.press(screen.getByText(r === 4 ? 'See results' : 'Next round'));
  }
  expect(screen.getByText('Final balance')).toBeTruthy();
  expect(screen.getAllByText('Custom setups keep no best.').length).toBeGreaterThan(0);
});

it('fermi plays through', async () => {
  await render(<FermiDrill />);
  await fireEvent.press(screen.getByText('5'));
  await fireEvent.press(screen.getByText('Start'));
  for (let q = 0; q < 5; q++) {
    if (q % 2) {
      await fireEvent.changeText(screen.getByLabelText('Lower bound'), '1');
      await fireEvent.changeText(screen.getByLabelText('Upper bound'), '10,000,000,000,000');
      await fireEvent.press(screen.getByText('Lock in'));
    } else {
      await act(async () => { jest.advanceTimersByTime(46000); });
      expect(screen.getByText('Missed · +0')).toBeTruthy();
    }
    await fireEvent.press(screen.getByText(q === 4 ? 'See results' : 'Next question'));
  }
  expect(screen.getByText('Final score')).toBeTruthy();
  expect(screen.getByText('New personal best')).toBeTruthy();
});

it('pot odds plays through', async () => {
  await render(<PotOddsDrill />);
  await fireEvent.press(screen.getByText('Start'));
  await fireEvent.press(screen.getByText('Skip'));
  await fireEvent.changeText(screen.getByLabelText('Your answer as a percentage'), '999');
  await act(async () => { jest.advanceTimersByTime(121000); });
  expect(screen.getByText('SKIPPED')).toBeTruthy();
  expect(screen.getByText('Play again')).toBeTruthy();
});

// A tap that lands after the deadline, before the clock's timer has fired, must not count.
describe('taps after time is up', () => {
  it('make a market forfeits a late quote', async () => {
    await render(<MakeMarketDrill />);
    await fireEvent.press(screen.getByText('Easy'));
    await fireEvent.press(screen.getByText('Start'));
    await fireEvent.changeText(screen.getByLabelText('Bid, the price you buy at'), '12');
    await fireEvent.changeText(screen.getByLabelText('Ask, the price you sell at'), '15');
    jest.setSystemTime(Date.now() + 46_000);
    await fireEvent.press(screen.getByText('Quote'));
    expect(screen.getByText('Out of time. Round forfeited.')).toBeTruthy();
  });

  it('dice markets passes a late trade', async () => {
    await render(<DiceMarketsDrill />);
    await fireEvent.press(screen.getByText('Start'));
    jest.setSystemTime(Date.now() + 16_000);
    await fireEvent.press(screen.getByText('Buy'));
    expect(screen.getByText(/· Pass$/)).toBeTruthy();
  });

  it('fermi misses a late lock in', async () => {
    await render(<FermiDrill />);
    await fireEvent.press(screen.getByText('Start'));
    await fireEvent.changeText(screen.getByLabelText('Lower bound'), '1');
    await fireEvent.changeText(screen.getByLabelText('Upper bound'), '10,000,000,000,000');
    jest.setSystemTime(Date.now() + 46_000);
    await fireEvent.press(screen.getByText('Lock in'));
    expect(screen.getByText('Missed · +0')).toBeTruthy();
  });

  it('pot odds ignores a late skip', async () => {
    await render(<PotOddsDrill />);
    await fireEvent.press(screen.getByText('Start'));
    jest.setSystemTime(Date.now() + 121_000);
    await fireEvent.press(screen.getByText('Skip'));
    await act(async () => { jest.advanceTimersByTime(121_000); });
    expect(screen.getByText('Play again')).toBeTruthy();
    expect(screen.queryByText('SKIPPED')).toBeNull();
  });
});
