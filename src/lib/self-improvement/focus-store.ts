import {
  clampGoal,
  clampLength,
  cleanLabel,
  DEFAULT_GOAL_MINUTES,
  DEFAULT_LABEL,
  DEFAULT_LENGTH_MINUTES,
  MAX_STORED_SESSIONS,
  parseSessions,
  parseStoredTimer,
  sessionFromTimer,
  sortSessions,
  type FocusSession,
  type RunningTimer,
} from '@/lib/self-improvement/focus-timer';

/**
 * The focus timer's state on this phone: logged sessions, the daily goal, the dial as it
 * was last set, and a timer that is still running, so leaving the screen or closing the
 * app does not lose it.
 */
export interface FocusState {
  sessions: FocusSession[];
  goal: number;
  lengthMinutes: number;
  label: string;
  timer: RunningTimer | null;
}

export const EMPTY_FOCUS: FocusState = {
  sessions: [],
  goal: DEFAULT_GOAL_MINUTES,
  lengthMinutes: DEFAULT_LENGTH_MINUTES,
  label: DEFAULT_LABEL,
  timer: null,
};

export function parseFocusState(raw: unknown): FocusState {
  if (typeof raw !== 'object' || raw === null) return EMPTY_FOCUS;
  const row = raw as Record<string, unknown>;
  return {
    sessions: parseSessions(row.sessions),
    goal: clampGoal(row.goal),
    lengthMinutes: clampLength(row.lengthMinutes),
    label: cleanLabel(row.label),
    timer: row.timer == null ? null : parseStoredTimer(JSON.stringify(row.timer)),
  };
}

export type FinishOutcome = { kind: 'logged'; session: FocusSession } | { kind: 'short' };

/**
 * Stop the running timer and log what it earned. Under a minute logs nothing, as on the
 * website. Returns the state unchanged when no timer is running.
 */
export function finishTimer(state: FocusState, now: number, day: string): { state: FocusState; outcome: FinishOutcome | null } {
  if (!state.timer) return { state, outcome: null };
  const session = sessionFromTimer(state.timer, now, day);
  if (!session) return { state: { ...state, timer: null }, outcome: { kind: 'short' } };
  const sessions = sortSessions([session, ...state.sessions.filter((row) => row.id !== session.id)]).slice(0, MAX_STORED_SESSIONS);
  return { state: { ...state, sessions, timer: null }, outcome: { kind: 'logged', session } };
}

export function deleteSession(state: FocusState, id: string): FocusState {
  return { ...state, sessions: state.sessions.filter((session) => session.id !== id) };
}

/** Labels used lately, newest first, each once whatever its case, for one-tap reuse. */
export function recentLabels(sessions: FocusSession[], limit = 6): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const session of sortSessions(sessions)) {
    const key = session.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(session.label);
    if (labels.length >= limit) break;
  }
  return labels;
}
