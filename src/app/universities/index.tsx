import { router, type Href, useFocusEffect } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Group, Hero, Kicker, onHero, Row, Screen, Title, type Icon } from '@/components/ui';
import { Spacing, type Tone } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ENTRY_YEAR } from '@/lib/universities/imperial';
import { hideSplash } from '@/lib/splash';

type Item = { label: string; subtitle: string; href: Href; icon: Icon; sells?: boolean };

const SECTIONS: { title: string; tone: Tone; items: Item[] }[] = [
  {
    title: 'Applying',
    tone: 'blue',
    items: [
      {
        label: 'Applying to Imperial',
        subtitle: `Tests, interviews and dates for ${ENTRY_YEAR} entry`,
        href: '/universities/imperial',
        icon: { ios: 'building.columns', android: 'account_balance' },
      },
      {
        label: 'TMUA and ESAT guide',
        subtitle: 'Format, dates and free practice',
        href: '/universities/tests',
        icon: { ios: 'doc.text', android: 'description' },
      },
      {
        label: 'Personal statement guide',
        subtitle: 'The three questions, a method and subject lists',
        href: '/universities/ps-guide',
        icon: { ios: 'pencil.line', android: 'edit_note' },
      },
      {
        label: 'Personal statement review',
        subtitle: 'A human read of your statement',
        href: '/universities/ps-review',
        icon: { ios: 'person.crop.rectangle', android: 'rate_review' },
        sells: true,
      },
    ],
  },
  {
    title: 'ESAT and TMUA practice',
    tone: 'green',
    items: [
      {
        label: 'Question bank',
        subtitle: 'Every module, with worked solutions',
        href: '/universities/questions',
        icon: { ios: 'books.vertical', android: 'library_books' },
      },
      {
        label: 'Timed sets',
        subtitle: 'Against the clock, marked by topic',
        href: '/universities/timed',
        icon: { ios: 'timer', android: 'timer' },
      },
      {
        label: 'TMUA Logic and Proof',
        subtitle: 'Paper 2 logic against the clock',
        href: '/tmua-logic',
        icon: { ios: 'function', android: 'function' },
      },
      {
        label: 'Study plan',
        subtitle: 'Every topic marked, weakest first',
        href: '/universities/plan',
        icon: { ios: 'target', android: 'track_changes' },
      },
    ],
  },
  {
    title: 'Before and at university',
    tone: 'amber',
    items: [
      {
        label: 'Degree apprenticeships',
        subtitle: 'Every live UK opening',
        href: '/universities/apprenticeships',
        icon: { ios: 'briefcase', android: 'work' },
      },
      {
        label: 'Grades tracker',
        subtitle: 'Your marks and your classification',
        href: '/universities/grades',
        icon: { ios: 'chart.bar', android: 'bar_chart' },
      },
      {
        label: 'Programme builder',
        subtitle: 'A full training week in four answers',
        href: '/universities/programme',
        icon: { ios: 'figure.strengthtraining.traditional', android: 'fitness_center' },
      },
      {
        label: 'For parents',
        subtitle: 'What simplytk is and how it keeps students safe',
        href: '/universities/parents',
        icon: { ios: 'person.2', android: 'family_restroom' },
      },
    ],
  },
];

/** The Universities hub: the site's university pages, native, reached from More. */
export default function UniversitiesScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  return (
    <Screen>
      <Title eyebrow="simplytk" title="Universities" />

      <Hero>
        <Kicker color={onHero.secondary}>{`${ENTRY_YEAR} entry`}</Kicker>
        <Text style={styles.heroBody}>
          Admissions tests, the personal statement and interviews, with free practice for each stage. Your practice
          record stays on this phone.
        </Text>
      </Hero>

      {SECTIONS.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{section.title.toUpperCase()}</Text>
          <Group>
            {section.items
              // The iOS app sells nothing (App Store rules).
              .filter((item) => !(item.sells && Platform.OS === 'ios'))
              .map((item) => (
                <Row
                  key={item.label}
                  icon={item.icon}
                  tone={section.tone}
                  title={item.label}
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
  heroBody: {
    color: onHero.text,
    fontSize: 15,
    lineHeight: 21,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginLeft: Spacing.four,
  },
});
