import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

export type CountdownOptions = {
  /** The full length of the clock, in milliseconds. */
  ms: number;
  /** The clock runs only while this is true. Default true. */
  active?: boolean;
  /** A new key starts the clock again from `ms` (a new question, round or run). */
  resetKey?: string | number;
  /**
   * Counts towards this wall-clock time (a `Date.now()` value) instead of `ms` from when it
   * starts; null stops it. The reading never shows more than `ms`.
   */
  endsAt?: number | null;
  /** How often the clock is read, in milliseconds. Default 250. */
  tickMs?: number;
  /**
   * Rounds the reading up to this many milliseconds: 1000 for whole seconds, so the screen
   * re-renders only when the number it shows changes. Default 1 (no rounding).
   */
  stepMs?: number;
  /**
   * When the clock becomes active again under the same key, it carries on from where it
   * stopped instead of starting from `ms`, and does not run past zero again.
   */
  resume?: boolean;
};

type Reading = { key: string | number | null; left: number };

/**
 * The app's one countdown. Returns the milliseconds left, read from the wall clock so a busy
 * frame or a stalled phone never slows it, and calls `onEnd` once at zero (with the screen's
 * latest state). Until its first
 * tick (and whenever the key has just changed) it reads the full `ms`; while inactive it
 * keeps its last reading.
 */
export function useCountdown(
  { ms, active = true, resetKey = 0, endsAt, tickMs = 250, stepMs = 1, resume = false }: CountdownOptions,
  onEnd?: () => void,
): number {
  const key = endsAt === undefined ? resetKey : endsAt;
  const running = active && endsAt !== null;
  const [reading, setReading] = useState<Reading>({ key, left: ms });
  const last = useRef<Reading>({ key, left: ms });
  const end = useEffectEvent(() => onEnd?.());

  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now();
    let from = ms;
    if (endsAt != null) from = Math.min(ms, endsAt - startedAt);
    else if (resume && last.current.key === key) from = last.current.left;
    if (resume && from <= 0) return;

    const show = (left: number) => {
      const shown = stepMs > 1 ? Math.ceil(left / stepMs) * stepMs : left;
      last.current = { key, left };
      setReading((current) => (current.key === key && current.left === shown ? current : { key, left: shown }));
    };
    const tick = setInterval(() => show(Math.max(0, from - (Date.now() - startedAt))), tickMs);
    const timer = setTimeout(() => {
      clearInterval(tick);
      show(0);
      end();
    }, Math.max(0, from));
    return () => {
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [running, key, ms, endsAt, tickMs, stepMs, resume]);

  return reading.key === key ? reading.left : ms;
}

/**
 * A per-question clock driven from event handlers: `start(seconds)` runs it, `stop()` freezes
 * it, `resume(fallback)` runs on from where it stopped (or for `fallback` seconds if it had run
 * out), and `onExpire` fires once at zero. `left` is whole seconds, as the website's timers
 * show them; `startedAt()` is when the last `start` ran, by the wall clock.
 */
export function useQuestionClock(onExpire?: () => void) {
  const [run, setRun] = useState<{ id: number; ms: number; running: boolean }>({ id: 0, ms: 0, running: false });
  const startedAt = useRef(0);
  // A plain function: useCountdown keeps its latest `onEnd` itself.
  const expire = () => {
    setRun((current) => ({ ...current, running: false }));
    onExpire?.();
  };
  const leftMs = useCountdown({ ms: run.ms, active: run.running, resetKey: run.id, stepMs: 1000 }, expire);
  const left = Math.ceil(leftMs / 1000);
  const leftRef = useRef(left);
  useEffect(() => {
    leftRef.current = left;
  }, [left]);

  const start = useCallback((seconds: number) => {
    startedAt.current = Date.now();
    leftRef.current = seconds;
    setRun((current) => ({ id: current.id + 1, ms: seconds * 1000, running: true }));
  }, []);

  const stop = useCallback(() => setRun((current) => (current.running ? { ...current, running: false } : current)), []);

  const resume = useCallback((fallback: number) => {
    const seconds = leftRef.current > 0 ? leftRef.current : fallback;
    leftRef.current = seconds;
    setRun((current) => ({ id: current.id + 1, ms: seconds * 1000, running: true }));
  }, []);

  const getStartedAt = useCallback(() => startedAt.current, []);

  return { left, running: run.running, start, stop, resume, startedAt: getStartedAt };
}
