import Storage from 'expo-sqlite/kv-store';

import { hasSavedLayout } from '@/lib/home-widgets/store';

import { makeRecord, onboardingKeyFor, parseRecord, serialiseRecord, type Answers, type OnboardingRecord } from './answers';

/**
 * The setup questions' answers on this phone, one copy per account, in the same store as the
 * Home layout. Nothing goes to the server: the website keeps its own answers.
 */

/** Accounts the questions were offered to in this run, so closing them never brings them straight back. */
const offered = new Set<string>();

export function readOnboarding(userId: string | null): OnboardingRecord | null {
  if (!userId) return null;
  try {
    return parseRecord(Storage.getItemSync(onboardingKeyFor(userId)));
  } catch {
    return null;
  }
}

/**
 * Whether to open the questions now: a signed-in account that has never answered or skipped
 * them on this phone and has not made Home its own already, once per run.
 */
export function shouldOfferOnboarding(userId: string | null): boolean {
  if (!userId || offered.has(userId)) return false;
  return readOnboarding(userId) === null && !hasSavedLayout(userId);
}

export function markOnboardingOffered(userId: string | null) {
  if (userId) offered.add(userId);
}

function write(userId: string, record: OnboardingRecord) {
  try {
    Storage.setItemSync(onboardingKeyFor(userId), serialiseRecord(record));
  } catch {
    // No storage: the questions may show again next launch, which is harmless.
  }
}

/** Finish: the answers are kept and the questions are done. */
export function finishOnboarding(userId: string | null, answers: Answers, now = new Date()) {
  if (userId) write(userId, makeRecord('done', answers, now));
}

/**
 * Skip: Home keeps what it has. A first skip is remembered so the questions don't come back;
 * skipping a redo leaves the earlier answers as they were.
 */
export function skipOnboarding(userId: string | null, answers: Answers, now = new Date()) {
  if (!userId || readOnboarding(userId)) return;
  write(userId, makeRecord('skipped', answers, now));
}

/** For tests. */
export function resetOnboardingForTests() {
  offered.clear();
}
