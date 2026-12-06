import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Points, ScoreBadge } from '@/components/ai-tool';
import { Text } from '@/components/text';
import { Card, Hero, HeroStats, Kicker, onHero, Pill, Stat } from '@/components/ui';
import { MonoFont, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { formatClock, scoreTone } from '@/lib/ai-tools';
import { historyLine, summariseRounds } from '@/lib/mock-interview';
import type { DeliveryAnalysis, MockRound, SavedMockInterview } from '@/lib/site-api';

/** The question's place in the set and the clock, with a bar that empties as time runs out. */
export function ClockBar({ label, left, total, urgent }: { label: string; left: number; total: number; urgent: boolean }) {
  const palette = usePalette();
  const share = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0;
  const color = urgent ? palette.danger : palette.tint;
  return (
    <View style={styles.clockBar}>
      <View style={styles.clockRow}>
        <Kicker>{label}</Kicker>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={`${left} seconds left`}
          style={[styles.clock, Tabular, { color: urgent ? palette.danger : palette.text }]}>
          {formatClock(left)}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: palette.raised }]}>
        <View style={[styles.fill, { backgroundColor: color, width: `${share * 100}%` }]} />
      </View>
    </View>
  );
}

/** Words, pace and fillers of one answer, with the site's notes on them. */
export function DeliveryCard({ delivery }: { delivery: DeliveryAnalysis }) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      <Kicker>Delivery</Kicker>
      <View style={styles.stats}>
        <Stat value={String(delivery.words)} label="Words" />
        <Stat value={String(delivery.wordsPerMinute)} label="A minute" />
        <Stat value={String(delivery.fillers.count)} label={delivery.fillers.count === 1 ? 'Filler' : 'Fillers'} />
      </View>
      {delivery.notes.map((note) => (
        <Text key={note} style={[styles.body, { color: palette.textSecondary }]}>
          {note}
        </Text>
      ))}
      <Text style={[styles.small, { color: palette.faint }]}>Pace reads true when you speak the answer with the keyboard’s mic.</Text>
    </Card>
  );
}

/** One answered question in a list: its mark, the question, the verdict and the follow-up. */
function RoundItem({ round, index, detail }: { round: MockRound; index: number; detail: boolean }) {
  const palette = usePalette();
  // Saved sets come back as stored JSON, so a missing list is read as empty.
  const feedback = round.feedback ?? [];
  return (
    <View style={styles.round}>
      <View style={styles.roundHead}>
        {round.score != null ? (
          <ScoreBadge score={round.score} outOf={10} />
        ) : (
          <Text style={[styles.unmarked, Tabular, { color: palette.faint }]} accessibilityLabel="Not marked">
            –
          </Text>
        )}
        <View style={styles.flex}>
          <Text style={[styles.question, { color: palette.text }]}>{`${index + 1}. ${round.question}`}</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>
            {round.score != null ? (round.verdict ?? '') : 'Not marked'}
          </Text>
        </View>
      </View>
      {detail && feedback.length ? <Points title="To make it stronger" points={feedback} tone="amber" /> : null}
      {detail && round.transcript ? (
        <View style={[styles.transcript, { backgroundColor: palette.raised }]}>
          <Kicker>Your answer</Kicker>
          <Text selectable style={[styles.body, { color: palette.text }]}>
            {round.transcript}
          </Text>
        </View>
      ) : null}
      {round.followUp ? (
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`Follow-up: “${round.followUp.question}”${round.followUp.score != null ? ` · ${round.followUp.score}/10` : ''}`}
        </Text>
      ) : null}
    </View>
  );
}

/** The end of a set: the average, pace and fillers, the strongest and weakest answer, every round. */
export function MockSummaryView({ rounds, company, extended }: { rounds: MockRound[]; company: string; extended: boolean }) {
  const palette = usePalette();
  const summary = summariseRounds(rounds);
  const stats = [
    { value: summary.averageScore != null ? `${summary.averageScore}/10` : '–', label: summary.averageScore != null ? 'Average' : 'Not marked' },
    ...(summary.averageWpm != null ? [{ value: String(Math.round(summary.averageWpm)), label: 'Words a minute' }] : []),
    ...(summary.fillersPerMinute != null ? [{ value: String(summary.fillersPerMinute), label: 'Fillers a minute' }] : []),
  ];
  return (
    <>
      <Hero>
        <Kicker color={onHero.secondary}>{['Your interview', company || 'Sector bank', extended ? 'Extended time' : null].filter(Boolean).join(' · ')}</Kicker>
        <HeroStats stats={stats} />
      </Hero>
      {summary.strongest && summary.weakest ? (
        <Card style={styles.card}>
          <View style={styles.best}>
            <Pill label="Strongest" tone="green" />
            <Text style={[styles.body, styles.flex, { color: palette.text }]}>
              {`${summary.strongest.question} (${summary.strongest.score}/10)`}
            </Text>
          </View>
          <View style={styles.best}>
            <Pill label="Work on" tone="amber" />
            <Text style={[styles.body, styles.flex, { color: palette.text }]}>
              {`${summary.weakest.question} (${summary.weakest.score}/10)`}
            </Text>
          </View>
        </Card>
      ) : null}
      <Card style={styles.card}>
        {rounds.map((round, i) => (
          <RoundItem key={`${i}-${round.question}`} round={round} index={i} detail={false} />
        ))}
      </Card>
    </>
  );
}

/** A saved set: tap it to see its rounds with the marks, what to fix and the answer given. */
function SavedSet({ session }: { session: SavedMockInterview }) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const title = session.company || 'Sector bank';
  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${historyLine(session)}, ${session.averageScore != null ? `${session.averageScore} out of 10` : 'unmarked'}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => [styles.savedHead, pressed && { opacity: 0.7 }]}>
        <View style={styles.flex}>
          <Text style={[styles.question, { color: palette.text }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{historyLine(session)}</Text>
        </View>
        <Pill
          label={session.averageScore != null ? `${session.averageScore}/10` : 'Unmarked'}
          tone={session.averageScore != null ? scoreTone(session.averageScore) : 'blue'}
        />
        <SymbolView
          name={open ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' } : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
          tintColor={palette.faint}
          size={13}
        />
      </Pressable>
      {open
        ? session.rounds.map((round, i) => <RoundItem key={`${session.id}-${i}`} round={round} index={i} detail />)
        : null}
    </Card>
  );
}

export function MockHistory({ sessions }: { sessions: SavedMockInterview[] }) {
  return (
    <View style={styles.history}>
      {sessions.map((session) => (
        <SavedSet key={session.id} session={session} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  clockBar: {
    gap: Spacing.two,
  },
  clockRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 24,
    fontWeight: '700',
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
  },
  card: {
    gap: Spacing.three,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
  },
  round: {
    gap: Spacing.two,
  },
  roundHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  unmarked: {
    width: 56,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '800',
  },
  flex: {
    flex: 1,
  },
  question: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  transcript: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: 4,
  },
  best: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  savedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  history: {
    gap: Spacing.three,
  },
});
