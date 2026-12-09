import { useCallback, useEffect, useRef, useState } from 'react';

import { useDeviceLog } from '@/hooks/use-device-log';
import { useLoad } from '@/hooks/use-load';
import {
  archiveHabit,
  createHabit,
  deleteDiaryEntry,
  diaryEntry,
  diarySummaries,
  liveHabits,
  parseDailyLog,
  saveDiaryEntry,
  setCheckin,
  updateHabit,
  type DailyLog,
  type HabitInput,
} from '@/lib/self-improvement/daily-log';
import { localDayKey, utcDayKey } from '@/lib/self-improvement/day';
import type { DiaryEntry, DiarySummary } from '@/lib/self-improvement/diary';
import type { DayStatus, HabitWithDays } from '@/lib/self-improvement/habits';
import {
  checkinsToUpload,
  diaryToUpload,
  diaryUploadStep,
  habitsToCreate,
  habitUploadStep,
  parseSiteHabits,
  parseUploadState,
  siteHabitInput,
  withCheckin,
  type UploadState,
} from '@/lib/self-improvement/site-sync';
import { useSession } from '@/lib/session';
import {
  addSiteHabit,
  archiveSiteHabit,
  checkinSiteHabit,
  getDiary,
  getDiaryDay,
  getHabits,
  removeSiteDiary,
  saveSiteDiary,
  SiteApiError,
  updateSiteHabit,
} from '@/lib/site-api';
import { newId } from '@/lib/uuid';

/**
 * Where the habit tracker and the diary keep their log (src/lib/self-improvement/site-sync.ts):
 * `site` signed in with the route live, `device` signed out or before the route is live,
 * `offline` the site out of reach (the phone's copy shows meanwhile), `loading` until the
 * site has answered.
 */
export type LogMode = 'loading' | 'site' | 'device' | 'offline';

function modeOf(session: unknown, load: { data: unknown; missing: boolean; error: string | null }): LogMode {
  if (session === undefined) return 'loading';
  if (!session) return 'device';
  if (load.data) return 'site';
  if (load.missing) return 'device';
  if (load.error) return 'offline';
  return 'loading';
}

/** A failed save in words fit to show: the site's own message, or a connection line. */
export function saveFailure(error: unknown): Error {
  if (error instanceof SiteApiError) return new Error(error.message);
  return new Error('Couldn’t save this. Check your connection and try again.');
}

/** A 400 is the site refusing that one item (too far back, too long): skip it, carry on. */
function refused(error: unknown) {
  return error instanceof SiteApiError && error.status === 400;
}

/** Runs the one-off upload when `step` says so, at most one run at a time. */
function useUpload(step: 'upload' | 'done' | 'wait' | null, run: () => Promise<void>, markDone: () => void) {
  const running = useRef(false);
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (step === 'done') markDone();
    if (step !== 'upload' || running.current) return;
    running.current = true;
    latest
      .current()
      .catch(() => {
        // Left as it got to; the next visit carries on.
      })
      .finally(() => {
        running.current = false;
      });
  }, [step, markDone]);
}

/** The habit tracker's habits, from the site when it can and the phone otherwise. */
export function useHabitStore() {
  const session = useSession();
  const signedIn = !!session;
  const [log, updateLog] = useDeviceLog('daily-log', parseDailyLog);
  const [upload, setUpload] = useDeviceLog('site-upload', parseUploadState);
  const site = useLoad<HabitWithDays[] | null>(
    () =>
      signedIn
        ? getHabits(localDayKey(), new Date().getTimezoneOffset()).then((answer) => parseSiteHabits(answer?.habits))
        : Promise.resolve(null),
    session?.user.id ?? '',
  );
  const mode = modeOf(session, site);
  const reload = site.reload;

  const step = mode === 'site' && site.data ? habitUploadStep(upload, site.data.length, log) : null;
  const markDone = useCallback(
    () => setUpload((current) => (current.habits === 'done' ? current : { ...current, habits: 'done' })),
    [setUpload],
  );
  useUpload(
    step,
    async () => {
      setUpload((current) => ({ ...current, habits: 'uploading' }));
      const state: UploadState = { ...upload, created: { ...upload.created } };
      const phone: DailyLog = log;
      for (const habit of habitsToCreate(phone, state)) {
        let id = '';
        try {
          id = (await addSiteHabit(siteHabitInput(habit))).habit.id;
        } catch (error) {
          if (!refused(error)) throw error;
        }
        state.created[habit.id] = id;
        setUpload((current) => ({
          ...current,
          created: { ...current.created, [habit.id]: id },
        }));
      }
      for (const habit of liveHabits(phone)) {
        const id = state.created[habit.id];
        if (!id || state.ticked.includes(habit.id)) continue;
        for (const checkin of checkinsToUpload(phone, habit, utcDayKey())) {
          try {
            await checkinSiteHabit(id, checkin.day, checkin.status);
          } catch (error) {
            if (!refused(error)) throw error;
          }
        }
        setUpload((current) => ({
          ...current,
          ticked: [...current.ticked, habit.id],
        }));
      }
      setUpload((current) => ({ ...current, habits: 'done' }));
      await reload();
    },
    markDone,
  );

  const add = async (input: HabitInput) => {
    if (mode !== 'site') return updateLog((current) => createHabit(current, input, newId(), new Date()));
    try {
      await addSiteHabit(input);
    } catch (error) {
      throw saveFailure(error);
    }
    await reload();
  };

  const save = async (id: string, input: HabitInput) => {
    if (mode !== 'site') return updateLog((current) => updateHabit(current, id, input));
    try {
      await updateSiteHabit(id, input);
    } catch (error) {
      throw saveFailure(error);
    }
    await reload();
  };

  const archive = async (id: string) => {
    if (mode !== 'site') return updateLog((current) => archiveHabit(current, id, new Date()));
    try {
      await archiveSiteHabit(id);
    } catch (error) {
      throw saveFailure(error);
    }
    await reload();
  };

  const cycle = async (habitId: string, day: string, status: DayStatus) => {
    if (mode !== 'site') return updateLog((current) => setCheckin(current, habitId, day, status, utcDayKey()));
    site.setData((current) => (current ? withCheckin(current, habitId, day, status) : current));
    try {
      await checkinSiteHabit(habitId, day, status);
    } catch (error) {
      void reload();
      throw saveFailure(error);
    }
  };

  return {
    mode,
    log,
    updateLog,
    siteHabits: site.data ?? null,
    refresh: site.refresh,
    add,
    save,
    archive,
    cycle,
  };
}

