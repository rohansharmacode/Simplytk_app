import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, View, TextInput as NativeTextInput } from 'react-native';

import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Group, Kicker, Row } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';
import {
  QUIZ_DIRECTIONS,
  QUIZ_LENGTHS,
  QUIZ_SCOPES,
  advanceRound,
  currentQuestion,
  markRound,
  missedElements,
  pickQuestions,
  quizLengthLabel,
  quizPrompt,
  roundFinished,
  shuffled,
  startRound,
  type ChemicalElement,
  type QuizDirection,
  type QuizRound,
  type QuizScope,
} from '@/lib/science/periodic-table';

/**
 * The symbol quiz, as on simplytk.com: a symbol is shown and the name is typed, or the
 * reverse. Typed, not multiple choice, because the exam asks for the name cold and spelling
 * it is half of knowing it. What comes up and what is right are in the lib.
 */
export function ElementQuiz() {
  const palette = usePalette();
  const [scope, setScope] = useState<QuizScope>('first-20');
  const [direction, setDirection] = useState<QuizDirection>('symbol-to-name');
  const [length, setLength] = useState(10);
  const [round, setRound] = useState<QuizRound | null>(null);
  const [answer, setAnswer] = useState('');
  const input = useRef<ComponentRef<typeof NativeTextInput>>(null);

  const finished = round !== null && roundFinished(round);
  const current = round ? currentQuestion(round) : null;
  const index = round?.index;
  const marked = round?.marked ?? null;

  // A new question puts the cursor back in the box.
  useEffect(() => {
    if (index !== undefined && !finished && marked === null) input.current?.focus();
  }, [index, finished, marked]);

  const begin = (questions: ChemicalElement[]) => {
    setAnswer('');
    setRound(startRound(questions));
  };

  const check = () => {
    if (!round) return;
    const next = markRound(round, direction, answer);
    if (next === round || !next.marked) return;
    if (next.marked.correct) hapticCorrect();
    else hapticWrong();
    setRound(next);
  };

  const advance = () => {
    if (!round) return;
    const next = advanceRound(round);
    if (roundFinished(next)) hapticFinished();
    setAnswer('');
    setRound(next);
  };

  if (!round) {
    return (
      <Card>
        <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
          Learn the symbols
        </Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Type each answer. Either spelling is accepted where two are in use (aluminium or aluminum, sulfur or
          sulphur), and capitals do not matter.
        </Text>
        <Choices label="Which elements">
          {QUIZ_SCOPES.map((option) => (
            <Chip key={option.id} label={option.label} selected={scope === option.id} onPress={() => setScope(option.id)} />
          ))}
        </Choices>
        <Choices label="You are shown">
          {QUIZ_DIRECTIONS.map((option) => (
            <Chip
              key={option.id}
              label={option.label}
              selected={direction === option.id}
              onPress={() => setDirection(option.id)}
            />
          ))}
        </Choices>
        <Choices label="How many">
          {QUIZ_LENGTHS.map((option) => (
            <Chip
              key={option.label}
              label={quizLengthLabel(option.id, scope)}
              selected={length === option.id}
              onPress={() => setLength(option.id)}
            />
          ))}
        </Choices>
        <Button label="Start" onPress={() => begin(pickQuestions(scope, length))} />
      </Card>
    );
  }

  if (finished) {
    const { tally } = round;
    const missed = missedElements(tally);
    return (
      <>
        <Card>
          <Kicker>Round over</Kicker>
          <Text accessibilityRole="header" style={[styles.result, Tabular, { color: palette.text }]}>
            {tally.correct}/{tally.asked}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            Longest run of right answers: {tally.bestStreak}.{missed.length === 0 ? ' Nothing missed.' : ''}
          </Text>
          {missed.length > 0 ? <Button label="Try the missed ones again" onPress={() => begin(shuffled(missed))} /> : null}
          <Button
            variant={missed.length > 0 ? 'secondary' : 'primary'}
            label="New round"
            icon={{ ios: 'arrow.counterclockwise', android: 'refresh' }}
            onPress={() => begin(pickQuestions(scope, length))}
          />
          <Button variant="secondary" label="Change the settings" onPress={() => setRound(null)} />
        </Card>
        {missed.length > 0 ? (
          <View style={styles.section}>
            <Kicker>Missed</Kicker>
            <Group>
              {missed.map((element) => (
                <Row
                  key={element.number}
                  leading={<SymbolTile symbol={element.symbol} />}
                  title={element.name}
                  subtitle={`Atomic number ${element.number}`}
                />
              ))}
            </Group>
          </View>
        ) : null}
      </>
    );
  }

  if (!current) return null;
  const { tally } = round;
  const wantsName = direction === 'symbol-to-name';
  const last = round.index === round.questions.length - 1;

  return (
    <Card>
      <View style={styles.status}>
        <Text style={[styles.meta, Tabular, { color: palette.textSecondary }]}>
          Question {round.index + 1} of {round.questions.length}
        </Text>
        <Text style={[styles.meta, Tabular, { color: palette.textSecondary }]}>
          Score {tally.correct}/{tally.asked} · Streak {tally.streak}
        </Text>
      </View>

      <View style={styles.prompt}>
        <Kicker>{wantsName ? 'Which element is this?' : 'What is the symbol for'}</Kicker>
        <Text
          accessibilityRole="header"
          style={[wantsName ? styles.promptSymbol : styles.promptName, { color: palette.text }]}
          adjustsFontSizeToFit
          numberOfLines={1}>
          {quizPrompt(current, direction)}
        </Text>
      </View>

      <TextInput
        ref={input}
        accessibilityLabel={wantsName ? 'Element name' : 'Element symbol'}
        value={answer}
        onChangeText={setAnswer}
        editable={marked === null}
        autoComplete="off"
        autoCapitalize={wantsName ? 'none' : 'words'}
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={marked === null ? check : advance}
        placeholder={wantsName ? 'Name' : 'Symbol'}
        placeholderTextColor={palette.faint}
        style={[styles.input, { backgroundColor: palette.raised, color: palette.text }]}
      />

      {marked ? (
        <View accessibilityLiveRegion="polite" style={styles.feedback}>
          <SymbolView
            name={
              marked.correct
                ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                : { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' }
            }
            tintColor={marked.correct ? palette.success : palette.danger}
            size={20}
          />
          <Text style={[styles.feedbackText, { color: palette.text }]}>
            <Text style={styles.strong}>{marked.correct ? 'Correct.' : 'Not this time.'}</Text> {current.symbol} is{' '}
            {current.name.toLowerCase()}.
          </Text>
        </View>
      ) : null}

      {marked ? (
        <Button label={last ? 'See the result' : 'Next'} onPress={advance} />
      ) : (
        <Button label="Check" disabled={answer.trim() === ''} onPress={check} />
      )}
      <Button variant="secondary" label="End the round" onPress={() => setRound(null)} />
    </Card>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View accessibilityLabel={label} style={styles.choices}>
      <Kicker>{label}</Kicker>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

function SymbolTile({ symbol }: { symbol: string }) {
  const palette = usePalette();
  return (
    <View style={[styles.tile, { backgroundColor: palette.tintSoft }]}>
      <Text style={[styles.tileText, { color: palette.tint }]}>{symbol}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  choices: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  result: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -1.5,
  },
  section: {
    gap: Spacing.two,
  },
  status: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  meta: {
    fontSize: 13,
  },
  prompt: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  promptSymbol: {
    fontSize: 64,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -1,
  },
  promptName: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  input: {
    height: 50,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.four,
    fontSize: 18,
  },
  feedback: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  feedbackText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  strong: {
    fontWeight: '700',
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
