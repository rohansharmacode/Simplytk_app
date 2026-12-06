import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ArticleBody } from '@/components/article';
import { OpeningCard } from '@/components/opening-card';
import { Text } from '@/components/text';
import { Button, Empty, Group, Loading, Row, Screen, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { formatGuideDate, guideBySlug, type Guide } from '@/lib/guides';
import { sellsSomething } from '@/lib/routes';
import { hideSplash } from '@/lib/splash';
import { DEFAULT_FILTERS } from '@/lib/tracker/openings';
import { fetchOpenings, type Opening } from '@/lib/tracker/queries';
import { openSitePath, openWebPage } from '@/lib/web-pages';

/** How many open rows a guide shows, as on the website. */
const LIVE_ROWS = 5;

/** One explainer guide: the direct answer, what is open now, the explanation, questions and next steps. */
export default function GuideScreen() {
  const palette = usePalette();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const guide = guideBySlug(slug);

  useFocusEffect(hideSplash);

  if (!guide) {
    return (
      <Screen>
        <Stack.Screen options={{ title: '' }} />
        <Empty
          title="Guide not found"
          body="This guide isn't in the app yet. It may be on simplytk.com."
          action={<Button label="Open on simplytk.com" onPress={() => openWebPage(`/guides/${slug ?? ''}`, 'Guides')} />}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '' }} />
      <Title eyebrow="Guide" title={guide.title} subtitle={`Updated ${formatGuideDate(guide.updated)}`} />
      <Text style={[styles.answer, { color: palette.text }]}>{guide.answer}</Text>

      {guide.live ? <LiveOpenings live={guide.live} /> : null}

      <ArticleBody blocks={guide.blocks} />

      <View style={styles.section}>
        <SectionHeader title="Common questions" />
        <ArticleBody blocks={guide.faq} />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Where to go next" />
        <Group>
          {/* The iOS app sells nothing, so a link to the paid playbook's sales page stays out. */}
          {guide.related
            .filter((link) => !(Platform.OS === 'ios' && sellsSomething(link.path)))
            .map((link) => (
              <Row
                key={link.path}
                icon={{ ios: 'arrow.right.circle.fill', android: 'arrow_circle_right' }}
                title={link.label}
                chevron
                onPress={() => openSitePath(link.path, link.label)}
              />
            ))}
        </Group>
      </View>
    </Screen>
  );
}

/** The newest open rows from the tracker for the programme the guide is about. */
function LiveOpenings({ live }: { live: NonNullable<Guide['live']> }) {
  const [now] = useState(() => new Date());
  const load = useCallback(
    async (): Promise<Opening[]> =>
      (await fetchOpenings({ ...DEFAULT_FILTERS, types: live.programmes ?? [] }, 0, now)).slice(0, LIVE_ROWS),
    [live, now],
  );
  const { data, error } = useLoad(load, live.path);
  const palette = usePalette();

  // The guide reads fine without its live part, so a failed load just leaves it out.
  if (error && !data) return null;

  return (
    <View style={styles.section}>
      <SectionHeader title={live.label.charAt(0).toUpperCase() + live.label.slice(1)} />
      {!data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Nothing live right now. Most programmes open between August and October.
        </Text>
      ) : (
        data.map((opening) => <OpeningCard key={opening.id} opening={opening} now={now} />)
      )}
      <Button variant="secondary" label="See every open programme" onPress={() => openSitePath(live.path, 'Tracker')} />
    </View>
  );
}

const styles = StyleSheet.create({
  answer: {
    fontSize: 17,
    lineHeight: 26,
  },
  section: {
    gap: Spacing.three,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
});
