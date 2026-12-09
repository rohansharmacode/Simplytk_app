import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Copyable, Note, Points, ScoreBadge } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, type Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useRun } from '@/hooks/use-run';
import { canScore, MIN_ANSWER_CHARS } from '@/lib/ai-tools';
import { scoreAnswer, type AnswerFeedback } from '@/lib/site-api';

/**
 * What the interviewer thought of an answer: the mark, the verdict and what to fix, then a
 * stronger version where the tool writes one (Firm Prep does; HireVue Prep does not).
 */
export function FeedbackView({
  feedback,
  points = feedback.feedback,
  showImproved = true,
}: {
  feedback: Pick<AnswerFeedback, 'score' | 'verdict'> & Partial<Pick<AnswerFeedback, 'feedback' | 'improvedAnswer'>>;
  points?: string[];
  showImproved?: boolean;
}) {
  const palette = usePalette();
  return (
    <View style={styles.feedback}>
      <View style={styles.row}>
        <ScoreBadge score={feedback.score} outOf={10} />
        <Text style={[styles.verdict, { color: palette.text }]}>{feedback.verdict}</Text>
      </View>
      <Points title="To make it stronger" points={points ?? []} tone="amber" />
      {showImproved && feedback.improvedAnswer ? <Copyable title="A stronger version" text={feedback.improvedAnswer} /> : null}
    </View>
  );
}

/** A small icon line under a question: what it tests, or a tip. */
function MetaLine({ icon, text, tint }: { icon: Icon; text: string; tint: string }) {
  const palette = usePalette();
  return (
    <View style={styles.metaLine}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={tint} size={14} style={styles.metaIcon} />
      <Text style={[styles.meta, { color: palette.textSecondary }]}>{text}</Text>
    </View>
  );
}

/**
 * A practice question as Firm Prep lists it: the question, what it tests and a tip. Tap it
 * to answer, then have the answer marked out of 10.
 */
export function AnswerCard({
  index,
  question,
  whatTheyTest,
  tip,
  company,
}: {
  index: number;
  question: string;
  whatTheyTest?: string;
  tip?: string;
  company: string;
}) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const { run, busy, error } = useRun();

  async function mark() {
    const result = await run(() => scoreAnswer(company, question, answer));
    if (result) setFeedback(result);
  }

  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[
          `Question ${index}: ${question}`,
          whatTheyTest ? `Testing: ${whatTheyTest}` : null,
          tip ? `Tip: ${tip}` : null,
        ]
          .filter(Boolean)
          .join('. ')}
        accessibilityHint={open ? 'Closes the answer box' : 'Opens a box to answer it and get feedback'}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.head, pressed && { opacity: 0.7 }]}>
        <View style={styles.headText}>
          <Text style={[styles.question, { color: palette.text }]}>{`${index}. ${question}`}</Text>
          {whatTheyTest ? (
            <MetaLine icon={{ ios: 'target', android: 'target' }} text={whatTheyTest} tint={palette.tint} />
          ) : null}
          {tip ? <MetaLine icon={{ ios: 'lightbulb.fill', android: 'lightbulb' }} text={tip} tint={palette.warning} /> : null}
        </View>
        <SymbolView
          name={open ? { ios: 'xmark', android: 'close', web: 'close' } : { ios: 'square.and.pencil', android: 'edit', web: 'edit' }}
          tintColor={palette.tint}
          size={18}
          style={styles.toggle}
        />
      </Pressable>
      {open ? (
        <>
          <Field
            label="Your answer"
            multiline
            minHeight={140}
            placeholder="Type your answer as you would say it in the interview. The keyboard's mic works too."
            value={answer}
            onChangeText={setAnswer}
            hint={canScore(answer) ? undefined : `At least ${MIN_ANSWER_CHARS} characters, a few sentences.`}
          />
          <Button
            label="Get feedback"
            icon={{ ios: 'sparkles', android: 'auto_awesome' }}
            busy={busy}
            disabled={!canScore(answer)}
            onPress={() => void mark()}
          />
          <Note text={error} tone="error" />
          {feedback ? <FeedbackView feedback={feedback} /> : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  headText: {
    flex: 1,
    gap: Spacing.two,
  },
  toggle: {
    marginTop: 2,
  },
  question: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  metaIcon: {
    marginTop: 3,
  },
  meta: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  feedback: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  verdict: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
});
