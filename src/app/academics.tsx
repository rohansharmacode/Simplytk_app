import { router, useFocusEffect, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Group, Row, Screen, Title, type Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';

type Item = { title: string; subtitle: string; href: Href; icon: Icon };

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: 'Interview technicals',
    items: [
      {
        title: 'Learn technicals',
        subtitle: 'IB, AM, FICC and quant as short lessons',
        href: '/learn',
        icon: { ios: 'graduationcap', android: 'school' },
      },
    ],
  },
  {
    title: 'Revision',
    items: [
      {
        title: 'Flashcards',
        subtitle: 'Your decks, with spaced repetition',
        href: '/flashcards',
        icon: { ios: 'rectangle.stack', android: 'style' },
      },
      {
        title: 'A Level Computer Science',
        subtitle: 'OCR past paper flashcards',
        href: '/a-level-computer-science-flashcards',
        icon: { ios: 'cpu', android: 'memory' },
      },
      {
        title: 'Periodic table',
        subtitle: 'All 118 elements, and a symbol quiz',
        href: '/periodic-table',
        icon: { ios: 'atom', android: 'science' },
      },
      {
        title: 'Physics equations',
        subtitle: 'GCSE and A-Level, with symbols and units',
        href: '/physics-equations',
        icon: { ios: 'function', android: 'functions' },
      },
    ],
  },
];

/** The website's Academics pages, together: the technicals path and the revision tools. */
export default function AcademicsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow="Practice" title="Academics" subtitle="Technicals lessons and revision tools, all in the app." />
      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{section.title.toUpperCase()}</Text>
          <Group>
            {section.items.map((item) => (
              <Row
                key={item.title}
                icon={item.icon}
                tone="green"
                title={item.title}
                subtitle={item.subtitle}
                chevron
                onPress={() => router.push(item.href)}
              />
            ))}
          </Group>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginLeft: Spacing.four },
});
