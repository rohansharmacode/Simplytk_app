import { useFocusEffect, usePreventRemove } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Field, Note } from '@/components/ai-tool';
import { ToggleRow } from '@/components/community';
import { LoadState } from '@/components/load-state';
import { NumberPad, type PadKey } from '@/components/number-pad';
import { Text } from '@/components/text';
import { Dice, NumberBox, RoundSteps, Specimen, StyleCard } from '@/components/tools/quant-interview-parts';
import { QuantReportView } from '@/components/tools/quant-interview-report';
import {
  Button,
  Card,
  GlassButton,
  Group,
  Hero,
  Kicker,
  onHero,
  Row,
  Screen,
  SectionHeader,
  Segmented,
  Title,
  type Icon,
} from '@/components/ui';
import { MonoFont, Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { useSpeech } from '@/hooks/use-speech';
import { formatClock, quotaLine, tierNote } from '@/lib/ai-tools';
import { applyKey } from '@/lib/daily/answers';
import { hapticFinished } from '@/lib/haptics';
import {
  addQuote,
  addToLog,
  answerCap,
  anythingMarked,
  canMark,
  EMPTY_MARKET,
  finalAnswer,
  finalAnswerNote,
  followUpClock,
  formatBand,
  HISTORY_SHOWN,
  intervalNote,
  MARKET_EXPLAIN_LINE,
  marketOpeningLine,
  mathsAnswer,
  mathsResultLine,
  MIN_TRANSCRIPT_CHARS,
  nextMarketLine,
  NO_ANSWER_LINE,
  QUANT_READINESS_LABELS,
  QUANT_ROUND_DRILLS,
  QUANT_ROUND_KINDS,
  QUANT_ROUND_LABELS,
  QUANT_ROUND_SPECIMENS,
  QUANT_ROUND_TESTS,
  questionsOf,
  questionText,
  quotaUsedUp,
  quoteFrom,
  readinessTone,
  secondsUsed,
  splitLengthLabel,
  stepAfterItem,
  stepAfterRound,
  typedInterval,
  type QuantLogEntry,
  type QuantMarketLog,
  type QuantStep,
} from '@/lib/quant-interview';
import {
  finishQuantInterview,
  getQuantAnswers,
  getQuantInterview,
  quoteQuantMarket,
  startQuantInterview,
  submitQuantAnswer,
  submitQuantMaths,
  type MathsMark,
  type QuantLength,
  type QuantModelAnswer,
  type QuantReport,
  type QuantRound,
  type QuantRoundKind,
  type QuantSession,
} from '@/lib/quant-interview-api';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

type Stage =
  | 'setup'
  | 'intro'
  | 'round_intro'
  | 'maths'
  | 'question'
  | 'market'
  | 'marking'
  | 'reply'
  | 'finishing'
  | 'report';

type Part = 'answer' | 'follow_up';

/** A number box typed on the keypad. */
type Box = 'final' | 'low' | 'high' | 'bid' | 'ask';

const VOICE_KEY = 'quant-interview:voice';

const ROUND_ICONS: Record<QuantRoundKind, Icon> = {
  mental_maths: { ios: 'timer', android: 'timer' },
  probability: { ios: 'dice', android: 'casino' },
  market_making: { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  estimation: { ios: 'ruler', android: 'straighten' },
  behavioural: { ios: 'bubble.left', android: 'chat_bubble' },
};

function readVoicePref(): boolean {
  try {
    return Storage.getItemSync(VOICE_KEY) !== '0';
  } catch {
    return true;
  }
}

function storeVoicePref(on: boolean) {
  try {
    Storage.setItemSync(VOICE_KEY, on ? '1' : '0');
  } catch {
    // The switch still works for this visit.
  }
}

function messageOf(failure: unknown): string {
  return failure instanceof Error ? failure.message : String(failure);
}

/**
 * A clock counting down from `start(seconds)` to zero, then `onTimeout` once. It reads the
 * wall clock, so time away from the app counts, as it would in the room.
 */
function useCountdown(onTimeout: () => void) {
  const [left, setLeft] = useState(0);
  const [deadline, setDeadline] = useState<number | null>(null);
  const leftRef = useRef(0);
  const startedAt = useRef(0);
  const timeout = useRef(onTimeout);

  useEffect(() => {
    timeout.current = onTimeout;
  });

  useEffect(() => {
    if (deadline === null) return;
    let fired = false;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      leftRef.current = remaining;
      setLeft(remaining);
      if (remaining === 0 && !fired) {
        fired = true;
        setDeadline(null);
        timeout.current();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);

  const start = useCallback((seconds: number) => {
    const now = Date.now();
    startedAt.current = now;
    leftRef.current = seconds;
    setLeft(seconds);
    setDeadline(now + seconds * 1000);
  }, []);

  const stop = useCallback(() => setDeadline(null), []);

  /** Runs on from where it stopped, or for `fallback` seconds if it had run out. */
  const resume = useCallback((fallback: number) => {
    const seconds = leftRef.current > 0 ? leftRef.current : fallback;
    leftRef.current = seconds;
    setLeft(seconds);
    setDeadline(Date.now() + seconds * 1000);
  }, []);

  const used = useCallback((cap: number) => secondsUsed(startedAt.current, Date.now(), cap), []);

  return { left, running: deadline !== null, start, stop, resume, used };
}

/**
 * The quant interviewer: a first-round trading interview, round by round. A mental maths
 * sprint on the keypad, probability questions with follow-ups, a dice market, an estimate
 * with a range to bet on and the behavioural round, each marked by the site, then a report.
 * The interviewer reads each question aloud with the phone's voice; answers are typed or
 * dictated with the keyboard's mic. Numbers go in on the app's keypad.
 */
export default function QuantInterviewScreen() {
  const palette = usePalette();
  const { data, error: loadError, missing, refreshing, refresh, reload } = useLoad(getQuantInterview);

  const [styleId, setStyleId] = useState('general');
  const [length, setLength] = useState<QuantLength>('full');
  const [voiceOn, setVoiceOn] = useState(readVoicePref);
  const speech = useSpeech(voiceOn);

  const [stage, setStage] = useState<Stage>('setup');
  const [interview, setInterview] = useState<QuantSession | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [itemIndex, setItemIndex] = useState(0);
  const [part, setPart] = useState<Part>('answer');
  const [followUp, setFollowUp] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [quoting, setQuoting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // What the student has typed for the question on screen.
  const [typed, setTyped] = useState('');
  const [final, setFinal] = useState('');
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const [bid, setBid] = useState('');
  const [ask, setAsk] = useState('');
  const [box, setBox] = useState<Box | null>(null);
  const [mathsValue, setMathsValue] = useState('');
  const [mathsIndex, setMathsIndex] = useState(0);
  const mathsAnswers = useRef<(number | null)[]>([]);

  // What has been marked, for the report.
  const [log, setLog] = useState<QuantLogEntry[]>([]);
  const [mathsMark, setMathsMark] = useState<MathsMark | null>(null);
  const [market, setMarket] = useState<QuantMarketLog>(EMPTY_MARKET);
  const [faces, setFaces] = useState<(number | null)[]>([]);
  const [report, setReport] = useState<QuantReport | null>(null);
  const [answers, setAnswers] = useState<{ id: string; list: QuantModelAnswer[] } | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);

  /**
   * Each step of the interview takes a new turn. Work that finishes after the student has
   * moved on (a line read aloud, a mark coming back) checks its turn and stops.
   */
  const flow = useRef(0);
  const turn = () => ++flow.current;
  const isCurrent = (gen: number) => gen === flow.current;
  useEffect(
    () => () => {
      flow.current += 1;
    },
    [],
  );

  useFocusEffect(hideSplash);

  const round: QuantRound | null = interview?.rounds[roundIndex] ?? null;
  const item = questionsOf(round)[itemIndex] ?? null;
  const styleOptions = data?.styles ?? [];
  const chosen = styleOptions.find((s) => s.id === styleId) ?? styleOptions[0] ?? null;
  const interviewStyle = interview ? styleOptions.find((s) => s.id === interview.style) : undefined;
  const lengthLabel = (key: string) => data?.lengths.find((l) => l.key === key)?.label ?? '';
  const inProgress = stage !== 'setup' && stage !== 'report';

  /** What the clock running out does; set below, once the steps are declared. */
  const onTimeout = useRef<() => void>(() => {});
  const clock = useCountdown(() => onTimeout.current());

  // The keyboard and the keypad never show together: typing the answer closes the keypad.
  useEffect(() => {
    const sub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => {
      setBox((current) => (current === 'bid' || current === 'ask' ? current : null));
    });
    return () => sub.remove();
  }, []);

  // Leaving mid-interview asks first: nothing more is marked once the screen closes.
  usePreventRemove(inProgress && !leaving, ({ repeat }) => {
    Alert.alert('Leave the interview?', 'It ends here and nothing more is marked. For a report on what you have answered, end it with the stop button instead.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          turn();
          speech.stop();
          clock.stop();
          setLeaving(true);
          repeat();
        },
      },
    ]);
  });

  async function say(text: string, gen: number): Promise<boolean> {
    await speech.speak(text);
    return isCurrent(gen);
  }

  function resetInputs() {
    setTyped('');
    setFinal('');
    setLow('');
    setHigh('');
    setBid('');
    setAsk('');
    setBox(null);
    setError(null);
  }

  function changeVoice(on: boolean) {
    setVoiceOn(on);
    storeVoicePref(on);
  }

  async function begin() {
    if (!chosen || starting) return;
    const gen = turn();
    setStarting(true);
    setError(null);
    let session: QuantSession;
    try {
      session = await startQuantInterview(chosen.id, length);
    } catch (failure) {
      if (isCurrent(gen)) setError(messageOf(failure));
      return;
    } finally {
      setStarting(false);
    }
    if (!isCurrent(gen)) return;
    resetInputs();
    setInterview(session);
    setRoundIndex(0);
    setItemIndex(0);
    setPart('answer');
    setFollowUp(null);
    setReplyText('');
    setLog([]);
    setMathsMark(null);
    setMarket(EMPTY_MARKET);
    setFaces([]);
    setReport(null);
    setAnswers(null);
    setFinishError(null);
    setLeaving(false);
    setStage('intro');
    // The day's allowance has changed.
    void reload();
    await say(session.opening, gen);
  }

  /** Moves to a round's introduction, the next question, or the report. */
  async function goTo(step: QuantStep, session: QuantSession) {
    const gen = turn();
    if (step.kind === 'finish') {
      void finish(session);
      return;
    }
    const next = session.rounds[step.roundIndex];
    if (!next) {
      void finish(session);
      return;
    }
    resetInputs();
    setRoundIndex(step.roundIndex);
    setPart('answer');
    setFollowUp(null);
    if (step.kind === 'round') {
      setItemIndex(0);
      setStage('round_intro');
      await say(next.intro, gen);
      return;
    }
    const question = questionsOf(next)[step.itemIndex];
    if (!question) {
      void goTo(stepAfterRound(session, step.roundIndex), session);
      return;
    }
    setItemIndex(step.itemIndex);
    setStage('question');
    if (!(await say(question.prompt, gen))) return;
    clock.start(question.seconds);
  }

  /** Into the round after its introduction. */
  async function enterRound() {
    if (!interview || !round) return;
    const gen = turn();
    speech.stop();
    setReplyText('');
    resetInputs();
    if (round.kind === 'mental_maths') {
      mathsAnswers.current = [];
      setMathsIndex(0);
      setMathsValue('');
      setStage('maths');
      clock.start(round.seconds);
      return;
    }
    if (round.kind === 'market_making') {
      setFaces(round.market.faces);
      setMarket(EMPTY_MARKET);
      setBox('bid');
      setStage('market');
      if (!(await say(marketOpeningLine(round.market.faces), gen))) return;
      clock.start(round.market.seconds);
      return;
    }
    const first = round.items[0];
    if (!first) {
      void goTo(stepAfterRound(interview, roundIndex), interview);
      return;
    }
    setItemIndex(0);
    setStage('question');
    if (!(await say(first.prompt, gen))) return;
    clock.start(first.seconds);
  }

  // ---- The sprint ----

  function mathsKey(key: PadKey) {
    setMathsValue((value) => applyKey(value, key, false));
  }

  function mathsNext(skip: boolean) {
    if (stage !== 'maths' || !round || round.kind !== 'mental_maths') return;
    mathsAnswers.current.push(skip ? null : mathsAnswer(mathsValue));
    setMathsValue('');
    if (mathsIndex + 1 >= round.items.length) void sendMaths();
    else setMathsIndex(mathsIndex + 1);
  }

  async function sendMaths() {
    if (!interview || !round || round.kind !== 'mental_maths') return;
    const session = interview;
    const sprint = round;
    const position = roundIndex;
    const gen = turn();
    clock.stop();
    setStage('marking');
    setError(null);
    try {
      const mark = await submitQuantMaths(session.id, sprint.index, mathsAnswers.current, sprint.seconds);
      if (!isCurrent(gen)) return;
      setMathsMark(mark);
      const line = mathsResultLine(mark.correct, mark.attempted);
      setReplyText(line);
      setStage('reply');
      if (!(await say(line, gen))) return;
      void goTo(stepAfterRound(session, position), session);
    } catch (failure) {
      if (!isCurrent(gen)) return;
      setError(messageOf(failure));
      setStage('maths');
    }
  }

  // ---- The market ----

  function quoteKey(key: PadKey) {
    if (box === 'bid') setBid((value) => applyKey(value, key, false));
    else if (box === 'ask') setAsk((value) => applyKey(value, key, false));
  }

  function quoteEnter() {
    if (box === 'bid') setBox('ask');
    else void sendQuote(false);
  }

  async function sendQuote(timedOut: boolean) {
    if (!interview || !round || round.kind !== 'market_making') return;
    const session = interview;
    const game = round;
    const position = roundIndex;
    let quote = { bid: 0, ask: 1, timedOut: true };
    if (!timedOut) {
      const typedQuote = quoteFrom(bid, ask);
      if ('error' in typedQuote) {
        setError(typedQuote.error);
        return;
      }
      quote = { ...typedQuote, timedOut: false };
    }
    const gen = turn();
    clock.stop();
    speech.stop();
    setQuoting(true);
    setError(null);
    try {
      const result = await quoteQuantMarket(session.id, game.index, quote);
      if (!isCurrent(gen)) return;
      setQuoting(false);
      setFaces(result.faces);
      setMarket((before) => addQuote(before, quote, result));
      setBid('');
      setAsk('');
      setBox('bid');
      if (!(await say(result.line, gen))) return;
      if (result.over) {
        void askExplanation(game, position);
        return;
      }
      if (!(await say(nextMarketLine(result.revealed), gen))) return;
      clock.start(game.market.seconds);
    } catch (failure) {
      if (!isCurrent(gen)) return;
      setQuoting(false);
      const message = messageOf(failure);
      if (/market is closed/i.test(message)) {
        // The last quote landed but its reply was lost: on to the explanation.
        void askExplanation(game, position);
        return;
      }
      setError(message);
      // A quote the site would not take: a moment to fix it rather than time out at once.
      if (/bid and a higher offer/i.test(message)) clock.resume(15);
    }
  }

  /** After the last quote: the explanation, marked like the other answers. */
  async function askExplanation(game: Extract<QuantRound, { kind: 'market_making' }>, position: number) {
    const gen = turn();
    resetInputs();
    setRoundIndex(position);
    setPart('answer');
    setFollowUp(null);
    setReplyText('');
    setStage('question');
    if (!(await say(MARKET_EXPLAIN_LINE, gen))) return;
    clock.start(game.market.explainSeconds);
  }

  // ---- Spoken answers ----

  function answerKey(key: PadKey) {
    if (box === 'final') setFinal((value) => applyKey(value, key, true));
    else if (box === 'low') setLow((value) => applyKey(value, key, false));
    else if (box === 'high') setHigh((value) => applyKey(value, key, false));
  }

  function answerEnter() {
    setBox(box === 'low' ? 'high' : null);
  }

  function openBox(next: Box) {
    Keyboard.dismiss();
    setBox(next);
  }

  async function submitAnswer() {
    if (!interview || !round || round.kind === 'mental_maths') return;
    const session = interview;
    const current = round;
    const position = roundIndex;
    const at = itemIndex;
    const asked = part;
    const transcript = typed.trim();
    const prompt = questionText(current, at, asked, followUp);
    const numeric = current.kind === 'probability' && asked === 'answer' && item?.unit ? finalAnswer(final, item.unit) : null;
    const gen = turn();
    const seconds = clock.used(answerCap(current, at, asked));
    clock.stop();
    speech.stop();
    Keyboard.dismiss();
    setBox(null);
    setStage('marking');
    setError(null);
    try {
      const mark = await submitQuantAnswer({
        sessionId: session.id,
        roundIndex: current.index,
        itemIndex: current.kind === 'market_making' ? 0 : at,
        part: asked,
        transcript,
        seconds,
        typed: numeric,
        interval: current.kind === 'estimation' ? typedInterval(low, high) : null,
      });
      if (!isCurrent(gen)) return;
      setLog((before) => addToLog(before, asked, { kind: current.kind, prompt, transcript, mark }));
      setReplyText(mark.interviewerReply);
      setStage('reply');
      if (!(await say(mark.interviewerReply, gen))) return;
      if (mark.followUp && asked === 'answer' && current.kind !== 'market_making') {
        resetInputs();
        setFollowUp(mark.followUp);
        setPart('follow_up');
        setStage('question');
        if (!(await say(mark.followUp, gen))) return;
        clock.start(followUpClock(current));
        return;
      }
      if (current.kind === 'market_making') void goTo(stepAfterRound(session, position), session);
      else void goTo(stepAfterItem(session, position, at), session);
    } catch (failure) {
      if (!isCurrent(gen)) return;
      // Back to the question, to add to the answer and send it again.
      setError(messageOf(failure));
      setStage('question');
    }
  }

  /** The clock ran out with nothing to mark: the interviewer moves on. */
  async function noAnswer() {
    if (!interview || !round) return;
    const session = interview;
    const current = round;
    const position = roundIndex;
    const at = itemIndex;
    const gen = turn();
    Keyboard.dismiss();
    setBox(null);
    setReplyText(NO_ANSWER_LINE);
    setStage('reply');
    if (!(await say(NO_ANSWER_LINE, gen))) return;
    if (current.kind === 'market_making') void goTo(stepAfterRound(session, position), session);
    else void goTo(stepAfterItem(session, position, at), session);
  }

  // ---- The end ----

  async function finish(session: QuantSession) {
    const gen = turn();
    clock.stop();
    speech.stop();
    Keyboard.dismiss();
    setBox(null);
    setFinishError(null);
    setStage('finishing');
    try {
      const result = await finishQuantInterview(session.id);
      if (!isCurrent(gen)) return;
      setReport(result);
      setStage('report');
      hapticFinished();
      void reload();
      getQuantAnswers(session.id).then(
        (list) => setAnswers({ id: session.id, list }),
        () => {},
      );
    } catch (failure) {
      if (!isCurrent(gen)) return;
      setFinishError(messageOf(failure));
    }
  }

  function reset() {
    turn();
    speech.stop();
    clock.stop();
    Keyboard.dismiss();
    resetInputs();
    setInterview(null);
    setReport(null);
    setAnswers(null);
    setFinishError(null);
    setReplyText('');
    setLeaving(false);
    setStage('setup');
  }

  /** Ends early: a report on what was marked, or back to the start. */
  function endEarly() {
    const marked = anythingMarked(log, mathsMark !== null, market);
    Alert.alert(
      'End the interview?',
      marked ? 'You get a report on the answers marked so far.' : 'Nothing has been marked yet, so there is no report.',
      [
        { text: 'Keep going', style: 'cancel' },
        {
          text: 'End',
          style: 'destructive',
          onPress: () => {
            if (interview && marked && !report) void finish(interview);
            else reset();
          },
        },
      ],
    );
  }

  // What the clock running out does, by stage.
  useEffect(() => {
    onTimeout.current = () => {
      if (stage === 'maths') void sendMaths();
      else if (stage === 'market') void sendQuote(true);
      else if (stage === 'question') {
        if (canMark(typed)) void submitAnswer();
        else void noAnswer();
      }
    };
  });

  // ---- What shows ----

  const heading = interview
    ? `${interviewStyle?.label ?? 'Quant interview'} · ${splitLengthLabel(lengthLabel(interview.length)).name || interview.length}`
    : '';
  const title =
    stage === 'setup'
      ? 'Quant interviewer'
      : stage === 'report'
        ? 'Your report'
        : stage !== 'intro' && round
          ? QUANT_ROUND_LABELS[round.kind]
          : 'Interview';
  const timed = stage === 'maths' || stage === 'question' || stage === 'market';

  let step = '';
  if (interview && round) {
    if (stage === 'round_intro') step = `Round ${roundIndex + 1} of ${interview.rounds.length}`;
    else if (stage === 'maths') step = `Question ${mathsIndex + 1}`;
    else if (stage === 'market') step = 'Make a market';
    else if (round.kind === 'market_making') step = 'Your quotes';
    else if (part === 'follow_up') step = 'Follow-up';
    else if (round.kind !== 'mental_maths') step = `Question ${itemIndex + 1} of ${round.items.length}`;
  }

  const actions = inProgress ? (
    <>
      <GlassButton
        icon={voiceOn ? { ios: 'speaker.wave.2', android: 'volume_up' } : { ios: 'speaker.slash', android: 'volume_off' }}
        label={voiceOn ? 'Stop reading questions aloud' : 'Read questions aloud'}
        onPress={() => changeVoice(!voiceOn)}
      />
      {stage !== 'finishing' ? (
        <GlassButton icon={{ ios: 'stop.fill', android: 'stop' }} label="End interview" onPress={endEarly} />
      ) : null}
    </>
  ) : undefined;

  const usedUp = data ? quotaUsedUp(data.quota) : false;
  const length_ = data?.lengths.find((l) => l.key === length);

  return (
    <Screen refreshing={stage === 'setup' && refreshing} onRefresh={stage === 'setup' ? refresh : undefined}>
      <Title eyebrow={stage === 'setup' ? 'Quant interview prep' : heading} title={title} actions={actions} />

      {stage === 'setup' ? (
        <>
          <LoadState
            loaded={!!data}
            error={loadError}
            missing={missing}
            retry={refresh}
            web={{ path: '/quant-interview', title: 'Quant interviewer' }}
          />
          {data ? (
            <>
              <Hero>
                <Kicker color={onHero.secondary}>A first round, rehearsed</Kicker>
                <Text style={styles.heroBody}>
                  A spoken first-round quant interview, marked round by round: arithmetic, probability, a market, an estimate
                  and the behavioural round. Type your answers, or dictate them with the keyboard’s mic.
                </Text>
              </Hero>

              <SectionHeader title="Interview style" />
              {styleOptions.map((option) => (
                <StyleCard key={option.id} style={option} selected={option.id === chosen?.id} onPress={() => setStyleId(option.id)} />
              ))}
              <Note text="Firm names describe the shape of the round as candidates report it." />

              <Card style={styles.card}>
                <Kicker>{chosen ? `${chosen.label} · ${chosen.rounds.length} rounds` : 'Length'}</Kicker>
                {data.lengths.length ? (
                  <Segmented
                    options={data.lengths.map((l) => [l.key as QuantLength, splitLengthLabel(l.label).name] as const)}
                    value={length}
                    onChange={setLength}
                  />
                ) : null}
                {length_ ? <Note text={splitLengthLabel(length_.label).detail} /> : null}
                <ToggleRow
                  title="Interviewer speaks"
                  subtitle="Reads each question aloud with your phone’s voice. Nothing is recorded."
                  value={voiceOn}
                  onChange={changeVoice}
                />
                <Button
                  label="Start the interview"
                  icon={{ ios: 'play.fill', android: 'play_arrow' }}
                  busy={starting}
                  disabled={!chosen || usedUp}
                  onPress={() => void begin()}
                />
                <Note text={error} tone="error" />
                <Note text={quotaLine(data.quota, 'interview')} />
              </Card>

              {data.pass && data.sessions.length ? (
                <>
                  <SectionHeader title="Your interviews" count={Math.min(data.sessions.length, HISTORY_SHOWN)} />
                  <Group>
                    {data.sessions.slice(0, HISTORY_SHOWN).map((saved) => (
                      <Row
                        key={saved.id}
                        icon={{ ios: 'chart.bar.fill', android: 'bar_chart' }}
                        tone={readinessTone(saved.report.readiness)}
                        title={styleOptions.find((s) => s.id === saved.style)?.label ?? 'Quant interview'}
                        subtitle={`${new Date(saved.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · ${QUANT_READINESS_LABELS[saved.report.readiness]}`}
                        pill={{ label: formatBand(saved.report.overall), tone: readinessTone(saved.report.readiness) }}
                      />
                    ))}
                  </Group>
                </>
              ) : null}

              <SectionHeader title="What each round tests" />
              <Group>
                {QUANT_ROUND_KINDS.map((kind) => (
                  <Row
                    key={kind}
                    icon={ROUND_ICONS[kind]}
                    title={QUANT_ROUND_LABELS[kind]}
                    subtitle={`${QUANT_ROUND_SPECIMENS[kind].tag} · ${QUANT_ROUND_DRILLS[kind].label}`}
                    chevron
                    onPress={() => openSitePath(QUANT_ROUND_DRILLS[kind].path, QUANT_ROUND_DRILLS[kind].label)}
                  />
                ))}
              </Group>
            </>
          ) : null}
        </>
      ) : null}

      {interview && inProgress ? (
        <>
          {stage !== 'intro' ? (
            <View style={styles.progress}>
              <RoundSteps rounds={interview.rounds.map((r) => r.kind)} current={roundIndex} />
              <View style={styles.progressRow}>
                <Text style={[styles.step, { color: palette.textSecondary }]}>{step}</Text>
                {speech.speaking ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Stop reading aloud"
                    hitSlop={8}
                    onPress={speech.stop}
                    style={[styles.reading, { backgroundColor: palette.tintSoft }]}>
                    <SymbolView name={{ ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }} tintColor={palette.tint} size={14} />
                    <Text style={[styles.readingText, { color: palette.tint }]}>Skip reading</Text>
                  </Pressable>
                ) : timed ? (
                  <Text
                    accessibilityLabel={`${clock.left} seconds left`}
                    style={[styles.clock, Tabular, { color: clock.left <= 15 && clock.running ? palette.danger : palette.text }]}>
                    {formatClock(clock.left)}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}

          {stage === 'intro' ? (
            <Card style={styles.card}>
              <Kicker>The interviewer</Kicker>
              <Text style={[styles.lead, { color: palette.text }]}>{interview.opening}</Text>
              <Button
                label="Start the first round"
                icon={{ ios: 'arrow.right', android: 'arrow_forward' }}
                onPress={() => void goTo({ kind: 'round', roundIndex: 0 }, interview)}
              />
              <Note text={tierNote(interview.tier)} />
            </Card>
          ) : null}

          {stage === 'round_intro' && round ? (
            <Card style={styles.card}>
              <Said text={replyText} />
              <View style={styles.introRow}>
                <View style={styles.specimen}>
                  <Specimen kind={round.kind} />
                </View>
                <Text style={[styles.lead, styles.flex, { color: palette.text }]}>{round.intro}</Text>
              </View>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>{`What it tests: ${QUANT_ROUND_TESTS[round.kind]}`}</Text>
              <Button label="Ready" icon={{ ios: 'play.fill', android: 'play_arrow' }} onPress={() => void enterRound()} />
            </Card>
          ) : null}

          {stage === 'maths' && round?.kind === 'mental_maths' ? (
            <View style={styles.pane}>
              <Card style={styles.problemCard}>
                <Text
                  accessibilityLabel={`${round.items[mathsIndex]?.text.replace(' x ', ' times ').replace(' / ', ' divided by ')}`}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.problem, Tabular, { color: palette.text }]}>
                  {round.items[mathsIndex]?.text.replace(' x ', ' × ').replace(' / ', ' ÷ ')}
                </Text>
              </Card>
              <NumberBox label="" value={mathsValue} placeholder="Blank to skip" active large />
              <NumberPad fraction={false} canSubmit onKey={mathsKey} onEnter={() => mathsNext(mathsValue === '')} />
              <Pressable accessibilityRole="button" onPress={() => mathsNext(true)} hitSlop={8} style={styles.skip}>
                <Text style={[styles.skipText, { color: palette.textSecondary }]}>Skip</Text>
              </Pressable>
              <Note text={error} tone="error" />
              {error ? <Button variant="secondary" label="Send my answers" onPress={() => void sendMaths()} /> : null}
            </View>
          ) : null}

          {stage === 'market' && round?.kind === 'market_making' ? (
            <View style={styles.pane}>
              <Card style={styles.card}>
                <View style={styles.marketStats}>
                  <MarketStat label="Position" value={String(market.result?.position ?? 0)} />
                  <MarketStat label="Cash" value={(market.result?.cash ?? 0).toFixed(1)} />
                  <MarketStat label="Quote" value={`${Math.min(market.quotes.length + 1, round.market.rounds)}/${round.market.rounds}`} />
                </View>
                <Dice faces={faces} />
                <Text style={[styles.meta, { color: palette.textSecondary }]}>The contract settles at the sum of the dice.</Text>
                {market.quotes.map((quote, i) => (
                  <Text key={i} style={[styles.meta, { color: palette.text }]}>
                    {quote.bid === null ? 'No quote in time.' : <Text style={[styles.strong, Tabular]}>{`You quoted ${quote.bid} at ${quote.ask}.`}</Text>}
                    {` ${quote.line}${quote.revealed !== null ? ` Revealed a ${quote.revealed}.` : ''}`}
                  </Text>
                ))}
              </Card>
              <View style={styles.boxRow}>
                <NumberBox label="Your bid" value={bid} active={box === 'bid'} onPress={() => setBox('bid')} grow />
                <NumberBox label="Your offer" value={ask} active={box === 'ask'} onPress={() => setBox('ask')} grow />
              </View>
              <NumberPad
                fraction={false}
                canSubmit={!quoting && (box === 'bid' ? bid !== '' : ask !== '')}
                onKey={quoteKey}
                onEnter={quoteEnter}
              />
              <Button
                label={quoting ? 'Quoting' : bid && ask ? `Quote ${bid} at ${ask}` : 'Quote'}
                busy={quoting}
                disabled={!bid || !ask}
                onPress={() => void sendQuote(false)}
              />
              <Note text={error ?? 'Say it as a trader would: a bid at an offer, like 15 at 17.'} tone={error ? 'error' : undefined} />
            </View>
          ) : null}

          {stage === 'question' && round && round.kind !== 'mental_maths' ? (
            <Card style={styles.card}>
              <Said text={replyText} />
              {part === 'follow_up' ? <Kicker color={palette.tint}>Follow-up</Kicker> : null}
              <Text style={[styles.question, { color: palette.text }]}>{questionText(round, itemIndex, part, followUp)}</Text>
              {round.kind === 'market_making' ? <Dice faces={faces} /> : null}
              <Field
                label="Your answer"
                multiline
                minHeight={150}
                placeholder="Setup, calculation, answer, confidence. Tap the keyboard’s mic to speak it."
                value={typed}
                onChangeText={setTyped}
                hint={
                  typed.trim().length > 0 && !canMark(typed)
                    ? `Say a little more first: at least ${MIN_TRANSCRIPT_CHARS} characters.`
                    : undefined
                }
              />
              {round.kind === 'probability' && part === 'answer' && item?.unit ? (
                <>
                  <NumberBox
                    label={item.unit === 'percent' ? 'Final answer, as a percentage' : 'Final answer'}
                    value={final}
                    suffix={item.unit === 'percent' ? '%' : undefined}
                    placeholder="Optional"
                    active={box === 'final'}
                    onPress={() => openBox('final')}
                  />
                  <Note
                    text={
                      finalAnswerNote(final, item.unit) ??
                      (item.unit === 'percent'
                        ? 'A fraction like 1/6 counts as a probability. Leave it empty and the interviewer reads it from your answer.'
                        : 'Leave it empty and the interviewer reads it from your answer.')
                    }
                  />
                </>
              ) : null}
              {round.kind === 'estimation' && part === 'answer' ? (
                <>
                  <View style={styles.boxRow}>
                    <NumberBox
                      label={`90% range, low${item?.answerUnit ? ` (${item.answerUnit})` : ''}`}
                      value={low}
                      placeholder="Low"
                      active={box === 'low'}
                      onPress={() => openBox('low')}
                      grow
                    />
                    <NumberBox label="High" value={high} placeholder="High" active={box === 'high'} onPress={() => openBox('high')} grow />
                  </View>
                  <Note text={intervalNote(low, high) ?? 'A range you would bet on. Leave it empty and the interviewer reads it from your answer.'} />
                </>
              ) : null}
              {box === 'final' || box === 'low' || box === 'high' ? (
                <NumberPad fraction={box === 'final'} canSubmit onKey={answerKey} onEnter={answerEnter} />
              ) : null}
              <Button
                label="Done, mark it"
                icon={{ ios: 'checkmark', android: 'check' }}
                disabled={!canMark(typed)}
                onPress={() => void submitAnswer()}
              />
              <Note text={error} tone="error" />
            </Card>
          ) : null}

          {stage === 'marking' ? (
            <Card style={styles.waiting}>
              <ActivityIndicator color={palette.textSecondary} />
              <Text style={[styles.meta, { color: palette.textSecondary }]}>The interviewer is thinking.</Text>
            </Card>
          ) : null}

          {stage === 'reply' ? (
            <Card style={styles.card}>
              <View style={styles.replyRow}>
                <SymbolView
                  name={{ ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }}
                  tintColor={speech.speaking ? palette.tint : palette.faint}
                  size={16}
                />
                <Text style={[styles.lead, styles.flex, { color: palette.text }]}>{replyText || 'Thanks.'}</Text>
              </View>
              {mathsMark && round?.kind === 'mental_maths' ? (
                <Text style={[styles.mathsScore, Tabular, { color: palette.text }]}>
                  {`${mathsMark.correct}/${mathsMark.attempted}`}
                  <Text style={[styles.meta, { color: palette.textSecondary }]}>{`  in ${mathsMark.seconds}s`}</Text>
                </Text>
              ) : null}
            </Card>
          ) : null}

          {stage === 'finishing' ? (
            finishError ? (
              <Card style={styles.card}>
                <Note text={finishError} tone="error" />
                <Button label="Try again" onPress={() => void finish(interview)} />
                <Button variant="secondary" label="Back to the start" onPress={reset} />
              </Card>
            ) : (
              <Card style={styles.waiting}>
                <ActivityIndicator color={palette.textSecondary} />
                <Text style={[styles.meta, { color: palette.textSecondary }]}>Writing your report.</Text>
              </Card>
            )
          ) : null}
        </>
      ) : null}

      {stage === 'report' && interview && report ? (
        <QuantReportView
          session={interview}
          heading={heading}
          weights={interviewStyle?.weights}
          report={report}
          log={log}
          mathsMark={mathsMark}
          market={market}
          faces={faces}
          answers={answers?.id === interview.id ? answers.list : null}
          onAgain={reset}
        />
      ) : null}
    </Screen>
  );
}

