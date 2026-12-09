import { memo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ItemRunShell,
  ReviewHeading,
  RunStatus,
  TextButton,
  type ItemRun,
} from '@/components/drills/inductive-shell';
import { ShapeArt } from '@/components/drills/inductive-tile';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import {
  FIGURE_EXAMPLE_ANSWER,
  FIGURE_EXAMPLE_GRIDS,
  FIGURE_EXAMPLE_GRID_ANSWER,
  FIGURE_EXAMPLE_PANELS,
  figureColumns,
  figureMissLine,
} from '@/lib/drills/figure-series';
import {
  acceptsPick,
  emptyTally,
  runDetail,
  tallyAnswer,
  type Miss,
  type RunTally,
} from '@/lib/drills/inductive-reasoning';
import {
  FIGURE_LAYOUTS,
  FIGURE_SERIES_DURATION,
  FIGURE_SERIES_ITEM_COUNT,
  GRID_SLOTS,
  MARKER_POINTS,
  MARKER_RADIUS,
  describeFigure,
  generateFigureSeriesSession,
  isGridPanel,
  type Figure,
  type FigureSeriesProblem,
} from '@/lib/drills/site/figure-series';
import { COLOUR_HEX, TILE_STROKE } from '@/lib/drills/site/inductive-tiles';

export function FigureSeriesDrill() {
  return (
    <ItemRunShell
      slug="figure-series"
      intro="Four figures follow a rule. Pick the fifth."
      rules={[
        `${FIGURE_SERIES_ITEM_COUNT} items in ${FIGURE_SERIES_DURATION / 60} minutes, easiest first. The last six are grids of up to nine shapes.`,
        'One point a right answer, nothing taken off. Nothing is marked until the end.',
        'A skip cannot be returned to.',
      ]}
      example={<Examples />}
      resultLabel="Result"
      outOf={FIGURE_SERIES_ITEM_COUNT}>
      {(run) => <Board run={run} />}
    </ItemRunShell>
  );
}

/**
 * One figure, drawn: a panel of one to five shapes with an optional corner dot, or a three
 * by three grid of solid shapes. Colours are the site's fixed tile colours; the dot is in
 * the text colour so it never reads as part of a shape.
 */
const FigureArt = memo(function FigureArt({ figure, size }: { figure: Figure; size: number }) {
  const palette = usePalette();
  const scale = size / 100;
  let body;
  if (isGridPanel(figure)) {
    body = figure.cells.map((cell, index) => {
      const slot = GRID_SLOTS[index];
      return cell && slot ? (
        <ShapeArt key={index} shape={cell.shape} slot={slot} color={COLOUR_HEX[cell.colour]} size={size} />
      ) : null;
    });
  } else {
    const slots = FIGURE_LAYOUTS[figure.count] ?? FIGURE_LAYOUTS[1];
    const dot = figure.marker === null ? null : MARKER_POINTS[figure.marker];
    body = (
      <>
        {slots.map((slot, index) => (
          <ShapeArt
            key={index}
            shape={figure.shape}
            slot={slot}
            color={COLOUR_HEX[figure.colour]}
            size={size}
            stroke={figure.fill === 'hollow' ? TILE_STROKE : 0}
          />
        ))}
        {dot ? (
          <View
            style={{
              position: 'absolute',
              left: (dot.x - MARKER_RADIUS) * scale,
              top: (dot.y - MARKER_RADIUS) * scale,
              width: MARKER_RADIUS * 2 * scale,
              height: MARKER_RADIUS * 2 * scale,
              borderRadius: MARKER_RADIUS * scale,
              backgroundColor: palette.text,
            }}
          />
        ) : null}
      </>
    );
  }
  return (
    <View
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {body}
    </View>
  );
});

type CellTone = 'idle' | 'answer' | 'wrong' | 'gap';

