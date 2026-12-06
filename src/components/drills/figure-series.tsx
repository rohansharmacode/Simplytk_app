import { useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, SkipRow, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { VectorArt } from '@/components/drills/vector';
import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { figureShapes } from '@/lib/drills/figures';
import {
  describeFigure,
  FIGURE_SERIES_DURATION,
  FIGURE_SERIES_ITEM_COUNT,
  generateFigureSeriesSession,
  isGridPanel,
  type Figure,
  type FigureSeriesProblem,
  type GridCell,
  type GridPanel,
  type Panel,
} from '@/lib/drills/figure-series';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** The site's first example: shape cycles in threes, count climbs. */
const EXAMPLE_PANELS: Panel[] = [
  { shape: 'circle', count: 1, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'triangle', count: 2, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'square', count: 3, fill: 'solid', colour: 'blue', marker: null },
  { shape: 'circle', count: 4, fill: 'solid', colour: 'blue', marker: null },
];
const EXAMPLE_ANSWER: Panel = { shape: 'triangle', count: 5, fill: 'solid', colour: 'blue', marker: null };

/** The site's second example, for the grids the last six items use. */
function exampleGrid(triangle: GridCell['colour'], star: boolean, bottom: GridCell['shape']): GridPanel {
  return {
    cells: [
      { shape: 'circle', colour: 'blue' },
      null,
      { shape: 'triangle', colour: triangle },
      null,
      star ? { shape: 'star', colour: 'emerald' } : null,
      null,
      { shape: 'square', colour: 'purple' },
      { shape: bottom, colour: 'slate' },
      { shape: 'diamond', colour: 'rose' },
    ],
  };
}
const EXAMPLE_GRIDS: GridPanel[] = [
  exampleGrid('amber', false, 'cross'),
  exampleGrid('rose', false, 'diamond'),
  exampleGrid('amber', true, 'circle'),
  exampleGrid('rose', true, 'cross'),
];
const EXAMPLE_GRID_ANSWER = exampleGrid('amber', true, 'diamond');

type Missed = { item: FigureSeriesProblem; picked: string | null };

export function FigureSeriesDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="figure-series"
      intro={`Four figures follow a rule. Pick the fifth. ${FIGURE_SERIES_ITEM_COUNT} items in 18 minutes, easiest first.`}
      rules={['One point per item, nothing deducted.', 'A skip cannot be returned to.', 'The last six are grids: each cell follows its own rule.']}
      example={
        <>
          <Strip panels={EXAMPLE_PANELS} answer={EXAMPLE_ANSWER} small />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            One attribute at a time. Shape cycles circle, triangle, square, so a triangle. Count climbs to five. Fill and
            colour stay: five solid blue triangles.
          </Text>
          <Strip panels={EXAMPLE_GRIDS} answer={EXAMPLE_GRID_ANSWER} small />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            Each cell in the grid follows its own rule, so read one position at a time. Top right alternates amber and
            rose; bottom middle cycles cross, diamond, circle.
          </Text>
        </>
      }
      resultLabel="Figures right">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const [items] = useState(() => generateFigureSeriesSession());
  const [index, setIndex] = useState(0);
  const [tally, tallyRef, updateTally] = useTally({ correct: 0, wrong: 0, skipped: 0, missed: [] as Missed[] });
  const over = useRef(false);

  const end = () => {
    if (over.current) return;
    over.current = true;
    const { correct, wrong, skipped, missed } = tallyRef.current;
    onFinish({
      value: correct,
      outOf: FIGURE_SERIES_ITEM_COUNT,
      detail: `${wrong} wrong, ${skipped} skipped`,
      review: missed.length > 0 ? <Review missed={missed} /> : undefined,
    });
  };
  const left = useCountdown(FIGURE_SERIES_DURATION, end);
  const item = items[index];

  const settle = (picked: string | null) => {
    if (!item || over.current) return;
    if (picked === null) {
      updateTally((t) => ({ ...t, skipped: t.skipped + 1 }));
      updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked }] }));
    } else if (picked === item.answer) {
      updateTally((t) => ({ ...t, correct: t.correct + 1 }));
      hapticCorrect();
    } else {
      updateTally((t) => ({ ...t, wrong: t.wrong + 1 }));
      updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked }] }));
      hapticWrong();
    }
    if (index + 1 >= items.length) end();
    else setIndex(index + 1);
  };

  if (!item) return null;
  const { correct, wrong, skipped } = tally;
  return (
    <>
      <RunStatus progress={`${index + 1} / ${FIGURE_SERIES_ITEM_COUNT}`} clock={formatClock(left)} />
      <Strip panels={item.panels} />
      <Options item={item} onPick={settle} />
      <SkipRow onSkip={() => settle(null)} tally={`${correct + wrong} answered · ${skipped} skipped`} />
    </>
  );
}

