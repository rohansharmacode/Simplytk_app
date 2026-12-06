import { useCallback, useEffect, useRef, useState } from 'react';

import {
  failedLine,
  SAVING_LINE,
  savedLine,
  SESSION_MAX_AGE_MS,
  SIGNED_OUT_LINE,
  type DrillScoreSaved,
  type DrillSession,
  type DrillSessionRequest,
} from '@/lib/drills/ranked';
import { describeFailure } from '@/lib/failure';
import { getSession, useSession } from '@/lib/session';
import { startDrillSession, submitDrillAnswers, submitDrillScore } from '@/lib/site-api';

/**
 * Posting a finished drill run to simplytk.com (src/lib/drills/ranked.ts). The run's result
 * shows at once from the phone; the site's answer arrives as one line under it. Nothing
 * waits on the network, and a failure is a line, never an alert.
 */
export function useSiteScore(format?: (score: number) => string) {
  const [line, setLine] = useState<string | null>(null);
  // A run's answer that lands after the next run started is dropped.
  const runRef = useRef(0);
  const formatRef = useRef(format);
  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  const post = useCallback((request: () => Promise<DrillScoreSaved>) => {
    const run = ++runRef.current;
    if (!getSession()) {
      setLine(SIGNED_OUT_LINE);
      return;
    }
    setLine(SAVING_LINE);
    request().then(
      (saved) => {
        if (runRef.current === run) setLine(savedLine(saved, formatRef.current));
      },
      (error: unknown) => {
        if (runRef.current === run) setLine(failedLine(describeFailure(error).text));
      },
    );
  }, []);

  /** A score-only drill's run. */
  const submitScore = useCallback(
    (game: string, score: number) => post(() => submitDrillScore(game, score)),
    [post],
  );

  /** A verified drill's run, played on a session's problems. */
  const submitAnswers = useCallback(
    (game: string, sessionId: string, answers: unknown[]) => post(() => submitDrillAnswers(game, sessionId, answers)),
    [post],
  );

  /** A run that stays on the phone: `text` says why, or nothing to show no line. */
  const keepLocal = useCallback((text: string | null) => {
    runRef.current += 1;
    setLine(text);
  }, []);

  return { line, submitScore, submitAnswers, keepLocal };
}

type Held = { key: string; session: DrillSession; at: number };

/**
 * A session for a verified drill, fetched before Start so a run never waits for it. `take`
 * hands over the session for `request` (or null when it hasn't arrived, the student is
 * signed out or offline: the run is then practice on the phone's own problems) and fetches
 * the next one.
 */
export function useDrillSession(request: DrillSessionRequest | null) {
  const key = request ? JSON.stringify(request) : null;
  const [held, setHeld] = useState<Held | null>(null);
  const [generation, setGeneration] = useState(0);
  const signedIn = !!useSession();

  useEffect(() => {
    if (!key || !signedIn) return;
    let live = true;
    startDrillSession(JSON.parse(key) as DrillSessionRequest).then(
      (session) => {
        if (live && session && typeof session.sessionId === 'string' && Array.isArray(session.problems)) {
          setHeld({ key, session, at: Date.now() });
        }
      },
      () => {
        // Offline or refused: the next run is practice.
      },
    );
    return () => {
      live = false;
    };
  }, [key, signedIn, generation]);

  return useCallback((): DrillSession | null => {
    const fresh = held && held.key === key && Date.now() - held.at < SESSION_MAX_AGE_MS ? held.session : null;
    // Nothing held for this key yet: its fetch may still be in flight, so leave it to land.
    // Otherwise the held session is used or stale, and the next one is fetched.
    if (held && held.key === key) {
      setHeld(null);
      setGeneration((n) => n + 1);
    }
    return fresh;
  }, [held, key]);
}
