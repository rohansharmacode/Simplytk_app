import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, SkipRow, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  generateLogicSession,
  LOGIC_DURATION,
  LOGIC_ITEM_COUNT,
  LOGIC_LABELS,
  LOGIC_OPTIONS,
  type LogicItem,
} from '@/lib/drills/logic-statements';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long the verdict stays lit before the next item, as on the site. */
const REVEAL_MS = 650;

/** The site's example: the verdict people most often get wrong on the two premise shape. */
const EXAMPLE_ITEM: LogicItem = {
  premises: ['All analysts work late.', 'No one who works late takes the train.'],
  question: 'Some analysts take the train.',
  options: [...LOGIC_OPTIONS],
  answer: LOGIC_LABELS.never,
  tier: 1,
  explanation:
    'Every analyst works late, and nobody who works late takes the train, so there is no arrangement in which an analyst takes the train.',
};

type Missed = { item: LogicItem; picked: string | null };

export function LogicalStatementsDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="logical-statements"
      intro={`Is the last statement always, sometimes or never true? ${LOGIC_ITEM_COUNT} items in ten minutes, easiest first.`}
      rules={['One point for each statement judged correctly, nothing deducted.', 'A skip cannot be returned to.']}
      example={
        <>
          <Statements item={EXAMPLE_ITEM} small />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            <Text style={[styles.note, styles.strong, { color: palette.text }]}>{EXAMPLE_ITEM.answer}. </Text>
            {EXAMPLE_ITEM.explanation}
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            &quot;Some&quot; means at least one and says nothing about the rest.
          </Text>
        </>
      }
      resultLabel="Judged correctly">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const [items] = useState(() => generateLogicSession());
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [tally, tallyRef, updateTally] = useTally({ correct: 0, wrong: 0, skipped: 0, missed: [] as Missed[] });
  const over = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const end = () => {
    if (over.current) return;
    over.current = true;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const { correct, wrong, skipped, missed } = tallyRef.current;
    onFinish({
      value: correct,
      outOf: LOGIC_ITEM_COUNT,
      detail: `${wrong} wrong, ${skipped} skipped`,
      review: missed.length > 0 ? <Review missed={missed} /> : undefined,
    });
  };
  const left = useCountdown(LOGIC_DURATION, end);
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  const item = items[index];
  const next = () => {
    if (index + 1 >= items.length) end();
    else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  const pick = (label: string) => {
    if (!item || picked !== null || over.current) return;
    setPicked(label);
    if (label === item.answer) {
      updateTally((t) => ({ ...t, correct: t.correct + 1 }));
      hapticCorrect();
    } else {
      updateTally((t) => ({ ...t, wrong: t.wrong + 1 }));
      updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked: label }] }));
      hapticWrong();
    }
    advanceTimer.current = setTimeout(next, REVEAL_MS);
  };

  const skip = () => {
    if (!item || picked !== null || over.current) return;
    updateTally((t) => ({ ...t, skipped: t.skipped + 1 }));
    updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked: null }] }));
    next();
  };

  if (!item) return null;
  const { correct, wrong, skipped } = tally;
  return (
    <>
      <RunStatus progress={`${index + 1} / ${LOGIC_ITEM_COUNT}`} clock={formatClock(left)} />
      <Statements item={item} />
      <Verdicts item={item} picked={picked} onPick={pick} />
      <SkipRow onSkip={skip} disabled={picked !== null} tally={`${correct} right · ${wrong} wrong · ${skipped} skipped`} />
    </>
  );
}

function Statements({ item, small = false }: { item: LogicItem; small?: boolean }) {
  const palette = usePalette();
  const size = small ? 14 : 16;
  return (
    <View style={styles.statements}>
      <View style={styles.premises} accessibilityLabel="Statements">
        {item.premises.map((premise, index) => (
          <View key={index} style={styles.premise}>
            <Text style={[styles.premiseNumber, Tabular, { color: palette.textSecondary, fontSize: size }]}>{index + 1}.</Text>
            <Text style={[styles.flex, { color: palette.text, fontSize: size, lineHeight: size * 1.4 }]}>{premise}</Text>
          </View>
        ))}
      </View>
      <Text
        style={[styles.question, { color: palette.text, fontSize: small ? 14 : 18, lineHeight: small ? 20 : 25 }]}
        accessibilityRole="header">
        {item.question}
      </Text>
    </View>
  );
}

function Verdicts({ item, picked, onPick }: { item: LogicItem; picked: string | null; onPick: (label: string) => void }) {
  const palette = usePalette();
  const reveal = picked !== null;
  return (
    <View style={styles.verdicts} accessibilityLabel="Your verdict">
      {item.options.map((label) => {
        const isAnswer = label === item.answer;
        const isPicked = picked === label;
        const tone = reveal && isAnswer ? 'right' : isPicked ? 'wrong' : 'idle';
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`${label}${reveal && isAnswer ? ', the right answer' : ''}`}
            accessibilityState={{ disabled: reveal, selected: isPicked }}
            disabled={reveal}
            onPress={() => onPick(label)}
            style={({ pressed }) => [
              styles.verdict,
              {
                backgroundColor:
                  tone === 'right' ? palette.tintSoft : tone === 'wrong' ? palette.dangerSoft : pressed ? palette.tintSoft : palette.muted,
              },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <Text
              style={[
                styles.verdictLabel,
                { color: tone === 'right' ? palette.tint : tone === 'wrong' ? palette.danger : palette.text },
              ]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Review({ missed }: { missed: Missed[] }) {
  const palette = usePalette();
  return (
    <>
      <ReviewHeading title="What you missed" />
      {missed.map((entry, index) => (
        <ReviewCard key={index}>
          <Statements item={entry.item} small />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            <Text style={[styles.note, styles.strong, { color: palette.text }]}>{entry.item.answer}. </Text>
            {entry.picked === null ? 'You skipped this one.' : `You picked ${entry.picked}.`}
          </Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{entry.item.explanation}</Text>
        </ReviewCard>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  statements: {
    gap: Spacing.three,
  },
  premises: {
    gap: Spacing.two,
  },
  premise: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  premiseNumber: {
    width: 20,
  },
  question: {
    fontWeight: '700',
  },
  verdicts: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  verdict: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.small,
  },
  verdictLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  strong: {
    fontWeight: '600',
  },
});
