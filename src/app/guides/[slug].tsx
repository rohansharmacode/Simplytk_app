import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { DocHeading, openDocLink } from '@/components/doc-view';
import { LOAD_ERROR_BODY } from '@/components/load-state';
import { OpeningCard } from '@/components/opening-card';
import { Text } from '@/components/text';
import { Button, Card, Empty, Group, Loading, Row, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { formatGuideDate, guideBySlug, otherGuides } from '@/lib/guides';
import { fetchGuideLive } from '@/lib/guides/live';
import { hideSplash } from '@/lib/splash';

/** One guide from simplytk.com/guides/<slug>: the answer, the steps, what is live now, then the detail. */
export default function GuideScreen() {
  const palette = usePalette();
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const guide = guideBySlug(String(slug));
  const loadLive = useCallback(() => (guide ? fetchGuideLive(guide) : Promise.resolve(null)), [guide]);
  const live = useLoad(loadLive, guide?.slug ?? '');
  const now = useMemo(() => new Date(), [live.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useFocusEffect(hideSplash);

  if (!guide) {
    return (
      <Screen>
        <Title eyebrow="Guide" title="Guide not found" />
        <Empty
          title="This guide has moved"
          action={<Button label="See every guide" onPress={() => router.replace('/guides')} />}
        />
      </Screen>
    );
  }

  const body = [styles.body, { color: palette.textSecondary }];

  return (
    <Screen refreshing={live.refreshing} onRefresh={guide.live ? live.refresh : undefined}>
      <Title eyebrow="Guide" title={guide.title} subtitle={`Updated ${formatGuideDate(guide.updated)}`} />
      <Text style={[styles.answer, { color: palette.text }]}>{guide.answer}</Text>

      {guide.steps?.length ? (
        <Card>
          <DocHeading title="Step by step" />
          {guide.steps.map((step, index) => (
            <View key={step.title} style={styles.step}>
              <Text style={[styles.stepNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
              <View style={styles.stepText}>
                <Text style={[styles.stepTitle, { color: palette.text }]}>{step.title}</Text>
                <Text style={body}>{step.body}</Text>
                {step.link ? (
                  <Text
                    accessibilityRole="link"
                    onPress={() => openDocLink(step.link!.to, step.link!.label)}
                    style={[styles.link, { color: palette.tint }]}>
                    {step.link.label}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      {guide.live ? (
        <View style={styles.live}>
          {live.data === undefined ? (
            live.error ? (
              <Empty
                title="Couldn’t load what’s live"
                body={LOAD_ERROR_BODY}
                action={<Button variant="secondary" label="Try again" onPress={live.refresh} />}
              />
            ) : (
              <Loading />
            )
          ) : live.data ? (
            <>
              <Text accessibilityRole="header" style={[styles.liveTitle, { color: palette.text }]}>
                {live.data.total > 0 ? (
                  <>
                    <Text style={[Tabular, { color: palette.tint }]}>{live.data.total}</Text>
                    {` ${guide.live.label}`}
                  </>
                ) : (
                  'Nothing live right now'
                )}
              </Text>
              {live.data.total === 0 ? <Text style={body}>Most programmes open between August and October.</Text> : null}
              {live.data.openings.map((opening) => (
                <OpeningCard key={opening.id} opening={opening} now={now} />
              ))}
              <Button label="See every open programme" onPress={() => openDocLink(guide.live!.path, 'Tracker')} />
            </>
          ) : null}
        </View>
      ) : null}

      {guide.sections.map((section) => (
        <Card key={section.heading}>
          <DocHeading title={section.heading} />
          {section.paragraphs.map((paragraph, index) => (
            <Text key={index} style={[styles.paragraph, { color: palette.text }]}>
              {paragraph}
            </Text>
          ))}
        </Card>
      ))}

      <Card>
        <DocHeading title="Common questions" />
        {guide.faq.map((item) => (
          <View key={item.q} style={styles.faq}>
            <Text style={[styles.stepTitle, { color: palette.text }]}>{item.q}</Text>
            <Text style={body}>{item.a}</Text>
          </View>
        ))}
      </Card>

      <View style={styles.links}>
        <DocHeading title="Where to go next" />
        <Group>
          {guide.related.map((link) => (
            <Row key={link.to} title={link.label} chevron onPress={() => openDocLink(link.to, link.label)} />
          ))}
        </Group>
      </View>

      <View style={styles.links}>
        <DocHeading title="More guides" />
        <Group>
          {otherGuides(guide.slug).map((other) => (
            <Row
              key={other.slug}
              title={other.title}
              chevron
              onPress={() => router.push({ pathname: '/guides/[slug]', params: { slug: other.slug } })}
            />
          ))}
        </Group>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  answer: {
    fontSize: 17,
    lineHeight: 26,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  stepNumber: {
    width: 20,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  stepText: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  link: {
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 4,
  },
  live: {
    gap: Spacing.three,
  },
  liveTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  faq: {
    gap: 4,
  },
  links: {
    gap: Spacing.three,
  },
});
