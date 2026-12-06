/** The shared timed frame: a run's points stop at the clock, even before the next tick. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { DrillShell } from '@/components/drills/drill-shell';

// Rendered outside a navigator, so there is no back action to guard (see leave-guard.test.tsx).
jest.mock('@/hooks/use-leave-guard', () => ({ useLeaveGuard: () => {} }));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return { __esModule: true, default: { getItemSync: (k: string) => store.get(k) ?? null, setItemSync: (k: string, v: string) => store.set(k, v) } };
});
jest.mock('expo-haptics', () => ({ impactAsync: () => Promise.resolve(), notificationAsync: () => Promise.resolve(), performAndroidHapticsAsync: () => Promise.resolve(), ImpactFeedbackStyle: {}, NotificationFeedbackType: {}, AndroidHaptics: {} }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('does not count a point scored after time is up', async () => {
  await render(
    <DrillShell slug="test-drill" intro="Intro" rules={[]} durations={[30]} defaultDuration={30}>
      {(run) => (
        <Pressable accessibilityRole="button" onPress={run.addPoint}>
          <Text>Score</Text>
        </Pressable>
      )}
    </DrillShell>,
  );
  await fireEvent.press(screen.getByText('Start'));
  await fireEvent.press(screen.getByText('Score'));
  // Past the end of the run, before the clock's next reading ends it on screen.
  jest.setSystemTime(Date.now() + 30_050);
  await fireEvent.press(screen.getByText('Score'));
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
  expect(screen.getByLabelText(/^Final score /)).toHaveTextContent('1');
});
