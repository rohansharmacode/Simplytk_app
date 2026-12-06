import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { GUIDE_GROUPS, GUIDES_INTRO, guidesInGroup } from '@/lib/guides';
import { hideSplash } from '@/lib/splash';

/** The explainer guides, grouped as on simplytk.com/guides. */
export default function GuidesScreen() {
  const palette = usePalette();
  const router = useRouter();

  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title eyebrow="Guides" title="Guides to spring weeks, internships and UCAS" subtitle={GUIDES_INTRO} />

      {GUIDE_GROUPS.map((group) => {
        const guides = guidesInGroup(group.id);
        return (
          <View key={group.id} style={styles.section}>
            <SectionHeader title={group.heading} count={guides.length} />
            {guides.map((guide, index) => (
              <Card
                key={guide.slug}
                accessibilityLabel={guide.title}
                onPress={() => router.push({ pathname: '/guides/[slug]', params: { slug: guide.slug } })}
                style={styles.card}>
                <Kicker>{String(index + 1).padStart(2, '0')}</Kicker>
                <Text style={[styles.title, { color: palette.text }]}>{guide.title}</Text>
                <Text style={[styles.answer, { color: palette.textSecondary }]} numberOfLines={3}>
                  {guide.answer}
                </Text>
              </Card>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.one,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  answer: {
    fontSize: 14,
    lineHeight: 20,
  },
});
