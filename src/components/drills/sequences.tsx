import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Lobby, RunBar, type FrameResult } from '@/components/drills/sequences-frame';
import { NumberPad, type PadKey } from '@/components/number-pad';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  canSubmitSequence,
  currentSequence,
  missedSequences,
  pressSequenceKey,
  sequencePrompt,
  SEQUENCE_MODES,
  SEQUENCES,
  sequencesExhausted,
  skipSequence,
  startSequenceRun,
  submitSequence,
  type MissedSequence,
  type SequenceMode,
  type SequenceRun,
} from '@/lib/drills/sequences';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

const VARIANT = `${SEQUENCES.seconds}s`;

export function SequencesDrill() {
  return <SequencesGame mode="normal" />;
}

/** Normal and hard mode: the same game on different question pools, with separate bests. */
export function SequencesGame({ mode }: { mode: SequenceMode }) {
  const config = SEQUENCE_MODES[mode];
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  useLeaveGuard(phase === 'playing');
  const [runId, setRunId] = useState(0);
  const [run, setRun] = useState<SequenceRun | null>(null);
  // The latest run, so taps faster than a render never act on an old one.
  const runRef = useRef<SequenceRun | null>(null);
  const [result, setResult] = useState<FrameResult | null>(null);
  const [missed, setMissed] = useState<MissedSequence[]>([]);
  const best = getBestScore(config.slug, VARIANT);

  const update = (next: SequenceRun) => {
    runRef.current = next;
    setRun(next);
  };

  const finish = () => {
    const final = runRef.current;
    if (!final) return;
    runRef.current = null;
    const newBest = recordScore(config.slug, VARIANT, final.score);
    setResult({
      seconds: SEQUENCES.seconds,
      score: final.score,
      lines: [config.benchmark],
      newBest,
      best: getBestScore(config.slug, VARIANT),
    });
    setMissed(missedSequences(final));
    hapticFinished();
    setPhase('done');
  };

  const remaining = useCountdown({ ms: SEQUENCES.seconds * 1000, active: phase === 'playing', resetKey: runId, tickMs: 200 }, finish) / 1000;

  const start = () => {
    update(startSequenceRun(config.tier));
    setRunId((n) => n + 1);
    setPhase('playing');
  };

  const onKey = (key: PadKey) => {
    const current = runRef.current;
    if (current) update(pressSequenceKey(current, key));
  };

  const onEnter = () => {
    const current = runRef.current;
    if (!current) return;
    const { run: next, outcome } = submitSequence(current, Date.now());
    if (outcome === 'ignored') return;
    if (outcome === 'right') hapticCorrect();
    else hapticWrong();
    update(next);
    if (sequencesExhausted(next)) finish();
  };

  const onSkip = () => {
    const current = runRef.current;
    if (!current) return;
    const next = skipSequence(current, Date.now());
    if (next === current) return;
    update(next);
    if (sequencesExhausted(next)) finish();
  };

  if (phase === 'playing' && run) {
    return (
      <Board
        run={run}
        remaining={remaining}
        onKey={onKey}
        onEnter={onEnter}
        onSkip={onSkip}
      />
    );
  }

  return (
    <Lobby
      intro={config.intro}
      rules={config.rules}
      result={phase === 'done' ? result : null}
      best={best}
      onStart={start}
      links={<ModeLink mode={mode} />}
      review={<Review missed={missed} />}
    />
  );
}

