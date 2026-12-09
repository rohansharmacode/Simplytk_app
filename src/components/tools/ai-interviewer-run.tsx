import Storage from 'expo-sqlite/kv-store';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Note } from '@/components/ai-tool';
import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Button, Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { useSpeech } from '@/hooks/use-speech';
import {
  markAnswer,
  type AnswerPart,
  type Interview,
  type InterviewMark,
  type QuestionKind,
} from '@/lib/ai-interviewer-api';
import {
  answerSeconds,
  canMark,
  clockSeconds,
  kindLabel,
  recordMark,
  secondsLeft,
  stepAfter,
  stepLabel,
  type InterviewLogEntry,
} from '@/lib/ai-interviewer';
import { formatClock } from '@/lib/ai-tools';

/** Whether the spoken tools read their questions aloud, kept on the device. On unless turned off. */
const READ_ALOUD_KEY = 'speech:read-aloud';

export function useReadAloud(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return Storage.getItemSync(READ_ALOUD_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const save = useCallback((next: boolean) => {
    setOn(next);
    try {
      Storage.setItemSync(READ_ALOUD_KEY, next ? '1' : '0');
    } catch {
      // Not kept for next time, but it still applies now.
    }
  }, []);
  return [on, save];
}

/** The time now, ticking each second while `running`. Starts at 0, which reads as a full clock. */
function useTick(running: boolean): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

/** The interviewer is talking, the student is answering, or the answer is being marked. */
type Stage = 'speaking' | 'answering' | 'marking';

const SKIPPED = 'No answer on that one. Let’s move on.';

/**
 * The interview itself, a question at a time as the site runs it when the live conversation
 * is off: the interviewer's opening, then each question (read aloud unless muted) with its
 * clock, the answer typed or dictated with the keyboard's mic, marked, then the follow-up
 * the interviewer asks or the next question. `onFinish` gets what was marked when the last
 * question is done or the student ends it.
 */
export function InterviewRun({
  interview,
  kinds,
  readAloud,
  onReadAloud,
  onFinish,
}: {
  interview: Interview;
  kinds: Partial<Record<QuestionKind, string>>;
  readAloud: boolean;
  onReadAloud: (on: boolean) => void;
  onFinish: (log: InterviewLogEntry[]) => void;
}) {
  const palette = usePalette();
  const { speak, stop, speaking } = useSpeech(readAloud);
  const [stage, setStage] = useState<Stage>('speaking');
  const [index, setIndex] = useState(0);
  const [part, setPart] = useState<AnswerPart>('answer');
  /** The question or follow-up being asked; null during the opening. */
  const [asking, setAsking] = useState<string | null>(null);
  /** What the interviewer said last: the opening, then each reply. */
  const [line, setLine] = useState(interview.opening);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [clock, setClock] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const now = useTick(stage === 'answering');
  const log = useRef<InterviewLogEntry[]>([]);
  // The latest onFinish, so the interview never restarts because the screen re-rendered.
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });
  /** Set once the interview is over or the screen has gone, so nothing carries on after. */
  const ended = useRef(false);
  /** One answer at a time, even if the button is tapped twice before it disables. */
  const submitting = useRef(false);

  const question = interview.questions[index] ?? null;
  const left = secondsLeft(clock, startedAt, now);

  const finish = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    stop();
    onFinishRef.current(log.current);
  }, [stop]);

  /** Asks a question or follow-up aloud, then starts its clock. */
  const ask = useCallback(
    async (text: string, seconds: number) => {
      setStage('speaking');
      setAsking(text);
      setTyped('');
      setError(null);
      setClock(seconds);
      await speak(text);
      if (ended.current) return;
      setStartedAt(Date.now());
      setStage('answering');
    },
    [speak],
  );

  useEffect(() => {
    // The opening, then the first question.
    ended.current = false;
    let cancelled = false;
    void (async () => {
      await speak(interview.opening);
      if (cancelled || ended.current) return;
      const first = interview.questions[0];
      if (!first) {
        finish();
        return;
      }
      await ask(first.prompt, first.seconds);
    })();
    return () => {
      cancelled = true;
      ended.current = true;
    };
    // Runs once, when the interview opens: every one of these is stable while it runs.
  }, [ask, finish, interview, speak]);

  /** After an answer: the interviewer's reply, then the follow-up, the next question or the end. */
  async function moveOn(mark: InterviewMark | null, reply: string) {
    const step = stepAfter(interview, index, part, mark);
    setStage('speaking');
    setTyped('');
    if (reply.trim()) {
      setLine(reply);
      await speak(reply);
      if (ended.current) return;
    }
    if (step.kind === 'end') {
      finish();
      return;
    }
    if (step.kind === 'follow_up') {
      setPart('follow_up');
      await ask(step.question, step.seconds);
      return;
    }
    const upcoming = interview.questions[step.index];
    setIndex(step.index);
    setPart('answer');
    await ask(upcoming.prompt, upcoming.seconds);
  }

  async function submit() {
    if (!question || !asking || stage !== 'answering' || ended.current || submitting.current) return;
    submitting.current = true;
    try {
      await answer(question.seconds, asking);
    } finally {
      submitting.current = false;
    }
  }

  async function answer(questionSeconds: number, prompt: string) {
    const transcript = typed.trim();
    setError(null);
    if (!canMark(transcript)) {
      await moveOn(null, SKIPPED);
      return;
    }
    setStage('marking');
    const seconds = answerSeconds(Date.now() - startedAt, clockSeconds(questionSeconds, part));
    let mark: InterviewMark;
    try {
      mark = await markAnswer({ sessionId: interview.id, questionIndex: index, part, transcript, seconds });
    } catch (failure) {
      if (ended.current) return;
      setError(failure instanceof Error ? failure.message : String(failure));
      setStage('answering');
      return;
    }
    if (ended.current) return;
    log.current = recordMark(log.current, { index, part, prompt, transcript, mark });
    await moveOn(mark, mark.interviewerReply);
  }

  function end() {
    Alert.alert(
      'End the interview?',
      log.current.length
        ? 'Your report covers the answers marked so far.'
        : 'Nothing has been marked yet, so there will be no report.',
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'End it', style: 'destructive', onPress: finish },
      ],
    );
  }

  const kind = question ? kindLabel(kinds, question.kind) : '';

  return (
    <>
      <View style={styles.bar}>
        <Text style={[styles.step, { color: palette.textSecondary }]} numberOfLines={2}>
          {question && asking ? stepLabel(index, interview.questions.length, part, kind) : 'Opening'}
        </Text>
        {stage === 'answering' ? (
          <Text
            style={[styles.clock, Tabular, { color: left <= 15 ? palette.danger : palette.text }]}
            accessibilityLabel={left > 0 ? `${left} seconds left` : 'Time’s up'}>
            {left > 0 ? formatClock(left) : 'Time’s up'}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Read questions aloud"
          accessibilityState={{ checked: readAloud }}
          hitSlop={8}
          onPress={() => onReadAloud(!readAloud)}
          style={({ pressed }) => [styles.voice, { backgroundColor: palette.raised }, pressed && styles.pressed]}>
          <SymbolView
            name={
              readAloud
                ? { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
                : { ios: 'speaker.slash.fill', android: 'volume_off', web: 'volume_off' }
            }
            tintColor={readAloud ? palette.tint : palette.textSecondary}
            size={18}
          />
        </Pressable>
      </View>

      <Card style={styles.card}>
        {line ? (
          <View style={styles.said}>
            <Kicker>Interviewer</Kicker>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{line}</Text>
          </View>
        ) : null}
        {asking ? (
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.question, { color: palette.text }]}>
            {asking}
          </Text>
        ) : null}
        {speaking ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip the reading"
            hitSlop={8}
            onPress={stop}
            style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
            <SymbolView name={{ ios: 'forward.fill', android: 'fast_forward', web: 'fast_forward' }} tintColor={palette.tint} size={14} />
            <Text style={[styles.linkLabel, { color: palette.tint }]}>Reading it out. Skip</Text>
          </Pressable>
        ) : readAloud && stage === 'answering' && asking ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => void speak(asking)}
            style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
            <SymbolView
              name={{ ios: 'arrow.counterclockwise', android: 'replay', web: 'replay' }}
              tintColor={palette.tint}
              size={14}
            />
            <Text style={[styles.linkLabel, { color: palette.tint }]}>Hear it again</Text>
          </Pressable>
        ) : null}

        {asking ? (
          <>
            <Field
              label="Your answer"
              multiline
              minHeight={160}
              placeholder="Type it, or tap the keyboard’s mic and speak."
              value={typed}
              onChangeText={setTyped}
            />
            {canMark(typed) || stage === 'marking' ? (
              <Button
                label="That’s my answer"
                icon={{ ios: 'paperplane.fill', android: 'send' }}
                busy={stage === 'marking'}
                disabled={stage !== 'answering'}
                onPress={() => void submit()}
              />
            ) : (
              <Button
                variant="secondary"
                label="Skip this question"
                icon={{ ios: 'forward.end.fill', android: 'skip_next' }}
                disabled={stage !== 'answering'}
                onPress={() => void submit()}
              />
            )}
          </>
        ) : null}
        <Note text={error} tone="error" />
      </Card>

      <Button
        variant="secondary"
        label="End the interview"
        icon={{ ios: 'stop.fill', android: 'stop' }}
        disabled={stage === 'marking'}
        onPress={end}
      />
      <Note
        text={
          readAloud
            ? `The interviewer reads each question aloud with your phone’s voice.${
                Platform.OS === 'ios' ? ' Turn off silent mode to hear it.' : ''
              }`
            : 'Questions are not read aloud. Tap the speaker to hear them.'
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  step: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  clock: {
    fontSize: 22,
    fontWeight: '700',
  },
  voice: {
    width: 40,
    height: 40,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  card: {
    gap: Spacing.three,
  },
  said: {
    gap: Spacing.one,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
  },
  question: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    alignSelf: 'flex-start',
    minHeight: 32,
  },
  linkLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
