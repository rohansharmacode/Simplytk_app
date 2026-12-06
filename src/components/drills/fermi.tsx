import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import {
  ChoiceRow,
  DrillScroll,
  Lobby,
  ResultCard,
  RunHeader,
  kitStyles,
  useCountdown,
} from '@/components/drills/oa-kit';
import { Button } from '@/components/ui';
import { Text, TextInput } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import {
  FERMI_QUESTION_CHOICES,
  FERMI_SECOND_CHOICES,
  fermiVariant,
  formatFermiNumber,
  parseBound,
} from '@/lib/oa/drills';
import {
  drawFermiQuestions,
  FERMI_GAME_QUESTIONS,
  FERMI_QUESTION_SECONDS,
  scoreFermiAnswer,
  type FermiQuestion,
} from '@/lib/oa/fermi-game';

const SLUG = 'fermi';

type Outcome = { score: number; captures: number; count: number; ranked: boolean; newBest: boolean; variant: string };

/**
 * Fermi estimation (simplytk.com/fermi): order-of-magnitude questions answered with a 90%
 * confidence interval. A capture scores on how tight the interval is, on a log scale.
 */
export function FermiDrill() {
  const palette = usePalette();
  const [questions, setQuestions] = useState<number>(FERMI_GAME_QUESTIONS);
  const [seconds, setSeconds] = useState<number>(FERMI_QUESTION_SECONDS);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const ranked = questions === FERMI_GAME_QUESTIONS && seconds === FERMI_QUESTION_SECONDS;
  const variant = fermiVariant(questions, seconds);
  const best = getBestScore(SLUG, variant);

  if (playing) {
    return (
      <Game
        key={run}
        count={questions}
        seconds={seconds}
        onFinish={(score, captures) => {
          const newBest = recordScore(SLUG, variant, Math.max(0, score));
          hapticFinished();
          setOutcome({ score, captures, count: questions, ranked, newBest, variant });
          setPlaying(false);
        }}
      />
    );
  }

  return (
    <DrillScroll>
      {outcome ? (
        <ResultCard
          caption="Final score"
          value={outcome.score}
          lines={[
            `Captured ${outcome.captures}/${outcome.count}. Calibrated intervals catch about 9 in 10.`,
            ...(outcome.ranked ? [] : ['Unranked on the site: only the standard setup saves there.']),
          ]}
          newBest={outcome.newBest}
          best={getBestScore(SLUG, outcome.variant)}
        />
      ) : null}
      <Lobby
        heading={outcome ? 'Go again' : 'Fermi Estimation'}
        intro="Estimate with a 90% confidence interval. 500 questions from trading and consulting interviews."
        rules={[
          'Give bounds you’re 90% sure contain the answer. Tighter captures score more.',
          'A capture scores 100 less 25 for every order of magnitude of width, at least 5. A miss scores 0.',
          `Only ${FERMI_GAME_QUESTIONS} questions at ${FERMI_QUESTION_SECONDS}s is ranked on the site.`,
        ]}
        best={best !== null ? `Your best with this setup: ${best}` : 'No score with this setup yet'}
        startLabel={outcome ? 'Play again' : 'Start'}
        onStart={() => {
          setOutcome(null);
          setRun((n) => n + 1);
          setPlaying(true);
        }}
        settings={
          <View style={styles.settings}>
            <ChoiceRow
              label="Questions"
              options={FERMI_QUESTION_CHOICES}
              value={questions as (typeof FERMI_QUESTION_CHOICES)[number]}
              onChange={setQuestions}
            />
            <ChoiceRow
              label="Time per question"
              options={FERMI_SECOND_CHOICES}
              value={seconds as (typeof FERMI_SECOND_CHOICES)[number]}
              onChange={setSeconds}
              format={(s) => `${s}s`}
            />
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              {ranked ? 'The ranked setup.' : `Only ${FERMI_GAME_QUESTIONS} questions at ${FERMI_QUESTION_SECONDS}s is ranked.`}
            </Text>
          </View>
        }
      />
    </DrillScroll>
  );
}

