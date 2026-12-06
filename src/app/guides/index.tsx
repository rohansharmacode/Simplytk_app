import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { RichText } from '@/components/doc-view';
import { Text } from '@/components/text';
import { Card, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { GUIDE_GROUPS, guidesIn } from '@/lib/guides';
import { hideSplash } from '@/lib/splash';

/** simplytk.com/guides: short, direct guides, in two lists. */
export default function GuidesScreen() {
  const palette = usePalette();
  const router = useRouter();
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title
        eyebrow="Guides"
        title="Guides"
        subtitle="When programmes open, how to get through each stage, and the free tools for each step."
      />
      {GUIDE_GROUPS.map((group) => {
        const guides = guidesIn(group.id);
        return (
          <View key={group.id} style={styles.group}>
            <SectionHeader title={group.heading} count={guides.length} />
            {guides.map((guide, index) => (
              <Card
                key={guide.slug}
                accessibilityLabel={guide.title}
                onPress={() => router.push({ pathname: '/guides/[slug]', params: { slug: guide.slug } })}
                style={styles.card}>
                <Text style={[styles.index, Tabular, { color: palette.textSecondary }]}>
                  {String(index + 1).padStart(2, '0')}
                </Text>
                <Text style={[styles.title, { color: palette.text }]}>{guide.title}</Text>
                <Text numberOfLines={3} style={[styles.answer, { color: palette.textSecondary }]}>
                  {guide.answer}
                </Text>
              </Card>
            ))}
          </View>
        );
      })}
      <RichText
        small
        muted
        parts={['Counts in each guide come from the ', { text: 'live tracker', to: '/internship-tracker' }, '.']}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: Spacing.three,
  },
  card: {
    gap: Spacing.one,
  },
  index: {
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  answer: {
    fontSize: 14,
    lineHeight: 20,
  },
});