/** Cells per row: five single panels across, but grids three across so their shapes stay legible. */
function useCell(grid: boolean, small: boolean) {
  const { width } = useWindowDimensions();
  const columns = grid ? 3 : 5;
  const gap = small ? Spacing.one : Spacing.two;
  const available = small ? Math.min(width - 80, 300) : Math.min(width - Spacing.four * 2, 420);
  return { size: Math.floor((available - gap * (columns - 1)) / columns), gap, width: available };
}

function PanelTile({ figure, size, tone, label, small }: { figure: Figure; size: number; tone: string; label: string; small: boolean }) {
  const palette = usePalette();
  const pad = small ? 3 : 5;
  return (
    <View
      style={[styles.cell, { width: size, height: size, padding: pad, backgroundColor: tone }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      <VectorArt shapes={figureShapes(figure, palette.text)} size={size - pad * 2} />
    </View>
  );
}

/** The four figures, then the gap; in the review the gap holds the right answer, lit. */
function Strip({ panels, answer, small = false }: { panels: Figure[]; answer?: Figure; small?: boolean }) {
  const palette = usePalette();
  const { size, gap, width } = useCell(panels.some(isGridPanel), small);
  return (
    <View style={[styles.row, { gap, width }]} accessibilityLabel="The series">
      {panels.map((panel, index) => (
        <PanelTile
          key={index}
          figure={panel}
          size={size}
          small={small}
          tone={palette.muted}
          label={`Figure ${index + 1}: ${describeFigure(panel)}`}
        />
      ))}
      {answer ? (
        <PanelTile
          figure={answer}
          size={size}
          small={small}
          tone={palette.tintSoft}
          label={`Figure 5, the right answer: ${describeFigure(answer)}`}
        />
      ) : (
        <View
          style={[styles.cell, { width: size, height: size, backgroundColor: palette.tintSoft }]}
          accessible
          accessibilityRole="image"
          accessibilityLabel="Figure 5: the one to find">
          <Text style={[styles.question, { color: palette.tint, fontSize: small ? 18 : 26 }]}>?</Text>
        </View>
      )}
    </View>
  );
}

function Options({
  item,
  onPick,
  picked = null,
  small = false,
}: {
  item: FigureSeriesProblem;
  onPick?: (id: string) => void;
  picked?: string | null;
  small?: boolean;
}) {
  const palette = usePalette();
  const { size, gap, width } = useCell(item.options.some((option) => isGridPanel(option.panel)), small);
  const pad = small ? 3 : 5;
  return (
    <View style={[styles.row, { gap, width }, !small && styles.options]} accessibilityLabel="Options">
      {item.options.map((option, index) => {
        const isAnswer = option.id === item.answer;
        const isPicked = picked === option.id;
        const review = !onPick;
        const tone = review && isAnswer ? palette.tintSoft : isPicked && !isAnswer ? palette.dangerSoft : palette.muted;
        const label = `Option ${index + 1}: ${describeFigure(option.panel)}${review && isAnswer ? ', the right answer' : ''}${
          isPicked && !isAnswer ? ', your pick' : ''
        }`;
        const art = <VectorArt shapes={figureShapes(option.panel, palette.text)} size={size - pad * 2} />;
        return (
          <View key={option.id} style={styles.option}>
            {onPick ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={() => onPick(option.id)}
                style={({ pressed }) => [
                  styles.cell,
                  { width: size, height: size, padding: pad, backgroundColor: pressed ? palette.tintSoft : tone },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                {art}
              </Pressable>
            ) : (
              <View
                style={[styles.cell, { width: size, height: size, padding: pad, backgroundColor: tone }]}
                accessible
                accessibilityRole="image"
                accessibilityLabel={label}>
                {art}
              </View>
            )}
            <Text style={[styles.number, { color: palette.textSecondary }]}>{index + 1}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Review({ missed }: { missed: Missed[] }) {
  const palette = usePalette();
  return (
    <>
      <ReviewHeading title="What you missed" />
      {missed.map((entry, index) => {
        const answer = entry.item.options.find((option) => option.id === entry.item.answer);
        const picked = entry.item.options.find((option) => option.id === entry.picked);
        return (
          <ReviewCard key={index}>
            <Strip panels={entry.item.panels} answer={answer?.panel} small />
            <Text style={[styles.rule, { color: palette.text }]}>{entry.item.ruleText}</Text>
            <Text style={[styles.note, { color: palette.textSecondary }]}>
              {!picked
                ? 'You skipped this one.'
                : isGridPanel(picked.panel)
                  ? `You picked option ${entry.item.options.indexOf(picked) + 1}.`
                  : `You picked ${describeFigure(picked.panel).toLowerCase()}.`}
            </Text>
            {picked ? <Options item={entry.item} picked={entry.picked} small /> : null}
          </ReviewCard>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  options: {
    marginTop: Spacing.four,
  },
  option: {
    alignItems: 'center',
    gap: 2,
  },
  cell: {
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  question: {
    fontWeight: '700',
  },
  number: {
    fontSize: 12,
    fontWeight: '600',
    ...Tabular,
  },
  rule: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
