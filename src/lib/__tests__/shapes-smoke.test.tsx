import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FigureSeriesDrill } from '@/components/drills/figure-series';
import { InductiveReasoningDrill } from '@/components/drills/inductive-reasoning';
import { InductiveTile } from '@/components/drills/inductive-tile';
import { OperatorsDrill } from '@/components/drills/operators';
import { TILE_COLOURS, TILE_COUNTS, TILE_FILLS, TILE_MARKS, TILE_SHAPES } from '@/lib/drills/site/inductive-reasoning';

/** The play screens pad their scroll views by the home indicator's inset. */
const SAFE_METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 34 } };
const Safe = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={SAFE_METRICS}>{children}</SafeAreaProvider>
);

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => store.set(key, value),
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

jest.useFakeTimers();

test('a tile draws every shape, count, fill and mark', async () => {
  for (const shape of TILE_SHAPES)
    for (const count of TILE_COUNTS)
      for (const fill of TILE_FILLS)
        for (const mark of TILE_MARKS) {
          const { unmount } = await render(
            <InductiveTile tile={{ shape, count, fill, mark, colour: TILE_COLOURS[0] }} size={100} />,
          );
          await unmount();
        }
});

test('operators plays a puzzle and ends on the clock with a result', async () => {
  await render(<OperatorsDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('What comes out of the bottom?')).toBeTruthy();
  const options = screen.getAllByRole('button');
  await fireEvent.press(options[0]);
  await act(async () => {
    jest.advanceTimersByTime(700);
  });
  await act(async () => {
    jest.advanceTimersByTime(361_000);
  });
  expect(screen.getByText('DEEPEST LEVEL')).toBeTruthy();
  expect(screen.getByText('Play again')).toBeTruthy();
});

test('inductive reasoning skips through to a review of every item', async () => {
  await render(<InductiveReasoningDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  expect(screen.getByText('Find the odd one out.')).toBeTruthy();
  for (let i = 0; i < 20; i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    await fireEvent.press(screen.getByText('Skip'));
  }
  expect(screen.getByText('What you missed')).toBeTruthy();
  expect(screen.getByText('0 wrong, 20 skipped')).toBeTruthy();
});

test('figure series picks and skips through to a review', async () => {
  await render(<FigureSeriesDrill />, { wrapper: Safe });
  await fireEvent.press(screen.getByText('Start'));
  for (let i = 0; i < 15; i += 1) {
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    if (i % 2 === 0) await fireEvent.press(screen.getByLabelText(/^Option 1:/));
    else await fireEvent.press(screen.getByText('Skip'));
  }
  expect(screen.getByText('RESULT')).toBeTruthy();
  expect(screen.getByText(/skipped$/)).toBeTruthy();
});
