import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ActionRow, AnswerBox, Choice, FigureTable, Prose, ReviewCard, ReviewList, Status, TallyRow, TextAction } from '@/components/sitting/parts';
import { SittingRunner, type SittingControls } from '@/components/sitting/runner';
import { Text } from '@/components/text';
import { Button, Card, Kicker } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { readRecentRuns, rememberRun } from '@/lib/assessments/bank-rotation';
import {
  CAPP_BEHAVIOURAL_COUNT,
  CAPP_DURATION,
  CAPP_MAX_SCORE,
  CAPP_NUMERICAL_COUNT,
  CAPP_POINTS_PER_ITEM,
  CAPP_SECTION_LABELS,
  CAPP_SECTIONS,
  CAPP_SEPARATOR,
  CAPP_SITUATIONAL_COUNT,
  CAPP_SLIDER_MAX,
  CAPP_SLIDER_START,
  CAPP_VARIANT,
  cappResponseText,
  describeLikelihood,
  describePosition,
  generateCappSession,
  isScoredCappItem,
  ordinal,
  parseSliderValue,
  scoreCappAnswer,
  summariseTraits,
  type CappItem,
  type CappMostLeastItem,
  type CappRankItem,
  type CappSection,
  type CappSliderItem,
  type CappVariant,
} from '@/lib/assessments/capp-style';
import { EY_VARIANT } from '@/lib/assessments/ey-style';
import { columnHeading, formatCell, type NumericalTable } from '@/lib/assessments/numerical-reasoning';
import { clockText, durationWords, type SittingPlan } from '@/lib/sitting';

/** One scored item short of full marks, or skipped. */
type ReviewItem = { item: CappItem; answer: string | null; points: number; seconds: number };
type Tally = { points: number; max: number; seconds: number; answered: number };

type Paper = {
  items: CappItem[];
  index: number;
  score: number;
  exact: number;
  skipped: number;
  review: ReviewItem[];
  tallies: Record<CappSection, Tally>;
  sliders: { item: CappSliderItem; value: number }[];
  itemStartedAt: number;
};

const tally = (): Tally => ({ points: 0, max: 0, seconds: 0, answered: 0 });

/** The slider's stops: tapped, or stepped through by a screen reader. */
const SLIDER_STEP = 10;

export function CappStyleDrill() {
  return <CappFamilyDrill variant={CAPP_VARIANT} slug="capp-style-assessment" />;
}

export function EyStyleDrill() {
  return <CappFamilyDrill variant={EY_VARIANT} slug="ey-style-assessment" />;
}

/**
 * The Capp-Style Assessment and the EY-Style Assessment (simplytk.com/capp-style-assessment,
 * /ey-style-assessment): ranked scenarios, behavioural sliders and twelve numerical questions
 * in one sitting capped at forty minutes, scored with the site's own scoreCappAnswer.
 */
