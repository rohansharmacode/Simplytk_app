import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View, type TextInput as NativeTextInput } from 'react-native';

import { ReadoutRow, RoundShell, SetupLabel, type RoundRun } from '@/components/drills/round-shell';
import { Text, TextInput } from '@/components/text';
import { Card, Segmented } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  MM_DIFFICULTY_BLURBS,
  MM_PRESETS,
  createGame,
  fairMoveHint,
  fairValue,
  fmt,
  parseQuote,
  roundHeadline,
  scoreGame,
  scorecardNotes,
  settlementValue,
  signed,
  submitQuote,
  type MarketMakerDifficulty,
  type MarketMakerScore,
  type MarketMakerState,
} from '@/lib/drills/make-market';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

const DIFFICULTIES: readonly (readonly [MarketMakerDifficulty, string])[] = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
];

export function MakeMarketDrill() {
  const palette = usePalette();
  const [difficulty, setDifficulty] = useState<MarketMakerDifficulty>('medium');
  return (
    <RoundShell
      slug="make-market"
      intro="Quote a two-sided market on dice and get traded against. Scored on your quotes, not the dice."
      rules={[
        'Too tight and informed flow picks you off. Too wide and nobody trades.',
        'One die is revealed after each quote. Being lifted or hit is information: move your market with it.',
        'Scored out of 1000 on the expected value of your quotes against the best market available. Running out of time forfeits the round.',
      ]}
      variant={difficulty}
      setup={
        <>
          <SetupLabel>Difficulty</SetupLabel>
          <Segmented options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>{MM_DIFFICULTY_BLURBS[difficulty]}</Text>
        </>
      }>
      {(run) => <Board difficulty={difficulty} run={run} />}
    </RoundShell>
  );
}

type Phase = 'quoting' | 'result';

