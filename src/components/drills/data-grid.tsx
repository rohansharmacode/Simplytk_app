import { ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export type GridRow = {
  label: string;
  cells: string[];
  /** A total row, in bold. */
  strong?: boolean;
  /** A bar behind each cell, 0 to 100, for a table the real test draws as a chart. */
  bars?: number[];
};

/**
 * A table of figures for the reasoning drills: a caption, a header row, row labels on the
 * left and numbers on the right. It scrolls sideways when it is wider than the phone. Each
 * row reads to a screen reader as its label followed by every column with its value.
 */
export function DataGrid({
  caption,
  corner = '',
  header,
  rows,
  compact = false,
}: {
  caption: string;
  corner?: string;
  header: string[];
  rows: GridRow[];
  compact?: boolean;
}) {
  const palette = usePalette();
  const pad = compact ? styles.cellCompact : styles.cell;
  const font = compact ? styles.textCompact : styles.text;
  return (
    <View style={[styles.frame, { backgroundColor: palette.surface, borderColor: palette.hair }]}>
      <Text style={[styles.caption, { color: palette.text }]}>{caption}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          <View style={[styles.row, { backgroundColor: palette.raised }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text style={[pad, styles.labelCol, font, styles.head, { color: palette.textSecondary }]}>{corner}</Text>
            {header.map((title) => (
              <Text key={title} style={[pad, styles.valueCol, font, styles.head, { color: palette.textSecondary }]}>
                {title}
              </Text>
            ))}
          </View>
          {rows.map((row) => (
            <View
              key={row.label}
              style={[styles.row, { borderTopColor: palette.hair }, styles.divided]}
              accessible
              accessibilityLabel={`${row.label}: ${header.map((title, i) => `${title} ${row.cells[i]}`).join(', ')}`}>
              <Text style={[pad, styles.labelCol, font, { color: palette.text }, row.strong && styles.head]}>{row.label}</Text>
              {row.cells.map((cell, i) => (
                <View key={i} style={[pad, styles.valueCol]}>
                  {row.bars ? (
                    <View
                      style={[
                        styles.bar,
                        { backgroundColor: palette.tintSoft, width: `${Math.max(0, Math.min(100, row.bars[i] ?? 0))}%` },
                      ]}
                    />
                  ) : null}
                  <Text style={[font, styles.value, Tabular, { color: palette.text }, row.strong && styles.head]}>{cell}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: Radius.small,
    borderWidth: 1,
    overflow: 'hidden',
  },
  caption: {
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  divided: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    justifyContent: 'center',
  },
  cellCompact: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    justifyContent: 'center',
  },
  labelCol: {
    width: 116,
  },
  valueCol: {
    width: 104,
  },
  text: {
    fontSize: 14,
  },
  textCompact: {
    fontSize: 12,
  },
  head: {
    fontWeight: '600',
  },
  value: {
    textAlign: 'right',
  },
  bar: {
    position: 'absolute',
    right: 0,
    top: 4,
    bottom: 4,
    borderRadius: 3,
  },
});