/** The interviewer's last line, small, over what comes next. */
function Said({ text }: { text: string }) {
  const palette = usePalette();
  if (!text) return null;
  return (
    <View style={styles.replyRow}>
      <SymbolView name={{ ios: 'quote.opening', android: 'format_quote', web: 'format_quote' }} tintColor={palette.faint} size={13} />
      <Text style={[styles.meta, styles.flex, { color: palette.textSecondary }]}>{text}</Text>
    </View>
  );
}

function MarketStat({ label, value }: { label: string; value: string }) {
  const palette = usePalette();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.marketStat}>
      <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{label}</Text>
      <Text style={[styles.statValue, Tabular, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  card: {
    gap: Spacing.three,
  },
  pane: {
    gap: Spacing.three,
  },
  progress: {
    gap: Spacing.two,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 30,
  },
  step: {
    fontSize: 14,
    fontWeight: '600',
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 22,
    fontWeight: '700',
  },
  reading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
  },
  readingText: {
    fontSize: 13,
    fontWeight: '600',
  },
  lead: {
    fontSize: 16,
    lineHeight: 23,
  },
  question: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  meta: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
  introRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  specimen: {
    width: 108,
  },
  flex: {
    flex: 1,
  },
  problemCard: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
  },
  problem: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: '700',
    letterSpacing: -1,
  },
  skip: {
    alignSelf: 'center',
    padding: Spacing.two,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  marketStats: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  marketStat: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  boxRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  waiting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  mathsScore: {
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1,
  },
});
