import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ReviewCard, ReviewHeading, RunShell, RunStatus, formatClock, useCountdown, useTally, type RunResult } from '@/components/drills/run-shell';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { readRecentRuns, rememberRun } from '@/lib/drills/recent-runs';
import {
  describeRank,
  generateSituationalSession,
  RANKING_SEPARATOR,
  responseText,
  scoreSituationalAnswer,
  SITUATIONAL_DURATION,
  SITUATIONAL_POINTS_PER_ITEM,
  SITUATIONAL_RESPONSE_COUNT,
  SITUATIONAL_SESSION_COUNT,
  type SituationalItem,
} from '@/lib/drills/situational-strengths';
import { hapticCorrect } from '@/lib/haptics';

/** The game key the site uses, so this phone's recent runs are read the same way. */
const GAME = 'situational_strengths';

/** The site's example on the start screen, ranked. */
const EXAMPLE_ITEM: SituationalItem = {
  id: 'example',
  scenario:
    'An analyst asks you to check a slide before it goes to the associate. You find a figure that does not match the source, and the analyst has gone to lunch.',
  responses: [
    { id: 'a', text: 'Send the analyst a message with the slide, the figure and the source, and hold the slide until they reply.' },
    { id: 'b', text: 'Correct the figure and send the slide on, mentioning the change to the analyst when they are back.' },
    { id: 'c', text: 'Send the slide on unchanged; checking was the job, and the analyst can decide about the figure.' },
    { id: 'd', text: 'Wait until the analyst is back and say nothing until then.' },
  ],
  key: ['a', 'b', 'd', 'c'],
  answer: 'a,b,d,c',
  rationale: '',
};

type Reviewed = { item: SituationalItem; order: string[] | null; points: number; seconds: number };

export function SituationalStrengthsDrill() {
  const palette = usePalette();
  return (
    <RunShell
      slug="situational-strengths"
      intro={`${SITUATIONAL_SESSION_COUNT} workplace scenarios. Rank four responses from most to least effective. A perfect match is worth ${SITUATIONAL_POINTS_PER_ITEM}.`}
      rules={[
        'Tap in rank order, best first. Tap again to undo.',
        'Time per scenario is recorded.',
        `The run is capped at ${formatClock(SITUATIONAL_DURATION)}, a minute a scenario, and ends as soon as the last one is ranked.`,
      ]}
      example={
        <>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{EXAMPLE_ITEM.scenario}</Text>
          <ResponseCards item={EXAMPLE_ITEM} order={EXAMPLE_ITEM.key} />
          <Text style={[styles.note, { color: palette.textSecondary }]}>
            Telling the analyst is best. Sending a slide you know is wrong is worst.
          </Text>
        </>
      }
      resultLabel="Score">
      {({ finish }) => <Board onFinish={finish} />}
    </RunShell>
  );
}

function Board({ onFinish }: { onFinish: (result: RunResult) => void }) {
  const palette = usePalette();
  const [items] = useState(() => {
    const drawn = generateSituationalSession(Math.random, readRecentRuns(GAME));
    rememberRun(
      GAME,
      drawn.map((item) => item.id),
    );
    return drawn;
  });
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<string[]>([]);
  const [tally, tallyRef, updateTally] = useTally({ score: 0, exact: 0, skipped: 0, reviewed: [] as Reviewed[] });
  const over = useRef(false);

  const end = () => {
    if (over.current) return;
    over.current = true;
    const { score, exact, skipped, reviewed } = tallyRef.current;
    onFinish({
      value: score,
      detail: `${exact} exact matches, ${skipped} skipped`,
      review: reviewed.length > 0 ? <Review reviewed={reviewed} /> : undefined,
    });
  };
  const left = useCountdown(SITUATIONAL_DURATION, end);
  // Seconds on this scenario, read off the run's clock as the site shows them.
  const [itemStartLeft, setItemStartLeft] = useState(SITUATIONAL_DURATION);
  const itemSeconds = Math.max(0, itemStartLeft - left);
  const item = items[index];

  const next = () => {
    if (index + 1 >= items.length) end();
    else {
      setItemStartLeft(left);
      setIndex(index + 1);
      setOrder([]);
    }
  };

  const toggle = (id: string) => {
    setOrder((current) =>
      current.includes(id)
        ? current.filter((other) => other !== id)
        : current.length < SITUATIONAL_RESPONSE_COUNT
          ? [...current, id]
          : current,
    );
  };

  const confirm = () => {
    if (!item || over.current || order.length !== SITUATIONAL_RESPONSE_COUNT) return;
    const earned = scoreSituationalAnswer(item, order.join(RANKING_SEPARATOR));
    const exact = earned >= SITUATIONAL_POINTS_PER_ITEM;
    const entry: Reviewed = { item, order: [...order], points: earned, seconds: itemSeconds };
    updateTally((t) => ({
      ...t,
      score: t.score + earned,
      exact: t.exact + (exact ? 1 : 0),
      reviewed: exact ? t.reviewed : [...t.reviewed, entry],
    }));
    if (exact) hapticCorrect();
    next();
  };

  const skip = () => {
    if (!item || over.current) return;
    const entry: Reviewed = { item, order: null, points: 0, seconds: itemSeconds };
    updateTally((t) => ({ ...t, skipped: t.skipped + 1, reviewed: [...t.reviewed, entry] }));
    next();
  };

  if (!item) return null;
  const complete = order.length === SITUATIONAL_RESPONSE_COUNT;
  return (
    <>
      <RunStatus
        progress={`${index + 1}/${SITUATIONAL_SESSION_COUNT} · ${tally.score} points`}
        clock={formatClock(left)}
      />
      <Text style={[styles.scenario, { color: palette.text }]}>{item.scenario}</Text>
      <Text style={[styles.kicker, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
        {complete
          ? 'ALL RANKED. CONFIRM, OR TAP TO CHANGE.'
          : order.length === 0
            ? 'TAP THE MOST EFFECTIVE.'
            : `TAP NUMBER ${order.length + 1} OF ${SITUATIONAL_RESPONSE_COUNT}.`}
      </Text>
      <ResponseCards item={item} order={order} onToggle={toggle} />
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: order.length === 0 }}
          disabled={order.length === 0}
          onPress={() => setOrder([])}
          style={[styles.textButton, { opacity: order.length === 0 ? 0.4 : 1 }]}>
          <Text style={[styles.textButtonLabel, { color: palette.tint }]}>Clear</Text>
        </Pressable>
        <Text style={[styles.note, Tabular, { color: palette.textSecondary }]} accessibilityLabel="Seconds on this scenario">
          {itemSeconds}s
        </Text>
        <Pressable accessibilityRole="button" onPress={skip} style={styles.textButton}>
          <Text style={[styles.textButtonLabel, { color: palette.tint }]}>Skip</Text>
        </Pressable>
      </View>
      <Button label="Confirm" onPress={confirm} disabled={!complete} />
    </>
  );
}

