import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ItemRunShell,
  ReviewHeading,
  RunStatus,
  TextButton,
  type ItemRun,
} from '@/components/drills/inductive-shell';
import { InductiveTileGrid } from '@/components/drills/inductive-tile';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { usePalette } from '@/hooks/use-palette';
import {
  INDUCTIVE_REVEAL_MS,
  acceptsPick,
  emptyTally,
  inductiveMissLine,
  runDetail,
  runTally,
  tallyAnswer,
  type Miss,
  type RunTally,
} from '@/lib/drills/inductive-reasoning';
import {
  INDUCTIVE_DURATION,
  INDUCTIVE_ITEM_COUNT,
  generateInductiveSession,
  type InductiveItem,
} from '@/lib/drills/site/inductive-reasoning';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function InductiveReasoningDrill() {
  return (
    <ItemRunShell
      slug="inductive-reasoning"
      intro="Eight of nine tiles follow one rule. Pick the odd one out."
      rules={[
        `${INDUCTIVE_ITEM_COUNT} items in ${INDUCTIVE_DURATION / 60} minutes, about ${Math.round(INDUCTIVE_DURATION / INDUCTIVE_ITEM_COUNT)} seconds each.`,
        'Rules hang on shape, colour, count, fill and inner mark. Later items tie two together, like "solid whenever the count is even".',
        'One point a right answer, nothing taken off. The rules of the ones you miss are shown at the end.',
      ]}
      resultLabel="Result"
      outOf={INDUCTIVE_ITEM_COUNT}>
      {(run) => <Board run={run} />}
    </ItemRunShell>
  );
}

/** The grid's width on this screen: the full width less `inset` of margins, up to `max`. */
function useGridWidth(max: number, inset: number) {
  const { width } = useWindowDimensions();
  return Math.min(width - inset, max);
}

function Board({ run }: { run: ItemRun }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const gridWidth = useGridWidth(420, Spacing.four * 2);
  const [items] = useState(() => generateInductiveSession());
  const [tally, setTally] = useState<RunTally<InductiveItem>>(emptyTally);
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);
  const busy = useRef(false);
  const lastPickAt = useRef<number | null>(null);
  const item = items[shown];

  const end = (final: RunTally<InductiveItem>) => {
    if (finished.current) return;
    finished.current = true;
    if (advance.current) clearTimeout(advance.current);
    run.finish({
      score: final.correct,
      detail: runDetail(final.wrong, final.skipped),
      review: final.missed.length > 0 ? <Review missed={final.missed} /> : undefined,
    });
  };
  const remaining = Math.ceil(useCountdown({ ms: INDUCTIVE_DURATION * 1000, stepMs: 1000 }, () => end(tally)) / 1000);

  useEffect(
    () => () => {
      if (advance.current) clearTimeout(advance.current);
    },
    [],
  );

  // A short run (the generator gave up on a rule) ends when it runs out, as on the site.
  useEffect(() => {
    if (!item) end(tally);
    // Only when the items run out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  const goTo = (next: RunTally<InductiveItem>) => {
    busy.current = false;
    setPicked(null);
    if (next.answered >= items.length) end(next);
    else setShown(next.answered);
  };

  const answer = (choice: string | null) => {
    if (!item || busy.current || finished.current) return;
    const now = Date.now();
    if (!acceptsPick(lastPickAt.current, now)) return;
    lastPickAt.current = now;
    const right = choice === item.answerId;
    const next = tallyAnswer(tally, item, choice, right);
    setTally(next);
    if (choice === null) {
      goTo(next);
      return;
    }
    busy.current = true;
    if (right) hapticCorrect();
    else hapticWrong();
    setPicked(choice);
    advance.current = setTimeout(() => {
      advance.current = null;
      goTo(next);
    }, INDUCTIVE_REVEAL_MS);
  };

  if (!item) return null;

  return (
    <View style={styles.flex}>
      <RunStatus
        items={[{ label: 'Item', value: `${Math.min(shown + 1, INDUCTIVE_ITEM_COUNT)} / ${items.length}` }]}
        remaining={remaining}
        total={INDUCTIVE_DURATION}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Spacing.six + insets.bottom }, Readable]}>
        <Text style={[styles.prompt, { color: palette.textSecondary }]}>Find the odd one out.</Text>
        <InductiveTileGrid
          key={shown}
          tiles={item.tiles}
          width={gridWidth}
          disabled={picked !== null}
          onPick={(tile) => answer(tile.id)}
          state={(tile) =>
            picked === null
              ? 'idle'
              : tile.id === item.answerId
                ? 'answer'
                : tile.id === picked
                  ? 'wrong'
                  : 'idle'
          }
        />
        <View style={styles.footer}>
          <TextButton label="Skip" disabled={picked !== null} onPress={() => answer(null)} />
          <Text style={[styles.tally, { color: palette.textSecondary }]}>
            {runTally(tally.correct, tally.wrong, tally.skipped)}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/** Every item missed or skipped, with its rule and the odd tile lit. */
function Review({ missed }: { missed: Miss<InductiveItem>[] }) {
  const palette = usePalette();
  const width = useGridWidth(260, Spacing.four * 4);
  return (
    <View style={styles.review}>
      <ReviewHeading>What you missed</ReviewHeading>
      {missed.map((entry, index) => (
        <View
          key={index}
          style={[styles.reviewCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.rule, { color: palette.text }]}>{entry.item.ruleText}</Text>
          <Text style={[styles.missLine, { color: palette.textSecondary }]}>
            {inductiveMissLine(entry.item, entry.picked)}
          </Text>
          <InductiveTileGrid
            tiles={entry.item.tiles}
            width={width}
            state={(tile) =>
              tile.id === entry.item.answerId ? 'answer' : tile.id === entry.picked ? 'wrong' : 'idle'
            }
          />
        </View>
      ))}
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
    gap: Spacing.four,
  },
  prompt: {
    fontSize: 15,
    textAlign: 'center',
  },
  footer: {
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
  review: {
    gap: Spacing.three,
  },
  reviewCard: {
    padding: Spacing.four,
    gap: Spacing.two,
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
    marginBottom: Spacing.one,
  },
});
