import { useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Group, Row, Screen, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { INTERVIEW_HUB } from '@/lib/interviews/hub';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

/** Every interview page on simplytk.com in one place, reached from More. */
export default function InterviewsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);

  return (
    <Screen>
      <Title
        eyebrow="Practice"
        title="Interviews"
        subtitle="Cases, the interview course and university interviews. Pages marked Web open on simplytk.com."
      />
      {INTERVIEW_HUB.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.textSecondary }]}>{section.title.toUpperCase()}</Text>
          <Group>
            {section.items.map((item) => (
              <Row
                key={item.path}
                icon={item.icon}
                tone={item.web ? 'amber' : 'green'}
                title={item.title}
                subtitle={item.blurb}
                pill={item.web ? { label: 'Web', tone: 'amber' } : undefined}
                chevron={!item.web}
                onPress={() => openSitePath(item.path, item.title)}
              />
            ))}
          </Group>
        </View>
      ))}
      <Text style={[styles.footnote, { color: palette.faint }]}>
        The pages marked Web are marked by the website&apos;s AI or read data only the website can reach. They open
        here in the app, on simplytk.com.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginLeft: Spacing.four },
  footnote: { fontSize: 12, lineHeight: 17, paddingHorizontal: Spacing.four },
});
