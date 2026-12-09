import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import { easyHardOutcome, easyHardReadout, pct, PYMETRICS } from '@/lib/drills/pymetrics';
import { EASY_HARD_ROUNDS, EASY_TASK, HARD_TASK, scoreEasyHard } from '@/lib/drills/site/pymetrics-games';
import { hapticCorrect } from '@/lib/haptics';

import {
  ChoiceButton,
  gameStyles,
  Meta,
  PadText,
  Prompt,
  TapPad,
  tenthsSeconds,
  type PymetricsGameProps,
} from './pymetrics-shared';

type Stage = 'choose' | 'task' | 'outcome';

/** Easy or Hard: the effort expenditure for rewards task, eight rounds. */
export function PymetricsEasyHard({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const rounds = session.easyHard;
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<Stage>('choose');
  const [hard, setHard] = useState(false);
  const [presses, setPresses] = useState(0);
  const [earned, setEarned] = useState(0);
  const [outcome, setOutcome] = useState('');
  const choices = useRef<{ probability: number; hard: boolean }[]>([]);
  const round = rounds[index];
  const task = hard ? HARD_TASK : EASY_TASK;

  const choose = (pickHard: boolean) => {
    if (stage !== 'choose') return;
    choices.current.push({ probability: round.probability, hard: pickHard });
    setPresses(0);
    setHard(pickHard);
    setStage('task');
  };

  const settle = (completed: boolean) => {
    if (stage !== 'task') return;
    const reward = hard ? round.hardReward : round.easyReward;
    const paid = completed && round.pays;
    if (paid) setEarned(earned + reward);
    if (completed) hapticCorrect();
    setOutcome(easyHardOutcome(completed, paid, reward));
    setStage('outcome');
  };

  const left = useCountdown(
    { ms: task.seconds * 1000, active: stage === 'task', resetKey: `${index}-${hard}`, tickMs: 100 },
    () => settle(false),
  );

  const press = (taps: number) => {
    if (stage !== 'task') return;
    const next = Math.min(task.presses, presses + taps);
    setPresses(next);
    if (next >= task.presses) settle(true);
  };

  const next = useEffectEvent(() => {
    if (index + 1 >= rounds.length) {
      onDone(scoreEasyHard(earned), easyHardReadout(earned, choices.current));
      return;
    }
    setIndex(index + 1);
    setStage('choose');
  });
  useEffect(() => {
    if (stage !== 'outcome') return;
    const timer = setTimeout(next, PYMETRICS.outcomeMs);
    return () => clearTimeout(timer);
  }, [stage]);

  return (
    <View style={gameStyles.game}>
      <Prompt>Pick easy or hard. A finished task pays only if the round&apos;s chance comes in.</Prompt>
      {stage === 'choose' ? (
        <View style={styles.choose}>
          <Text style={[gameStyles.label, { color: palette.textSecondary }]}>CHANCE IT PAYS</Text>
          <Text style={[gameStyles.big, { color: palette.text }]}>{pct(round.probability)}</Text>
          <View style={styles.options}>
            <ChoiceButton
              onPress={() => choose(false)}
              label={`Easy: ${round.easyReward.toFixed(2)}, ${EASY_TASK.presses} taps in ${EASY_TASK.seconds} seconds`}
              style={styles.option}>
              <Text style={[gameStyles.choiceTitle, { color: palette.text }]}>
                Easy: {round.easyReward.toFixed(2)}
              </Text>
              <Text style={[gameStyles.choiceDetail, { color: palette.textSecondary }]}>
                {EASY_TASK.presses} taps in {EASY_TASK.seconds}s
              </Text>
            </ChoiceButton>
            <ChoiceButton
              onPress={() => choose(true)}
              label={`Hard: ${round.hardReward.toFixed(2)}, ${HARD_TASK.presses} taps in ${HARD_TASK.seconds} seconds`}
              style={styles.option}>
              <Text style={[gameStyles.choiceTitle, { color: palette.text }]}>
                Hard: {round.hardReward.toFixed(2)}
              </Text>
              <Text style={[gameStyles.choiceDetail, { color: palette.textSecondary }]}>
                {HARD_TASK.presses} taps in {HARD_TASK.seconds}s
              </Text>
            </ChoiceButton>
          </View>
        </View>
      ) : null}
      {stage === 'task' ? (
        <>
          <TapPad onTap={press} label={`Tap. ${presses} of ${task.presses}`} tone="live">
            <PadText tone="live">
              {presses} / {task.presses}
            </PadText>
          </TapPad>
          <View style={styles.clockRow}>
            <Text style={[styles.mode, { color: palette.textSecondary }]}>{hard ? 'Hard' : 'Easy'}</Text>
            <Text style={[styles.clock, { color: palette.text }]}>{tenthsSeconds(left)}</Text>
          </View>
        </>
      ) : null}
      {stage === 'outcome' ? (
        <View style={styles.outcome}>
          <Text style={[styles.outcomeText, { color: palette.text }]} accessibilityLiveRegion="polite">
            {outcome}
          </Text>
        </View>
      ) : null}
      <Meta>
        Round {index + 1}/{EASY_HARD_ROUNDS} · earned {earned.toFixed(2)}
      </Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  choose: {
    gap: Spacing.two,
  },
  options: {
    marginTop: Spacing.three,
    gap: Spacing.three,
  },
  option: {
    height: 88,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  mode: {
    fontSize: 13,
  },
  clock: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  outcome: {
    minHeight: 176,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  outcomeText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '500',
    textAlign: 'center',
  },
});
