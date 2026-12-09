import { useFocusEffect, useRouter } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Button, Card, Group, Kicker, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

/**
 * simplytk.com/resources. The playbooks and guides are native. The downloads (A-Level notes,
 * Anki decks, fitness guides) are files the website signs on its server, so they open there.
 */
export default function ResourcesScreen() {
  const palette = usePalette();
  const router = useRouter();
  useFocusEffect(hideSplash);
  // The iOS app sells nothing (App Store rules).
  const sells = Platform.OS !== 'ios';
  const body = [styles.body, { color: palette.textSecondary }];

  return (
    <Screen>
      <Title
        eyebrow="Resources"
        title="Resources and guides"
        subtitle="Career playbooks, A-Level notes and Anki decks, and health and fitness guides."
      />

      <SectionHeader title="Careers & UCAS" />
      <Card>
        <Kicker>Free edition</Kicker>
        <Text style={[styles.cardTitle, { color: palette.text }]}>The Spring Week Application Playbook</Text>
        <Text style={body}>The system behind 6 spring week offers, with 40+ firms mapped stage by stage.</Text>
        <Button label="Read the free edition" onPress={() => router.push('/playbook-free')} />
        {sells ? (
          <Button
            variant="secondary"
            label="The full playbook"
            onPress={() => openWebPage('/spring-week-playbook', 'Spring Week Playbook')}
          />
        ) : null}
      </Card>
      {sells ? (
        <Card onPress={() => openWebPage('/efds-playbook', 'EFDS Playbook')} accessibilityLabel="The EFDS Playbook">
          <Text style={[styles.cardTitle, { color: palette.text }]}>The EFDS Playbook</Text>
          <Text style={body}>
            By a current EFDS student: the statements and interview prep behind Imperial, Cambridge and LSE offers.
          </Text>
        </Card>
      ) : null}
      <Group>
        <Row
          icon={{ ios: 'book', android: 'menu_book' }}
          title="Guides"
          subtitle="When spring weeks and internships open, who can apply, why firms close early."
          chevron
          onPress={() => router.push('/guides')}
        />
        <Row
          icon={{ ios: 'briefcase', android: 'work' }}
          title="Live internship tracker"
          chevron
          onPress={() => openDocLink('/internship-tracker', 'Tracker')}
        />
        <Row
          icon={{ ios: 'paperplane', android: 'rocket_launch' }}
          title="Startup resources"
          subtitle="Fundraising, investor lists, accelerators and pitch decks for founders."
          chevron
          onPress={() => openDocLink('/startups', 'Startup resources')}
        />
      </Group>

      <View style={styles.section}>
        <SectionHeader title="Downloads" />
        <Text style={body}>
          A-Level notes and Anki decks by subject and exam board, health and fitness guides, and career downloads. The
          files come from simplytk.com, so they open there.
        </Text>
      </View>
      <Group>
        <Row
          icon={{ ios: 'graduationcap', android: 'school' }}
          title="A-Level notes and Anki decks"
          chevron
          onPress={() => openWebPage('/resources', 'Resources')}
        />
        <Row
          icon={{ ios: 'figure.run', android: 'fitness_center' }}
          tone="green"
          title="Health and fitness guides"
          chevron
          onPress={() => openWebPage('/resources', 'Resources')}
        />
        <Row
          icon={{ ios: 'tray.and.arrow.down', android: 'download' }}
          title="Career downloads"
          chevron
          onPress={() => openWebPage('/resources', 'Resources')}
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});
