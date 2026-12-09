import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Kicker, useLargeText } from '@/components/ui';
import { Radius, Spacing, Tabular, toneColors, type Tone } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticFinished } from '@/lib/haptics';
import { GRADE_LABELS, GRADES, intervalLabel, nextDueAt, schedule, type DeckCard, type Grade } from '@/lib/flashcards/schedule';
import { whenLabel } from '@/lib/flashcards/wording';

const GRADE_TONE: Record<Grade, Tone> = { again: 'red', hard: 'amber', good: 'blue', easy: 'green' };

/**
 * One sitting with a deck, as on simplytk.com/flashcards: a card that turns to its answer,
 * then how it went. The queue is fixed when the sitting starts; "Again" sends a card to the
 * back, so the sitting ends with every card answered once without it.
 */
export function DeckStudy({
  cards,
  onGrade,
  onDone,
  sample = false,
}: {
  cards: DeckCard[];
  onGrade: (card: DeckCard, grade: Grade) => void;
  onDone: () => void;
  /** The starter sample: nothing is saved and the end offers a fresh start. */
  sample?: boolean;
}) {
  const palette = usePalette();
  // The summary's three numbers stack at a large text size so none of them cuts off.
  const largeText = useLargeText();
  const [queue, setQueue] = useState<DeckCard[]>(cards);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState<Record<Grade, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [results, setResults] = useState<Map<string, DeckCard>>(new Map());
  const current = queue[0] ?? null;
  const total = cards.length;
  const done = total - new Set(queue.map((card) => card.id)).size;

  const grade = (value: Grade) => {
    if (!current || !flipped) return;
    const now = new Date();
    const next: DeckCard = { ...current, ...schedule(current, value, now), lastReviewedAt: now.toISOString() };
    setTally((prev) => ({ ...prev, [value]: prev[value] + 1 }));
    setResults((prev) => new Map(prev).set(next.id, next));
    const rest = queue.slice(1);
    setQueue(value === 'again' ? [...rest, next] : rest);
    setFlipped(false);
    if (rest.length === 0 && value !== 'again') hapticFinished();
    else if (value !== 'again') hapticCorrect();
    onGrade(current, value);
  };

  if (!current) {
    const answers = GRADES.reduce((sum, value) => sum + tally[value], 0);
    const accuracy = answers === 0 ? 0 : Math.round(((answers - tally.again) / answers) * 100);
    const due = nextDueAt([...results.values()]);
    return (
      <Card>
        <Text accessibilityRole="header" style={[styles.summaryTitle, { color: palette.text }]}>
          Sitting done
        </Text>
        <View style={largeText ? styles.summaryStatsStacked : styles.summaryStats}>
          {[
            ['Cards', String(results.size)],
            ['Accuracy', `${accuracy}%`],
            ['Next due', due ? whenLabel(due) : 'None'],
          ].map(([label, value]) => (
            <View key={label} style={largeText ? undefined : styles.flex}>
              <Kicker>{label}</Kicker>
              <Text style={[styles.summaryValue, Tabular, { color: palette.text }]} numberOfLines={largeText ? undefined : 1}>
                {value}
              </Text>
            </View>
          ))}
        </View>
        <Text style={[styles.tally, { color: palette.textSecondary }]}>
          {GRADES.map((value) => `${GRADE_LABELS[value]} ${tally[value]}`).join('   ')}
        </Text>
        <Button label={sample ? 'Start over' : 'Back to the deck'} onPress={onDone} />
        {!sample ? (
          <Button
            variant="secondary"
            label="Go through again"
            onPress={() => {
              setQueue(cards.map((card) => results.get(card.id) ?? card));
              setTally({ again: 0, hard: 0, good: 0, easy: 0 });
              setResults(new Map());
            }}
          />
        ) : null}
      </Card>
    );
  }

  const text = flipped ? current.back : current.front;
  const size = text.length > 220 ? 16 : text.length > 90 ? 19 : 24;

  return (
    <View style={styles.gap}>
      <View style={styles.top}>
        <View
          style={[styles.track, { backgroundColor: palette.tintSoft }]}
          accessibilityRole="progressbar"
          accessibilityLabel="Sitting progress"
          accessibilityValue={{ min: 0, max: total, now: done }}>
          <View style={[styles.bar, { backgroundColor: palette.tint, width: `${total ? (done / total) * 100 : 0}%` }]} />
        </View>
        <Text style={[styles.count, Tabular, { color: palette.textSecondary }]}>{`${Math.min(done + 1, total)} / ${total}`}</Text>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={onDone} style={styles.end}>
          <Text style={[styles.endLabel, { color: palette.textSecondary }]}>End</Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={flipped ? `Answer: ${current.back}. Tap to see the question.` : `Question: ${current.front}. Tap to show the answer.`}
        onPress={() => setFlipped((value) => !value)}
        style={({ pressed }) => [
          styles.face,
          { backgroundColor: flipped ? palette.tintSoft : palette.surface, borderColor: palette.hair },
          pressed && { transform: [{ scale: 0.985 }] },
        ]}>
        <Kicker>{flipped ? 'Answer' : 'Question'}</Kicker>
        <View style={styles.faceBody}>
          <Text style={[styles.faceText, { color: palette.text, fontSize: size, lineHeight: size * 1.35 }]}>{text}</Text>
        </View>
      </Pressable>

      {flipped ? (
        <View style={styles.grades}>
          {GRADES.map((value) => {
            const colors = toneColors(palette, GRADE_TONE[value]);
            const when = intervalLabel(current, value);
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`${GRADE_LABELS[value]}, back in ${when}`}
                onPress={() => grade(value)}
                style={({ pressed }) => [styles.grade, { backgroundColor: colors.bg }, pressed && { transform: [{ scale: 0.97 }] }]}>
                <Text style={[styles.gradeLabel, { color: colors.fg }]}>{GRADE_LABELS[value]}</Text>
                <Text style={[styles.gradeWhen, { color: colors.fg }]}>{when}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Button label="Show answer" onPress={() => setFlipped(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: Spacing.four },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  track: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 2 },
  count: { fontSize: 14 },
  end: { minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.one },
  endLabel: { fontSize: 15, fontWeight: '600' },
  face: { minHeight: 300, borderRadius: Radius.card, borderWidth: 1, padding: Spacing.five },
  faceBody: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.five },
  faceText: { textAlign: 'center', fontWeight: '500' },
  grades: { flexDirection: 'row', gap: Spacing.two },
  grade: { flex: 1, minHeight: 64, borderRadius: Radius.small, alignItems: 'center', justifyContent: 'center', gap: 2 },
  gradeLabel: { fontSize: 15, fontWeight: '700' },
  gradeWhen: { fontSize: 12, opacity: 0.8 },
  summaryTitle: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  summaryStats: { flexDirection: 'row', gap: Spacing.three },
  summaryStatsStacked: { gap: Spacing.three },
  summaryValue: { fontSize: 24, fontWeight: '700', marginTop: 4 },
  tally: { fontSize: 13 },
});