function Board({ difficulty, run }: { difficulty: MarketMakerDifficulty; run: RoundRun }) {
  const palette = usePalette();
  const settings = MM_PRESETS[difficulty];
  const [state, setState] = useState<MarketMakerState>(() => createGame(settings));
  const [phase, setPhase] = useState<Phase>('quoting');
  const [bid, setBid] = useState('');
  const [ask, setAsk] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deadline, setDeadline] = useState(() => Date.now() + settings.seconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(settings.seconds);
  const askRef = useRef<ComponentRef<typeof NativeTextInput>>(null);

  // Settles the round once, outside a state updater: the counterparty's action is drawn
  // at random, so settling inside one could draw twice.
  const settle = (next: MarketMakerState) => {
    setState(next);
    setPhase('result');
    const last = next.history[next.history.length - 1];
    if (last.quoteEv >= last.bestEv - 0.05) hapticCorrect();
    else if (last.timedOut) hapticWrong();
  };

  /** Running out of time forfeits the round: no market, no score for it. */
  const timeUp = () => {
    const fair = fairValue(state);
    settle(submitQuote(state, fair - 12, fair + 12, Math.random, true));
  };
  const timeUpRef = useRef(timeUp);
  useEffect(() => {
    timeUpRef.current = timeUp;
  });

  useEffect(() => {
    if (phase !== 'quoting') return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        timeUpRef.current();
      }
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [phase, deadline]);

  const sendQuote = () => {
    if (phase !== 'quoting') return;
    const quote = parseQuote(bid, ask);
    if ('error' in quote) {
      setError(quote.error);
      return;
    }
    setError(null);
    settle(submitQuote(state, quote.bid, quote.ask));
  };

  const next = () => {
    if (state.history.length >= settings.rounds) {
      const score = scoreGame(state);
      run.finish({
        label: 'Quoting score',
        display: `${score.score}/1000`,
        saved: score.score,
        extra: <Scorecard state={state} score={score} />,
      });
      return;
    }
    setBid('');
    setAsk('');
    setDeadline(Date.now() + settings.seconds * 1000);
    setSecondsLeft(settings.seconds);
    setPhase('quoting');
  };

  const last = state.history[state.history.length - 1] ?? null;
  const quoteNumber = Math.min(state.history.length + (phase === 'quoting' ? 1 : 0), settings.rounds);

  return (
    <View style={styles.container}>
      <View style={styles.statusLine}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{`Quote ${quoteNumber}/${settings.rounds}`}</Text>
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel="Seconds left">
          {phase === 'quoting' ? `${secondsLeft}s` : ''}
        </Text>
        <Text style={[styles.small, { color: palette.textSecondary }]} accessibilityLabel="Position">
          {`Position ${signed(state.position, 0)}`}
        </Text>
      </View>

      <View style={styles.dice}>
        {state.values.map((value, index) => {
          const shown = state.revealed[index];
          return (
            <View
              key={index}
              accessible
              accessibilityLabel={shown ? `Die ${index + 1}, ${value}` : `Die ${index + 1}, hidden`}
              style={[
                styles.die,
                { backgroundColor: shown ? palette.surface : palette.tintSoft, borderColor: palette.hair },
              ]}>
              <Text style={[styles.dieText, { color: shown ? palette.text : palette.textSecondary }]}>
                {shown ? value : '?'}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.small, styles.centered, { color: palette.textSecondary }]}>
        {`Quote on the total of all ${state.values.length} dice.`}
      </Text>

      {phase === 'quoting' ? (
        <View style={styles.form}>
          <View style={styles.inputs}>
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>Bid (you buy)</Text>
              <TextInput
                value={bid}
                onChangeText={setBid}
                autoFocus
                keyboardType="decimal-pad"
                inputMode="decimal"
                returnKeyType="next"
                onSubmitEditing={() => askRef.current?.focus()}
                accessibilityLabel="Bid (you buy)"
                selectionColor={palette.tint}
                style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
              />
            </View>
            <Text style={[styles.small, styles.at, { color: palette.textSecondary }]}>at</Text>
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>Ask (you sell)</Text>
              <TextInput
                ref={askRef}
                value={ask}
                onChangeText={setAsk}
                keyboardType="decimal-pad"
                inputMode="decimal"
                returnKeyType="done"
                onSubmitEditing={sendQuote}
                accessibilityLabel="Ask (you sell)"
                selectionColor={palette.tint}
                style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
              />
            </View>
          </View>
          {error ? <Text style={[styles.small, { color: palette.danger }]}>{error}</Text> : null}
          <PrimaryButton label="Quote" onPress={sendQuote} />
        </View>
      ) : last ? (
        <View style={styles.form}>
          <Text style={[styles.headline, { color: palette.text }]}>{roundHeadline(last)}</Text>
          <Card style={styles.readout}>
            <ReadoutRow label="Your market" value={`${fmt(last.bid)} at ${fmt(last.ask)}`} />
            <ReadoutRow label="Fair value was" value={fmt(last.fair, 2)} />
            <ReadoutRow label="Best market available" value={`${fmt(last.bestBid)} at ${fmt(last.bestAst)}`} />
            <ReadoutRow
              label="Expected value of your quote"
              value={signed(last.quoteEv, 2)}
              tone={last.quoteEv >= last.bestEv - 0.05 ? 'good' : undefined}
            />
            <ReadoutRow label="Best available was" value={signed(last.bestEv, 2)} />
            {last.round < settings.rounds ? (
              <ReadoutRow label="Fair value now" value={fmt(last.fairAfter, 2)} hint={fairMoveHint(last.action)} />
            ) : null}
          </Card>
          <PrimaryButton label={state.history.length >= settings.rounds ? 'See results' : 'Next quote'} onPress={next} />
        </View>
      ) : null}
    </View>
  );
}

function Scorecard({ state, score }: { state: MarketMakerState; score: MarketMakerScore }) {
  const palette = usePalette();
  return (
    <>
      <Card style={styles.readout}>
        <ReadoutRow label="Expected P&L of your quotes" value={signed(score.expectedPnl, 2)} />
        <ReadoutRow label="Best available" value={signed(score.bestPnl, 2)} />
        <ReadoutRow label="Edge given up" value={fmt(score.edgeLost, 2)} />
        <ReadoutRow
          label="Realised P&L (with luck)"
          value={signed(score.realisedPnl, 1)}
          hint="Noisy, so the score ignores it."
        />
        <ReadoutRow label="Average distance of mid from fair" value={fmt(score.centringError, 2)} />
        <ReadoutRow
          label="Your width vs optimal"
          value={`${fmt(score.averageWidth, 1)} vs ${fmt(score.bestAverageWidth, 1)}`}
        />
        <ReadoutRow
          label="Moved your market after a fill"
          value={
            score.skewOpportunities > 0 ? `${score.skewFollowed}/${score.skewOpportunities}` : 'no fills to react to'
          }
        />
        <ReadoutRow label="Dice settled at" value={String(settlementValue(state))} />
      </Card>
      <View style={styles.notes}>
        {scorecardNotes(score).map((note) => (
          <Text key={note} style={[styles.noteBody, { color: palette.textSecondary }]}>
            {note}
          </Text>
        ))}
      </View>
    </>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.tint },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.buttonLabel, { color: palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  statusLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  small: {
    fontSize: 14,
    ...Tabular,
  },
  centered: {
    textAlign: 'center',
  },
  clock: {
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  dice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  die: {
    width: 48,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dieText: {
    fontSize: 22,
    fontWeight: '700',
    ...Tabular,
  },
  form: {
    gap: Spacing.three,
  },
  inputs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  field: {
    flex: 1,
    gap: Spacing.one,
  },
  fieldLabel: {
    fontSize: 13,
  },
  at: {
    paddingBottom: Spacing.three,
  },
  input: {
    minHeight: 52,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '600',
    borderWidth: 1,
    borderRadius: Radius.small,
    ...Tabular,
  },
  headline: {
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
  },
  readout: {
    padding: Spacing.four,
    gap: Spacing.two,
  },
  notes: {
    gap: Spacing.two,
  },
  noteBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: Radius.pill,
  },
  buttonLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
});
