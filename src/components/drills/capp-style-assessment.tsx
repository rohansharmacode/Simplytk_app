import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CappSlider,
  MostLeastCards,
  PickOptions,
  RankCards,
  ReviewEntry,
  RowChips,
  TraitLine,
  TypedAnswer,
  type CappReview,
} from '@/components/drills/capp-style-assessment-items';
import {
  PracticeNote,
  ReadyIntro,
  ResultCard,
  Reveal,
  RunBar,
  SectionLabel,
  StartButton,
  partStyles,
} from '@/components/drills/numerical-reasoning-parts';
import { NumericalBarChart, NumericalTableView } from '@/components/drills/numerical-reasoning-table';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import {
  CAPP_SECTION_ORDER,
  EMPTY_DRAFT,
  addTally,
  cappAnswer,
  cappStatus,
  draftTouched,
  emptyTallies,
  markMostLeast,
  partOf,
  toggleOrder,
  typeKey,
  type CappDraft,
  type CappTallies,
  type TypedKey,
} from '@/lib/drills/capp-style-assessment';
import { readRecentCappRuns, rememberCappRun } from '@/lib/drills/capp-style-assessment-recent';
import { acceptsAnswer, formatRunClock } from '@/lib/drills/numerical-reasoning';
import {
  CAPP_BEHAVIOURAL_COUNT,
  CAPP_DURATION,
  CAPP_NUMERICAL_COUNT,
  CAPP_POINTS_PER_ITEM,
  CAPP_SECTION_LABELS,
  CAPP_SITUATIONAL_COUNT,
  CAPP_VARIANT,
  generateCappSession,
  isScoredCappItem,
  parseSliderValue,
  scoreCappAnswer,
  summariseTraits,
  type CappItem,
  type CappSliderItem,
  type CappTraitReadout,
} from '@/lib/drills/site/capp-style';
import { hapticFinished } from '@/lib/haptics';

const SLUG = 'capp-style-assessment';
const VARIANT = 'best';

type Phase = 'ready' | 'playing' | 'done';

/** What a run has added up so far. */
type CappRun = {
  score: number;
  exact: number;
  skipped: number;
  review: CappReview[];
  tallies: CappTallies;
};

const EMPTY_RUN: CappRun = { score: 0, exact: 0, skipped: 0, review: [], tallies: emptyTallies() };

const PARTS = [
  { label: '1. Situational judgement', count: `${CAPP_SITUATIONAL_COUNT} scenarios` },
  { label: '2. Behavioural sliders', count: `${CAPP_BEHAVIOURAL_COUNT} pairs` },
  { label: '3. Numerical', count: `${CAPP_NUMERICAL_COUNT} questions` },
];

/**
 * The Capp-Style Assessment: one sitting in the reported shape of the Rothschild & Co
 * online assessment. Twelve situational scenarios (rank five responses, or mark the most and
 * least likely of four), twenty behavioural sliders that are never scored, and twelve
 * numerical questions on a chart or table, answered by picking, typing or ranking the rows.
 * Every answer is scored by the site's own `scoreCappAnswer`. The run is capped at forty
 * minutes and ends as soon as the last item is answered.
 */