function CappFamilyDrill({ variant, slug }: { variant: CappVariant; slug: string }) {
  const plan: SittingPlan = { sections: [{ key: 'sitting', label: variant.title, seconds: CAPP_DURATION }] };
  return (
    <SittingRunner<Paper>
      slug={slug}
      intro={`Modelled on ${variant.modelledOn}, set ${variant.span} at ${variant.firm}, ${variant.firmDescription}. The sitting is capped at ${durationWords(CAPP_DURATION)} and ends as soon as the last item is answered.`}
      parts={[
        { label: '1. Situational judgement', detail: `${CAPP_SITUATIONAL_COUNT} scenarios` },
        { label: '2. Behavioural sliders', detail: `${CAPP_BEHAVIOURAL_COUNT} pairs` },
        { label: '3. Numerical', detail: `${CAPP_NUMERICAL_COUNT} questions` },
      ]}
      rules={[
        'Situational judgement: rank five responses, or pick the most and least likely of four. Closer to the key scores more.',
        'Behavioural sliders: not scored. Each trait is asked twice to check you agree with yourself.',
        'Numerical: pick, type or rank from a chart or table. Calculator allowed.',
        `Each scenario and numerical question is worth ${CAPP_POINTS_PER_ITEM} points, ${CAPP_MAX_SCORE} in all.`,
      ]}
      plan={plan}
      build={() => {
        const items = generateCappSession(Math.random, null, variant.banks, readRecentRuns(variant.game));
        rememberRun(variant.game, items);
        return {
          items,
          index: 0,
          score: 0,
          exact: 0,
          skipped: 0,
          review: [],
          tallies: { situational: tally(), behavioural: tally(), numerical: tally() },
          sliders: [],
          itemStartedAt: Date.now(),
        };
      }}
      board={(paper, controls) => <Board paper={paper} controls={controls} variant={variant} />}
      result={(paper) => ({
        score: paper.score,
        max: CAPP_MAX_SCORE,
        detail: `${paper.exact} exact · ${paper.skipped} skipped`,
      })}
      review={(paper) => <Review paper={paper} variant={variant} />}
    />
  );
}

/* -------------------------------------------------------------------------
 * The board.
 * ---------------------------------------------------------------------- */

