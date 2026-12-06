import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { Button, Card, Kicker } from '@/components/ui';
import { Readable, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { accuracy, correctAnswerText, formatDuration, type Exercise, type LessonOutcome } from '@/lib/learn/engine';
import { finishHeadline } from '@/lib/learn/wording';

/**
 * The end of a lesson or review, as on the site: the XP, first-time accuracy and time, then
 * everything missed with its answer and explanation. The buttons lead on.
 */
export function LessonFinish({
  title,
  xp,
  outcome,
  missed,
  review,
  saveError,
  siteLine,
  onNext,
  onPath,
}: {
  title: string;
  xp: number;
  outcome: LessonOutcome;
  missed: Exercise[];
  review: boolean;
  saveError: string | null;
  /** How saving to the simplytk.com account went, when it was tried. */
  siteLine?: string | null;
  /** Opens the next lesson, when there is one. */
  onNext: (() => void) | null;
  onPath: () => void;
}) {
  const palette = usePalette();
  const pct = Math.round(accuracy(outcome) * 100);
  const rows: [string, string, string?][] = [
    ['XP', `+${xp}`, palette.tint],
    ['First time right', `${pct}% (${outcome.firstTimeRight}/${outcome.total})`],
    ['Time', formatDuration(outcome.seconds)],
  ];

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: palette.background }]}>
      <ScrollView contentContainerStyle={[styles.body, Readable]}>
        <View style={styles.head}>
          <Kicker>{review ? 'Review' : title}</Kicker>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
            {finishHeadline(outcome)}
          </Text>
          {saveError ? <Text style={[styles.error, { color: palette.danger }]}>{saveError}</Text> : null}
          {siteLine ? <Text style={[styles.error, { color: palette.textSecondary }]}>{siteLine}</Text> : null}
        </View>

        <Card>
          {rows.map(([label, value, color]) => (
            <View key={label} style={styles.stat}>
              <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{label}</Text>
              <Text style={[styles.statValue, Tabular, { color: color ?? palette.text }]}>{value}</Text>
            </View>
          ))}
        </Card>

        {missed.length > 0 ? (
          <View style={styles.missed}>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              Worth a second look
            </Text>
            {missed.map((exercise) => (
              <Card key={exercise.id} style={styles.missedCard}>
                <Text style={[styles.prompt, { color: palette.text }]}>{exercise.prompt.replace('___', '____')}</Text>
                <Text style={[styles.answer, { color: palette.success }]}>{correctAnswerText(exercise)}</Text>
                {exercise.explanation ? (
                  <Text style={[styles.explanation, { color: palette.textSecondary }]}>{exercise.explanation}</Text>
                ) : null}
              </Card>
            ))}
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        {onNext ? <Button label="Next lesson" onPress={onNext} /> : null}
        <Button label="Back to the path" variant={onNext ? 'secondary' : 'primary'} onPress={onPath} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { padding: Spacing.four, paddingTop: Spacing.six, gap: Spacing.five },
  head: { gap: Spacing.two },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.7 },
  error: { fontSize: 14, lineHeight: 20 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.four },
  statLabel: { fontSize: 15 },
  statValue: { fontSize: 15, fontWeight: '600' },
  missed: { gap: Spacing.three },
  heading: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  missedCard: { gap: Spacing.two },
  prompt: { fontSize: 15, lineHeight: 21, fontWeight: '500' },
  answer: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  explanation: { fontSize: 14, lineHeight: 20 },
  footer: { padding: Spacing.four, gap: Spacing.three },
});
