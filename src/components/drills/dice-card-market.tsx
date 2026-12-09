import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import {
  AssetTiles,
  bestLine,
  marketStyles as s,
  OptionChips,
  PlayBar,
  PracticeScreen,
  PrimaryButton,
  ResultCard,
  SideButton,
  Stepper,
} from '@/components/drills/make-market-parts';
import { Text } from '@/components/text';
import { Readable } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { useSiteScore } from '@/hooks/use-site-score';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { SITE_GAMES, UNRANKED_SETUP_LINE } from '@/lib/drills/ranked';
import { isRankedSettings } from '@/lib/drills/site/market-games';
import {
  customRange,
  customValue,
  decideRound,
  DEFAULT_UNITS,
  formatChips,
  formatSigned,
  MARKET_DIFFICULTIES,
  MARKET_DIFFICULTY_BLURBS,
  MARKET_DIFFICULTY_LABELS,
  MARKET_GAME_START_BALANCE,
  MARKET_GAMES,
  marketBestVariant,
  savedBalance,
  settingsFor,
  SIDE_LABELS,
  stepCustom,
  UNIT_CHOICES,
  type CustomField,
  type MarketGameKind,
} from '@/lib/drills/dice-card-market';
import {
  MARKET_PRESETS,
  type MarketDifficulty,
  type MarketRound,
  type MarketSettings,
  type QuoteTightness,
  type TradeSide,
} from '@/lib/drills/site/market-games';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

type Phase = 'setup' | 'deciding' | 'revealed' | 'finished';

type Finished = {
  balance: number;
  good: number;
  rounds: number;
  newBest: boolean;
  best: number | null;
  /** Null for a custom setup, which keeps no best. */
  variant: string | null;
};

const CUSTOM_FIELDS: { field: CustomField; label: (noun: string) => string }[] = [
  { field: 'count', label: (noun) => noun[0].toUpperCase() + noun.slice(1) },
  { field: 'hidden', label: () => 'Hidden' },
  { field: 'rounds', label: () => 'Rounds' },
  { field: 'seconds', label: () => 'Seconds' },
];

const QUOTE_OPTIONS: { value: QuoteTightness; label: string }[] = [
  { value: 'obvious', label: 'Obvious' },
  { value: 'standard', label: 'Standard' },
  { value: 'tight', label: 'Tight' },
];

/**
 * Dice Markets and Card Markets: one game, two decks. A dealer quotes on the total, some of it
 * hidden; buy, sell or pass before the clock runs out (which passes for you).
 */
