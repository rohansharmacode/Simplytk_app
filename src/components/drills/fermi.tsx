import { useRef, useState, type ComponentRef, type Ref } from 'react';
import { Keyboard, ScrollView, StyleSheet, TextInput as NativeTextInput, View } from 'react-native';

import {
  bestLine,
  marketStyles as s,
  OptionChips,
  PlayBar,
  PracticeScreen,
  PrimaryButton,
  ResultCard,
} from '@/components/drills/make-market-parts';
import { KeyboardRoom } from '@/components/keyboard-room';
import { Text, TextInput } from '@/components/text';
import { Readable } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { SITE_GAMES, UNRANKED_SETUP_LINE } from '@/lib/drills/ranked';
import {
  FERMI_QUESTION_CHOICES,
  FERMI_RANKED,
  FERMI_SECOND_CHOICES,
  fermiSummary,
  fermiVariant,
  formatNumber,
  inWords,
  parseBound,
} from '@/lib/drills/fermi';
import { drawFermiQuestions, scoreFermiAnswer, type FermiQuestion } from '@/lib/drills/site/fermi-game';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

const SLUG = 'fermi';

type Phase = 'setup' | 'answering' | 'revealed' | 'finished';

type Finished = { score: number; captures: number; questions: number; newBest: boolean; best: number | null };

export function FermiDrill() {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'answering' || phase === 'revealed');
  const [questionCount, setQuestionCount] = useState<number>(FERMI_RANKED.questions);
  const [seconds, setSeconds] = useState<number>(FERMI_RANKED.seconds);
  // The setup a run was started with; the chips only change the next run.
  const [run, setRun] = useState<{ questions: number; seconds: number }>({ ...FERMI_RANKED });
  const site = useSiteScore();
  const [questions, setQuestions] = useState<FermiQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const [score, setScore] = useState(0);
  const [captures, setCaptures] = useState(0);
  const [last, setLast] = useState({ captured: false, points: 0 });
  const [deadline, setDeadline] = useState<number | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const highRef = useRef<ComponentRef<typeof NativeTextInput>>(null);

  const question = questions[index];
  const best = getBestScore(SLUG, fermiVariant(questionCount, seconds));
  const lowValue = parseBound(low);
  const highValue = parseBound(high);
  const canLock = !Number.isNaN(lowValue) && !Number.isNaN(highValue);

  const openQuestion = (time: number) => {
    setLow('');
    setHigh('');
    setDeadline(Date.now() + time * 1000);
    setPhase('answering');
  };

  // One finish per run: a second tap on the last Next before the re-render must not post the score twice.
  const finishedRef = useRef(false);

  const start = () => {
    finishedRef.current = false;
    setRun({ questions: questionCount, seconds });
    setQuestions(drawFermiQuestions(questionCount));
    setIndex(0);
    setScore(0);
    setCaptures(0);
    setFinished(null);
    openQuestion(seconds);
  };

  const reveal = (lowBound: number, highBound: number) => {
    if (!question || phase !== 'answering') return;
    Keyboard.dismiss();
    // Locked in after the deadline, before the clock's timer fired: still out of time.
    const late = deadline !== null && Date.now() >= deadline;
    const result = late
      ? scoreFermiAnswer(question, Number.NaN, Number.NaN)
      : scoreFermiAnswer(question, lowBound, highBound);
    setLast(result);
    if (result.captured) {
      setCaptures((n) => n + 1);
      hapticCorrect();
    } else {
      hapticWrong();
    }
    setScore((n) => n + result.points);
    setDeadline(null);
    setPhase('revealed');
  };

  // Out of time is a miss, whatever was typed (as on the site).
  const secondsLeft = Math.ceil(
    useCountdown({ ms: run.seconds * 1000, endsAt: phase === 'answering' ? deadline : null, stepMs: 1000 }, () =>
      reveal(Number.NaN, Number.NaN),
    ) / 1000,
  );

  const next = () => {
    if (index + 1 >= questions.length) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const variant = fermiVariant(run.questions, run.seconds);
      const newBest = recordScore(SLUG, variant, score);
      // The site ranks its own setup only: that many questions at that many seconds.
      if (run.questions === FERMI_RANKED.questions && run.seconds === FERMI_RANKED.seconds) {
        site.submitScore(SITE_GAMES.fermi, Math.max(0, score));
      } else {
        site.keepLocal(UNRANKED_SETUP_LINE);
      }
      setFinished({ score, captures, questions: questions.length, newBest, best: getBestScore(SLUG, variant) });
      hapticFinished();
      setPhase('finished');
      return;
    }
    setIndex((i) => i + 1);
    openQuestion(run.seconds);
  };

  if ((phase === 'answering' || phase === 'revealed') && question) {
    const answering = phase === 'answering';
    return (
      <View style={[s.flex, { backgroundColor: palette.background }]}>
        <PlayBar
          items={[
            { label: 'Question', value: `${index + 1}/${questions.length}` },
            { label: 'Time', value: answering ? `${secondsLeft}s` : '·' },
            { label: 'Score', value: String(score) },
          ]}
          fraction={answering ? secondsLeft / run.seconds : undefined}
        />
        <KeyboardRoom>
          <ScrollView
            style={s.flex}
            contentContainerStyle={[s.play, Readable]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets>
            <View style={s.centre}>
              <Text style={[s.headline, { color: palette.text }]} accessibilityRole="header">
                {question.prompt}?
              </Text>
              <Text style={[s.note, { color: palette.textSecondary }]}>In {question.unit}</Text>
            </View>

            {answering ? (
              <View style={s.stack}>
                <View style={s.inputs}>
                  <Bound
                    label="Lower bound"
                    value={low}
                    onChange={setLow}
                    autoFocus
                    onSubmit={() => highRef.current?.focus()}
                  />
                  <Bound
                    label="Upper bound"
                    value={high}
                    onChange={setHigh}
                    inputRef={highRef}
                    onSubmit={() => canLock && reveal(lowValue, highValue)}
                  />
                </View>
                <PrimaryButton label="Lock in" disabled={!canLock} onPress={() => reveal(lowValue, highValue)} />
              </View>
            ) : (
              <View style={[s.centre, s.stack]} accessibilityLiveRegion="polite">
                <Text style={[s.body, s.centered, { color: palette.textSecondary }]}>
                  Answer{' '}
                  <Text style={{ color: palette.text, fontWeight: '700' }}>
                    {formatNumber(question.answer)} {question.unit}
                  </Text>
                </Text>
                <Text style={[s.mid, { color: last.captured ? palette.success : palette.danger }]}>
                  {last.captured ? `Captured · +${last.points}` : 'Missed · +0'}
                </Text>
                <PrimaryButton
                  label={index + 1 >= questions.length ? 'See results' : 'Next question'}
                  onPress={next}
                />
              </View>
            )}
          </ScrollView>
        </KeyboardRoom>
      </View>
    );
  }

  const ranked = questionCount === FERMI_RANKED.questions && seconds === FERMI_RANKED.seconds;
  return (
    <PracticeScreen
      result={
        finished ? (
          <ResultCard
            caption="Final score"
            value={String(finished.score)}
            lines={[fermiSummary(finished.captures, finished.questions), ...(site.line ? [site.line] : [])]}
            bestLine={bestLine(finished.newBest, finished.best !== null ? String(finished.best) : null)}
            newBest={finished.newBest}
          />
        ) : undefined
      }
      intro="Estimate with a 90% confidence interval. 500 questions from trading and consulting interviews."
      rules={[
        "Give bounds you're 90% sure contain the answer. Tighter captures score more.",
        'A capture scores up to 100, less 25 for each tenfold of width. A miss scores 0.',
        'Out of time counts as a miss.',
      ]}
      bestNote={best !== null ? `Your best at this setup: ${best}` : 'No score at this setup yet'}
      startLabel={phase === 'finished' ? 'Play again' : 'Start'}
      onStart={start}>
      <OptionChips
        caption="Questions"
        options={FERMI_QUESTION_CHOICES.map((n) => ({ value: n, label: String(n) }))}
        value={questionCount}
        onChange={setQuestionCount}
      />
      <OptionChips
        caption="Time per question"
        options={FERMI_SECOND_CHOICES.map((n) => ({ value: n, label: `${n}s` }))}
        value={seconds}
        onChange={setSeconds}
        note={
          ranked
            ? 'The ranked setup on the site.'
            : `The site ranks ${FERMI_RANKED.questions} questions at ${FERMI_RANKED.seconds}s.`
        }
      />
    </PracticeScreen>
  );
}

