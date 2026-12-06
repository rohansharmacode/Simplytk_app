import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, SkipRow, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { VectorArt } from '@/components/drills/vector';
import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { tileShapes } from '@/lib/drills/figures';
import {
  describeTile,
  generateInductiveSession,
  INDUCTIVE_DURATION,
  INDUCTIVE_ITEM_COUNT,
  type InductiveItem,
} from '@/lib/drills/inductive-reasoning';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

/** How long a pick stays on screen, the right tile lit, before the next item. */
const REVEAL_MS = 650;

type Missed = { item: InductiveItem; picked: string | null };

export function InductiveReasoningDrill() {
  return (
    <RunShell
      slug="inductive-reasoning"
      intro={`Eight of nine tiles follow one rule. Pick the odd one out, ${INDUCTIVE_ITEM_COUNT} items in five minutes, about ${Math.round(INDUCTIVE_DURATION / INDUCTIVE_ITEM_COUNT)} seconds each.`}
      rules={[
        'The rules hang on shape, colour, count, fill and inner mark.',
        'Later items tie two together, like "solid whenever the count is even".',
        'One point per tile found. Nothing is deducted, so guess when stuck.',
      ]}
      resultLabel="Odd tiles found">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const [items] = useState(() => generateInductiveSession());
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [tally, tallyRef, updateTally] = useTally({ correct: 0, wrong: 0, skipped: 0, missed: [] as Missed[] });
  const over = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const end = () => {
    if (over.current) return;
    over.current = true;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    const { correct, wrong, skipped, missed } = tallyRef.current;
    onFinish({
      value: correct,
      outOf: INDUCTIVE_ITEM_COUNT,
      detail: `${wrong} wrong, ${skipped} skipped`,
      review: missed.length > 0 ? <Review missed={missed} /> : undefined,
    });
  };
  const left = useCountdown(INDUCTIVE_DURATION, end);
  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
  }, []);

  const item = items[index];
  const next = () => {
    if (index + 1 >= items.length) end();
    else {
      setIndex(index + 1);
      setPicked(null);
    }
  };

  const pick = (id: string) => {
    if (!item || picked !== null || over.current) return;
    setPicked(id);
    if (id === item.answerId) {
      updateTally((t) => ({ ...t, correct: t.correct + 1 }));
      hapticCorrect();
    } else {
      updateTally((t) => ({ ...t, wrong: t.wrong + 1 }));
      updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked: id }] }));
      hapticWrong();
    }
    advanceTimer.current = setTimeout(next, REVEAL_MS);
  };

  const skip = () => {
    if (!item || picked !== null || over.current) return;
    updateTally((t) => ({ ...t, skipped: t.skipped + 1 }));
    updateTally((t) => ({ ...t, missed: [...t.missed, { item, picked: null }] }));
    next();
  };

  if (!item) return null;
  const { correct, wrong, skipped } = tally;
  return (
    <>
      <RunStatus progress={`${index + 1} / ${INDUCTIVE_ITEM_COUNT}`} clock={formatClock(left)} />
      <Prompt text="Find the odd one out." />
      <TileGrid item={item} picked={picked} onPick={pick} reveal={picked !== null} />
      <SkipRow onSkip={skip} disabled={picked !== null} tally={`${correct} right · ${wrong} wrong · ${skipped} skipped`} />
    </>
  );
}

function Prompt({ text }: { text: string }) {
  const palette = usePalette();
  return <Text style={[styles.prompt, { color: palette.textSecondary }]}>{text}</Text>;
}

function TileGrid({
  item,
  picked,
  onPick,
  reveal,
  small = false,
}: {
  item: InductiveItem;
  picked: string | null;
  onPick?: (id: string) => void;
  reveal: boolean;
  small?: boolean;
}) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const gap = small ? Spacing.one : Spacing.two;
  const gridWidth = small ? 180 : Math.min(width - Spacing.four * 2, 380);
  const tile = Math.floor((gridWidth - gap * 2) / 3);
  const pad = small ? 4 : 6;
  return (
    <View style={[styles.grid, { width: tile * 3 + gap * 2, gap }]} accessibilityRole={onPick ? undefined : 'image'}>
      {item.tiles.map((t, i) => {
        const isAnswer = t.id === item.answerId;
        const isPicked = picked === t.id;
        const background =
          isPicked && !isAnswer ? palette.dangerSoft : reveal && isAnswer ? palette.tintSoft : palette.muted;
        const label = `Tile ${i + 1}: ${describeTile(t)}${reveal && isAnswer ? ', the one that breaks the rule' : ''}`;
        const art = <VectorArt shapes={tileShapes(t, palette.surface)} size={tile - pad * 2} />;
        const style = [styles.tile, { width: tile, height: tile, padding: pad, backgroundColor: background }];
        if (!onPick) {
          return (
            <View key={t.id} style={style} accessible accessibilityRole="image" accessibilityLabel={label}>
              {art}
            </View>
          );
        }
        return (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled: picked !== null, selected: isPicked }}
            disabled={picked !== null}
            onPress={() => onPick(t.id)}
            style={({ pressed }) => [style, pressed && { transform: [{ scale: 0.97 }] }]}>
            {art}
          </Pressable>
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
        const pickedTile = entry.item.tiles.find((tile) => tile.id === entry.picked);
        return (
          <ReviewCard key={index}>
            <Text style={[styles.reviewRule, { color: palette.text }]}>{entry.item.ruleText}</Text>
            <Text style={[styles.reviewNote, { color: palette.textSecondary }]}>
              {pickedTile ? `You picked ${describeTile(pickedTile)}.` : 'You skipped this one.'}
            </Text>
            <TileGrid item={entry.item} picked={entry.picked} reveal small />
          </ReviewCard>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  prompt: {
    fontSize: 15,
    textAlign: 'center',
  },
  grid: {
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewRule: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
  },
  reviewNote: {
    fontSize: 13,
    lineHeight: 18,
  },
});