export function CappStyleAssessmentDrill() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const variant = CAPP_VARIANT;
  const [phase, setPhase] = useState<Phase>('ready');
  useLeaveGuard(phase === 'playing');
  const [items, setItems] = useState<CappItem[]>([]);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<CappDraft>(EMPTY_DRAFT);
  const [run, setRun] = useState<CappRun>(EMPTY_RUN);
  const [traits, setTraits] = useState<CappTraitReadout[]>([]);
  const [remaining, setRemaining] = useState(CAPP_DURATION);
  const [itemSeconds, setItemSeconds] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const endsAt = useRef(0);
  const itemStartedAt = useRef(0);
  const lastAnswer = useRef<number | null>(null);
  const sliders = useRef<{ item: CappSliderItem; value: number }[]>([]);
  const best = getBestScore(SLUG, VARIANT);

  const start = () => {
    // Drawn around the runs played last on this phone, as the site does for a signed-out player.
    const session = generateCappSession(Math.random, null, variant.banks, readRecentCappRuns());
    rememberCappRun(session);
    const now = Date.now();
    setItems(session);
    setIndex(0);
    setDraft(EMPTY_DRAFT);
    setRun(EMPTY_RUN);
    setTraits([]);
    setRemaining(CAPP_DURATION);
    setItemSeconds(0);
    setNewBest(false);
    endsAt.current = now + CAPP_DURATION * 1000;
    itemStartedAt.current = now;
    lastAnswer.current = null;
    sliders.current = [];
    setPhase('playing');
  };

  const finish = (final: CappRun) => {
    setRun(final);
    setTraits(summariseTraits(sliders.current, variant.banks.traits));
    setNewBest(recordScore(SLUG, VARIANT, final.score));
    hapticFinished();
    setPhase('done');
  };

  const timeUp = useEffectEvent(() => finish(run));

  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => {
      const now = Date.now();
      const left = (endsAt.current - now) / 1000;
      setRemaining(left);
      setItemSeconds(Math.max(0, Math.floor((now - itemStartedAt.current) / 1000)));
      if (left <= 0) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [phase]);

  const item = items[index];

  /** Records the item on screen (an answer, or null for a skip) and serves the next one. */
  const settle = (answer: string | null) => {
    const now = Date.now();
    // Out of time, the clock's next tick ends the run; nothing counts in between.
    if (phase !== 'playing' || !item || now >= endsAt.current || !acceptsAnswer(lastAnswer.current, now)) return;
    lastAnswer.current = now;
    const seconds = Math.round((now - itemStartedAt.current) / 1000);
    let next: CappRun;
    if (answer === null) {
      next = isScoredCappItem(item)
        ? {
            ...run,
            skipped: run.skipped + 1,
            tallies: addTally(run.tallies, item.section, 0, CAPP_POINTS_PER_ITEM, seconds),
            review: [...run.review, { item, answer: null, points: 0, seconds }],
          }
        : { ...run, skipped: run.skipped + 1, tallies: addTally(run.tallies, 'behavioural', 0, 0, seconds) };
    } else if (item.kind === 'slider') {
      const value = parseSliderValue(answer);
      if (value !== null) sliders.current.push({ item, value });
      next = { ...run, tallies: addTally(run.tallies, 'behavioural', 0, 0, seconds) };
    } else {
      const earned = scoreCappAnswer(item, answer);
      const exact = earned >= CAPP_POINTS_PER_ITEM;
      next = {
        ...run,
        score: run.score + earned,
        exact: run.exact + (exact ? 1 : 0),
        tallies: addTally(run.tallies, item.section, earned, CAPP_POINTS_PER_ITEM, seconds),
        review: exact ? run.review : [...run.review, { item, answer, points: earned, seconds }],
      };
    }
    if (index + 1 >= items.length) {
      finish(next);
      return;
    }
    setRun(next);
    setIndex(index + 1);
    setDraft(EMPTY_DRAFT);
    setItemSeconds(0);
    itemStartedAt.current = now;
  };

  if (phase === 'playing' && item) {
    const { part, total } = partOf(item, items);
    const answer = cappAnswer(item, draft);
    const update = (change: Partial<CappDraft>) => setDraft((current) => ({ ...current, ...change }));

    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <RunBar
          left={`${CAPP_SECTION_LABELS[item.section]} · ${part}/${total}`}
          right={formatRunClock(Math.ceil(remaining))}
          rightLabel="Time left"
          progress={index / items.length}
        />
        <ScrollView
          key={index}
          style={styles.flex}
          contentContainerStyle={[styles.play, Readable]}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled">
          <Text style={[partStyles.note, Tabular, { color: palette.textSecondary }]}>
            Item {index + 1} of {items.length} · {itemSeconds}s · {run.score} pts
          </Text>

          {item.kind === 'rank' || item.kind === 'mostLeast' ? (
            <View style={styles.prompt}>
              <Text style={[styles.kicker, { color: palette.tint }]}>
                {item.time} at {variant.firm}
              </Text>
              <Text style={[partStyles.body, { color: palette.text }]}>{item.scenario}</Text>
            </View>
          ) : null}
          {item.kind === 'slider' ? (
            <Text style={[partStyles.question, { color: palette.text }]}>Which is more like you?</Text>
          ) : null}
          {item.kind === 'pick' || item.kind === 'type' ? (
            <View style={styles.prompt}>
              {item.presentation === 'chart' ? (
                <NumericalBarChart table={item.problem.table} />
              ) : (
                <NumericalTableView table={item.problem.table} />
              )}
              <Text style={[partStyles.question, { color: palette.text }]}>{item.problem.question}</Text>
            </View>
          ) : null}
          {item.kind === 'rankRows' ? (
            <View style={styles.prompt}>
              <NumericalTableView table={item.table} />
              <Text style={[partStyles.question, { color: palette.text }]}>{item.question}</Text>
            </View>
          ) : null}

          <Text style={[partStyles.note, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
            {cappStatus(item, draft)}
          </Text>

          {item.kind === 'rank' ? (
            <RankCards
              item={item}
              order={draft.order}
              onToggle={(id) => update({ order: toggleOrder(draft.order, id, item.responses.length) })}
            />
          ) : null}
          {item.kind === 'mostLeast' ? (
            <MostLeastCards
              item={item}
              most={draft.most}
              least={draft.least}
              onMark={(which, id) => update(markMostLeast(draft, which, id))}
            />
          ) : null}
          {item.kind === 'slider' ? (
            <CappSlider
              key={`${item.id}-${draft.sliderMoved ? 'moved' : 'fresh'}`}
              item={item}
              value={draft.slider}
              moved={draft.sliderMoved}
              onChange={(value) => update({ slider: value, sliderMoved: true })}
            />
          ) : null}
          {item.kind === 'pick' ? (
            <PickOptions options={item.problem.options} pick={draft.pick} onPick={(pick) => update({ pick })} />
          ) : null}
          {item.kind === 'type' ? (
            <TypedAnswer
              item={item}
              typed={draft.typed}
              onKey={(key: TypedKey) => setDraft((current) => ({ ...current, typed: typeKey(current.typed, key) }))}
              onEnter={() => {
                if (answer !== null) settle(answer);
              }}
            />
          ) : null}
          {item.kind === 'rankRows' ? (
            <RowChips
              labels={item.table.rows.map((row) => row.label)}
              order={draft.order}
              onToggle={(row) => update({ order: toggleOrder(draft.order, row, item.key.length) })}
            />
          ) : null}
        </ScrollView>

        <View
          style={[
            styles.actions,
            { borderColor: palette.hair, backgroundColor: palette.surface, paddingBottom: Math.max(insets.bottom, Spacing.three) },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !draftTouched(draft) }}
            disabled={!draftTouched(draft)}
            onPress={() => setDraft(EMPTY_DRAFT)}
            hitSlop={8}
            style={styles.textButton}>
            <Text style={[styles.textButtonLabel, { color: palette.tint, opacity: draftTouched(draft) ? 1 : 0.4 }]}>
              Clear
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => settle(null)} hitSlop={8} style={styles.textButton}>
            <Text style={[styles.textButtonLabel, { color: palette.tint }]}>Skip</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: answer === null }}
            disabled={answer === null}
            onPress={() => {
              if (answer !== null) settle(answer);
            }}
            style={({ pressed }) => [
              styles.confirm,
              { backgroundColor: palette.tint, opacity: answer === null ? 0.4 : 1 },
              pressed && partStyles.pressed,
            ]}>
            <Text style={[styles.confirmLabel, { color: palette.onTint }]}>Confirm</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const sections = CAPP_SECTION_ORDER.filter((section) => run.tallies[section].answered > 0);
  const answeredTraits = traits.filter((readout) => readout.position !== null);

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[partStyles.content, Readable]}
      contentInsetAdjustmentBehavior="automatic">
      {phase === 'done' ? (
        <ResultCard
          caption="Result"
          value={run.score}
          unit={run.score === 1 ? 'point' : 'points'}
          detail={`${run.exact} exact · ${run.skipped} skipped`}
          newBest={newBest}
          bestLine={best !== null ? `Your best: ${best} points` : 'No score this time'}
        />
      ) : (
        <>
          <ReadyIntro
            intro="Ranked scenarios, behavioural sliders and twelve numerical questions in one sitting."
            rules={[
              `Modelled on ${variant.modelledOn}, set ${variant.span} at ${variant.firm}, ${variant.firmDescription}.`,
              `The run is capped at ${formatRunClock(CAPP_DURATION)} and ends as soon as the last item is answered.`,
              'Each item is on its own page. Skip one and it is gone.',
            ]}
          />
          <View style={[styles.parts, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
            {PARTS.map((entry, n) => (
              <View
                key={entry.label}
                style={[styles.partRow, n > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
                <Text style={[styles.partLabel, { color: palette.text }]}>{entry.label}</Text>
                <Text style={[partStyles.note, Tabular, { color: palette.textSecondary }]}>{entry.count}</Text>
              </View>
            ))}
          </View>
          <Reveal label="How each part is scored">
            <Text style={[partStyles.note, { color: palette.textSecondary }]}>
              <Text style={[styles.semibold, { color: palette.text }]}>Situational judgement. </Text>
              Rank five responses, or pick the most and least likely of four. Closer to the key scores more.
            </Text>
            <Text style={[partStyles.note, { color: palette.textSecondary }]}>
              <Text style={[styles.semibold, { color: palette.text }]}>Behavioural sliders. </Text>
              Not scored. Each trait is asked twice to check you agree with yourself.
            </Text>
            <Text style={[partStyles.note, { color: palette.textSecondary }]}>
              <Text style={[styles.semibold, { color: palette.text }]}>Numerical. </Text>
              Pick, type or rank from a chart or table. Calculator allowed.
            </Text>
          </Reveal>
          <Text style={[partStyles.note, { color: palette.textSecondary }]}>
            {best !== null ? `Your best: ${best} points` : 'No score yet'}
          </Text>
        </>
      )}

      <StartButton label={phase === 'done' ? 'Play again' : 'Start'} onPress={start} />
      <PracticeNote names="Cappfinity, Rothschild & Co" />

      {phase === 'done' && sections.length > 0 ? (
        <View style={styles.block}>
          <SectionLabel>By part</SectionLabel>
          <View style={[styles.parts, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
            {sections.map((section, n) => {
              const tally = run.tallies[section];
              return (
                <View
                  key={section}
                  style={[
                    styles.tallyRow,
                    n > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth },
                  ]}>
                  <Text style={[styles.partLabel, { color: palette.text }]}>{CAPP_SECTION_LABELS[section]}</Text>
                  <Text style={[partStyles.note, Tabular, { color: palette.textSecondary }]}>
                    {tally.max > 0 ? `${tally.points} of ${tally.max}` : 'Not scored'} · {formatRunClock(tally.seconds)} over{' '}
                    {tally.answered} {tally.answered === 1 ? 'item' : 'items'}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {phase === 'done' && answeredTraits.length > 0 ? (
        <View style={styles.block}>
          <SectionLabel>Your behavioural readout</SectionLabel>
          <Text style={[partStyles.note, { color: palette.textSecondary }]}>Nothing here is scored: {variant.looksFor}</Text>
          {answeredTraits.map((readout) => (
            <TraitLine key={readout.trait.key} readout={readout} />
          ))}
        </View>
      ) : null}

      {phase === 'done' && run.review.length > 0 ? (
        <View style={styles.block}>
          <SectionLabel>Worth another look</SectionLabel>
          {run.review.map((entry, n) => (
            <View key={`${entry.item.id}-${n}`} style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
              <ReviewEntry entry={entry} />
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  play: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.four,
  },
  prompt: {
    gap: Spacing.three,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  textButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirm: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
  confirmLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  parts: {
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  partLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  tallyRow: {
    gap: 2,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
  },
  semibold: {
    fontWeight: '600',
  },
  block: {
    gap: Spacing.three,
  },
  reviewCard: {
    padding: Spacing.four,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
