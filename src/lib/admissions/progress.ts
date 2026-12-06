import Storage from 'expo-sqlite/kv-store';
import { useCallback, useSyncExternalStore } from 'react';

import {
  ADMISSIONS_PROGRESS_KEY,
  parseAdmissionsProgress,
  recordAdmissionsAnswer,
  type AdmissionsProgress,
} from '@/lib/admissions/practice';

/**
 * The student's ESAT and TMUA practice record, kept on this phone and nowhere else, as the
 * website keeps it in the browser. Every screen reads one copy, so an answer in the timed
 * set shows on the study plan straight away.
 */
let current: AdmissionsProgress | null = null;
const listeners = new Set<() => void>();

function read(): AdmissionsProgress {
  if (current) return current;
  try {
    current = parseAdmissionsProgress(Storage.getItemSync(ADMISSIONS_PROGRESS_KEY));
  } catch {
    current = {};
  }
  return current;
}

function save(next: AdmissionsProgress) {
  current = next;
  try {
    Storage.setItemSync(ADMISSIONS_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Kept in memory until the app closes.
  }
  listeners.forEach((listener) => listener());
}

export function getAdmissionsProgress(): AdmissionsProgress {
  return read();
}

export function recordAdmissionsAnswers(answers: readonly { questionId: string; correct: boolean }[], now = Date.now()) {
  let next = read();
  for (const answer of answers) next = recordAdmissionsAnswer(next, answer.questionId, answer.correct, now);
  save(next);
}

export function resetAdmissionsProgress() {
  save({});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAdmissionsProgress() {
  const progress = useSyncExternalStore(subscribe, read, read);
  const record = useCallback(
    (answers: readonly { questionId: string; correct: boolean }[]) => recordAdmissionsAnswers(answers),
    [],
  );
  return { progress, record, reset: resetAdmissionsProgress };
}

/** For tests: forget the cached copy so the next read comes from storage. */
export function resetAdmissionsCacheForTests() {
  current = null;
}
