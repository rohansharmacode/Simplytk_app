import Storage from 'expo-sqlite/kv-store';

import { addAnswers, TOPICS, type PracticeAnswer, type TopicReadiness } from './quiz';

/**
 * Practice results by topic, kept on the device. The website keeps them on the account
 * (`practice_attempts`, service-role only) through a server function the app has no route
 * to yet, so the app counts its own until /api/app serves them.
 */
const KEY = 'practice:stats';

export function getPracticeStats(): TopicReadiness[] {
  try {
    const raw = Storage.getItemSync(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row): row is TopicReadiness =>
        !!row &&
        TOPICS.includes(row.topic) &&
        Number.isFinite(row.attempts) &&
        Number.isFinite(row.correct),
    );
  } catch {
    return [];
  }
}

export function recordPracticeAnswers(answers: readonly PracticeAnswer[]): TopicReadiness[] {
  const next = addAnswers(getPracticeStats(), answers);
  try {
    Storage.setItemSync(KEY, JSON.stringify(next));
  } catch {
    // Results that can't be saved still show for this quiz.
  }
  return next;
}
