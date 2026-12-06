import { useSyncExternalStore } from 'react';

import {
  getAdmissionsProgress,
  recordAdmissionsAnswers,
  resetAdmissionsProgress,
  subscribeAdmissionsProgress,
} from '@/lib/admissions/progress';

/** The ESAT and TMUA practice record on this phone, kept current across every screen. */
export function useAdmissionsProgress() {
  const progress = useSyncExternalStore(subscribeAdmissionsProgress, getAdmissionsProgress);
  return { progress, record: recordAdmissionsAnswers, reset: resetAdmissionsProgress };
}
