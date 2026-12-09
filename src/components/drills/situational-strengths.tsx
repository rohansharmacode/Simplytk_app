import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RunSection, RunShell, RunStatus, type Run } from '@/components/drills/motion-shell';
import { Text } from '@/components/text';
import { Button } from '@/components/ui';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { countdownClock } from '@/lib/drills/motion';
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
} from '@/lib/drills/site/situational-strengths';
import {
  ordinal,
  rankPrompt,
  reviewLine,
  SITUATIONAL_CAP_NOTE,
  SITUATIONAL_EXAMPLE,
  SITUATIONAL_EXAMPLE_ANSWER,
  situationalSummary,
  toggleRank,
} from '@/lib/drills/situational-strengths';
import { readRecentSituationalRuns, rememberSituationalRun } from '@/lib/drills/situational-strengths-recent';

export function SituationalStrengthsDrill() {
  return (
    <RunShell
      slug="situational-strengths"
      intro={`${SITUATIONAL_SESSION_COUNT} workplace scenarios. Rank four responses from most to least effective. A perfect match is worth ${SITUATIONAL_POINTS_PER_ITEM}.`}
      rules={[
        'Tap in rank order, best first. Tap again to undo.',
        'One adjacent swap scores 8, the key reversed scores 0. Skips score nothing.',
        'Time per scenario is recorded.',
        SITUATIONAL_CAP_NOTE,
      ]}
      resultLabel="Score"
      example={<Example />}>
      {(run) => <SituationalRun run={run} />}
    </RunShell>
  );
}

function Example() {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>EXAMPLE</Text>
      <Text style={[styles.small, { color: palette.textSecondary }]}>{SITUATIONAL_EXAMPLE.scenario}</Text>
      <ResponseCards item={SITUATIONAL_EXAMPLE} order={SITUATIONAL_EXAMPLE.key} onToggle={null} />
      <Text style={[styles.small, { color: palette.text }]}>{SITUATIONAL_EXAMPLE_ANSWER}</Text>
    </View>
  );
}

/**
 * The four responses. Tapping an unranked card gives it the next rank and a numbered badge;
 * tapping a ranked one takes its rank away and moves the ones below it up, which is the undo.
 */
