import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { CaseExhibit } from '@/lib/case-api';
import { exhibitSummary, formatCell } from '@/lib/case';

/**
 * A case exhibit as the interviewer hands it over: a titled table with an optional
 * footnote, as on the site. The first column is the labels; numbers right-align. It is
 * drawn column by column so each column takes its widest cell, scrolls sideways when wide,
 * and reads out row by row.
 */
export function ExhibitTable({ exhibit }: { exhibit: CaseExhibit }) {
  const palette = usePalette();
  const width = Math.max(exhibit.columns.length, ...exhibit.rows.map((row) => row.length));
  const columns = Array.from({ length: width }, (_, c) => ({
    head: exhibit.columns[c] ?? '',
    cells: exhibit.rows.map((row) => formatCell(row[c] ?? '')),
  }));

  return (
    <View
      accessible
      accessibilityLabel={exhibitSummary(exhibit)}
      style={[styles.figure, { backgroundColor: palette.raised }]}>
      <Text style={[styles.title, { color: palette.text }]}>{exhibit.title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.table}>
        {columns.map((column, c) => (
          <View key={c} style={[styles.column, c === 0 ? styles.labels : styles.numbers]}>
            <Text numberOfLines={1} style={[styles.head, c > 0 && styles.gutter, { color: palette.textSecondary }]}>
              {column.head || ' '}
            </Text>
            {column.cells.map((cell, r) => (
              <View key={r} style={[styles.cell, c > 0 && styles.gutter, { borderTopColor: palette.hair }]}>
                <Text
                  numberOfLines={1}
                  style={[c === 0 ? styles.label : [styles.number, Tabular], { color: palette.text }]}>
                  {cell || ' '}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
      {exhibit.note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{exhibit.note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  figure: {
    borderRadius: Radius.small,
    paddingVertical: Spacing.three,
    gap: Spacing.two,
  },
  title: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    paddingHorizontal: Spacing.three,
  },
  /** At least as wide as the card, the label column taking the slack, as the site's full-width table. */
  table: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
  },
  column: {
    flexGrow: 0,
  },
  labels: {
    flexGrow: 1,
    alignItems: 'flex-start',
  },
  numbers: {
    alignItems: 'flex-end',
  },
  /** The space between columns, inside the cells so the row lines run unbroken. */
  gutter: {
    paddingLeft: Spacing.four,
  },
  head: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    paddingBottom: Spacing.two,
  },
  cell: {
    alignSelf: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.two,
  },
  label: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
  },
  number: {
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'right',
  },
  note: {
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: Spacing.three,
  },
});
