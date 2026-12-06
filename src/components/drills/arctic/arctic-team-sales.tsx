import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { salesReadout, salesTotals } from '@/lib/drills/arctic-shores-style-tasks';
import { SALES_PAYOFFS, SALES_ROUNDS, salesReply, scoreSales, type SalesPrice } from '@/lib/drills/site/arctic-tasks';
import { hapticCorrect } from '@/lib/haptics';

import { Pad, TaskPrompt, TaskStatus, kitStyles, useTaskEnd, useTimeouts, type ArcticTaskProps } from './arctic-kit';

type Round = { you: SalesPrice; them: SalesPrice };

/** A repeated pricing game against another team whose strategy is hidden. */
export function TeamSalesTask({ session, onDone }: ArcticTaskProps) {
  const palette = usePalette();
  const sales = session.sales;
  const { end, isEnded } = useTaskEnd(onDone);
  const schedule = useTimeouts();
  const [history, setHistory] = useState<Round[]>([]);
  const yoursRef = useRef<SalesPrice[]>([]);
  const totalsRef = useRef({ mine: 0, theirs: 0 });

  const price = (yours: SalesPrice) => {
    if (isEnded()) return;
    const round = yoursRef.current.length;
    if (round >= SALES_ROUNDS) return;
    const reply = salesReply(sales, round, yoursRef.current);
    yoursRef.current.push(yours);
    const [mine, theirs] = SALES_PAYOFFS[yours][reply];
    totalsRef.current = { mine: totalsRef.current.mine + mine, theirs: totalsRef.current.theirs + theirs };
    hapticCorrect();
    setHistory((current) => [...current, { you: yours, them: reply }]);
    if (round + 1 >= SALES_ROUNDS) {
      const totals = totalsRef.current;
      const prices = [...yoursRef.current];
      schedule(
        () => end(scoreSales(totals.mine, totals.theirs), salesReadout(prices, totals.mine, totals.theirs, sales.strategy)),
        900,
      );
    }
  };

  const round = history.length;
  const done = round >= SALES_ROUNDS;
  const { mine, theirs } = salesTotals(history);
  const previous = history[round - 1];

  return (
    <View style={styles.container}>
      <TaskPrompt>Both high: 8 each. One low: low gets 12, high gets 2. Both low: 4 each.</TaskPrompt>
      <View style={kitStyles.row}>
        {[
          { label: 'You', value: mine },
          { label: 'Other team', value: theirs },
          { label: 'Company', value: mine + theirs },
        ].map((stat) => (
          <View
            key={stat.label}
            style={[styles.stat, { backgroundColor: palette.muted }]}
            accessible
            accessibilityLabel={`${stat.label}: ${stat.value}`}>
            <Text style={[styles.statLabel, { color: palette.textSecondary }]}>{stat.label}</Text>
            <Text style={[styles.statValue, { color: palette.text }]}>{stat.value}</Text>
          </View>
        ))}
      </View>
      <View style={kitStyles.row}>
        <Pad label="Price high" onTap={() => price('high')} instant={false} disabled={done} style={[kitStyles.flex, styles.button]}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>Price high</Text>
        </Pad>
        <Pad label="Price low" onTap={() => price('low')} instant={false} disabled={done} style={[kitStyles.flex, styles.button]}>
          <Text style={[kitStyles.padLabel, { color: palette.text }]}>Price low</Text>
        </Pad>
      </View>
      <View accessibilityLiveRegion="polite">
        <TaskStatus>
          {done
            ? 'All rounds played.'
            : `Round ${round + 1} of ${SALES_ROUNDS}${
                previous ? `. Last round: you ${previous.you}, they ${previous.them}` : ''
              }.`}
        </TaskStatus>
      </View>
      {history.length > 0 ? (
        <View style={[styles.table, { borderColor: palette.border }]} accessibilityLabel="Round history">
          <View style={styles.tableRow}>
            {['Round', 'You', 'Them', 'Payoff'].map((heading) => (
              <Text key={heading} style={[styles.cell, styles.heading, { color: palette.textSecondary }]}>
                {heading}
              </Text>
            ))}
          </View>
          {history.map((entry, i) => {
            const [a, b] = SALES_PAYOFFS[entry.you][entry.them];
            return (
              <View key={i} style={[styles.tableRow, styles.rule, { borderColor: palette.border }]}>
                <Text style={[styles.cell, { color: palette.text }]}>{i + 1}</Text>
                <Text style={[styles.cell, { color: palette.text }]}>{entry.you}</Text>
                <Text style={[styles.cell, { color: palette.text }]}>{entry.them}</Text>
                <Text style={[styles.cell, { color: palette.text }]}>
                  {a} / {b}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.four,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.three,
    borderRadius: Radius.small,
  },
  statLabel: {
    fontSize: 12,
  },
  statValue: {
    marginTop: 2,
    fontSize: 24,
    fontWeight: '700',
    ...Tabular,
  },
  button: {
    height: 72,
  },
  table: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: Spacing.one + 2,
  },
  rule: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    flex: 1,
    fontSize: 13,
    ...Tabular,
  },
  heading: {
    fontWeight: '600',
  },
});
