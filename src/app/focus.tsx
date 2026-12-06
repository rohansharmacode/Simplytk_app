import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { FocusInsights } from '@/components/focus/insights';
import { TimerCard } from '@/components/focus/timer-card';
import { useFocusData, useFocusTimer } from '@/components/focus/use-focus';
import { Text } from '@/components/text';
import { Card, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { localDayKey } from '@/lib/focus/day';
import { recentLabels } from '@/lib/focus/display';
import { hideSplash } from '@/lib/splash';

/**
 * The Focus Timer (simplytk.com/focus): timed study sessions, a daily goal, and study time
 * by day and by label. The website copies sessions to the account; the app cannot reach
 * them yet, so everything here is kept on this phone, in the website's shape.
 */
export default function FocusScreen() {
  const data = useFocusData();
  const timer = useFocusTimer({ onLogged: data.addSession });

  useFocusEffect(hideSplash);

  // Worked out on each draw rather than held, so a screen left open past midnight moves to
  // the new day the next time anything on it changes.
  const today = localDayKey();

  return (
    <Screen>
      <Title eyebrow="Study tools" title="Focus Timer" subtitle="Set the length, press play." />
      <TimerCard timer={timer} recentLabels={recentLabels(data.sessions)} />
      <FocusInsights
        sessions={data.sessions}
        today={today}
        goalMinutes={data.goalMinutes}
        onGoalChange={data.setGoal}
        onDelete={data.deleteSession}
        saved={data.saved}
      />
      <View style={styles.notes}>
        <Note title="How the timer keeps time">
          The countdown is worked out from the clock, not by counting seconds, so it stays right when you leave the
          app or your phone locks. Leave this screen or close the app and the session carries on where it should be.
          If it ends while you are away, it is logged when you come back to this screen. Your phone gives a tap when a
          session ends with the timer on screen.
        </Note>
        <Note title="What gets logged">
          A session logs its label, the day and the minutes you were actually focused. Paused time is left out. Finish
          early and you keep the whole minutes done so far; under a minute logs nothing. A day counts towards your
          streak once it has one session, and today does not break the streak until it is over.
        </Note>
        <Note title="Where your sessions are kept">
          On this phone. The app cannot reach the focus sessions on your simplytk account yet, so sessions logged here
          stay on this phone and do not show on simplytk.com, and sessions logged on the website do not show here.
          Deleting the app removes them.
        </Note>
      </View>
    </Screen>
  );
}

function Note({ title, children }: { title: string; children: string | string[] }) {
  const palette = usePalette();
  return (
    <Card>
      <Text accessibilityRole="header" style={[styles.noteTitle, { color: palette.text }]}>
        {title}
      </Text>
      <Text style={[styles.noteBody, { color: palette.textSecondary }]}>{children}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  notes: {
    gap: Spacing.three,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  noteBody: {
    fontSize: 15,
    lineHeight: 22,
  },
});
