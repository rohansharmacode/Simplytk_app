import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { LoadState } from '@/components/load-state';
import { LessonFinish, LessonPlayer, PlayerFrame, Saving, useLearnFinish } from '@/components/tools/learn-player';
import { useLoad } from '@/hooks/use-load';
import type { Exercise } from '@/lib/learn';
import { completeLesson, getLearnLesson } from '@/lib/learn-api';
import { hideSplash } from '@/lib/splash';

const NO_EXERCISES: Exercise[] = [];

/** One lesson of Learn Technicals, full screen: the teaching card, the exercises, the finish. */
export default function LearnLessonScreen() {
  const { lessonId = '' } = useLocalSearchParams<{ lessonId: string }>();
  const { data, error, missing, refresh } = useLoad(() => getLearnLesson(lessonId), lessonId);
  const exercises = data?.lesson.exercises ?? NO_EXERCISES;
  const { finished, saving, finish, retry } = useLearnFinish(exercises, false, (seconds, log) =>
    completeLesson(lessonId, seconds, log),
  );

  useFocusEffect(hideSplash);

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/learn');
  }, []);

  const options = <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />;

  if (finished && data) {
    return (
      <>
        {options}
        <LessonFinish
          title={data.lesson.title}
          review={false}
          xp={finished.xp}
          outcome={finished.outcome}
          missed={finished.missed}
          saveError={finished.saveError}
          saving={saving}
          onRetrySave={retry}
          nextLessonId={data.nextLessonId}
          trackId={data.trackId}
        />
      </>
    );
  }

  if (!data || saving) {
    return (
      <>
        {options}
        <PlayerFrame onClose={leave}>
          {saving ? (
            <Saving />
          ) : (
            <LoadState
              loaded={false}
              error={error}
              missing={missing}
              retry={refresh}
              web={{ path: `/learn/lesson/${encodeURIComponent(lessonId)}`, title: 'Learn technicals' }}
            />
          )}
        </PlayerFrame>
      </>
    );
  }

  return (
    <>
      {options}
      <LessonPlayer
        key={data.lesson.id}
        title={data.lesson.title}
        teach={{ text: data.lesson.teach, keyPoints: data.lesson.keyPoints }}
        exercises={exercises}
        onFinish={finish}
        onQuit={leave}
      />
    </>
  );
}
