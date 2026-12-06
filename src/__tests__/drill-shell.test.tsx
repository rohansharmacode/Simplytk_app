/** The shared timed frame: a run's points stop at the clock, even before the next tick. */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { DrillShell } from '@/components/drills/drill-shell';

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

describe('a run that counts on simplytk.com', () => {
  const site = jest.requireActual('@/lib/site-api') as typeof import('@/lib/site-api');
  const { setSessionForTests } = jest.requireActual('@/lib/session') as typeof import('@/lib/session');

  afterEach(() => {
    jest.restoreAllMocks();
    setSessionForTests(null);
  });

  it('plays the issued problems and posts the answers, not a score', async () => {
    setSessionForTests({ access_token: 't', expires_at: Date.now() / 1000 + 3600, user: { id: 'u1' } } as never);
    const start = jest.spyOn(site, 'startDrillSession').mockResolvedValue({ sessionId: 's1', problems: ['first', 'second'] });
    const submit = jest
      .spyOn(site, 'submitDrillAnswers')
      .mockResolvedValue({ best: 2, scored: 1, unranked: false, improved: true });
    await render(
      <DrillShell
        slug="session-drill"
        intro="Intro"
        rules={[]}
        durations={[30]}
        defaultDuration={30}
        site={{ game: 'mental_maths', session: () => ({ game: 'mental_maths', durationSeconds: 30 }) }}>
        {(run) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (run.answer(0, '4')) run.addPoint();
            }}>
            <Text>{String(run.problems?.[0] ?? 'own')}</Text>
          </Pressable>
        )}
      </DrillShell>,
    );
    await act(async () => {});
    expect(start).toHaveBeenCalledWith({ game: 'mental_maths', durationSeconds: 30 });
    await fireEvent.press(screen.getByText('Start'));
    jest.setSystemTime(Date.now() + 1500);
    await fireEvent.press(screen.getByText('first'));
    jest.setSystemTime(Date.now() + 30_000);
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    expect(submit).toHaveBeenCalledWith('mental_maths', 's1', [{ i: 0, a: '4', t: expect.any(Number) }]);
    await act(async () => {});
    expect(screen.getByText('Counted on simplytk.com: 1, your new best on the board.')).toBeTruthy();
  });

  it('keeps a signed-out run on the phone and says so', async () => {
    const submit = jest.spyOn(site, 'submitDrillScore');
    await render(
      <DrillShell slug="plain-drill" intro="Intro" rules={[]} durations={[30]} defaultDuration={30} site={{ game: 'arrows' }}>
        {(run) => (
          <Pressable accessibilityRole="button" onPress={run.addPoint}>
            <Text>Score</Text>
          </Pressable>
        )}
      </DrillShell>,
    );
    await fireEvent.press(screen.getByText('Start'));
    await fireEvent.press(screen.getByText('Score'));
    jest.setSystemTime(Date.now() + 30_050);
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    expect(submit).not.toHaveBeenCalled();
    expect(screen.getByText('Saved on this phone. Sign in to count your runs on simplytk.com.')).toBeTruthy();
  });
});
