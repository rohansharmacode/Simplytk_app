import Storage from 'expo-sqlite/kv-store';

import {
  ADMISSIONS_PROGRESS_KEY,
  parseAdmissionsProgress,
  recordAdmissionsAnswer,
  type AdmissionsProgress,
} from './practice';

/**
 * A student's ESAT and TMUA practice record, kept on this phone and nowhere else, under the
 * website's localStorage key and JSON shape. One copy in memory, shared by every screen, so
 * an answer in a timed set shows on the bank and the plan at once.
 */
let current: AdmissionsProgress | null = null;
const listeners = new Set<() => void>();

function read(): AdmissionsProgress {
  try {
    return parseAdmissionsProgress(Storage.getItemSync(ADMISSIONS_PROGRESS_KEY));
  } catch {
    // Storage that can't be read still lets the screens work; progress lasts for the session.
    return {};
  }
}

export function getAdmissionsProgress(): AdmissionsProgress {
  if (current === null) current = read();
  return current;
}

function save(next: AdmissionsProgress) {
  current = next;
  try {
    Storage.setItemSync(ADMISSIONS_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Kept in memory for this session.
  }
  for (const listener of listeners) listener();
}

/** Records answers together, all with the same time. */
export function recordAdmissionsAnswers(
  answers: readonly { questionId: string; correct: boolean }[],
  now: number = Date.now(),
) {
  if (answers.length === 0) return;
  let next = getAdmissionsProgress();
  for (const answer of answers) next = recordAdmissionsAnswer(next, answer.questionId, answer.correct, now);
  save(next);
}

/** Clears the record for both tests. */
export function resetAdmissionsProgress() {
  save({});
}

export function subscribeAdmissionsProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** For tests: forget the in-memory copy so the next read goes to storage. */
export function forgetAdmissionsProgressCache() {
  current = null;
}
