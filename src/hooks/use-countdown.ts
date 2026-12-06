import { useCallback, useEffect, useEffectEvent, useState } from 'react';

/**
 * A per-question clock: `start(seconds)` runs it, `stop()` freezes it, and `onExpire` fires
 * once when it reaches zero. `left` is whole seconds, as the website's timers show them.
 */
export function useCountdown(onExpire?: () => void) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const expire = useEffectEvent(() => onExpire?.());

  const start = useCallback((seconds: number) => {
    const at = Date.now();
    setNow(at);
    setEndsAt(at + seconds * 1000);
  }, []);
  const stop = useCallback(() => setEndsAt(null), []);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at >= endsAt) {
        clearInterval(timer);
        expire();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  const left = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
  return { left, running: endsAt !== null, start, stop };
}
