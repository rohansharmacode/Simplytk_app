import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Some engines never report the end of a line, so a line never holds a screen longer than this. */
function fallbackMs(text: string): number {
  return Math.min(60_000, 3_000 + text.length * 90);
}

/**
 * Reads text aloud with the phone's own voice (expo-speech, which Expo Go includes), in
 * British English. `speak` resolves once the line has been said, stopped or failed, or at
 * once when `enabled` is false, so a screen can wait for a question to be read before it
 * starts a clock. A new line replaces the one being read. Nothing is recorded: this only
 * speaks. On an iPhone in silent mode it makes no sound, and the screen shows the words
 * anyway.
 */
export function useSpeech(enabled: boolean, options: { language?: string; rate?: number } = {}) {
  const { language = 'en-GB', rate = 1 } = options;
  const [speaking, setSpeaking] = useState(false);
  const enabledRef = useRef(enabled);
  /** The line being read; a newer line or a stop ends it. */
  const current = useRef<{ id: number; finish: () => void } | null>(null);
  const nextId = useRef(0);

  const stop = useCallback(() => {
    const line = current.current;
    current.current = null;
    line?.finish();
    setSpeaking(false);
    Speech.stop().catch(() => {});
  }, []);

  // Switching the voice off ends the line being read.
  useEffect(() => {
    enabledRef.current = enabled;
    if (enabled) return;
    const line = current.current;
    current.current = null;
    line?.finish();
    Speech.stop()
      .catch(() => {})
      .then(() => {
        if (!current.current) setSpeaking(false);
      });
  }, [enabled]);

  // Leaving the screen stops the voice.
  useEffect(() => stop, [stop]);

  const speak = useCallback(
    (text: string): Promise<void> => {
      const line = text.trim();
      if (!enabledRef.current || !line) return Promise.resolve();
      return new Promise<void>((resolve) => {
        // The line before this one ends now, and its promise resolves.
        const previous = current.current;
        current.current = null;
        previous?.finish();
        const id = ++nextId.current;
        let done = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const finish = () => {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          if (current.current?.id === id) {
            current.current = null;
            setSpeaking(false);
          }
          resolve();
        };
        current.current = { id, finish };
        setSpeaking(true);
        timer = setTimeout(finish, fallbackMs(line));
        // speak() queues behind whatever is being read, so that is stopped first.
        Speech.stop()
          .catch(() => {})
          .then(() => {
            if (done) return;
            Speech.speak(line, { language, rate, onDone: finish, onStopped: finish, onError: finish });
          });
      });
    },
    [language, rate],
  );

  return { speak, stop, speaking };
}
