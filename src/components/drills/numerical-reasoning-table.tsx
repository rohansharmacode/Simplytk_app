import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { cellLabel, chartLayout, tableColumnWidth, TABLE_LABEL_WIDTH } from '@/lib/drills/numerical-reasoning';
import { columnHeading, formatCell, type NumericalTable } from '@/lib/drills/site/numerical-reasoning';

const SIZES = {
  regular: { header: 64, row: 44, font: 14, headerFont: 12, label: TABLE_LABEL_WIDTH },
  compact: { header: 56, row: 36, font: 13, headerFont: 11, label: 96 },
} as const;

/**
 * A numerical table on a phone: the row labels stay put on the left and the figures beside
 * them fill the width, or scroll sideways when four columns don't fit. Each header puts its
 * unit on its own line, because the unit is the thing the format catches people out on.
 * Shared by Numerical Reasoning and the Capp-Style Assessment.
 */
export function NumericalTableView({ table, compact = false }: { table: NumericalTable; compact?: boolean }) {
  const palette = usePalette();
  const { width: windowWidth } = useWindowDimensions();
  const [measured, setMeasured] = useState<number | null>(null);
  const size = compact ? SIZES.compact : SIZES.regular;
  const available = measured ?? windowWidth - Spacing.four * 2;
  const { width: columnWidth, overflows } = tableColumnWidth(available, table.columns.length, size.label);

  return (
    <View
      style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.hair }]}
      onLayout={(event) => setMeasured(event.nativeEvent.layout.width - StyleSheet.hairlineWidth * 2)}>
      <Text style={[styles.title, compact && styles.titleCompact, { color: palette.text }]} accessibilityRole="header">
        {table.title}
      </Text>
      <View style={styles.body}>
        <View style={{ width: size.label }}>
          <View style={[styles.headerCell, { height: size.header, backgroundColor: palette.raised }]}>
            <Text style={[styles.headerText, { fontSize: size.headerFont, color: palette.text }]}>{table.rowLabel}</Text>
          </View>
          {table.rows.map((row) => (
            <View
              key={row.label}
              style={[styles.labelCell, { height: size.row, borderTopColor: palette.hair }]}>
              <Text numberOfLines={2} style={[styles.rowLabel, { fontSize: size.font, color: palette.text }]}>
                {row.label}
              </Text>
            </View>
          ))}
        </View>
        <ScrollView
          horizontal
          scrollEnabled={overflows}
          showsHorizontalScrollIndicator={overflows}
          style={styles.figures}>
          <View>
            <View style={[styles.row, { height: size.header, backgroundColor: palette.raised }]}>
              {table.columns.map((column) => (
                <View
                  key={column.key}
                  style={[styles.headerCell, styles.figureHeader, { width: columnWidth }]}
                  accessible
                  accessibilityLabel={columnHeading(column)}>
                  <Text
                    numberOfLines={2}
                    style={[styles.headerText, styles.right, { fontSize: size.headerFont, color: palette.text }]}>
                    {column.label}
                  </Text>
                  {column.unit ? (
                    <Text style={[styles.unit, styles.right, { fontSize: size.headerFont, color: palette.textSecondary }]}>
                      {column.unit}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
            {table.rows.map((row) => (
              <View key={row.label} style={[styles.row, { height: size.row, borderTopColor: palette.hair }, styles.rowEdge]}>
                {table.columns.map((column) => (
                  <View
                    key={column.key}
                    style={[styles.figureCell, { width: columnWidth }]}
                    accessible
                    accessibilityLabel={cellLabel(row.label, column, row.values[column.key])}>
                    <Text style={[styles.figure, Tabular, { fontSize: size.font, color: palette.text }]}>
                      {formatCell(row.values[column.key])}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      {overflows ? (
        <Text style={[styles.hint, { color: palette.faint }]}>Swipe the figures sideways for more columns.</Text>
      ) : null}
    </View>
  );
}

/**
 * The chart form of a question's data, as Cappfinity mostly shows it: the two money columns
 * as bars with their figures printed, and the other two columns as a small table under it.
 * The bars lie on their side so five rows fit a phone with every figure readable.
 */
export function NumericalBarChart({ table }: { table: NumericalTable }) {
  const palette = usePalette();
  const layout = chartLayout(table);
  const shades = [0.45, 1];

  return (
    <View style={styles.chartGroup}>
      <View
        style={[styles.card, styles.chart, { backgroundColor: palette.surface, borderColor: palette.hair }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={layout.description}>
        <Text style={[styles.title, styles.chartTitle, { color: palette.text }]}>{table.title}</Text>
        {layout.rows.map((row) => (
          <View key={row.label} style={styles.chartRow}>
            <Text numberOfLines={2} style={[styles.chartLabel, { color: palette.text }]}>
              {row.label}
            </Text>
            <View style={styles.bars}>
              {row.bars.map((bar, index) => (
                <View key={bar.key} style={styles.barLine}>
                  <View
                    style={[
                      styles.bar,
                      { flexGrow: bar.fraction, backgroundColor: palette.tint, opacity: shades[index] ?? 1 },
                    ]}
                  />
                  <Text style={[styles.barValue, Tabular, { color: palette.text }]}>{bar.text}</Text>
                  <View style={{ flexGrow: 1 - bar.fraction, flexBasis: 0 }} />
                </View>
              ))}
            </View>
          </View>
        ))}
        <View style={styles.legend}>
          {layout.series.map((column, index) => (
            <View key={column.key} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: palette.tint, opacity: shades[index] ?? 1 }]} />
              <Text style={[styles.legendText, { color: palette.textSecondary }]}>{columnHeading(column)}</Text>
            </View>
          ))}
        </View>
      </View>
      <NumericalTableView table={layout.rest} compact />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  titleCompact: {
    fontSize: 13,
    paddingTop: Spacing.two,
  },
  body: {
    flexDirection: 'row',
  },
  figures: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  rowEdge: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  headerCell: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  figureHeader: {
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.two,
  },
  headerText: {
    fontWeight: '600',
    lineHeight: 15,
  },
  unit: {
    fontWeight: '500',
    lineHeight: 15,
  },
  right: {
    textAlign: 'right',
  },
  labelCell: {
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    fontWeight: '500',
  },
  figureCell: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.two,
  },
  figure: {
    fontWeight: '400',
  },
  hint: {
    fontSize: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  chartGroup: {
    gap: Spacing.three,
  },
  chart: {
    paddingBottom: Spacing.three,
    gap: Spacing.two,
  },
  chartTitle: {
    paddingBottom: Spacing.one,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  chartLabel: {
    width: 84,
    fontSize: 13,
    fontWeight: '500',
  },
  bars: {
    flex: 1,
    gap: 3,
  },
  barLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bar: {
    flexBasis: 0,
    height: 14,
    borderRadius: 4,
  },
  barValue: {
    fontSize: 12,
    paddingHorizontal: Spacing.one + 2,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
  },
});
