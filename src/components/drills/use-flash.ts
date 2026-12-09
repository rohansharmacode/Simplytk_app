import { useEffect, useEffectEvent, useState } from 'react';

import { flashTimeline } from '@/lib/drills/flash';

/**
 * Plays a flash sequence (src/lib/drills/flash.ts) while `active`: returns the index shown
 * now, or null for a blank, and calls `onDone` once the last item has gone. A new `key`
 * (the next level's sequence) replays it.
 */
export function useFlash(active: boolean, count: number, onMs: number, gapMs: number, key: unknown, onDone: () => void) {
  const [shown, setShown] = useState<number | null>(null);
  const done = useEffectEvent(onDone);

  useEffect(() => {
    if (!active) return;
    const { steps, done: end } = flashTimeline(count, onMs, gapMs);
    const timers = steps.map((step) => setTimeout(() => setShown(step.index), step.at));
    timers.push(
      setTimeout(() => {
        setShown(null);
        done();
      }, end),
    );
    return () => timers.forEach(clearTimeout);
  }, [active, count, onMs, gapMs, key]);

  return active ? shown : null;
}
