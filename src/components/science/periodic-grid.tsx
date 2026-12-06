import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';

import { CategorySwatch, ElementCell, categoryColors } from '@/components/science/element-tile';
import { Text } from '@/components/text';
import { cardShadow, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ACTINIDE_ROW, CATEGORY_LABELS, ELEMENTS, LANTHANIDE_ROW, type ElementCategory } from '@/lib/science/periodic-table';

/** A cell is a full touch target; the table scrolls sideways inside its card. */
const CELL = 44;
const GAP = 4;
const LABEL = 18;
const HEADER = 18;
/** The space between the main table and the two detached rows. */
const SERIES_GAP = 12;
const PAD = Spacing.two;

const GROUPS = Array.from({ length: 18 }, (_, index) => index + 1);
const PERIODS = [1, 2, 3, 4, 5, 6, 7];

function left(column: number) {
  return PAD + LABEL + GAP + (column - 1) * (CELL + GAP);
}

function top(row: number) {
  const main = Math.min(row, 7);
  const base = PAD + HEADER + GAP + (main - 1) * (CELL + GAP);
  if (row <= 7) return base;
  return base + CELL + SERIES_GAP + (row - LANTHANIDE_ROW) * (CELL + GAP);
}

const WIDTH = left(18) + CELL + PAD;
const HEIGHT = top(ACTINIDE_ROW) + CELL + PAD;

/**
 * The 18 column table, as on simplytk.com: group numbers across the top, periods down
 * the side, the lanthanides and actinides as two rows below with a marker cell where they
 * belong. Tapping a cell picks it; when the pick changes from outside (a search) the
 * table slides sideways to it.
 */
export function PeriodicGrid({
  selected,
  lit,
  filtering,
  onSelect,
}: {
  selected: number;
  lit: ReadonlySet<number>;
  filtering: boolean;
  onSelect: (number: number) => void;
}) {
  const palette = usePalette();
  const scroller = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  const viewport = useRef(0);

  useEffect(() => {
    const element = ELEMENTS[selected - 1];
    if (!element || viewport.current === 0) return;
    const x = left(element.gridColumn);
    if (x >= offset.current && x + CELL <= offset.current + viewport.current) return;
    const target = Math.max(0, Math.min(WIDTH - viewport.current, x + CELL / 2 - viewport.current / 2));
    scroller.current?.scrollTo({ x: target, animated: true });
  }, [selected]);

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.x;
  };

  return (
    <View
      style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.hair }, cardShadow(palette.shadow)]}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.width;
        }}
        accessibilityLabel="Periodic table. Scroll sideways for the rest of the table.">
        <View style={{ width: WIDTH, height: HEIGHT }}>
          {GROUPS.map((group) => (
            <Text
              key={`g${group}`}
              importantForAccessibility="no"
              accessibilityElementsHidden
              style={[styles.axis, Tabular, { color: palette.faint, left: left(group), top: PAD, width: CELL }]}>
              {group}
            </Text>
          ))}
          {PERIODS.map((period) => (
            <Text
              key={`p${period}`}
              importantForAccessibility="no"
              accessibilityElementsHidden
              style={[
                styles.axis,
                Tabular,
                { color: palette.faint, left: PAD, top: top(period) + CELL / 2 - 7, width: LABEL },
              ]}>
              {period}
            </Text>
          ))}
          <SeriesMarker row={6} label="57-71" category="lanthanide" />
          <SeriesMarker row={7} label="89-103" category="actinide" />
          {ELEMENTS.map((element) => (
            <ElementCell
              key={element.number}
              element={element}
              size={CELL}
              selected={element.number === selected}
              dimmed={filtering && !lit.has(element.number)}
              onPress={onSelect}
              style={{ left: left(element.gridColumn), top: top(element.gridRow) }}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

/** The cell in group 3 that stands for a whole detached row. */
function SeriesMarker({ row, label, category }: { row: number; label: string; category: ElementCategory }) {
  const palette = usePalette();
  const colors = categoryColors(palette, category);
  return (
    <View
      accessible
      accessibilityLabel={`${CATEGORY_LABELS[category]}s, elements ${label.replace('-', ' to ')}, shown below`}
      style={[
        styles.marker,
        {
          left: left(3),
          top: top(row),
          backgroundColor: colors.bg,
          borderColor: colors.edge,
          borderWidth: colors.width,
        },
      ]}>
      <Text style={[styles.markerText, Tabular, { color: palette.textSecondary }]}>{label}</Text>
    </View>
  );
}

/** The category legend as filter chips: tap one to dim the rest of the table. */
export function CategoryChips({
  categories,
  value,
  onChange,
}: {
  categories: readonly ElementCategory[];
  value: ElementCategory | null;
  onChange: (category: ElementCategory | null) => void;
}) {
  const palette = usePalette();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroller}
      contentContainerStyle={styles.chipRow}>
      {categories.map((category) => {
        const selected = value === category;
        return (
          <Pressable
            key={category}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${CATEGORY_LABELS[category]}${selected ? '' : ', dim the rest of the table'}`}
            onPress={() => onChange(selected ? null : category)}
            style={({ pressed }) => [
              styles.chip,
              selected
                ? { backgroundColor: palette.tintSoft }
                : [{ backgroundColor: palette.surface, borderColor: palette.hair, borderWidth: 1 }, cardShadow(palette.shadow)],
              value !== null && !selected && styles.faded,
              pressed && { transform: [{ scale: 0.97 }] },
            ]}>
            <CategorySwatch category={category} />
            <Text
              style={[
                styles.chipLabel,
                selected ? { color: palette.tint, fontWeight: '600' } : { color: palette.text },
              ]}>
              {CATEGORY_LABELS[category]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  axis: {
    position: 'absolute',
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  marker: {
    position: 'absolute',
    width: CELL,
    height: CELL,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  markerText: {
    fontSize: 9,
  },
  chipScroller: {
    marginHorizontal: -Spacing.four,
  },
  chipRow: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  faded: {
    opacity: 0.6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 34,
    borderRadius: Radius.pill,
    paddingLeft: Spacing.three,
    paddingRight: 14,
  },
  chipLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
});