function Board({
  run,
  remaining,
  onKey,
  onEnter,
  onSkip,
}: {
  run: SequenceRun;
  remaining: number;
  onKey: (key: PadKey) => void;
  onEnter: () => void;
  onSkip: () => void;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const problem = currentSequence(run);
  if (!problem) return null;
  const prompt = sequencePrompt(problem);

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunBar remaining={remaining} seconds={SEQUENCES.seconds} stats={[{ label: 'Score', value: String(run.score) }]} />
      <View style={[styles.board, { paddingBottom: Math.max(insets.bottom, Spacing.four) }]}>
        <View style={styles.question}>
          <Text style={[styles.kicker, { color: palette.textSecondary }]}>NEXT IN THE SEQUENCE</Text>
          <Text
            key={run.index}
            style={[styles.prompt, Tabular, { color: palette.text }]}
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            adjustsFontSizeToFit
            numberOfLines={3}>
            {prompt}
          </Text>
        </View>

        <View style={styles.answerArea}>
          <View
            style={[
              styles.answerBox,
              { backgroundColor: palette.surface, borderColor: run.wrong ? palette.danger : palette.hair },
            ]}>
            <Text
              accessibilityLabel={run.input ? `Your answer, ${run.input}` : 'Your answer, empty'}
              style={[styles.answerText, Tabular, { color: run.input ? palette.text : palette.faint }]}>
              {run.input || '?'}
            </Text>
          </View>
          <Text
            accessibilityLiveRegion="assertive"
            style={[styles.feedback, { color: run.wrong ? palette.danger : palette.textSecondary }]}>
            {run.wrong ? 'Not quite. Try again or skip.' : 'Enter to submit. 7/10 and 2.5 both work.'}
          </Text>
          <NumberPad fraction canSubmit={canSubmitSequence(run)} onKey={onKey} onEnter={onEnter} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip this question"
            onPress={onSkip}
            hitSlop={8}
            style={({ pressed }) => [styles.skip, pressed && { transform: [{ scale: 0.97 }] }]}>
            <Text style={[styles.skipText, { color: palette.textSecondary }]}>Skip</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** The site's link between the two versions of the drill. */
function ModeLink({ mode }: { mode: SequenceMode }) {
  const palette = usePalette();
  const other = mode === 'normal' ? SEQUENCE_MODES.hard : SEQUENCE_MODES.normal;
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.replace({ pathname: '/play/[slug]', params: { slug: other.slug } })}
      hitSlop={8}
      style={styles.link}>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        {mode === 'normal' ? 'Too easy? ' : 'Want warm-ups? '}
        <Text style={[styles.note, styles.linkLabel, { color: palette.tint }]}>
          {mode === 'normal' ? 'Hard mode' : 'Normal mode'}
        </Text>
      </Text>
    </Pressable>
  );
}

/** Every skip and the question left when time ran out, with its answer and how it works. */
function Review({ missed }: { missed: MissedSequence[] }) {
  const palette = usePalette();
  if (missed.length === 0) return null;
  return (
    <View style={styles.review}>
      <Text style={[styles.kicker, { color: palette.textSecondary }]}>MISSED</Text>
      {missed.map((entry) => (
        <View
          key={entry.index}
          style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.reviewPrompt, Tabular, { color: palette.text }]}>{entry.prompt}</Text>
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {entry.skipped ? 'Skipped.' : 'Out of time.'} Answer:{' '}
            <Text style={[styles.note, styles.answerValue, Tabular, { color: palette.text }]}>{entry.answer}</Text>
          </Text>
          {entry.explanation ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>{entry.explanation}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  board: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    gap: Spacing.three,
  },
  question: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  prompt: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '600',
    letterSpacing: -0.6,
  },
  answerArea: {
    gap: Spacing.two,
  },
  answerBox: {
    minHeight: 60,
    borderRadius: Radius.small,
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  answerText: {
    fontSize: 30,
    fontWeight: '600',
    textAlign: 'center',
  },
  feedback: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  skip: {
    alignSelf: 'center',
    minHeight: 44,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  link: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  linkLabel: {
    fontWeight: '600',
  },
  review: {
    gap: Spacing.three,
  },
  reviewCard: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.four,
    gap: Spacing.one,
  },
  reviewPrompt: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '600',
  },
  answerValue: {
    fontWeight: '600',
  },
});