function ResponseCards({
  item,
  order,
  onToggle,
}: {
  item: SituationalItem;
  order: readonly string[];
  /** Null draws the cards as a still list: the example. */
  onToggle: ((id: string) => void) | null;
}) {
  const palette = usePalette();
  return (
    <View style={styles.responses}>
      {item.responses.map((response) => {
        const rank = order.indexOf(response.id);
        const ranked = rank >= 0;
        const badge = (
          <View style={[styles.badge, { backgroundColor: ranked ? palette.tint : palette.background }]}>
            <Text style={[styles.badgeText, { color: ranked ? palette.onTint : palette.textSecondary }]}>
              {ranked ? rank + 1 : ''}
            </Text>
          </View>
        );
        if (!onToggle) {
          return (
            <View key={response.id} style={[styles.response, { backgroundColor: palette.muted }]}>
              {badge}
              <Text style={[styles.responseText, { color: palette.text }]}>{response.text}</Text>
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
            accessibilityState={{ selected: ranked }}
            accessibilityLabel={`${response.text} ${hint}`}
            onPress={() => onToggle(response.id)}
            style={({ pressed }) => [
              styles.response,
              { backgroundColor: ranked ? palette.tintSoft : palette.surface, borderColor: ranked ? palette.tint : palette.border },
              styles.bordered,
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            {badge}
            <Text style={[styles.responseText, { color: palette.text }]}>{response.text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type ReviewItem = {
  item: SituationalItem;
  /** The player's order, or null when they skipped it. */
  order: string[] | null;
  points: number;
  seconds: number;
};

type Tally = { score: number; exact: number; skipped: number };

function SituationalRun({ run }: { run: Run }) {
  const palette = usePalette();
  const [items] = useState(() => generateSituationalSession(Math.random, readRecentSituationalRuns()));
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<string[]>([]);
  const [tally, setTally] = useState<Tally>({ score: 0, exact: 0, skipped: 0 });
  const [now, setNow] = useState(() => Date.now());
  const [endsAt] = useState(() => Date.now() + SITUATIONAL_DURATION * 1000);
  const [itemStartedAt, setItemStartedAt] = useState(() => endsAt - SITUATIONAL_DURATION * 1000);
  const insets = useSafeAreaInsets();
  const game = useRef({
    index: 0,
    tally: { score: 0, exact: 0, skipped: 0 } as Tally,
    review: [] as ReviewItem[],
    over: false,
    remembered: false,
  });
  const scroll = useRef<ScrollViewInstance>(null);

  const end = () => {
    const g = game.current;
    if (g.over) return;
    g.over = true;
    run.finish({
      value: g.tally.score,
      detail: situationalSummary(g.tally.exact, g.tally.skipped),
      extra: g.review.length ? <Review items={g.review} /> : undefined,
    });
  };
  const timeUp = useEffectEvent(end);

  useEffect(() => {
    const g = game.current;
    // So the next run on this phone draws around this one, as the site does signed out.
    if (!g.remembered) {
      g.remembered = true;
      rememberSituationalRun(items);
    }
    if (!items.length) timeUp();
  }, [items]);

  useEffect(() => {
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at >= endsAt) {
        clearInterval(timer);
        timeUp();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  const serveNext = () => {
    const g = game.current;
    g.index += 1;
    if (!items[g.index]) {
      end();
      return;
    }
    setItemStartedAt(Date.now());
    setIndex(g.index);
    setOrder([]);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const secondsOnItem = () => Math.round((Date.now() - itemStartedAt) / 1000);

  const confirm = () => {
    const g = game.current;
    const item = items[g.index];
    // A second tap before the next scenario has drawn must not answer that one.
    if (!item || g.over || g.index !== index || order.length !== SITUATIONAL_RESPONSE_COUNT) return;
    // An answer after time is up but before the next clock tick does not count.
    if (Date.now() >= endsAt) return;
    const earned = scoreSituationalAnswer(item, order.join(RANKING_SEPARATOR));
    const exact = earned >= SITUATIONAL_POINTS_PER_ITEM;
    g.tally = { ...g.tally, score: g.tally.score + earned, exact: g.tally.exact + (exact ? 1 : 0) };
    if (!exact) g.review = [...g.review, { item, order: [...order], points: earned, seconds: secondsOnItem() }];
    setTally(g.tally);
    serveNext();
  };

  const skip = () => {
    const g = game.current;
    const item = items[g.index];
    if (!item || g.over || g.index !== index || Date.now() >= endsAt) return;
    g.tally = { ...g.tally, skipped: g.tally.skipped + 1 };
    g.review = [...g.review, { item, order: null, points: 0, seconds: secondsOnItem() }];
    setTally(g.tally);
    serveNext();
  };

  const item = items[index];
  if (!item) return null;
  const remaining = (endsAt - now) / 1000;
  const itemSeconds = Math.max(0, Math.floor((now - itemStartedAt) / 1000));
  const complete = order.length === SITUATIONAL_RESPONSE_COUNT;

  return (
    <View style={styles.flex}>
      <RunStatus
        label={`${index + 1}/${items.length} · ${tally.score} points`}
        value={countdownClock(remaining)}
        valueLabel="Time left"
        fraction={remaining / SITUATIONAL_DURATION}
      />
      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={[styles.play, Readable]}>
        <Text style={[styles.scenario, { color: palette.text }]}>{item.scenario}</Text>
        <Text style={[styles.caption, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
          {rankPrompt(order.length).toUpperCase()}
        </Text>
        <ResponseCards item={item} order={order} onToggle={(id) => setOrder((current) => toggleRank(current, id))} />
      </ScrollView>
      <View
        style={[
          styles.footer,
          { borderColor: palette.border, backgroundColor: palette.surface, paddingBottom: Math.max(insets.bottom, Spacing.three) },
        ]}>
        <TextButton label="Clear" onPress={() => setOrder([])} disabled={order.length === 0} />
        <Text style={[styles.small, styles.seconds, { color: palette.textSecondary }]} accessibilityLabel={`${itemSeconds} seconds on this scenario`}>
          {itemSeconds}s
        </Text>
        <TextButton label="Skip" onPress={skip} />
        <Button label="Confirm" onPress={confirm} disabled={!complete} />
      </View>
    </View>
  );
}

function TextButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.textButton,
        { opacity: disabled ? 0.5 : 1 },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={[styles.textButtonLabel, { color: palette.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

/** Every scenario short of the key's order, or skipped, with the key and why. */
function Review({ items }: { items: ReviewItem[] }) {
  const palette = usePalette();
  return (
    <RunSection title="Review">
      {items.map((entry, index) => (
        <View
          key={`${entry.item.id}-${index}`}
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{entry.item.scenario}</Text>
          <Text style={[styles.small, styles.strong, { color: palette.text }]}>
            {reviewLine(entry.order === null ? null : entry.points, entry.seconds)}
          </Text>
          <View style={styles.keyList}>
            {entry.item.key.map((id, rank) => {
              const yours = entry.order ? entry.order.indexOf(id) + 1 : null;
              const right = yours === rank + 1;
              return (
                <View key={id} style={styles.keyRow} accessible accessibilityLabel={`${describeRank(rank)}: ${responseText(entry.item, id)}${yours !== null && !right ? `. You had it ${ordinal(yours)}.` : ''}`}>
                  <Text style={[styles.small, styles.keyRank, { color: palette.tint }]}>{rank + 1}</Text>
                  <Text style={[styles.small, styles.flex, { color: palette.text }]}>
                    {responseText(entry.item, id)}
                    {yours !== null && !right ? (
                      <Text style={[styles.small, { color: palette.textSecondary }]}> (you had it {ordinal(yours)})</Text>
                    ) : null}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{entry.item.rationale}</Text>
        </View>
      ))}
    </RunSection>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  play: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  scenario: {
    fontSize: 17,
    lineHeight: 25,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  strong: {
    fontWeight: '600',
  },
  card: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  responses: {
    gap: Spacing.two,
  },
  response: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.four,
    minHeight: 44,
    borderRadius: Radius.small,
  },
  bordered: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    ...Tabular,
  },
  responseText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  seconds: {
    flex: 1,
    textAlign: 'center',
    ...Tabular,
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
  keyList: {
    gap: Spacing.two,
  },
  keyRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  keyRank: {
    width: 16,
    fontWeight: '700',
    ...Tabular,
  },
});