/** The square a figure sits in, with its background and edge. */
function FigureCell({ figure, size, tone }: { figure: Figure | null; size: number; tone: CellTone }) {
  const palette = usePalette();
  const pad = Math.max(3, Math.round(size * 0.05));
  return (
    <View
      style={[
        styles.cell,
        {
          width: size,
          height: size,
          padding: pad - 1.5,
          backgroundColor: palette.surface,
          borderColor: tone === 'answer' ? palette.tint : tone === 'wrong' ? palette.danger : palette.border,
        },
      ]}>
      {tone === 'answer' || tone === 'wrong' || tone === 'gap' ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.cellTint,
            { backgroundColor: tone === 'wrong' ? palette.dangerSoft : palette.tintSoft },
          ]}
        />
      ) : null}
      {figure ? (
        <FigureArt figure={figure} size={size - pad * 2} />
      ) : (
        <View style={styles.centre}>
          <Text style={[styles.gapMark, { color: palette.tint, fontSize: Math.round(size * 0.36) }]}>?</Text>
        </View>
      )}
    </View>
  );
}

/** How wide each figure is when `columns` of them share `width` with `gap` between. */
function cellSize(width: number, columns: number, gap: number) {
  return Math.floor((width - gap * (columns - 1)) / columns);
}

/**
 * The four figures shown, then the gap. In the review the gap holds the right answer, lit,
 * so the strip reads as the complete series.
 */
function Strip({ panels, answer, width }: { panels: Figure[]; answer?: Figure; width: number }) {
  const columns = figureColumns(panels);
  const gap = width < 300 ? Spacing.one : Spacing.two;
  const size = cellSize(width, columns, gap);
  return (
    <View style={[styles.wrap, { gap, width }]} accessibilityLabel="The series">
      {panels.map((panel, index) => (
        <View key={index} accessible accessibilityRole="image" accessibilityLabel={`Figure ${index + 1}: ${describeFigure(panel)}`}>
          <FigureCell figure={panel} size={size} tone="idle" />
        </View>
      ))}
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={answer ? `Figure 5, the right answer: ${describeFigure(answer)}` : 'Figure 5: the one to find'}>
        <FigureCell figure={answer ?? null} size={size} tone={answer ? 'answer' : 'gap'} />
      </View>
    </View>
  );
}

/**
 * The five candidates, numbered. During the run they are buttons; in the review they are
 * images, the right one lit and a wrong pick marked.
 */
function Options({
  item,
  width,
  picked = null,
  onPick,
}: {
  item: FigureSeriesProblem;
  width: number;
  picked?: string | null;
  onPick?: (id: string) => void;
}) {
  const palette = usePalette();
  const columns = figureColumns(item.options.map((option) => option.panel));
  const gap = width < 300 ? Spacing.one : Spacing.two;
  const size = cellSize(width, columns, gap);
  return (
    <View style={[styles.wrap, { gap, width }]} accessibilityLabel="Options">
      {item.options.map((option, index) => {
        const isAnswer = option.id === item.answer;
        const isPicked = picked === option.id;
        const tone: CellTone = onPick ? 'idle' : isAnswer ? 'answer' : isPicked ? 'wrong' : 'idle';
        const label = `Option ${index + 1}: ${describeFigure(option.panel)}${
          tone === 'answer' ? ', the right answer' : tone === 'wrong' ? ', your pick' : ''
        }`;
        const number = (
          <Text style={[styles.number, { color: palette.textSecondary }]}>{index + 1}</Text>
        );
        if (!onPick) {
          return (
            <View key={option.id} accessible accessibilityRole="image" accessibilityLabel={label}>
              <FigureCell figure={option.panel} size={size} tone={tone} />
              {number}
            </View>
          );
        }
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onPick(option.id)}
            style={({ pressed }) => pressed && styles.pressed}>
            <FigureCell figure={option.panel} size={size} tone="idle" />
            {number}
          </Pressable>
        );
      })}
    </View>
  );
}

function Examples() {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const inner = Math.min(width - Spacing.four * 4, 400);
  return (
    <View style={styles.examples}>
      <View style={[styles.exampleCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.exampleCaption, { color: palette.textSecondary }]}>HOW ONE IS SOLVED</Text>
        <Strip panels={FIGURE_EXAMPLE_PANELS} answer={FIGURE_EXAMPLE_ANSWER} width={inner} />
        <Text style={[styles.exampleText, { color: palette.textSecondary }]}>
          One attribute at a time. Shape cycles circle, triangle, square, so a triangle. Count
          climbs to five. Fill and colour stay: five solid blue triangles.
        </Text>
      </View>
      <View style={[styles.exampleCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.exampleCaption, { color: palette.textSecondary }]}>THE LAST SIX: GRIDS</Text>
        <Strip panels={FIGURE_EXAMPLE_GRIDS} answer={FIGURE_EXAMPLE_GRID_ANSWER} width={inner} />
        <Text style={[styles.exampleText, { color: palette.textSecondary }]}>
          Each cell in the grid follows its own rule, so read one position at a time. Top right
          alternates amber and rose; bottom middle cycles cross, diamond, circle.
        </Text>
      </View>
    </View>
  );
}

