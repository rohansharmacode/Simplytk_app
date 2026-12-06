import { PRACTICE_BANK, PRACTICE_TOPIC_LABELS, withShuffledOptions, type PracticeQuestion, type PracticeTopic } from './bank';

/**
 * simplytk.com/practice: finance interview questions by topic, a diagnostic across every
 * topic, and a quiz on the weakest ones. The same bank, quiz lengths and readiness labels as
 * the site's src/routes/practice.tsx.
 */

export const TOPICS = Object.keys(PRACTICE_TOPIC_LABELS) as PracticeTopic[];
export const QUIZ_LENGTH = 8;

export type TopicReadiness = { topic: PracticeTopic; attempts: number; correct: number };
export type PracticeAnswer = { question: PracticeQuestion; correct: boolean };
export type QuizMode = PracticeTopic | 'diagnostic' | 'adaptive';

export const TOPIC_COUNTS = Object.fromEntries(
  TOPICS.map((topic) => [topic, PRACTICE_BANK.filter((q) => q.topic === topic).length]),
) as Record<PracticeTopic, number>;

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** `count` random questions from a topic, each with its options reordered. */
export function drawFromTopic(topic: PracticeTopic, count: number, random: () => number = Math.random): PracticeQuestion[] {
  return shuffle(
    PRACTICE_BANK.filter((q) => q.topic === topic),
    random,
  )
    .slice(0, count)
    .map((question) => withShuffledOptions(question, random));
}

/** Topics ranked weakest first: unattempted topics, then lowest accuracy. */
export function rankWeakTopics(stats: readonly TopicReadiness[]): PracticeTopic[] {
  return [...TOPICS].sort((a, b) => {
    const entryA = stats.find((row) => row.topic === a);
    const entryB = stats.find((row) => row.topic === b);
    const scoreA = entryA && entryA.attempts > 0 ? entryA.correct / entryA.attempts : -1;
    const scoreB = entryB && entryB.attempts > 0 ? entryB.correct / entryB.attempts : -1;
    return scoreA - scoreB;
  });
}

/** The questions for a mode: two from every topic, eight from one, or 3 + 3 + 2 from the weakest. */
export function buildQuiz(mode: QuizMode, stats: readonly TopicReadiness[] = [], random: () => number = Math.random): PracticeQuestion[] {
  if (mode === 'diagnostic') return TOPICS.flatMap((topic) => drawFromTopic(topic, 2, random));
  if (mode === 'adaptive') {
    const perTopic = [3, 3, 2];
    return rankWeakTopics(stats)
      .slice(0, 3)
      .flatMap((topic, i) => drawFromTopic(topic, perTopic[i], random));
  }
  return drawFromTopic(mode, QUIZ_LENGTH, random);
}

export type ReadinessTone = 'good' | 'developing' | 'weak' | 'none';

export function readinessLabel(attempts: number, correct: number): { label: string; tone: ReadinessTone } {
  if (attempts < 3) return { label: 'Not enough data', tone: 'none' };
  const pct = correct / attempts;
  if (pct >= 0.75) return { label: 'Good', tone: 'good' };
  if (pct >= 0.45) return { label: 'Developing', tone: 'developing' };
  return { label: 'Needs work', tone: 'weak' };
}

/** The results card: score, percent, a verdict and the topics under half right. */
export function quizResult(answers: readonly PracticeAnswer[]) {
  const correct = answers.filter((answer) => answer.correct).length;
  const pct = answers.length ? Math.round((correct / answers.length) * 100) : 0;
  const verdict = pct >= 75 ? 'Strong.' : pct >= 50 ? 'Solid base, with gaps.' : 'Plenty of room to improve.';
  const weakTopics = TOPICS.filter((topic) => {
    const topicAnswers = answers.filter((answer) => answer.question.topic === topic);
    return topicAnswers.length > 0 && topicAnswers.filter((answer) => answer.correct).length / topicAnswers.length < 0.5;
  });
  return { correct, total: answers.length, pct, verdict, weakTopics };
}

/** Add a finished quiz to the per-topic counts. */
export function addAnswers(stats: readonly TopicReadiness[], answers: readonly PracticeAnswer[]): TopicReadiness[] {
  return TOPICS.map((topic) => {
    const before = stats.find((row) => row.topic === topic) ?? { topic, attempts: 0, correct: 0 };
    const mine = answers.filter((answer) => answer.question.topic === topic);
    return {
      topic,
      attempts: before.attempts + mine.length,
      correct: before.correct + mine.filter((answer) => answer.correct).length,
    };
  }).filter((row) => row.attempts > 0);
}
