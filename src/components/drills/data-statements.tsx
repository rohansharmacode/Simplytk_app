import { StyleSheet, View } from 'react-native';

import { StatementsRun } from '@/components/drills/data-statements-run';
import { Text } from '@/components/text';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { DATA_STATEMENTS, dataStatementsRun, tableRows } from '@/lib/drills/data-statements';
import { DATA_TAB_NAMES, DATA_TABS, type CompanyData, type DataTabKey, type DataTable } from '@/lib/drills/site/data-statements';

export function DataStatementsDrill() {
  return (
    <StatementsRun
      slug="data-statements"
      intro="Six tabs of data about one company. Is each statement true, false or cannot say?"
      rules={[
        `${DATA_STATEMENTS.count} statements in 12 minutes. One point for each right answer, nothing off for a wrong one.`,
        'Find the tab that holds the evidence. If no tab holds it, the answer is cannot say, however likely it sounds.',
        'A skip is final. The run ends when the clock runs out or the last statement is answered.',
        'The tab you have open is noted for the review, never scored.',
      ]}
      example={
        'Retail revenue went from £120m to £142m. "Rose by more than 15%" is true (18%). "Rose because of a price increase" is cannot say: nothing says why.'
      }
      duration={DATA_STATEMENTS.duration}
      tabs={DATA_TABS}
      tabNames={DATA_TAB_NAMES}
      firstTab={DATA_STATEMENTS.firstTab}
      newRun={dataStatementsRun}
      company={(data: CompanyData) => data.company}
      renderTab={(data: CompanyData, tab: DataTabKey) =>
        data.tabs[tab].map((table) => <TableView key={table.title} table={table} bars={tab === 'market'} />)
      }
    />
  );
}

/**
 * One table from a tab, sized for a phone: the row label takes the spare width and wraps,
 * the figures sit in fixed right-aligned columns. The market share tab is a chart on the
 * real test, so each of its figures gets a bar behind it, as on the site.
 */
function TableView({ table, bars }: { table: DataTable; bars: boolean }) {
  const palette = usePalette();
  return (
    <View style={styles.table}>
      <Text style={[styles.title, { color: palette.textSecondary }]}>{table.title}</Text>
      <View style={[styles.row, { borderColor: palette.border }]}>
        <View style={styles.label} />
        {table.cols.map((col) => (
          <Text key={col} style={[styles.cell, styles.head, { color: palette.textSecondary }]}>
            {col}
          </Text>
        ))}
      </View>
      {tableRows(table, bars).map((row, r, rows) => (
        <View
          key={row.label}
          style={[styles.row, r < rows.length - 1 && { borderColor: palette.hair }, r === rows.length - 1 && styles.last]}>
          <Text style={[styles.label, styles.value, row.total && styles.total, { color: palette.text }]}>{row.label}</Text>
          {row.cells.map((cell, c) => (
            <View key={c} style={styles.cellBox}>
              {cell.bar !== null ? (
                <View style={[styles.bar, { width: `${cell.bar}%`, backgroundColor: palette.tintSoft }]} />
              ) : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.value, styles.number, row.total && styles.total, { color: palette.text }]}>
                {cell.text}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const CELL_WIDTH = 70;

const styles = StyleSheet.create({
  table: {
    gap: Spacing.one,
  },
  title: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  last: {
    borderBottomWidth: 0,
  },
  label: {
    flex: 1,
    paddingRight: Spacing.two,
  },
  head: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    ...Tabular,
  },
  cell: {
    width: CELL_WIDTH,
  },
  cellBox: {
    width: CELL_WIDTH,
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    right: 0,
    top: 2,
    bottom: 2,
    borderRadius: 3,
  },
  value: {
    fontSize: 14,
    lineHeight: 20,
  },
  number: {
    textAlign: 'right',
    ...Tabular,
  },
  total: {
    fontWeight: '600',
  },
});
