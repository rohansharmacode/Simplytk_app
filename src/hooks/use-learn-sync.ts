import { useCallback, useState } from 'react';

import { describeFailure } from '@/lib/failure';
import type { ExerciseAnswer } from '@/lib/learn/engine';
import { LEARN_SAVING_LINE, LEARN_SIGNED_OUT_LINE, learnFailedLine, learnSavedLine, siteLearnLog } from '@/lib/learn/record';
import { getSession } from '@/lib/session';
import { completeLearnOnSite } from '@/lib/site-api';

/**
 * Posts a finished lesson or review to the student's simplytk.com account (POST
 * /api/app/learn). The finish screen shows from the phone's own marking at once; the site's
 * answer is one line on it, and a failure never stops anything.
 */
export function useLearnSync() {
  const [line, setLine] = useState<string | null>(null);

  const sync = useCallback(
    (
      target: { lessonId: string } | { track: string },
      log: readonly { exerciseId: string; answer: ExerciseAnswer | null }[],
      seconds: number,
    ) => {
      if (!getSession()) {
        setLine(LEARN_SIGNED_OUT_LINE);
        return;
      }
      setLine(LEARN_SAVING_LINE);
      completeLearnOnSite({ ...target, seconds: Math.max(0, Math.round(seconds)), log: siteLearnLog(log) }).then(
        (saved) => setLine(learnSavedLine(saved ?? {})),
        (error: unknown) => setLine(learnFailedLine(describeFailure(error).text)),
      );
    },
    [],
  );

  return { line, sync };
}
