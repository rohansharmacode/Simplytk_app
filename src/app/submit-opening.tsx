import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

const STEPS = [
  { title: 'The link', body: 'The opening on the employer’s own careers page, e.g. https://careers.example.com/job/1234.' },
  { title: 'Notes (optional)', body: 'Deadline, who can apply, which programme.' },
];

/**
 * simplytk.com/submit-opening. The site checks each link on its server (it reads the page and
 * queues it for review), and the app has no route to that yet, so the form itself opens on
 * simplytk.com.
 */
export default function SubmitOpeningScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  return (
    <Screen>
      <Title eyebrow="Tracker" title="Submit an opening" subtitle="Send us an opening we’re missing." />
      <Card>
        <Kicker>What we need</Kicker>
        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <Text style={[styles.number, Tabular, { color: palette.tint }]}>{index + 1}</Text>
            <View style={styles.stepText}>
              <Text style={[styles.stepTitle, { color: palette.text }]}>{step.title}</Text>
              <Text style={[styles.body, { color: palette.textSecondary }]}>{step.body}</Text>
            </View>
          </View>
        ))}
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Each link is checked against the employer’s page before it goes on the tracker. You are not named next to it.
        </Text>
        <Button label="Open the form" onPress={() => openWebPage('/submit-opening', 'Submit an opening')} />
      </Card>
      <Text style={[styles.small, { color: palette.faint }]}>
        The form is on simplytk.com: sign in there with the same account.
      </Text>
      <Button variant="secondary" label="How listings get on simplytk" onPress={() => openDocLink('/how-we-list', 'How we list')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  number: {
    width: 18,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    gap: 2,
  },
  stepTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  small: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