function Game({
  count,
  seconds,
  onFinish,
}: {
  count: number;
  seconds: number;
  onFinish: (score: number, captures: number) => void;
}) {
  const palette = usePalette();
  const [questions] = useState<FermiQuestion[]>(() => drawFermiQuestions(count));
  const [index, setIndex] = useState(0);
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const [score, setScore] = useState(0);
  const [captures, setCaptures] = useState(0);
  const [revealed, setRevealed] = useState<{ points: number; captured: boolean } | null>(null);
  const [deadline, setDeadline] = useState<number | null>(() => Date.now() + seconds * 1000);
  const highRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const question = questions[index];

  const reveal = (lowValue: number, highValue: number) => {
    if (!question || revealed) return;
    const result = scoreFermiAnswer(question, lowValue, highValue);
    if (result.captured) {
      hapticCorrect();
      setCaptures((n) => n + 1);
    } else {
      hapticWrong();
    }
    setScore((s) => s + result.points);
    setRevealed(result);
    setDeadline(null);
  };

  // Out of time: whatever is typed is not locked in, so the question scores nothing.
  const secondsLeft = useCountdown(deadline, () => reveal(Number.NaN, Number.NaN));

  const next = () => {
    if (index + 1 >= questions.length) {
      onFinish(score, captures);
      return;
    }
    setIndex(index + 1);
    setLow('');
    setHigh('');
    setRevealed(null);
    setDeadline(Date.now() + seconds * 1000);
  };

  if (!question) return null;
  const canLock = low.trim() !== '' && high.trim() !== '';

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <RunHeader
        left={`Question ${index + 1}/${questions.length} · Score ${score}`}
        seconds={revealed ? 0 : secondsLeft}
        total={seconds}
        short
      />
      <ScrollView contentContainerStyle={kitStyles.board} keyboardShouldPersistTaps="handled">
        <Text style={[styles.prompt, { color: palette.text }]} accessibilityRole="header">
          {question.prompt}?
        </Text>
        <Text style={[styles.unit, { color: palette.textSecondary }]}>In {question.unit}</Text>

        {revealed ? (
          <View style={styles.reveal} accessibilityLiveRegion="polite">
            <Text style={[styles.small, { color: palette.textSecondary }]}>
              Answer{' '}
              <Text style={[styles.strong, Tabular, { color: palette.text }]}>
                {formatFermiNumber(question.answer)} {question.unit}
              </Text>
            </Text>
            <Text style={[styles.verdict, Tabular, { color: revealed.captured ? palette.success : palette.danger }]}>
              {revealed.captured ? `Captured · +${revealed.points}` : 'Missed · +0'}
            </Text>
            <Button label={index + 1 >= questions.length ? 'See results' : 'Next question'} onPress={next} />
          </View>
        ) : (
          <>
            <View style={styles.bounds}>
              <Bound label="Lower bound" value={low} onChange={setLow} autoFocus onSubmit={() => highRef.current?.focus()} />
              <Bound
                label="Upper bound"
                value={high}
                onChange={setHigh}
                inputRef={highRef}
                onSubmit={() => canLock && reveal(parseBound(low), parseBound(high))}
              />
            </View>
            <Button label="Lock in" disabled={!canLock} onPress={() => reveal(parseBound(low), parseBound(high))} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Bound({
  label,
  value,
  onChange,
  autoFocus,
  onSubmit,
  inputRef,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  onSubmit: () => void;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
}) {
  const palette = usePalette();
  return (
    <View style={styles.flex}>
      <Text style={[styles.label, { color: palette.textSecondary }]}>{label}</Text>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/[^0-9.,eE]/g, '').slice(0, 24))}
        autoFocus={autoFocus}
        keyboardType="decimal-pad"
        inputMode="decimal"
        returnKeyType="next"
        onSubmitEditing={onSubmit}
        autoComplete="off"
        autoCorrect={false}
        accessibilityLabel={label}
        selectionColor={palette.tint}
        style={[styles.input, Tabular, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  settings: {
    gap: Spacing.four,
  },
  small: {
    fontSize: 14,
    textAlign: 'center',
  },
  prompt: {
    marginTop: Spacing.four,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  unit: {
    fontSize: 14,
    textAlign: 'center',
  },
  bounds: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.four,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  input: {
    minHeight: 48,
    fontSize: 18,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.small,
  },
  reveal: {
    marginTop: Spacing.five,
    alignItems: 'stretch',
    gap: Spacing.four,
  },
  strong: {
    fontWeight: '700',
  },
  verdict: {
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
});