function Board({ paper, controls, variant }: { paper: Paper; controls: SittingControls<Paper>; variant: CappVariant }) {
  const palette = usePalette();
  const [index, setIndex] = useState(paper.index);
  const [order, setOrder] = useState<string[]>([]);
  const [most, setMost] = useState<string | null>(null);
  const [least, setLeast] = useState<string | null>(null);
  const [slider, setSlider] = useState<number | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const item = paper.items[index];
  if (!item) return null;

  const reset = () => {
    setOrder([]);
    setMost(null);
    setLeast(null);
    setSlider(null);
    setPick(null);
    setTyped('');
  };

  const current = (): string | null => {
    switch (item.kind) {
      case 'rank':
        return order.length === item.responses.length ? order.join(CAPP_SEPARATOR) : null;
      case 'mostLeast':
        return most && least ? `${most}${CAPP_SEPARATOR}${least}` : null;
      case 'slider':
        return slider === null ? null : String(slider);
      case 'pick':
        return pick;
      case 'type':
        return typed.trim() ? typed.trim() : null;
      case 'rankRows':
        return order.length === item.key.length ? order.join(CAPP_SEPARATOR) : null;
      default:
        return null;
    }
  };

  /** Records the item on screen and moves on, ending the sitting after the last item. */
  const record = (change: (p: Paper, seconds: number) => void) => {
    controls.update((p) => {
      change(p, Math.round((Date.now() - p.itemStartedAt) / 1000));
      p.index = index + 1;
      p.itemStartedAt = Date.now();
    });
    reset();
    if (index + 1 >= paper.items.length) controls.finish();
    else setIndex(index + 1);
  };

  const confirm = () => {
    const answer = current();
    if (answer === null) return;
    record((p, seconds) => {
      if (item.kind === 'slider') {
        const value = parseSliderValue(answer);
        if (value !== null) p.sliders.push({ item, value });
        addTally(p, 'behavioural', 0, 0, seconds);
        return;
      }
      const earned = scoreCappAnswer(item, answer);
      p.score += earned;
      addTally(p, item.section, earned, CAPP_POINTS_PER_ITEM, seconds);
      if (earned >= CAPP_POINTS_PER_ITEM) p.exact += 1;
      else p.review.push({ item, answer, points: earned, seconds });
    });
  };

  const skip = () =>
    record((p, seconds) => {
      p.skipped += 1;
      if (isScoredCappItem(item)) {
        addTally(p, item.section, 0, CAPP_POINTS_PER_ITEM, seconds);
        p.review.push({ item, answer: null, points: 0, seconds });
      } else {
        addTally(p, 'behavioural', 0, 0, seconds);
      }
    });

  const toggle = (id: string, limit: number) =>
    setOrder((now) => (now.includes(id) ? now.filter((other) => other !== id) : now.length < limit ? [...now, id] : now));

  const complete = current() !== null;
  const present = CAPP_SECTIONS.filter((section) => paper.items.some((other) => other.section === section));
  const part = present.indexOf(item.section) + 1;
  const status = statusLine(item, { order, most, slider, complete });
  const touched = order.length > 0 || most !== null || least !== null || slider !== null || pick !== null || typed !== '';

  return (
    <View style={styles.board}>
      <Status>
        {CAPP_SECTION_LABELS[item.section]} · {part}/{present.length} · {index + 1} / {paper.items.length} · {paper.score} pts
      </Status>

      {item.kind === 'rank' || item.kind === 'mostLeast' ? (
        <View style={styles.stem}>
          <Kicker>
            {item.time} at {variant.firm}
          </Kicker>
          <Prose>{item.scenario}</Prose>
        </View>
      ) : null}
      {item.kind === 'slider' ? <Prose size="lead">Which is more like you?</Prose> : null}
      {item.kind === 'pick' || item.kind === 'type' ? (
        <View style={styles.stem}>
          {item.presentation === 'chart' ? <BarChart table={item.problem.table} /> : <DataTable table={item.problem.table} />}
          <Prose size="lead">{item.problem.question}</Prose>
        </View>
      ) : null}
      {item.kind === 'rankRows' ? (
        <View style={styles.stem}>
          <DataTable table={item.table} />
          <Prose size="lead">{item.question}</Prose>
        </View>
      ) : null}

      <Status>{status}</Status>

      {item.kind === 'rank' ? (
        <View style={styles.list}>
          {item.responses.map((response) => {
            const rank = order.indexOf(response.id);
            const count = item.responses.length;
            return (
              <Choice
                key={response.id}
                label={response.text}
                badge={rank >= 0 ? String(rank + 1) : ''}
                selected={rank >= 0}
                onPress={() => toggle(response.id, count)}
                accessibilityLabel={`${response.text}. ${
                  rank >= 0
                    ? `Ranked ${rank + 1} of ${count}, ${describeLikelihood(rank, count).toLowerCase()}. Tap to remove the rank.`
                    : order.length < count
                      ? `Tap to rank it ${order.length + 1} of ${count}.`
                      : ''
                }`}
              />
            );
          })}
        </View>
      ) : null}

      {item.kind === 'mostLeast' ? (
        <View style={styles.list}>
          {item.responses.map((response) => (
            <MostLeastCard
              key={response.id}
              text={response.text}
              most={most === response.id}
              least={least === response.id}
              onMost={() => {
                setMost((now) => (now === response.id ? null : response.id));
                setLeast((now) => (now === response.id ? null : now));
              }}
              onLeast={() => {
                setLeast((now) => (now === response.id ? null : response.id));
                setMost((now) => (now === response.id ? null : now));
              }}
            />
          ))}
        </View>
      ) : null}

      {item.kind === 'slider' ? <Slider item={item} value={slider} onChange={setSlider} /> : null}

      {item.kind === 'pick' ? (
        <View style={styles.list}>
          {item.problem.options.map((option, i) => (
            <Choice
              key={option}
              label={option}
              badge={String(i + 1)}
              selected={pick === option}
              onPress={() => setPick((now) => (now === option ? null : option))}
            />
          ))}
        </View>
      ) : null}

      {item.kind === 'type' ? (
        <View style={styles.stem}>
          <AnswerBox
            value={typed}
            onChangeText={setTyped}
            label="Your answer"
            prefix={item.prefix || undefined}
            suffix={item.suffix || undefined}
            onSubmit={confirm}
          />
          <Prose muted size="small">
            {item.prefix || item.suffix
              ? `Answer in ${item.prefix}${item.suffix ? ` ${item.suffix === '%' ? 'percent' : item.suffix === 'm' ? 'millions' : item.suffix}` : ''}`.trim()
              : 'Answer as a number'}
          </Prose>
        </View>
      ) : null}

      {item.kind === 'rankRows' ? (
        <View style={styles.chips}>
          {item.table.rows.map((row) => {
            const rank = order.indexOf(row.label);
            return (
              <Pressable
                key={row.label}
                accessibilityRole="button"
                accessibilityState={{ selected: rank >= 0 }}
                accessibilityLabel={`${row.label}${rank >= 0 ? `, ranked ${rank + 1}. Tap to remove the rank.` : order.length < item.key.length ? `. Tap to rank it ${order.length + 1}.` : ''}`}
                onPress={() => toggle(row.label, item.key.length)}
                style={({ pressed }) => [
                  styles.chip,
                  { backgroundColor: rank >= 0 ? palette.tintSoft : palette.surface, borderColor: rank >= 0 ? palette.tint : palette.hair },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <View style={[styles.chipBadge, { backgroundColor: rank >= 0 ? palette.tint : palette.raised }]}>
                  <Text style={[styles.chipBadgeText, Tabular, { color: rank >= 0 ? palette.onTint : palette.textSecondary }]}>
                    {rank >= 0 ? rank + 1 : ''}
                  </Text>
                </View>
                <Text style={[styles.chipText, { color: palette.text }]}>{row.label}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ActionRow>
        <View style={styles.quiet}>
          <TextAction label="Clear" onPress={reset} disabled={!touched} accessibilityLabel="Clear this answer" />
          <TextAction label="Skip" tone="muted" onPress={skip} accessibilityLabel="Skip this item" />
        </View>
        <Button label="Confirm" onPress={confirm} disabled={!complete} />
      </ActionRow>
      <Status>
        {clockText(controls.secondsLeft)} left in the sitting
      </Status>
    </View>
  );
}

function addTally(paper: Paper, section: CappSection, points: number, max: number, seconds: number) {
  const t = paper.tallies[section];
  t.points += points;
  t.max += max;
  t.seconds += seconds;
  t.answered += 1;
}

function statusLine(
  item: CappItem,
  { order, most, slider, complete }: { order: string[]; most: string | null; slider: number | null; complete: boolean },
): string {
  switch (item.kind) {
    case 'rank':
      return complete
        ? 'All ranked. Confirm, or tap a card to change it.'
        : order.length === 0
          ? 'Tap what you would most likely do.'
          : `Tap your number ${order.length + 1} of ${item.responses.length}.`;
    case 'mostLeast':
      return complete ? 'Confirm, or change a pick.' : most ? 'Now mark the least likely.' : 'Mark the most likely and the least likely.';
    case 'slider':
      return slider !== null ? 'Confirm, or move the slider again.' : 'Tap the scale toward the one more like you.';
    case 'pick':
      return complete ? 'Confirm, or pick another option.' : 'Pick one option.';
    case 'type':
      return 'Type the number, then confirm.';
    case 'rankRows':
      return complete
        ? 'All ranked. Confirm, or tap a row to change it.'
        : order.length === 0
          ? 'Tap the row that ranks highest.'
          : `Tap the row that ranks ${order.length + 1}.`;
    default:
      return '';
  }
}

function MostLeastCard({
  text,
  most,
  least,
  onMost,
  onLeast,
}: {
  text: string;
  most: boolean;
  least: boolean;
  onMost: () => void;
  onLeast: () => void;
}) {
  const palette = usePalette();
  const picked = most || least;
  const pill = (label: string, on: boolean, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${label}: ${text}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: on ? palette.tint : palette.raised },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.pillText, { color: on ? palette.onTint : palette.text }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View
      style={[
        styles.mostLeast,
        { backgroundColor: picked ? palette.tintSoft : palette.surface, borderColor: picked ? palette.tint : palette.hair },
      ]}>
      <Text style={[styles.body, { color: palette.text }]}>{text}</Text>
      <View style={styles.pills}>
        {pill('Most likely', most, onMost)}
        {pill('Least likely', least, onLeast)}
      </View>
    </View>
  );
}

/**
 * A slider between two statements, as eleven stops on a track: tap one, or swipe up and down
 * with a screen reader. Nothing is set until the player chooses.
 */
function Slider({ item, value, onChange }: { item: CappSliderItem; value: number | null; onChange: (value: number) => void }) {
  const palette = usePalette();
  const stops = Array.from({ length: CAPP_SLIDER_MAX / SLIDER_STEP + 1 }, (_, i) => i * SLIDER_STEP);
  const shown = value ?? CAPP_SLIDER_START;
  const where =
    value === null
      ? 'not set'
      : value < CAPP_SLIDER_START
        ? `${value} of ${CAPP_SLIDER_MAX}, toward the first statement`
        : value > CAPP_SLIDER_START
          ? `${value} of ${CAPP_SLIDER_MAX}, toward the second statement`
          : 'in the middle';
  return (
    <Card>
      <View style={styles.poles}>
        <Text style={[styles.pole, { color: palette.text }]}>{item.left}</Text>
        <Text style={[styles.pole, styles.poleRight, { color: palette.text }]}>{item.right}</Text>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Which statement is more like you: the left end is the first statement, the right end the second"
        accessibilityValue={{ text: where }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          const step = event.nativeEvent.actionName === 'increment' ? SLIDER_STEP : -SLIDER_STEP;
          onChange(Math.max(0, Math.min(CAPP_SLIDER_MAX, shown + step)));
        }}
        style={styles.track}>
        <View style={[styles.rail, { backgroundColor: palette.raised }]} />
        {stops.map((stop) => {
          const on = value === stop;
          return (
            <Pressable key={stop} onPress={() => onChange(stop)} style={styles.stop} hitSlop={{ top: 8, bottom: 8 }}>
              <View
                style={[
                  on ? styles.thumb : styles.dot,
                  { backgroundColor: on ? palette.tint : stop === CAPP_SLIDER_START ? palette.faint : palette.hair },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

/* -------------------------------------------------------------------------
 * Figures.
 * ---------------------------------------------------------------------- */

function DataTable({ table }: { table: NumericalTable }) {
  return (
    <FigureTable
      title={table.title}
      head={[table.rowLabel, ...table.columns.map(columnHeading)]}
      rows={table.rows.map((row) => ({ label: row.label, cells: table.columns.map((column) => formatCell(row.values[column.key])) }))}
    />
  );
}

const CHART_HEIGHT = 150;

/**
 * The two money columns as grouped bars with their values over them, and the other two
 * columns as a small table under it, as the site draws it. The bars are read out as figures.
 */
function BarChart({ table }: { table: NumericalTable }) {
  const palette = usePalette();
  const money = table.columns.filter((column) => column.key === 'prior' || column.key === 'current');
  const rest = table.columns.filter((column) => column.key !== 'prior' && column.key !== 'current');
  const max = Math.max(1, ...table.rows.flatMap((row) => money.map((column) => row.values[column.key])));
  const fills = [palette.tintSoft, palette.tint];
  return (
    <View style={styles.chartWrap}>
      <Text style={[styles.chartTitle, { color: palette.text }]}>{table.title}</Text>
      <View
        accessible
        accessibilityLabel={`Bar chart of ${money.map(columnHeading).join(' and ')} by ${table.rowLabel.toLowerCase()}: ${table.rows
          .map((row) => `${row.label}, ${money.map((column) => `${column.label} ${formatCell(row.values[column.key])}`).join(', ')}`)
          .join('; ')}.`}
        style={[styles.chart, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
        {table.rows.map((row) => (
          <View key={row.label} style={styles.group}>
            <View style={[styles.bars, { height: CHART_HEIGHT }]}>
              {money.map((column, c) => {
                const v = row.values[column.key];
                return (
                  <View key={column.key} style={styles.barCol}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.barValue, Tabular, { color: palette.text }]}>
                      {formatCell(v)}
                    </Text>
                    <View
                      style={[
                        styles.bar,
                        { height: Math.max(2, (v / max) * (CHART_HEIGHT - 18)), backgroundColor: fills[c] ?? palette.tint, borderColor: palette.tint },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
            <Text numberOfLines={2} style={[styles.groupLabel, { color: palette.text }]}>
              {row.label}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        {money.map((column, c) => (
          <View key={column.key} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: fills[c] ?? palette.tint, borderColor: palette.tint }]} />
            <Text style={[styles.legendText, { color: palette.textSecondary }]}>{columnHeading(column)}</Text>
          </View>
        ))}
      </View>
      {rest.length > 0 ? (
        <DataTable
          table={{
            ...table,
            title: `${rest.map((column) => column.label).join(' and ')} by ${table.rowLabel.toLowerCase()}`,
            columns: rest,
          }}
        />
      ) : null}
    </View>
  );
}

/* -------------------------------------------------------------------------
 * The review.
 * ---------------------------------------------------------------------- */

function Review({ paper, variant }: { paper: Paper; variant: CappVariant }) {
  const sections = CAPP_SECTIONS.filter((section) => paper.tallies[section].answered > 0);
  const traits = summariseTraits(paper.sliders, variant.banks.traits).filter((readout) => readout.position !== null);
  return (
    <>
      {sections.length > 0 ? (
        <Card>
          {sections.map((section) => {
            const t = paper.tallies[section];
            return (
              <TallyRow
                key={section}
                label={CAPP_SECTION_LABELS[section]}
                value={`${t.max > 0 ? `${t.points} of ${t.max}` : 'Not scored'} · ${clockText(t.seconds)} over ${t.answered} ${t.answered === 1 ? 'item' : 'items'}`}
              />
            );
          })}
        </Card>
      ) : null}

      {traits.length > 0 ? (
        <ReviewList title="Your behavioural readout" note={`Nothing here is scored: ${variant.looksFor}`}>
          <Card>
            {traits.map((readout) => (
              <View key={readout.trait.key} style={styles.trait}>
                <Prose>
                  {readout.trait.poleA} or {readout.trait.poleB}
                </Prose>
                <Prose muted size="small">
                  {describePosition(readout)}
                  {readout.gap !== null
                    ? readout.consistent
                      ? ', and your two answers agreed'
                      : `, but your two answers were ${Math.round(readout.gap)} points apart`
                    : ''}
                </Prose>
              </View>
            ))}
          </Card>
        </ReviewList>
      ) : null}

      {paper.review.length > 0 ? (
        <ReviewList title="Worth another look">
          {paper.review.map((entry, i) => (
            <ReviewEntry key={`${entry.item.id}-${i}`} entry={entry} />
          ))}
        </ReviewList>
      ) : null}
    </>
  );
}

function ReviewEntry({ entry }: { entry: ReviewItem }) {
  const { item, answer, points, seconds } = entry;
  const heading = answer === null ? `Skipped after ${seconds}s` : `${points} of ${CAPP_POINTS_PER_ITEM}, ${seconds}s`;
  const tone = answer === null ? 'blank' : 'wrong';
  const kicker = CAPP_SECTION_LABELS[item.section];

  if (item.kind === 'rank' || item.kind === 'mostLeast') {
    const yours = answer ? answer.split(CAPP_SEPARATOR) : null;
    return (
      <ReviewCard kicker={kicker} status={heading} tone={tone}>
        <Prose muted>{item.scenario}</Prose>
        {item.key.map((id, rank) => (
          <Prose key={id}>
            {rank + 1}. {cappResponseText(item, id)}
            {keyNote(item, yours, id, rank)}
          </Prose>
        ))}
        <Prose muted size="small">
          {item.rationale}
        </Prose>
      </ReviewCard>
    );
  }

  if (item.kind === 'pick' || item.kind === 'type') {
    return (
      <ReviewCard kicker={kicker} status={heading} tone={tone}>
        <Prose muted>{item.problem.question}</Prose>
        <Prose>
          Answer: {item.problem.answer}
          {answer !== null ? ` (you answered ${item.kind === 'type' ? `${item.prefix}${answer}${item.suffix}` : answer})` : ''}
        </Prose>
        <Prose muted size="small">
          {item.problem.explanation}
        </Prose>
      </ReviewCard>
    );
  }

  // Sliders never reach the review: they carry no points to fall short of.
  if (item.kind !== 'rankRows') return null;
  const yours = answer ? answer.split(CAPP_SEPARATOR) : null;
  return (
    <ReviewCard kicker={kicker} status={heading} tone={tone}>
      <Prose muted>{item.question}</Prose>
      {item.key.map((label, rank) => {
        const position = yours ? yours.indexOf(label) + 1 : null;
        return (
          <Prose key={label}>
            {rank + 1}. {label} {item.figures[label]}
            {position !== null && position !== rank + 1 ? ` (you had it ${ordinal(position)})` : ''}
          </Prose>
        );
      })}
      <Prose muted size="small">
        {item.explanation}
      </Prose>
    </ReviewCard>
  );
}

function keyNote(item: CappRankItem | CappMostLeastItem, yours: string[] | null, id: string, rank: number): string {
  if (!yours) return '';
  if (item.kind === 'rank') {
    const position = yours.indexOf(id) + 1;
    return position !== rank + 1 ? ` (you had it ${ordinal(position)})` : '';
  }
  const count = item.key.length;
  if (yours[0] === id && rank !== 0) return ' (you picked it as most likely)';
  if (yours[1] === id && rank !== count - 1) return ' (you picked it as least likely)';
  return '';
}

const styles = StyleSheet.create({
  board: { gap: Spacing.four },
  stem: { gap: Spacing.three },
  list: { gap: Spacing.two },
  quiet: { flexDirection: 'row', gap: Spacing.four },
  body: { fontSize: 16, lineHeight: 23 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.small,
    borderWidth: 1,
  },
  chipBadge: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  chipBadgeText: { fontSize: 12, fontWeight: '700' },
  chipText: { fontSize: 15, fontWeight: '500' },
  mostLeast: { borderWidth: 1, borderRadius: Radius.small, padding: Spacing.four, gap: Spacing.three },
  pills: { flexDirection: 'row', gap: Spacing.two },
  pill: { flex: 1, minHeight: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 14, fontWeight: '600' },
  poles: { flexDirection: 'row', gap: Spacing.four },
  pole: { flex: 1, fontSize: 15, lineHeight: 21 },
  poleRight: { textAlign: 'right' },
  track: { flexDirection: 'row', alignItems: 'center', height: 48 },
  rail: { position: 'absolute', left: 12, right: 12, height: 4, borderRadius: 2 },
  stop: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  thumb: { width: 26, height: 26, borderRadius: 13 },
  chartWrap: { gap: Spacing.two },
  chartTitle: { fontSize: 15, fontWeight: '600' },
  chart: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
  },
  group: { flex: 1, alignItems: 'center', gap: Spacing.one },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, alignSelf: 'stretch', justifyContent: 'center' },
  barCol: { flex: 1, maxWidth: 34, alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
  barValue: { fontSize: 10 },
  bar: { alignSelf: 'stretch', borderRadius: 3, borderWidth: 1 },
  groupLabel: { fontSize: 12, fontWeight: '500', textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  swatch: { width: 10, height: 10, borderRadius: 2, borderWidth: 1 },
  legendText: { fontSize: 12 },
  trait: { gap: 2 },
});
