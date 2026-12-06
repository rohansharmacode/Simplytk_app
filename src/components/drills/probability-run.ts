import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { useExamLog } from '@/components/drills/probability-exam';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  advanceQuiz,
  bestVariant,
  currentItem,
  expireQuiz,
  isRunOver,
  pickQuizAnswer,
  questionsExpired,
  secondsLeft,
  skipQuiz,
  startQuizRun,
  type QuizRun,
} from '@/lib/drills/probability';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

export type QuizPhase = 'ready' | 'playing' | 'done';

export type QuizResult = { score: number; best: number | null; newBest: boolean; exam: boolean };

type Options<T> = {
  slug: string;
  /** One clock for the whole run, or one per question that skips the question when it runs out. */
  clock: { kind: 'run' | 'question'; seconds: number };
  /** A whole run's items. Called off the Start press, so a slow generator doesn't stall it. */
  generate: () => T[];
  answerOf: (item: T) => string;
  /** How long a pick's colours show before the next item, or null to move on at once with no feedback. */
  revealMs: number | null;
  score: (run: QuizRun<T>) => number;
};

/**
 * Runs a question-by-question drill as the site's components do: the clock is read off the
 * wall clock (so time spent with the app in the background still counts, and a question
 * clock that ran out while away skips every question it covered), a pick or a skip moves
 * on, and the run ends when the clock or the items run out. The best is kept on the phone,
 * apart for exam runs.
 */
export function useQuizRun<T>({ slug, clock, generate, answerOf, revealMs, score }: Options<T>) {
  const [phase, setPhase] = useState<QuizPhase>('ready');
  useLeaveGuard(phase === 'playing');
  const [run, setRun] = useState<QuizRun<T>>(() => startQuizRun<T>([]));
  // The latest run, for handlers: two taps before a re-render must not both count.
  const runRef = useRef(run);
  const [runId, setRunId] = useState(0);
  const [left, setLeft] = useState(clock.seconds);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [examOn, setExamOn] = useState(false);
  const [examRun, setExamRun] = useState(false);
  const exam = useExamLog();
  const prepared = useRef<T[] | null>(null);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runDeadline = useRef(0);
  const chainedDeadline = useRef<number | null>(null);
  // The deadline the clock on screen runs to, so a tap that lands after it, before the
  // clock's next tick has ended the run or skipped the question, is not counted.
  const clockDeadline = useRef(0);
  const perQuestion = clock.kind === 'question';
  const clockMs = clock.seconds * 1000;

  const update = useCallback((change: (current: QuizRun<T>) => QuizRun<T>) => {
    const next = change(runRef.current);
    runRef.current = next;
    setRun(next);
  }, []);

  const clearReveal = useCallback(() => {
    if (revealTimer.current !== null) clearTimeout(revealTimer.current);
    revealTimer.current = null;
  }, []);

  useEffect(() => clearReveal, [clearReveal]);

  // The next run's items are built while the setup or result screen is up.
  const prepare = useEffectEvent(() => {
    if (!prepared.current) prepared.current = generate();
  });
  useEffect(() => {
    if (phase === 'playing') return;
    const timer = setTimeout(prepare, 0);
    return () => clearTimeout(timer);
  }, [phase]);

  const start = () => {
    clearReveal();
    const items = prepared.current ?? generate();
    prepared.current = null;
    chainedDeadline.current = null;
    runDeadline.current = Date.now() + clockMs;
    clockDeadline.current = runDeadline.current;
    update(() => startQuizRun(items));
    setLeft(clock.seconds);
    setResult(null);
    setExamRun(examOn);
    if (examOn) exam.arm();
    setRunId((n) => n + 1);
    setPhase('playing');
  };

  const finish = useEffectEvent(() => {
    clearReveal();
    exam.disarm();
    const final = score(runRef.current);
    const variant = bestVariant(examRun);
    const newBest = recordScore(slug, variant, final);
    setResult({ score: final, best: getBestScore(slug, variant), newBest, exam: examRun });
    hapticFinished();
    setPhase('done');
  });

  // The run ends once every item is answered, skipped or timed out.
  useEffect(() => {
    if (phase === 'playing' && isRunOver(run)) finish();
  }, [phase, run]);

  // The clock: the run's own deadline, or a fresh one per question (chained after a
  // timeout, so a question reached while the app was away keeps what is left of its clock).
  const clockKey = perQuestion ? run.index : 0;
  useEffect(() => {
    if (phase !== 'playing') return;
    let deadline = runDeadline.current;
    if (perQuestion) {
      const now = Date.now();
      const chained = chainedDeadline.current;
      chainedDeadline.current = null;
      deadline = chained !== null && chained > now ? chained : now + clockMs;
    }
    clockDeadline.current = deadline;
    let over = false;
    const tick = () => {
      if (over) return;
      const now = Date.now();
      const seconds = secondsLeft(deadline, now);
      setLeft(seconds);
      if (seconds > 0) return;
      over = true;
      clearInterval(timer);
      if (perQuestion) {
        const count = questionsExpired(deadline, now, clockMs);
        chainedDeadline.current = deadline + count * clockMs;
        update((current) => expireQuiz(current, count));
      } else {
        finish();
      }
    };
    const timer = setInterval(tick, 250);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [phase, runId, clockKey, perQuestion, clockMs, update]);

  const outOfTime = () => Date.now() >= clockDeadline.current;

  const pick = (option: string) => {
    const current = runRef.current;
    const item = currentItem(current);
    if (phase !== 'playing' || item === undefined || current.picked !== null || outOfTime()) return;
    const picked = pickQuizAnswer(current, option, answerOf);
    if (revealMs === null) {
      // No feedback until the end, so no haptic that would give the answer away.
      if (perQuestion) setLeft(clock.seconds);
      update(() => advanceQuiz(picked));
      return;
    }
    if (option === answerOf(item)) hapticCorrect();
    else hapticWrong();
    update(() => picked);
    revealTimer.current = setTimeout(() => {
      revealTimer.current = null;
      update(advanceQuiz);
    }, revealMs);
  };

  const skip = () => {
    if (phase !== 'playing' || runRef.current.picked !== null || outOfTime()) return;
    if (perQuestion) setLeft(clock.seconds);
    update(skipQuiz);
  };

  return {
    phase,
    run,
    left,
    /** Share of the clock left, for the track under the status bar. */
    fraction: left / clock.seconds,
    result,
    examOn,
    setExamOn,
    examRun,
    departures: exam.departures,
    start,
    pick,
    skip,
  };
}
