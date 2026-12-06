import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { type TimerOutcome } from '@/lib/focus/display';
import { localDayKey } from '@/lib/focus/day';
import {
  clampGoal,
  freshestSessions,
  isComplete,
  isPaused,
  MAX_STORED_SESSIONS,
  mergeSessions,
  parseStoredGoal,
  parseStoredSessions,
  parseStoredTimer,
  pauseTimer,
  remainingMs,
  resumeTimer,
  sessionFromTimer,
  startTimer,
  type FocusSession,
  type RunningTimer,
  type StoredGoal,
} from '@/lib/focus/focus-timer';
import { clearStored, FOCUS_KEYS, newSessionId, readStored, writeStored } from '@/lib/focus/storage';
import { hapticCorrect, hapticFinished } from '@/lib/haptics';

/**
 * The sessions and the daily goal, kept on this phone (see src/lib/focus/storage.ts).
 * `saved` is false when the last write did not take: the screen carries on from memory and
 * says so quietly.
 */
export function useFocusData() {
  const [sessions, setSessions] = useState<FocusSession[]>(() =>
    parseStoredSessions(readStored(FOCUS_KEYS.sessions)),
  );
  const [goal, setGoalState] = useState<StoredGoal>(() => parseStoredGoal(readStored(FOCUS_KEYS.goal)));
  const [saved, setSaved] = useState(true);
  // This screen's own copy, and whether its last write took (see freshestSessions).
  const memory = useRef({ sessions, writeFailed: false });

  const current = useCallback(
    () =>
      freshestSessions({
        stored: parseStoredSessions(readStored(FOCUS_KEYS.sessions)),
        memory: memory.current.sessions,
        writeFailed: memory.current.writeFailed,
      }),
    [],
  );

  const store = useCallback((next: FocusSession[]) => {
    const kept = next.slice(0, MAX_STORED_SESSIONS);
    const written = writeStored(FOCUS_KEYS.sessions, kept);
    memory.current = { sessions: kept, writeFailed: !written };
    setSaved(written);
    setSessions(kept);
  }, []);

  const addSession = useCallback(
    (session: FocusSession) => store(mergeSessions(current(), [session])),
    [current, store],
  );

  const deleteSession = useCallback(
    (id: string) => store(current().filter((session) => session.id !== id)),
    [current, store],
  );

  const setGoal = useCallback((minutes: number) => {
    const next: StoredGoal = { minutes: clampGoal(minutes), updatedAt: Date.now() };
    setSaved(writeStored(FOCUS_KEYS.goal, next));
    setGoalState(next);
  }, []);

  return { sessions, goalMinutes: goal.minutes, saved, addSession, deleteSession, setGoal };
}

/**
 * The timer itself, as on the website.
 *
 * Only when it started and how long it has been paused are stored. The time left is worked
 * out from the clock each time the screen draws, so a phone that slept for the whole
 * session, or an app that was closed, shows the right time the moment it is looked at, and
 * a session that ran out while nobody was looking is logged with the minutes it really ran.
 */
export function useFocusTimer({ onLogged }: { onLogged: (session: FocusSession) => void }) {
  const [timer, setTimer] = useState<RunningTimer | null>(() => parseStoredTimer(readStored(FOCUS_KEYS.running)));
  const [now, setNow] = useState(() => Date.now());
  const [outcome, setOutcome] = useState<TimerOutcome | null>(null);
  // Ids already closed here, so a timer is never logged twice.
  const closed = useRef(new Set<string>());

  const store = useCallback((next: RunningTimer | null) => {
    if (next) writeStored(FOCUS_KEYS.running, next);
    else clearStored(FOCUS_KEYS.running);
    setTimer(next);
    setNow(Date.now());
  }, []);

  /** End the timer and log what it earned. */
  const close = useCallback(
    (ending: RunningTimer, kind: 'finished' | 'early') => {
      if (closed.current.has(ending.id)) return;
      closed.current.add(ending.id);
      const session = sessionFromTimer(ending, Date.now(), localDayKey(new Date(ending.startedAt)));
      store(null);
      if (session) {
        onLogged(session);
        setOutcome({ kind, session });
      } else {
        setOutcome({ kind: 'too-short' });
      }
      if (kind === 'finished') hapticFinished();
      else hapticCorrect();
    },
    [store, onLogged],
  );

  // Redraw four times a second while running, at once when the app comes back, and log the
  // session as soon as a look at the clock finds it done (including one that ran out while
  // the screen was closed). The interval only asks for a look; it is not what keeps time.
  useEffect(() => {
    if (!timer || isPaused(timer)) return;
    const tick = () => {
      const at = Date.now();
      if (isComplete(timer, at)) close(timer, 'finished');
      else setNow(at);
    };
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 250);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      subscription.remove();
    };
  }, [timer, close]);

  const start = useCallback(
    (input: { label: string; lengthMinutes: number }) => {
      setOutcome(null);
      store(startTimer({ id: newSessionId(), ...input, now: Date.now() }));
      hapticCorrect();
    },
    [store],
  );

  const pause = useCallback(() => {
    if (timer) store(pauseTimer(timer, Date.now()));
  }, [timer, store]);

  const resume = useCallback(() => {
    if (timer) store(resumeTimer(timer, Date.now()));
  }, [timer, store]);

  const finishEarly = useCallback(() => {
    if (timer) close(timer, 'early');
  }, [timer, close]);

  const discard = useCallback(() => {
    // A timer that ran out while the confirmation was open has already been logged.
    if (!timer || closed.current.has(timer.id)) return;
    closed.current.add(timer.id);
    store(null);
    setOutcome({ kind: 'discarded' });
  }, [timer, store]);

  return {
    timer,
    paused: timer ? isPaused(timer) : false,
    remainingMs: timer ? remainingMs(timer, now) : 0,
    outcome,
    start,
    pause,
    resume,
    finishEarly,
    discard,
  };
}
