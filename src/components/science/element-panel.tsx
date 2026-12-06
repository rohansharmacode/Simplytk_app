import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ElementBadge } from '@/components/science/element-tile';
import { Text } from '@/components/text';
import { Button, Card } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ELEMENTS, elementByNumber, elementFacts, type ChemicalElement } from '@/lib/science/periodic-table';

/** The element in hand: its tile, its name and the six facts, as the site's panel. */
export function ElementPanel({ element, onPress }: { element: ChemicalElement; onPress?: () => void }) {
  const palette = usePalette();
  const facts = elementFacts(element);
  return (
    <Card onPress={onPress} accessibilityLabel={onPress ? `${element.name}, show details` : undefined}>
      <View style={styles.panelHead}>
        <ElementBadge element={element} size={72} />
        <View style={styles.panelName}>
          <Text accessibilityRole="header" style={[styles.name, { color: palette.text }]} numberOfLines={1}>
            {element.name}
          </Text>
          <Text style={[styles.caption, { color: palette.textSecondary }]} numberOfLines={2}>
            {facts[4][1]}, {facts[5][1].toLowerCase()}
          </Text>
        </View>
      </View>
      <Facts element={element} />
    </Card>
  );
}

function Facts({ element }: { element: ChemicalElement }) {
  const palette = usePalette();
  return (
    <View style={styles.facts}>
      {elementFacts(element).map(([label, value]) => (
        <View key={label} style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={[styles.factLabel, { color: palette.textSecondary }]}>{label}</Text>
          <Text style={[styles.factValue, Tabular, { color: palette.text }]}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * The detail sheet a tap on a cell or a list row opens: the panel, with the elements
 * either side by atomic number one tap away. A page sheet on iOS, a bottom sheet elsewhere.
 */
export function ElementSheet({
  number,
  onChange,
  onClose,
}: {
  number: number | null;
  onChange: (number: number) => void;
  onClose: () => void;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';
  const element = number === null ? undefined : elementByNumber(number);
  const previous = element ? elementByNumber(element.number - 1) : undefined;
  const next = element ? elementByNumber(element.number + 1) : undefined;
  return (
    <Modal
      visible={element !== undefined}
      animationType="slide"
      presentationStyle={ios ? 'pageSheet' : 'overFullScreen'}
      transparent={!ios}
      onRequestClose={onClose}>
      <View style={[styles.backdrop, !ios && { backgroundColor: 'rgba(0,0,0,0.35)' }]}>
        {!ios ? <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} /> : null}
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.background, paddingBottom: insets.bottom + Spacing.four },
            ios ? styles.fill : styles.bottom,
          ]}>
          <View style={styles.head}>
            <Text style={[styles.sheetTitle, Tabular, { color: palette.textSecondary }]}>
              {element ? `Element ${element.number} of ${ELEMENTS.length}` : ''}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Done" hitSlop={10} onPress={onClose}>
              <Text style={[styles.done, { color: palette.tint }]}>Done</Text>
            </Pressable>
          </View>
          {element ? (
            <ScrollView contentContainerStyle={styles.body}>
              <View style={styles.sheetHero}>
                <ElementBadge element={element} size={120} />
                <Text accessibilityRole="header" style={[styles.sheetName, { color: palette.text }]}>
                  {element.name}
                </Text>
                {element.alternativeNames.length > 0 ? (
                  <Text style={[styles.caption, { color: palette.textSecondary }]}>
                    Also spelt {element.alternativeNames.join(', ')}
                  </Text>
                ) : null}
              </View>
              <Card>
                <Facts element={element} />
              </Card>
              {element.massNumberOnly ? (
                <Text style={[styles.note, { color: palette.textSecondary }]}>
                  {element.name} has no stable isotope, so the figure in square brackets is the mass number of its
                  longest-lived known isotope, not a measured average.
                </Text>
              ) : null}
              <View style={styles.steps}>
                <View style={styles.step}>
                  <Button
                    variant="secondary"
                    label={previous ? `← ${previous.symbol}` : 'First'}
                    disabled={!previous}
                    onPress={() => previous && onChange(previous.number)}
                  />
                </View>
                <View style={styles.step}>
                  <Button
                    variant="secondary"
                    label={next ? `${next.symbol} →` : 'Last'}
                    disabled={!next}
                    onPress={() => next && onChange(next.number)}
                  />
                </View>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  panelName: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  caption: {
    fontSize: 14,
    lineHeight: 19,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.three,
  },
  fact: {
    width: '50%',
    paddingRight: Spacing.two,
    gap: 1,
  },
  factLabel: {
    fontSize: 12,
  },
  factValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    paddingTop: Spacing.four,
  },
  fill: {
    flex: 1,
  },
  bottom: {
    maxHeight: '90%',
    borderTopLeftRadius: Radius.card,
    borderTopRightRadius: Radius.card,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  sheetTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  done: {
    fontSize: 17,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
    gap: Spacing.four,
  },
  sheetHero: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  sheetName: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  steps: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  step: {
    flex: 1,
  },
});
