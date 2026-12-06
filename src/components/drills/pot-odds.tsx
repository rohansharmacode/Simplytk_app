import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { DrillShell } from '@/components/drills/drill-shell';
import { Text, TextInput } from '@/components/text';
import { Card } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { shouldAdvance } from '@/lib/drills/drill-answer';
import { ODDS_KIND_LABELS, POT_ODDS_DURATION, oddsProblemAt } from '@/lib/drills/poker-odds';
import { hapticCorrect } from '@/lib/haptics';

/** A question skipped in the run, kept for the review after the clock stops. */
type Miss = { text: string; method: string };

/** The site shows at most this many skipped questions after a run. */
const MAX_MISSES = 8;

export function PotOddsDrill() {
  const missesRef = useRef<Miss[]>([]);
  return (
    <DrillShell
      slug="pot-odds"
      intro="Price a call against the pot, in your head, against a clock."
      rules={[
        `${POT_ODDS_DURATION} seconds. Type whole percentages; they submit themselves.`,
        'One point out still counts, two either side on outs.',
        Object.values(ODDS_KIND_LABELS).join(' · '),
        'A maths drill, not a gambling product. Nothing is played for money.',
      ]}
      durations={[POT_ODDS_DURATION]}
      defaultDuration={POT_ODDS_DURATION}
      summary={() => `Correct in ${POT_ODDS_DURATION} seconds`}
      review={() => <Skipped missesRef={missesRef.current} />}>
      {({ addPoint }) => <Board onPoint={addPoint} missesRef={missesRef} />}
    </DrillShell>
  );
}

function Board({ onPoint, missesRef }: { onPoint: () => void; missesRef: { current: Miss[] } }) {
  const palette = usePalette();
  const index = useRef(0);
  const [problem, setProblem] = useState(() => oddsProblemAt(0));

  // A new run starts a new list of skipped questions.
  useEffect(() => {
    missesRef.current = [];
  }, [missesRef]);
  const [input, setInput] = useState('');

  const next = () => {
    index.current += 1;
    setProblem(oddsProblemAt(index.current));
    setInput('');
  };

  const onChangeText = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits !== '' && shouldAdvance(digits, problem.band)) {
      onPoint();
      hapticCorrect();
      next();
    } else {
      setInput(digits);
    }
  };

  /** Gives up on this one, so a single hard question can't eat the clock. */
  const skip = () => {
    if (missesRef.current.length < MAX_MISSES) {
      missesRef.current = [...missesRef.current, { text: problem.text, method: problem.method }];
    }
    next();
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.kind, { color: palette.textSecondary }]}>
        {ODDS_KIND_LABELS[problem.kind].toUpperCase()}
      </Text>
      <Text style={[styles.question, { color: palette.text }]} accessibilityRole="header">
        {problem.text}
      </Text>
      <View style={styles.answerRow}>
        <TextInput
          value={input}
          onChangeText={onChangeText}
          autoFocus
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="off"
          autoCorrect={false}
          maxLength={3}
          accessibilityLabel="Your answer as a percentage"
          placeholder="?"
          placeholderTextColor={palette.textSecondary}
          selectionColor={palette.tint}
          style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.tint }]}
        />
        <Text style={[styles.percent, { color: palette.textSecondary }]}>%</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip this question"
        onPress={skip}
        hitSlop={8}
        style={({ pressed }) => [styles.skip, pressed && { transform: [{ scale: 0.97 }] }]}>
        <Text style={[styles.skipLabel, { color: palette.tint }]}>Skip</Text>
      </Pressable>
    </View>
  );
}

function Skipped({ missesRef }: { missesRef: Miss[] }) {
  const palette = usePalette();
  if (missesRef.length === 0) return null;
  return (
    <Card style={styles.review}>
      <Text style={[styles.reviewTitle, { color: palette.text }]}>Skipped</Text>
      {missesRef.map((miss, i) => (
        <View key={i} style={styles.miss}>
          <Text style={[styles.missText, { color: palette.textSecondary }]}>{miss.text}</Text>
          <Text style={[styles.missMethod, { color: palette.text }]}>{miss.method}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.five,
    gap: Spacing.four,
  },
  kind: {
    marginTop: Spacing.three,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  question: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '600',
  },
  answerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  input: {
    width: 140,
    textAlign: 'center',
    fontSize: 36,
    fontWeight: '600',
    paddingVertical: Spacing.three,
    borderWidth: 2,
    borderRadius: Radius.card,
    ...Tabular,
  },
  percent: {
    fontSize: 28,
    fontWeight: '600',
  },
  skip: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  skipLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  review: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  reviewTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  miss: {
    gap: 2,
  },
  missText: {
    fontSize: 14,
    lineHeight: 20,
  },
  missMethod: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
});
