import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, ScrollView, TextInput as NativeTextInput, View } from 'react-native';

import {
  AssetTiles,
  bestLine,
  DetailCard,
  marketStyles as s,
  OptionChips,
  PlayBar,
  PracticeScreen,
  PrimaryButton,
  ResultCard,
  StatRow,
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
  checkQuote,
  fairHint,
  fmt,
  isGoodQuote,
  MM_BLURBS,
  MM_DIFFICULTIES,
  MM_LABELS,
  quoteNumber,
  roundMessage,
  scorecardNotes,
  signed,
  timeOutRound,
  type MmDifficulty,
} from '@/lib/drills/make-market';
import {
  createGame,
  MM_PRESETS,
  scoreGame,
  settlementValue,
  submitQuote,
  type MarketMakerScore,
  type MarketMakerState,
} from '@/lib/drills/site/make-market';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

const SLUG = 'make-market';

type Phase = 'setup' | 'quoting' | 'result' | 'finished';

type Finished = { state: MarketMakerState; score: MarketMakerScore; newBest: boolean; best: number | null };

export function MakeMarketDrill() {
  const palette = usePalette();
  const [phase, setPhase] = useState<Phase>('setup');
  useLeaveGuard(phase === 'quoting' || phase === 'result');
  const [difficulty, setDifficulty] = useState<MmDifficulty>('medium');
  const [game, setGame] = useState<MarketMakerState | null>(null);
  const [bid, setBid] = useState('');
  const [ask, setAsk] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  // The difficulty the game in play was started on, which keys its best.
  const [played, setPlayed] = useState<MmDifficulty>('medium');
  const askRef = useRef<ComponentRef<typeof NativeTextInput>>(null);

  // A game keeps the settings it started with; the chips only change the next one.
  const settings = game?.settings ?? MM_PRESETS[difficulty];
  const best = getBestScore(SLUG, difficulty);
  const site = useSiteScore();

  const openQuote = (seconds: number) => {
    setBid('');
    setAsk('');
    setError(null);
    setDeadline(Date.now() + seconds * 1000);
    setPhase('quoting');
  };

  // One finish per run: a second tap on the last Next before the re-render must not post the score twice.
  const finishedRef = useRef(false);

  const start = () => {
    finishedRef.current = false;
    const fresh = createGame(MM_PRESETS[difficulty]);
    setGame(fresh);
    setPlayed(difficulty);
    setFinished(null);
    openQuote(fresh.settings.seconds);
  };

  /** Running out of time forfeits the round: no market, no score for it. */
  const timeUp = () => {
    if (phase !== 'quoting' || !game) return;
    Keyboard.dismiss();
    setGame(timeOutRound(game));
    setDeadline(null);
    hapticWrong();
    setPhase('result');
  };

  const secondsLeft = Math.ceil(
    useCountdown({ ms: settings.seconds * 1000, endsAt: phase === 'quoting' ? deadline : null, stepMs: 1000 }, timeUp) / 1000,
  );

  const sendQuote = () => {
    if (!game || phase !== 'quoting') return;
    // A quote sent after the deadline, before the clock's timer has fired, is still a forfeit.
    if (deadline !== null && Date.now() >= deadline) {
      timeUp();
      return;
    }
    const check = checkQuote(bid, ask);
    if (!check.ok) {
      setError(check.error);
      hapticWrong();
      return;
    }
    Keyboard.dismiss();
    setError(null);
    setDeadline(null);
    const next = submitQuote(game, check.bid, check.ask);
    setGame(next);
    const last = next.history[next.history.length - 1];
    if (isGoodQuote(last)) hapticCorrect();
    setPhase('result');
  };

  const next = () => {
    if (!game) return;
    if (game.history.length >= game.settings.rounds) {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const score = scoreGame(game);
      const variant = played;
      const newBest = recordScore(SLUG, variant, score.score);
      // Only Medium is ranked on the site.
      if (variant === 'medium') site.submitScore(SITE_GAMES['make-market'], Math.max(0, Math.round(score.score)));
      else site.keepLocal(UNRANKED_SETUP_LINE);
      setFinished({ state: game, score, newBest, best: getBestScore(SLUG, variant) });
      setGame(null);
      hapticFinished();
      setPhase('finished');
      return;
    }
    openQuote(game.settings.seconds);
  };

  if ((phase === 'quoting' || phase === 'result') && game) {
    const last = game.history[game.history.length - 1] ?? null;
    const quoting = phase === 'quoting';
    return (
      <View style={[s.flex, { backgroundColor: palette.background }]}>
        <PlayBar
          items={[
            { label: 'Quote', value: `${quoteNumber(game, quoting)}/${game.settings.rounds}` },
            { label: 'Time', value: quoting ? `${secondsLeft}s` : '·' },
            { label: 'Position', value: signed(game.position, 0) },
          ]}
          fraction={quoting ? secondsLeft / game.settings.seconds : undefined}
        />
        <KeyboardRoom>
          <ScrollView
            style={s.flex}
            contentContainerStyle={[s.play, Readable]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets>
            <View style={s.centre}>
              <AssetTiles faces={game.values.map((value, i) => (game.revealed[i] ? String(value) : null))} />
              <Text style={[s.note, s.centered, { color: palette.textSecondary }]}>
                Quote on the total of all {game.values.length} dice.
              </Text>
            </View>

            {quoting ? (
              <View style={s.stack}>
                <View style={s.inputs}>
                  <View style={s.field}>
                    <Text style={[s.note, { color: palette.textSecondary }]}>Bid (you buy)</Text>
                    <TextInput
                      value={bid}
                      onChangeText={setBid}
                      autoFocus
                      keyboardType="decimal-pad"
                      inputMode="decimal"
                      returnKeyType="next"
                      onSubmitEditing={() => askRef.current?.focus()}
                      submitBehavior="submit"
                      accessibilityLabel="Bid, the price you buy at"
                      selectionColor={palette.tint}
                      style={[s.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
                    />
                  </View>
                  <Text style={[s.body, s.at, { color: palette.textSecondary }]}>at</Text>
                  <View style={s.field}>
                    <Text style={[s.note, { color: palette.textSecondary }]}>Ask (you sell)</Text>
                    <TextInput
                      ref={askRef}
                      value={ask}
                      onChangeText={setAsk}
                      keyboardType="decimal-pad"
                      inputMode="decimal"
                      returnKeyType="done"
                      onSubmitEditing={sendQuote}
                      accessibilityLabel="Ask, the price you sell at"
                      selectionColor={palette.tint}
                      style={[s.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border }]}
                    />
                  </View>
                </View>
                {error ? (
                  <Text style={[s.error, { color: palette.danger }]} accessibilityLiveRegion="polite">
                    {error}
                  </Text>
                ) : null}
                <PrimaryButton label="Quote" onPress={sendQuote} />
              </View>
            ) : last ? (
              <View style={s.stack}>
                <Text style={[s.headline, { color: palette.text }]} accessibilityLiveRegion="polite">
                  {roundMessage(last)}
                </Text>
                <DetailCard>
                  <StatRow label="Your market" value={`${fmt(last.bid)} at ${fmt(last.ask)}`} />
                  <StatRow label="Fair value was" value={fmt(last.fair, 2)} />
                  <StatRow label="Best market available" value={`${fmt(last.bestBid)} at ${fmt(last.bestAst)}`} />
                  <StatRow
                    label="Expected value of your quote"
                    value={signed(last.quoteEv, 2)}
                    tone={isGoodQuote(last) ? 'good' : undefined}
                  />
                  <StatRow label="Best available was" value={signed(last.bestEv, 2)} />
                  {last.round < game.settings.rounds ? (
                    <StatRow label="Fair value now" value={fmt(last.fairAfter, 2)} hint={fairHint(last.action)} />
                  ) : null}
                </DetailCard>
                <PrimaryButton
                  label={game.history.length >= game.settings.rounds ? 'See results' : 'Next quote'}
                  onPress={next}
                />
              </View>
            ) : null}
          </ScrollView>
        </KeyboardRoom>
      </View>
    );
  }

  return (
    <PracticeScreen
      result={finished ? <Scorecard finished={finished} siteLine={site.line} /> : undefined}
      intro="Quote a two-sided market on dice and get traded against. Scored on your quotes, not the dice."
      rules={[
        'Quote a bid and an ask on the total of all the dice. Some are hidden.',
        'Too tight and informed flow picks you off. Too wide and nobody trades.',
        'A die is revealed after each quote. Run out of time and the round is forfeited.',
        'Scored out of 1000 on the expected value of your quotes against the best available.',
      ]}
      bestNote={best !== null ? `Your best on ${MM_LABELS[difficulty]}: ${best}/1000` : `No score on ${MM_LABELS[difficulty]} yet`}
      startLabel={phase === 'finished' ? 'Play again' : 'Start'}
      onStart={start}>
      <OptionChips
        caption="Difficulty"
        options={MM_DIFFICULTIES.map((level) => ({ value: level, label: MM_LABELS[level] }))}
        value={difficulty}
        onChange={setDifficulty}
        note={MM_BLURBS[difficulty]}
      />
    </PracticeScreen>
  );
}

function Scorecard({ finished, siteLine }: { finished: Finished; siteLine: string | null }) {
  const palette = usePalette();
  const { score, state, newBest, best } = finished;
  return (
    <View style={s.stack}>
      <ResultCard
        caption="Quoting score"
        value={String(score.score)}
        suffix="/1000"
        lines={siteLine ? [siteLine] : []}
        bestLine={bestLine(newBest, best !== null ? `${best}/1000` : null)}
        newBest={newBest}
      />
      <DetailCard>
        <StatRow label="Expected P&L of your quotes" value={signed(score.expectedPnl, 2)} />
        <StatRow label="Best available" value={signed(score.bestPnl, 2)} />
        <StatRow label="Edge given up" value={fmt(score.edgeLost, 2)} />
        <StatRow
          label="Realised P&L (with luck)"
          value={signed(score.realisedPnl, 1)}
          hint="Noisy, so the score ignores it."
        />
        <StatRow label="Average |mid − fair|" value={fmt(score.centringError, 2)} />
        <StatRow
          label="Your width vs optimal"
          value={`${fmt(score.averageWidth, 1)} vs ${fmt(score.bestAverageWidth, 1)}`}
        />
        <StatRow
          label="Moved your market after a fill"
          value={score.skewOpportunities > 0 ? `${score.skewFollowed}/${score.skewOpportunities}` : 'no fills to react to'}
        />
        <StatRow label="Dice settled at" value={String(settlementValue(state))} />
      </DetailCard>
      <DetailCard>
        {scorecardNotes(score).map((note) => (
          <Text key={note} style={[s.body, { color: palette.textSecondary }]}>
            {note}
          </Text>
        ))}
      </DetailCard>
    </View>
  );
}
