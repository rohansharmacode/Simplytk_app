import { useNavigation, usePreventRemove } from 'expo-router';
import { useLayoutEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

/** The prompt shown when back would throw away a run in progress. */
export const LEAVE_TITLE = 'Leave the test?';
export const LEAVE_MESSAGE = 'This run will not count.';

/**
 * While `active` (a timed or scored run is in progress), the header back button, the Android
 * back key and any other removal of the screen ask first, and the iOS edge swipe is off so a
 * stray swipe can't end the run. "Leave" runs `onLeave` (to stop the run's timers) and then
 * the back action that was held. `copy` replaces the prompt's words where a run is not a test.
 *
 * `repeat()` lifts the prevention itself before it dispatches the held action, so Leave goes
 * through at once without waiting for a render; `leaving` keeps the hook's input in step.
 */
export function useLeaveGuard(
  active: boolean,
  onLeave?: () => void,
  copy: { title: string; message: string } = { title: LEAVE_TITLE, message: LEAVE_MESSAGE },
) {
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState(false);
  const leave = useRef(onLeave);
  useLayoutEffect(() => {
    leave.current = onLeave;
  });

  usePreventRemove(active && !leaving, ({ repeat }) => {
    Alert.alert(copy.title, copy.message, [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          leave.current?.();
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  useLayoutEffect(() => {
    navigation.setOptions({ gestureEnabled: !active });
  }, [navigation, active]);
}
