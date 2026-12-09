import { useRef, useState } from 'react';
import { View } from 'react-native';

import { keypressesReadout } from '@/lib/drills/pymetrics';
import {
  KEYPRESSES_REST_SECONDS,
  KEYPRESSES_ROUNDS,
  KEYPRESSES_SECONDS,
  scoreKeypresses,
} from '@/lib/drills/site/pymetrics-games';

import {
  gameStyles,
  PadText,
  Prompt,
  StatusRow,
  TapPad,
  wholeSeconds,
  type PymetricsGameProps,
} from './pymetrics-shared';
import { useCountdown } from '@/hooks/use-countdown';

type Stage = 'round' | 'rest' | 'done';

/** Keypresses: tap as fast as you can, two rounds of ten seconds with a rest between. */
export function PymetricsKeypresses({ onDone }: PymetricsGameProps) {
  const [stage, setStage] = useState<Stage>('round');
  const [round, setRound] = useState(0);
  const [count, setCount] = useState(0);
  const rounds = useRef<number[]>([]);
  const length = (stage === 'rest' ? KEYPRESSES_REST_SECONDS : KEYPRESSES_SECONDS) * 1000;

  const endStage = () => {
    if (stage === 'round') {
      rounds.current.push(count);
      if (round + 1 >= KEYPRESSES_ROUNDS) {
        setStage('done');
        const total = rounds.current.reduce((a, b) => a + b, 0);
        onDone(scoreKeypresses(total), keypressesReadout(rounds.current));
        return;
      }
      setStage('rest');
      return;
    }
    setCount(0);
    setRound(round + 1);
    setStage('round');
  };
  const left = useCountdown({ ms: length, active: stage !== 'done', resetKey: `${round}-${stage}`, tickMs: 200 }, endStage);

  const tap = (taps: number) => {
    if (stage === 'round') setCount((n) => n + taps);
  };

  return (
    <View style={gameStyles.game}>
      <Prompt>
        Tap as fast as you can. {KEYPRESSES_ROUNDS} rounds of {KEYPRESSES_SECONDS}s.
      </Prompt>
      <TapPad onTap={tap} label={stage === 'round' ? `Tap. ${count} so far` : 'Resting'} tone={stage === 'round' ? 'live' : 'idle'}>
        <PadText tone={stage === 'round' ? 'live' : 'idle'}>
          {stage === 'round' ? count : stage === 'rest' ? 'rest' : 'done'}
        </PadText>
      </TapPad>
      <StatusRow
        left={`Round ${Math.min(round + 1, KEYPRESSES_ROUNDS)}/${KEYPRESSES_ROUNDS}${stage === 'rest' ? ' · next in' : ''}`}
        clock={stage === 'done' ? undefined : wholeSeconds(left)}
      />
    </View>
  );
}
