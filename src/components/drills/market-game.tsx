import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RoundShell, SetupLabel, type RoundRun } from '@/components/drills/round-shell';
import { Text } from '@/components/text';
import { Chip, Segmented } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';
import {
  CUSTOM_LIMITS,
  MARKET_DIFFICULTY_BLURBS,
  MARKET_DIFFICULTY_LABELS,
  MARKET_EVENT_CHANCE,
  MARKET_GAMES,
  MARKET_GAME_START_BALANCE,
  MARKET_PRESETS,
  MARKET_SIDE_LABELS,
  MARKET_UNIT_CHOICES,
  bestSide,
  clampCustomSettings,
  formatChips,
  formatSignedChips,
  isRankedSettings,
  marketEventNote,
  redrawHiddenAsset,
  settleRound,
  type MarketDifficulty,
  type MarketGameConfig,
  type MarketGameKind,
  type MarketRound,
  type MarketSettings,
  type QuoteTightness,
  type TradeSide,
} from '@/lib/drills/market-games';

const DIFFICULTIES = (Object.keys(MARKET_DIFFICULTY_LABELS) as MarketDifficulty[]).map(
  (level) => [level, MARKET_DIFFICULTY_LABELS[level]] as const,
);

export function DiceMarketsDrill() {
  return <MarketGame kind="dice" />;
}

export function CardMarketsDrill() {
  return <MarketGame kind="cards" />;
}

/**
 * Dice Markets and Card Markets: a dealer quotes on the sum of some assets, a few hidden.
 * Buy, sell or pass each round, sized 1, 5 or 10, against a per-round clock.
 */
