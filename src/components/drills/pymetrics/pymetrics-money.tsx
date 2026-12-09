import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { moneyReadout, moneyReturnResult, moneySendResult, moneyStartAmount } from '@/lib/drills/pymetrics';
import {
  MONEY_COMPLETION_POINTS,
  MONEY_ENDOWMENT,
  MONEY_EXCHANGES,
  MONEY_MULTIPLIER,
  partnerReturn,
} from '@/lib/drills/site/pymetrics-games';

import { gameStyles, Meta, Prompt, type PymetricsGameProps } from './pymetrics-shared';

/** Money Exchange: the trust game from both seats, three scripted partners each. */
export function PymetricsMoney({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const { send, receive } = session.money;
  const [round, setRound] = useState<1 | 2>(1);
  const [index, setIndex] = useState(0);
  const [amount, setAmount] = useState(() => moneyStartAmount(1, receive, 0));
  const [result, setResult] = useState<string | null>(null);
  const sent = useRef<number[]>([]);
  const returned = useRef<{ received: number; returned: number }[]>([]);

  const received = round === 2 ? receive[index].sent * MONEY_MULTIPLIER : 0;
  const max = round === 1 ? MONEY_ENDOWMENT : received;

  const commit = () => {
    if (result) return;
    if (round === 1) {
      sent.current.push(amount);
      setResult(moneySendResult(amount, partnerReturn(amount, send[index].returnShare)));
      return;
    }
    returned.current.push({ received, returned: amount });
    setResult(moneyReturnResult(receive[index].sent, amount));
  };

  const next = () => {
    setResult(null);
    if (index + 1 < MONEY_EXCHANGES) {
      setIndex(index + 1);
      setAmount(moneyStartAmount(round, receive, index + 1));
      return;
    }
    if (round === 1) {
      setRound(2);
      setIndex(0);
      setAmount(moneyStartAmount(2, receive, 0));
      return;
    }
    onDone(MONEY_COMPLETION_POINTS, moneyReadout(send, sent.current, returned.current));
  };

  const change = (by: number) => setAmount(Math.max(0, Math.min(max, amount + by)));

  return (
    <View style={gameStyles.game}>
      <Prompt>
        {round === 1
          ? `You have ${MONEY_ENDOWMENT}. What you send is tripled; your partner chooses what to return.`
          : `Now the other seat. You have ${MONEY_ENDOWMENT} plus what your partner sent, tripled. Choose what to return.`}
      </Prompt>
      <Text style={[gameStyles.label, styles.start, { color: palette.textSecondary }]}>
        ROUND {round} · PARTNER {index + 1}/{MONEY_EXCHANGES}
      </Text>
      {round === 2 ? (
        <Text style={[gameStyles.body, { color: palette.text }]}>
          Your partner sent {receive[index].sent}, which arrived as{' '}
          <Text style={styles.strong}>{received}</Text>.
        </Text>
      ) : null}
      {result ? (
        <Text style={[gameStyles.body, { color: palette.text }]} accessibilityLiveRegion="polite">
          {result}
        </Text>
      ) : (
        <View style={styles.picker}>
          <Text style={[styles.caption, { color: palette.textSecondary }]}>
            {round === 1 ? 'Send' : 'Send back'}
          </Text>
          <View
            style={styles.stepper}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={round === 1 ? 'Amount to send' : 'Amount to send back'}
            accessibilityValue={{ min: 0, max, now: amount, text: `${amount} of ${max}` }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) => change(event.nativeEvent.actionName === 'increment' ? 1 : -1)}>
            <StepButton symbol="−" label="Less" disabled={amount <= 0} onPress={() => change(-1)} />
            <View style={styles.amount}>
              <Text style={[styles.amountValue, { color: palette.text }]}>{amount}</Text>
              <Text style={[styles.caption, { color: palette.textSecondary }]}>of {max}</Text>
            </View>
            <StepButton symbol="+" label="More" disabled={amount >= max} onPress={() => change(1)} />
          </View>
          <View style={styles.presets}>
            {(
              [
                ['None', 0],
                ['Half', Math.round(max / 2)],
                ['All', max],
              ] as const
            ).map(([label, value]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityState={{ selected: amount === value }}
                onPress={() => setAmount(value)}
                style={({ pressed }) => [
                  styles.preset,
                  { backgroundColor: amount === value ? palette.tintSoft : palette.muted },
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.presetLabel, { color: amount === value ? palette.tint : palette.text }]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <View style={styles.action}>
        {result ? (
          <Button
            label={index + 1 < MONEY_EXCHANGES ? 'Next partner' : round === 1 ? 'Round 2' : 'Finish'}
            onPress={next}
          />
        ) : (
          <Button label={round === 1 ? `Send ${amount}` : `Send back ${amount}`} onPress={commit} />
        )}
      </View>
      <Meta>No right answer. Amounts are not scored.</Meta>
    </View>
  );
}

function StepButton({
  symbol,
  label,
  disabled,
  onPress,
}: {
  symbol: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        { backgroundColor: palette.muted },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.stepSymbol, { color: palette.tint }]}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  start: {
    textAlign: 'left',
  },
  strong: {
    fontWeight: '700',
  },
  picker: {
    gap: Spacing.three,
    alignItems: 'center',
  },
  caption: {
    fontSize: 15,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.five,
  },
  step: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  stepSymbol: {
    fontSize: 28,
    fontWeight: '600',
  },
  amount: {
    minWidth: 88,
    alignItems: 'center',
  },
  amountValue: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1.5,
    ...Tabular,
  },
  presets: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  preset: {
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  presetLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.4,
  },
  action: {
    alignItems: 'center',
  },
});
