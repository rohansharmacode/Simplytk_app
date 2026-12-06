import { useFocusEffect } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { openDocLink } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Button, Card, Group, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { CONTACT_EMAIL, CONTACT_TOPICS, contactMailto } from '@/lib/pages/contact';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/contact: one address, a ready subject line for each topic. */
export default function ContactScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const topics = CONTACT_TOPICS.filter((topic) => !(topic.sells && Platform.OS === 'ios'));

  return (
    <Screen>
      <Title eyebrow="Support" title="Contact us" subtitle="A person reads every message. Pick the closest topic." />

      <Button
        label={CONTACT_EMAIL}
        icon={{ ios: 'envelope', android: 'mail' }}
        onPress={() => openDocLink(contactMailto('Enquiry'), 'Email simplytk')}
      />

      <SectionHeader title="What is it about?" />
      <View style={styles.topics}>
        {topics.map((topic) => (
          <Card
            key={topic.subject}
            accessibilityLabel={`Email about ${topic.title}`}
            onPress={() => openDocLink(contactMailto(topic.subject), topic.title)}
            style={styles.topic}>
            <Text style={[styles.topicTitle, { color: palette.text }]}>{topic.title}</Text>
            <Text style={[styles.topicBody, { color: palette.textSecondary }]}>{`Include: ${topic.include}`}</Text>
          </Card>
        ))}
      </View>

      <Group>
        <Row
          icon={{ ios: 'doc.plaintext', android: 'gavel' }}
          title="Terms"
          chevron
          onPress={() => openDocLink('/terms', 'Terms')}
        />
        <Row
          icon={{ ios: 'hand.raised', android: 'privacy_tip' }}
          title="Privacy policy"
          chevron
          onPress={() => openDocLink('/privacy', 'Privacy')}
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topics: {
    gap: Spacing.three,
  },
  topic: {
    gap: Spacing.one,
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  topicBody: {
    fontSize: 14,
    lineHeight: 20,
  },
});
