import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Card, Group, Row, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { cellText, COMPARE_CHECKED, COMPARE_ROWS, type CompareCell } from '@/lib/pages/why-simplytk';
import { hideSplash } from '@/lib/splash';

function Cell({ who, cell }: { who: string; cell: CompareCell }) {
  const palette = usePalette();
  return (
    <View style={styles.cell} accessible accessibilityLabel={`${who}: ${cellText(cell)}`}>
      <Text style={[styles.who, { color: palette.textSecondary }]}>{who}</Text>
      {typeof cell === 'boolean' ? (
        <SymbolView
          name={
            cell
              ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
              : { ios: 'xmark.circle', android: 'cancel', web: 'cancel' }
          }
          tintColor={cell ? palette.success : palette.faint}
          size={20}
        />
      ) : (
        <Text style={[styles.value, { color: palette.text }]}>{cell}</Text>
      )}
    </View>
  );
}

/** simplytk.com/why-simplytk: the honest comparison with Trackr, one card per feature. */
export default function WhySimplytkScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const rows = COMPARE_ROWS.filter((row) => !(row.sells && Platform.OS === 'ios'));
  return (
    <Screen>
      <Title eyebrow="Compare" title="simplytk vs Trackr" subtitle={COMPARE_CHECKED} />
      {rows.map((row) => (
        <Card key={row.feature} style={styles.card}>
          <Text accessibilityRole="header" style={[styles.feature, { color: palette.text }]}>
            {row.feature}
          </Text>
          <View style={styles.cells}>
            <Cell who="simplytk" cell={row.simplytk} />
            <Cell who="Trackr" cell={row.trackr} />
          </View>
          {row.note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{row.note}</Text> : null}
        </Card>
      ))}
      <Group>
        <Row
          icon={{ ios: 'exclamationmark.bubble', android: 'report' }}
          title="Report something out of date"
          chevron
          onPress={() => openDocLink('/how-we-list', 'How we list')}
        />
        <Row
          icon={{ ios: 'list.bullet.rectangle', android: 'list' }}
          title="Open the tracker"
          chevron
          onPress={() => openDocLink('/internship-tracker', 'Tracker')}
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  feature: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  cells: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  cell: {
    flex: 1,
    gap: 4,
  },
  who: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 14,
    lineHeight: 20,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