function MarketGame({ kind }: { kind: MarketGameKind }) {
  const config = MARKET_GAMES[kind];
  const palette = usePalette();
  const [difficulty, setDifficulty] = useState<MarketDifficulty>('medium');
  const [custom, setCustom] = useState<MarketSettings>(MARKET_PRESETS.medium);
  const settings = difficulty === 'custom' ? clampCustomSettings(custom) : MARKET_PRESETS[difficulty];
  // Each preset keeps its own best; a custom setup keeps none.
  const variant = difficulty === 'custom' ? null : difficulty;

  return (
    <RoundShell
      slug={config.slug}
      intro={config.intro}
      rules={[
        config.instructions,
        `Start with ${MARKET_GAME_START_BALANCE} chips. Buy lifts the ask, sell hits the bid, pass is flat. Run out of time and you pass.`,
      ]}
      variant={variant}
      setup={
        <>
          <SetupLabel>{`Difficulty · ${settings.rounds} rounds`}</SetupLabel>
          <Segmented options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
          {difficulty === 'custom' ? (
            <CustomSettings noun={config.assetNoun} value={custom} onChange={setCustom} />
          ) : (
            <Text style={[styles.note, { color: palette.textSecondary }]}>{MARKET_DIFFICULTY_BLURBS[difficulty]}</Text>
          )}
          {!isRankedSettings(settings) ? (
            <Text style={[styles.note, { color: palette.textSecondary }]}>Only the Medium setup is ranked on the site.</Text>
          ) : null}
        </>
      }>
      {(run) => <Board config={config} settings={settings} run={run} />}
    </RoundShell>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const palette = usePalette();
  const step = (delta: number) => onChange(Math.max(min, Math.min(max, value + delta)));
  return (
    <View style={styles.stepper}>
      <Text style={[styles.stepperLabel, { color: palette.text }]}>{label}</Text>
      <View style={styles.stepperControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onPress={() => step(-1)}
          style={[styles.stepButton, { backgroundColor: palette.raised, opacity: value <= min ? 0.4 : 1 }]}>
          <Text style={[styles.stepGlyph, { color: palette.text }]}>−</Text>
        </Pressable>
        <Text style={[styles.stepValue, { color: palette.text }]} accessibilityLabel={label}>
          {value}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onPress={() => step(1)}
          style={[styles.stepButton, { backgroundColor: palette.raised, opacity: value >= max ? 0.4 : 1 }]}>
          <Text style={[styles.stepGlyph, { color: palette.text }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const QUOTES: readonly (readonly [QuoteTightness, string])[] = [
  ['obvious', 'Obvious'],
  ['standard', 'Standard'],
  ['tight', 'Tight'],
];

function CustomSettings({
  noun,
  value,
  onChange,
}: {
  noun: string;
  value: MarketSettings;
  onChange: (value: MarketSettings) => void;
}) {
  const clamped = clampCustomSettings(value);
  const set = (patch: Partial<MarketSettings>) => onChange(clampCustomSettings({ ...clamped, ...patch }));
  return (
    <View style={styles.custom}>
      <Stepper
        label={`${noun[0].toUpperCase()}${noun.slice(1)}`}
        value={clamped.count}
        min={CUSTOM_LIMITS.count.min}
        max={CUSTOM_LIMITS.count.max}
        onChange={(count) => set({ count })}
      />
      <Stepper
        label="Hidden"
        value={clamped.hiddenMax}
        min={1}
        max={clamped.count - 1}
        onChange={(hidden) => set({ hiddenMin: hidden, hiddenMax: hidden })}
      />
      <Stepper
        label="Rounds"
        value={clamped.rounds}
        min={CUSTOM_LIMITS.rounds.min}
        max={CUSTOM_LIMITS.rounds.max}
        onChange={(rounds) => set({ rounds })}
      />
      <Stepper
        label="Seconds"
        value={clamped.seconds}
        min={CUSTOM_LIMITS.seconds.min}
        max={CUSTOM_LIMITS.seconds.max}
        onChange={(seconds) => set({ seconds })}
      />
      <SetupLabel>Quotes</SetupLabel>
      <Segmented options={QUOTES} value={clamped.quotes} onChange={(quotes) => set({ quotes })} />
      <View style={styles.chips}>
        <Chip label="Market events off" selected={!clamped.events} onPress={() => set({ events: false })} />
        <Chip label="Market events on" selected={clamped.events} onPress={() => set({ events: true })} />
      </View>
    </View>
  );
}

type Phase = 'deciding' | 'revealed';

function Board({ config, settings, run }: { config: MarketGameConfig; settings: MarketSettings; run: RoundRun }) {
  const palette = usePalette();
  const [roundNumber, setRoundNumber] = useState(1);
  const [round, setRound] = useState<MarketRound>(() => config.generate(settings));
  const [phase, setPhase] = useState<Phase>('deciding');
  const [units, setUnits] = useState<number>(5);
  const [balance, setBalance] = useState(MARKET_GAME_START_BALANCE);
  const [last, setLast] = useState<{ side: TradeSide; pnl: number; units: number; note: string | null } | null>(null);
  const [good, setGood] = useState(0);
  const [deadline, setDeadline] = useState(() => Date.now() + settings.seconds * 1000);
  const [secondsLeft, setSecondsLeft] = useState(settings.seconds);

  const decide = (side: TradeSide) => {
    if (phase !== 'deciding') return;
    let settled = round;
    let note: string | null = null;
    if (settings.events && side !== 'pass' && Math.random() < MARKET_EVENT_CHANCE) {
      const moved = redrawHiddenAsset(round, config.drawValue());
      if (moved) {
        settled = moved;
        note = marketEventNote(config.assetNoun);
        setRound(moved);
      }
    }
    const pnl = settleRound(settled, side, units);
    setBalance((b) => b + pnl);
    setLast({ side, pnl, units, note });
    if (side === bestSide(round)) setGood((n) => n + 1);
    if (pnl > 0) hapticCorrect();
    else if (pnl < 0) hapticWrong();
    setPhase('revealed');
  };

  // The clock runs off a deadline and reaches `decide` through a ref, so changing the unit
  // size never restarts it (the site fixed the same bug).
  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });

  useEffect(() => {
    if (phase !== 'deciding') return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
        decideRef.current('pass');
      }
    };
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [phase, deadline]);

  const nextRound = () => {
    if (roundNumber >= settings.rounds) {
      const pnl = balance - MARKET_GAME_START_BALANCE;
      run.finish({
        label: 'Final balance',
        display: formatChips(balance),
        saved: Math.max(0, Math.round(balance)),
        details: [`${formatSignedChips(pnl)} P&L · ${good}/${settings.rounds} on the EV side`],
      });
      return;
    }
    setRoundNumber((n) => n + 1);
    setRound(config.generate(settings));
    setLast(null);
    setDeadline(Date.now() + settings.seconds * 1000);
    setSecondsLeft(settings.seconds);
    setPhase('deciding');
  };

  const faces = phase === 'revealed' ? round.values : round.faces;
  const pnlSoFar = balance - MARKET_GAME_START_BALANCE;

  return (
    <View style={styles.container}>
      <View style={styles.statusLine}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`${roundNumber} / ${settings.rounds} · `}
          <Text style={{ color: pnlSoFar >= 0 ? palette.text : palette.danger }} accessibilityLabel="Balance">
            {formatChips(balance)}
          </Text>
        </Text>
        <Text style={[styles.clock, { color: palette.text }]} accessibilityLabel="Seconds left">
          {phase === 'deciding' ? `${secondsLeft}s` : ''}
        </Text>
      </View>

      <View style={styles.faces}>
        {faces.map((face, index) => {
          const hidden = round.faces[index] == null;
          return (
            <View
              key={index}
              accessible
              accessibilityLabel={face == null ? 'Hidden' : `${hidden ? 'Revealed ' : ''}${config.renderFace(face)}`}
              style={[
                styles.face,
                {
                  backgroundColor: hidden
                    ? phase === 'revealed'
                      ? palette.tintSoft
                      : palette.muted
                    : palette.surface,
                  borderColor: palette.hair,
                },
              ]}>
              <Text
                style={[
                  styles.faceText,
                  { color: hidden ? (phase === 'revealed' ? palette.tint : palette.textSecondary) : palette.text },
                ]}>
                {face == null ? '?' : config.renderFace(face)}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.quoteBlock}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`Total of ${round.faces.length} ${config.assetNoun}`}
        </Text>
        <Text style={[styles.quote, { color: palette.text }]} accessibilityLabel={`Bid ${round.bid}, ask ${round.ask}`}>
          {round.bid}
          <Text style={[styles.at, { color: palette.textSecondary }]}> at </Text>
          {round.ask}
        </Text>
      </View>

      {phase === 'deciding' ? (
        <>
          <View style={styles.unitsRow}>
            <Text style={[styles.small, { color: palette.textSecondary }]}>Units</Text>
            {MARKET_UNIT_CHOICES.map((choice) => (
              <Chip
                key={choice}
                label={String(choice)}
                selected={units === choice}
                onPress={() => setUnits(choice)}
              />
            ))}
          </View>
          <View style={styles.trades}>
            <TradeButton label={`Sell ${round.bid}`} onPress={() => decide('sell')} />
            <TradeButton label="Pass" secondary onPress={() => decide('pass')} />
            <TradeButton label={`Buy ${round.ask}`} onPress={() => decide('buy')} />
          </View>
        </>
      ) : last ? (
        <View style={styles.reveal}>
          {last.note ? <Text style={[styles.small, styles.centered, { color: palette.warning }]}>{last.note}</Text> : null}
          <Text style={[styles.small, styles.centered, { color: palette.textSecondary }]}>
            {`Total ${round.actualSum} · EV ${round.evSum} · ${MARKET_SIDE_LABELS[last.side]}${last.side !== 'pass' ? ` ${last.units}` : ''}`}
          </Text>
          <Text
            accessibilityLabel="Round P&L"
            style={[
              styles.pnl,
              { color: last.pnl > 0 ? palette.success : last.pnl < 0 ? palette.danger : palette.text },
            ]}>
            {formatSignedChips(last.pnl)}
          </Text>
          <TradeButton
            label={roundNumber >= settings.rounds ? 'See results' : 'Next round'}
            onPress={nextRound}
          />
        </View>
      ) : null}
    </View>
  );
}

function TradeButton({ label, onPress, secondary }: { label: string; onPress: () => void; secondary?: boolean }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.trade,
        { backgroundColor: secondary ? palette.tintSoft : palette.tint },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.tradeLabel, { color: secondary ? palette.tint : palette.onTint }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
    gap: Spacing.five,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  custom: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperLabel: {
    fontSize: 16,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  stepButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  stepGlyph: {
    fontSize: 22,
    fontWeight: '600',
  },
  stepValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    ...Tabular,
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
  faces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  face: {
    width: 48,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
  },
  faceText: {
    fontSize: 22,
    fontWeight: '700',
    ...Tabular,
  },
  quoteBlock: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  quote: {
    fontSize: 38,
    fontWeight: '700',
    ...Tabular,
  },
  at: {
    fontSize: 18,
    fontWeight: '500',
  },
  unitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  trades: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  trade: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  tradeLabel: {
    fontSize: 16,
    fontWeight: '700',
    ...Tabular,
  },
  reveal: {
    alignItems: 'stretch',
    gap: Spacing.three,
  },
  pnl: {
    textAlign: 'center',
    fontSize: 38,
    fontWeight: '700',
    ...Tabular,
  },
});