/** The diary, from the site when it can and the phone otherwise. */
export function useDiaryStore(day: string) {
  const session = useSession();
  const signedIn = !!session;
  const [log, updateLog] = useDeviceLog('daily-log', parseDailyLog);
  const [upload, setUpload] = useDeviceLog('site-upload', parseUploadState);
  const site = useLoad<DiarySummary[] | null>(
    () =>
      signedIn ? getDiary().then((answer) => (Array.isArray(answer?.entries) ? answer.entries : [])) : Promise.resolve(null),
    session?.user.id ?? '',
  );
  const mode = modeOf(session, site);
  const reload = site.reload;
  // Full entries fetched from the site, by day: null is a day with nothing written.
  const [entries, setEntries] = useState<Record<string, DiaryEntry | null>>({});
  const [failed, setFailed] = useState<string[]>([]);

  const step = mode === 'site' && site.data ? diaryUploadStep(upload, site.data.length, log) : null;
  const markDone = useCallback(
    () => setUpload((current) => (current.diary === 'done' ? current : { ...current, diary: 'done' })),
    [setUpload],
  );
  useUpload(
    step,
    async () => {
      setUpload((current) => ({ ...current, diary: 'uploading' }));
      for (const entry of diaryToUpload(log, upload, utcDayKey())) {
        try {
          await saveSiteDiary(entry.day, entry.body, entry.mood);
        } catch (error) {
          if (!refused(error)) throw error;
        }
        setUpload((current) => ({
          ...current,
          diaryDays: [...current.diaryDays, entry.day],
        }));
      }
      setUpload((current) => ({ ...current, diary: 'done' }));
      setEntries({});
      await reload();
    },
    markDone,
  );

  /** The chosen day's entry: null when nothing was written, undefined while it loads from the site. */
  const entry: DiaryEntry | null | undefined = mode !== 'site' ? diaryEntry(log, day) : day in entries ? entries[day] : undefined;

  // The chosen day is read from the site once; a failed read waits for `retry`.
  const asking = useRef(new Set<string>());
  const known = mode === 'site' && day in entries;
  const failedDay = failed.includes(day);
  useEffect(() => {
    if (mode !== 'site' || known || failedDay || asking.current.has(day)) return;
    asking.current.add(day);
    getDiaryDay(day)
      .then(
        (answer) =>
          setEntries((current) => ({
            ...current,
            [day]: answer?.entry ?? null,
          })),
        () => setFailed((current) => [...current, day]),
      )
      .finally(() => asking.current.delete(day));
  }, [mode, day, known, failedDay]);
  const retry = () => setFailed((current) => current.filter((d) => d !== day));

  const save = async (input: { day: string; body: string; mood: number | null }) => {
    if (mode !== 'site') return updateLog((current) => saveDiaryEntry(current, input, newId(), new Date(), utcDayKey()));
    let saved: DiaryEntry;
    try {
      saved = (await saveSiteDiary(input.day, input.body, input.mood)).entry;
    } catch (error) {
      throw saveFailure(error);
    }
    setEntries((current) => ({ ...current, [input.day]: saved }));
    await reload();
  };

  const remove = async (day: string) => {
    if (mode !== 'site') return updateLog((current) => deleteDiaryEntry(current, day));
    try {
      await removeSiteDiary(day);
    } catch (error) {
      throw saveFailure(error);
    }
    setEntries((current) => ({ ...current, [day]: null }));
    await reload();
  };

  return {
    mode,
    summaries: mode === 'site' ? (site.data ?? []) : diarySummaries(log),
    entry,
    failedDay,
    retry,
    save,
    remove,
    refresh: site.refresh,
  };
}
