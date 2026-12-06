import { useCallback, useRef, useState } from 'react';
import { Alert, type AlertButton } from 'react-native';

import { describeFailure, OPEN_ON_SITE } from '@/lib/failure';
import { openWebPage } from '@/lib/web-pages';

/** A screen's page on simplytk.com, offered when the app's endpoint isn't live yet. */
export type WebPage = { path: string; title: string };

/**
 * An Alert for a failed action, in plain words (src/lib/failure.ts). When the website
 * doesn't serve the action to the app yet, it offers the screen's simplytk.com page.
 */
export function alertFailure(title: string, failure: unknown, web?: WebPage) {
  const { text, missing } = describeFailure(failure);
  const buttons: AlertButton[] =
    missing && web
      ? [
          { text: 'Not now', style: 'cancel' },
          { text: OPEN_ON_SITE, onPress: () => openWebPage(web.path, web.title) },
        ]
      : [{ text: 'OK' }];
  Alert.alert(title, text, buttons);
}

/**
 * One AI run at a time: `run(task)` sets `busy`, keeps the failure in plain words in `error`
 * (with `missing` set when the website doesn't serve it to the app yet, so the screen can
 * offer its simplytk.com page), and resolves to the result, or null when it failed or
 * another run was in flight.
 */
export function useRun() {
  const [busy, setBusy] = useState(false);
  const [error, setErrorText] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const inFlight = useRef(false);

  const setError = useCallback((text: string | null) => {
    setErrorText(text);
    setMissing(false);
  }, []);

  const run = useCallback(async <T,>(task: () => Promise<T>): Promise<T | null> => {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    setErrorText(null);
    setMissing(false);
    // A promise chain, not try/finally: the React Compiler skips any function with a finally.
    return (async () => task())()
      .catch((failure: unknown) => {
        const described = describeFailure(failure);
        setErrorText(described.text);
        setMissing(described.missing);
        return null;
      })
      .finally(() => {
        inFlight.current = false;
        setBusy(false);
      });
  }, []);

  return { run, busy, error, missing, setError };
}