function Board({ run }: { run: ItemRun }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const width = Math.min(screen - Spacing.four * 2, 520);
  const [items] = useState(() => generateFigureSeriesSession());
  const [tally, setTally] = useState<RunTally<FigureSeriesProblem>>(emptyTally);
  const finished = useRef(false);
  const lastPickAt = useRef<number | null>(null);
  const item = items[tally.answered];

  const end = (final: RunTally<FigureSeriesProblem>) => {
    if (finished.current) return;
    finished.current = true;
    run.finish({
      score: final.correct,
      detail: runDetail(final.wrong, final.skipped),
      review: final.missed.length > 0 ? <Review missed={final.missed} /> : undefined,
    });
  };
  const remaining = Math.ceil(useCountdown({ ms: FIGURE_SERIES_DURATION * 1000, stepMs: 1000 }, () => end(tally)) / 1000);

  // Nothing is marked during the run: a pick or a skip moves straight on.
  const answer = (choice: string | null) => {
    if (!item || finished.current) return;
    const now = Date.now();
    if (!acceptsPick(lastPickAt.current, now)) return;
    lastPickAt.current = now;
    const next = tallyAnswer(tally, item, choice, choice === item.answer);
    setTally(next);
    if (next.answered >= items.length) end(next);
  };

  if (!item) return null;

  return (
    <View style={styles.flex}>
      <RunStatus
        items={[{ label: 'Item', value: `${tally.answered + 1} / ${items.length}` }]}
        remaining={remaining}
        total={FIGURE_SERIES_DURATION}
      />
      <ScrollView
        key={tally.answered}
        contentContainerStyle={[styles.content, { paddingBottom: Spacing.six + insets.bottom }, Readable]}>
        <Strip panels={item.panels} width={width} />
        <Text style={[styles.prompt, { color: palette.textSecondary }]}>Which comes fifth?</Text>
        <Options item={item} width={width} onPick={(id) => answer(id)} />
        <View style={styles.footer}>
          <TextButton label="Skip" onPress={() => answer(null)} />
          <Text style={[styles.tally, { color: palette.textSecondary }]}>
            {tally.correct + tally.wrong} answered, {tally.skipped} skipped
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/** Every item missed or skipped: the full series, its rules, and the options marked. */
function Review({ missed }: { missed: Miss<FigureSeriesProblem>[] }) {
  const palette = usePalette();
  const { width: screen } = useWindowDimensions();
  const width = Math.min(screen - Spacing.four * 4, 420);
  return (
    <View style={styles.review}>
      <ReviewHeading>What you missed</ReviewHeading>
      {missed.map((entry, index) => {
        const answer = entry.item.options.find((option) => option.id === entry.item.answer);
        return (
          <View
            key={index}
            style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Strip panels={entry.item.panels} answer={answer?.panel} width={width} />
            <Text style={[styles.rule, { color: palette.text }]}>{entry.item.ruleText}</Text>
            <Text style={[styles.missLine, { color: palette.textSecondary }]}>
              {figureMissLine(entry.item, entry.picked)}
            </Text>
            <Options item={entry.item} width={width} picked={entry.picked} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
    alignItems: 'center',
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    borderRadius: Radius.small,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  cellTint: {
    borderRadius: Radius.small - 1.5,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gapMark: {
    fontWeight: '700',
  },
  number: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    ...Tabular,
  },
  prompt: {
    fontSize: 15,
    textAlign: 'center',
  },
  footer: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  tally: {
    flexShrink: 1,
    fontSize: 13,
    textAlign: 'right',
    ...Tabular,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  examples: {
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  exampleCard: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  exampleCaption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  exampleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  review: {
    gap: Spacing.three,
  },
  reviewCard: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  rule: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  missLine: {
    fontSize: 14,
    lineHeight: 20,
  },
});