/**
 * The four responses. Tapping an unranked one gives it the next rank; tapping a ranked one
 * takes its rank away and moves the ones below it up. Without `onToggle` it is a static list.
 */
function ResponseCards({
  item,
  order,
  onToggle,
}: {
  item: SituationalItem;
  order: string[];
  onToggle?: (id: string) => void;
}) {
  const palette = usePalette();
  return (
    <View style={styles.cards}>
      {item.responses.map((response) => {
        const rank = order.indexOf(response.id);
        const ranked = rank >= 0;
        const badge = (
          <View style={[styles.badge, { backgroundColor: ranked ? palette.tint : palette.background }]}>
            <Text style={[styles.badgeLabel, { color: ranked ? palette.onTint : palette.textSecondary }]}>
              {ranked ? rank + 1 : ''}
            </Text>
          </View>
        );
        const text = <Text style={[styles.responseText, { color: palette.text }]}>{response.text}</Text>;
        if (!onToggle) {
          return (
            <View key={response.id} style={[styles.card, { backgroundColor: palette.muted }]}>
              {badge}
              {text}
            </View>
          );
        }
        const hint = ranked
          ? `Ranked ${rank + 1} of ${SITUATIONAL_RESPONSE_COUNT}, ${describeRank(rank).toLowerCase()}. Tap to remove the rank.`
          : order.length < SITUATIONAL_RESPONSE_COUNT
            ? `Tap to rank it ${order.length + 1} of ${SITUATIONAL_RESPONSE_COUNT}.`
            : '';
        return (
          <Pressable
            key={response.id}
            accessibilityRole="button"
            accessibilityLabel={`${response.text} ${hint}`.trim()}
            accessibilityState={{ selected: ranked }}
            onPress={() => onToggle(response.id)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: ranked ? palette.tintSoft : palette.muted },
              pressed && { transform: [{ scale: 0.985 }] },
            ]}>
            {badge}
            {text}
          </Pressable>
        );
      })}
    </View>
  );
}

const ordinal = (n: number) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');

function Review({ reviewed }: { reviewed: Reviewed[] }) {
  const palette = usePalette();
  return (
    <>
      <ReviewHeading title="Review" />
      {reviewed.map((entry, index) => (
        <ReviewCard key={`${entry.item.id}-${index}`}>
          <Text style={[styles.note, { color: palette.textSecondary }]}>{entry.item.scenario}</Text>
          <Text style={[styles.note, styles.strong, { color: palette.text }]}>
            {entry.order === null
              ? `Skipped after ${entry.seconds}s.`
              : `${entry.points} of ${SITUATIONAL_POINTS_PER_ITEM}, ${entry.seconds}s.`}
          </Text>
          {entry.item.key.map((id, rank) => {
            const yours = entry.order ? entry.order.indexOf(id) + 1 : null;
            const right = yours === rank + 1;
            return (
              <View key={id} style={styles.keyRow} accessible accessibilityLabel={`${describeRank(rank)}: ${responseText(entry.item, id)}`}>
                <Text style={[styles.keyRank, { color: palette.tint }]}>{rank + 1}</Text>
                <Text style={[styles.note, styles.flex, { color: palette.text }]}>
                  {responseText(entry.item, id)}
                  {yours !== null && !right ? (
                    <Text style={[styles.small, { color: palette.textSecondary }]}>
                      {' '}
                      (you had it {yours}
                      {ordinal(yours)})
                    </Text>
                  ) : null}
                </Text>
              </View>
            );
          })}
          <Text style={[styles.note, { color: palette.textSecondary }]}>{entry.item.rationale}</Text>
        </ReviewCard>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scenario: {
    fontSize: 16,
    lineHeight: 23,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
  small: {
    fontSize: 12,
  },
  strong: {
    fontWeight: '600',
  },
  cards: {
    gap: Spacing.two,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Radius.small,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLabel: {
    fontSize: 13,
    fontWeight: '700',
    ...Tabular,
  },
  responseText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  keyRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  keyRank: {
    width: 16,
    fontSize: 13,
    fontWeight: '700',
    ...Tabular,
  },
});