export function MarketGame({ kind }: { kind: MarketGameKind }) {
  const config = MARKET_GAMES[kind];
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'deciding' || phase === 'revealed');
  const [difficulty, setDifficulty] = useState<MarketDifficulty>('medium');
  const [custom, setCustom] = useState<MarketSettings>(MARKET_PRESETS.medium);
  const [settings, setSettings] = useState<MarketSettings>(MARKET_PRESETS.medium);
  const [variant, setVariant] = useState<string | null>(null);
  const [roundNumber, setRoundNumber] = useState(1);
  const [round, setRound] = useState<MarketRound | null>(null);
  const [balance, setBalance] = useState(MARKET_GAME_START_BALANCE);
  const [units, setUnits] = useState<number>(DEFAULT_UNITS);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [lastSide, setLastSide] = useState<TradeSide>('pass');
  const [lastUnits, setLastUnits] = useState<number>(DEFAULT_UNITS);
  const [lastPnl, setLastPnl] = useState(0);
  const [eventNote, setEventNote] = useState<string | null>(null);
  const [good, setGood] = useState(0);
  const [finished, setFinished] = useState<Finished | null>(null);

  const active = settingsFor(difficulty, custom);
  const site = useSiteScore();
  const setupVariant = marketBestVariant(difficulty);
  const best = setupVariant ? getBestScore(config.slug, setupVariant) : null;

  const openRound = (s: MarketSettings) => {
    setRound(config.generate(s));
    setEventNote(null);
    setDeadline(Date.now() + s.seconds * 1000);
    setPhase('deciding');
  };

  // One finish per run: a second tap on the last Next before the re-render must not post the score twice.
  const finishedRef = useRef(false);

  const start = () => {
    finishedRef.current = false;
    setSettings(active);
    setVariant(setupVariant);
    setBalance(MARKET_GAME_START_BALANCE);
    setRoundNumber(1);
    setGood(0);
    setFinished(null);
    openRound(active);
  };

  const decide = (pressed: TradeSide) => {
    if (!round || phase !== 'deciding') return;
    // Out of time passes, even for a tap that lands before the clock's timer fires.
    const side = deadline !== null && Date.now() >= deadline ? 'pass' : pressed;
    const decision = decideRound(round, side, units, settings, config);
    setRound(decision.settled);
    setEventNote(decision.eventNote);
    setDeadline(null);
    setBalance((b) => b + decision.pnl);
    setLastSide(side);
    setLastUnits(units);
    setLastPnl(decision.pnl);
    if (decision.good) setGood((n) => n + 1);
    if (decision.pnl > 0) hapticCorrect();
    else if (decision.pnl < 0) hapticWrong();
    setPhase('revealed');
  };

  // Out of time passes, as on the site.
  const secondsLeft = Math.ceil(
    useCountdown({ ms: settings.seconds * 1000, endsAt: phase === 'deciding' ? deadline : null, stepMs: 1000 }, () => decide('pass')) / 1000,
  );

  const nextRound = () => {
    if (roundNumber >= settings.rounds) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const saved = savedBalance(balance);
      const newBest = variant !== null && recordScore(config.slug, variant, saved);
      // The site ranks the Medium setup only, a custom one set to match included.
      if (isRankedSettings(settings)) site.submitScore(SITE_GAMES[config.slug], saved);
      else site.keepLocal(UNRANKED_SETUP_LINE);
      setFinished({
        balance,
        good,
        rounds: settings.rounds,
        newBest,
        best: variant !== null ? getBestScore(config.slug, variant) : null,
        variant,
      });
      hapticFinished();
      setPhase('finished');
      return;
    }
    setRoundNumber((n) => n + 1);
    openRound(settings);
  };

  if ((phase === 'deciding' || phase === 'revealed') && round) {
    const deciding = phase === 'deciding';
    const pnl = balance - MARKET_GAME_START_BALANCE;
    return (
      <View style={[s.flex, { backgroundColor: palette.background }]}>
        <PlayBar
          items={[
            { label: 'Round', value: `${roundNumber}/${settings.rounds}` },
            { label: 'Balance', value: formatChips(balance), color: pnl < 0 ? palette.danger : undefined },
            { label: 'Time', value: deciding ? `${secondsLeft}s` : '·' },
          ]}
          fraction={deciding ? secondsLeft / settings.seconds : undefined}
        />
        <ScrollView style={s.flex} contentContainerStyle={[s.play, Readable]}>
          <AssetTiles
            faces={(deciding ? round.faces : round.values).map((face) => (face === null ? null : config.renderFace(face)))}
            highlight={deciding ? undefined : round.faces.map((face) => face === null)}
          />

          <View style={s.centre}>
            <Text style={[s.note, { color: palette.textSecondary }]}>
              Total of {round.faces.length} {config.assetNoun}
            </Text>
            <Text style={[s.big, { color: palette.text }]} accessibilityLabel={`Bid ${round.bid}, ask ${round.ask}`}>
              {round.bid} <Text style={[s.body, { color: palette.textSecondary }]}>at</Text> {round.ask}
            </Text>
          </View>

          {deciding ? (
            <View style={s.stack}>
              <OptionChips
                caption="Units"
                options={UNIT_CHOICES.map((choice) => ({ value: choice, label: String(choice) }))}
                value={units}
                onChange={setUnits}
              />
              <View style={s.row}>
                <SideButton label="Sell" price={String(round.bid)} onPress={() => decide('sell')} />
                <SideButton label="Pass" soft onPress={() => decide('pass')} />
                <SideButton label="Buy" price={String(round.ask)} onPress={() => decide('buy')} />
              </View>
            </View>
          ) : (
            <View style={[s.centre, s.stack]} accessibilityLiveRegion="polite">
              {eventNote ? <Text style={[s.note, s.centered, { color: palette.warning }]}>{eventNote}</Text> : null}
              <Text style={[s.body, s.centered, { color: palette.textSecondary }]}>
                Total <Text style={{ color: palette.text, fontWeight: '700' }}>{round.actualSum}</Text> · EV{' '}
                {round.evSum} · {SIDE_LABELS[lastSide]}
                {lastSide !== 'pass' ? ` ${lastUnits}` : ''}
              </Text>
              <Text
                style={[
                  s.big,
                  { color: lastPnl > 0 ? palette.success : lastPnl < 0 ? palette.danger : palette.text },
                ]}>
                {formatSigned(lastPnl)}
              </Text>
              <PrimaryButton label={roundNumber >= settings.rounds ? 'See results' : 'Next round'} onPress={nextRound} />
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  const shownCustom = settingsFor('custom', custom);
  return (
    <PracticeScreen
      result={
        finished ? (
          <ResultCard
            caption="Final balance"
            value={formatChips(finished.balance)}
            lines={[
              `${formatSigned(finished.balance - MARKET_GAME_START_BALANCE)} P&L · ${finished.good}/${finished.rounds} on the EV side`,
              ...(finished.variant === null ? ['Custom setups keep no best.'] : []),
              ...(site.line ? [site.line] : []),
            ]}
            bestLine={bestLine(finished.newBest, finished.best !== null ? String(finished.best) : null)}
            newBest={finished.newBest}
          />
        ) : undefined
      }
      intro={config.intro}
      rules={[
        config.instructions,
        `You start with ${MARKET_GAME_START_BALANCE}. Buy pays the total less the ask, sell pays the bid less the total, times your units.`,
        'Run out of time and you pass.',
      ]}
      bestNote={
        setupVariant === null
          ? 'Custom setups keep no best.'
          : best !== null
            ? `Your best balance on ${MARKET_DIFFICULTY_LABELS[difficulty]}: ${best}`
            : `No score on ${MARKET_DIFFICULTY_LABELS[difficulty]} yet`
      }
      startLabel={phase === 'finished' ? 'Play again' : 'Start'}
      onStart={start}>
      <OptionChips
        caption={`Difficulty · ${active.rounds} rounds`}
        options={MARKET_DIFFICULTIES.map((level) => ({ value: level, label: MARKET_DIFFICULTY_LABELS[level] }))}
        value={difficulty}
        onChange={setDifficulty}
        note={difficulty === 'custom' ? undefined : MARKET_DIFFICULTY_BLURBS[difficulty]}
      />
      {difficulty === 'custom' ? (
        <View>
          {CUSTOM_FIELDS.map(({ field, label }) => {
            const range = customRange(field, shownCustom);
            return (
              <Stepper
                key={field}
                label={label(config.assetNoun)}
                value={customValue(field, shownCustom)}
                min={range.min}
                max={range.max}
                onStep={(delta) => setCustom((c) => stepCustom(c, field, delta))}
              />
            );
          })}
        </View>
      ) : null}
      {difficulty === 'custom' ? (
        <>
          <OptionChips
            caption="Quotes"
            options={QUOTE_OPTIONS}
            value={custom.quotes}
            onChange={(quotes) => setCustom((c) => ({ ...c, quotes }))}
          />
          <OptionChips
            caption="Market events"
            options={[
              { value: 'off', label: 'Off' },
              { value: 'on', label: 'On' },
            ]}
            value={custom.events ? 'on' : 'off'}
            onChange={(value) => setCustom((c) => ({ ...c, events: value === 'on' }))}
          />
        </>
      ) : null}
    </PracticeScreen>
  );
}
