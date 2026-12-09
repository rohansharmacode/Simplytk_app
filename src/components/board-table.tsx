import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Medals, Radius, Spacing, Tabular, Type } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/**
 * A ranking table, as the boards on simplytk.com draw it: one flat card with hairlines
 * between its rows, medals for the top three, the student's own row in `tintSoft`. Used by
 * the overall OA leaderboard and the friends study board.
 */
export function BoardTable({ children }: { children: ReactNode[] }) {
  const palette = usePalette();
  return (
    <View style={[styles.table, { backgroundColor: palette.surface }]}>
      {children.map((child, index) => (
        <View key={index} style={index > 0 && [styles.rule, { borderTopColor: palette.border }]}>
          {child}
        </View>
      ))}
    </View>
  );
}

export function BoardRow({
  rank,
  name,
  sub,
  score,
  scoreLabel,
  isYou,
  pinned,
  yours,
}: {
  rank: number;
  name: string;
  sub?: string | null;
  score: string;
  /** The score as a screen reader should hear it, when the shown one is abbreviated. */
  scoreLabel?: string;
  isYou: boolean;
  pinned?: boolean;
  /** A university or clan row, which is "yours" rather than "you". */
  yours?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`${pinned ? 'You: ' : ''}rank ${rank}, ${name}, ${scoreLabel ?? score}`}
      style={[styles.row, isYou && !pinned && { backgroundColor: palette.tintSoft }]}>
      <View style={styles.rankCell}>
        {rank <= 3 && !pinned ? (
          <View style={[styles.medal, { backgroundColor: Medals.fills[rank - 1] }]}>
            <Text style={[styles.medalText, Tabular, { color: Medals.ink }]}>{rank}</Text>
          </View>
        ) : (
          <Text style={[styles.rank, Tabular, { color: isYou ? palette.tint : palette.textSecondary }]}>{rank}</Text>
        )}
      </View>
      <View style={styles.name}>
        <Text style={[styles.username, { color: palette.text }]} numberOfLines={1}>
          {name}
          {isYou && !pinned ? (yours ? ' (yours)' : ' (you)') : ''}
        </Text>
        {sub ? (
          <Text style={[styles.sub, { color: palette.faint }]} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.score, Tabular, { color: palette.tint }]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderRadius: Radius.card, overflow: 'hidden' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    minHeight: 52,
  },
  rankCell: { width: 30, alignItems: 'center' },
  rank: { ...Type.subhead, fontWeight: '600' },
  medal: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalText: { ...Type.footnote, fontWeight: '600' },
  name: { flex: 1, paddingVertical: Spacing.two },
  username: { ...Type.subhead, fontWeight: '500' },
  sub: { ...Type.caption, marginTop: 1 },
  score: { ...Type.subhead, fontWeight: '600' },
});