function Bound({
  label,
  value,
  onChange,
  onSubmit,
  autoFocus,
  inputRef,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
  autoFocus?: boolean;
  inputRef?: Ref<ComponentRef<typeof NativeTextInput>>;
}) {
  const palette = usePalette();
  const parsed = parseBound(value);
  // Long runs of zeros are easy to miscount, so the number shows grouped and in words.
  const words = inWords(parsed);
  const grouped = formatNumber(parsed);
  return (
    <View style={s.field}>
      <Text style={[s.note, { color: palette.textSecondary }]}>{label}</Text>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChange}
        autoFocus={autoFocus}
        keyboardType="decimal-pad"
        inputMode="decimal"
        returnKeyType={autoFocus ? 'next' : 'done'}
        submitBehavior={autoFocus ? 'submit' : 'blurAndSubmit'}
        onSubmitEditing={onSubmit}
        accessibilityLabel={label}
        selectionColor={palette.tint}
        style={[s.input, local.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
      />
      <Text style={[s.note, s.centered, local.preview, { color: palette.textSecondary }]} numberOfLines={2}>
        {grouped && grouped !== value ? grouped : ' '}
        {words ? `\n${words}` : ''}
      </Text>
    </View>
  );
}

const local = StyleSheet.create({
  // Answers run to thirteen digits, so the bounds use a smaller size than a price.
  input: {
    fontSize: 20,
  },
  preview: {
    minHeight: 36,
  },
});
