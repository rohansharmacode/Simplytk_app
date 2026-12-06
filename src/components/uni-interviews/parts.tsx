import { SymbolView } from 'expo-symbols';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Group, Hero, HeroStats, Kicker, onHero, Pill, Row, SectionHeader } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { usePalette } from '@/hooks/use-palette';
import { bandsByQuestion, moduleProgress } from '@/lib/course';
import { openOutside } from '@/lib/open';
import { getCourse } from '@/lib/site-api';
import { hideSplash } from '@/lib/splash';
import {
  moduleKicker,
  NON_AFFILIATION,
  trackProgress,
  type Faq,
  type SiteLink,
  type Step,
  type UniModule,
  type UniTrack,
} from '@/lib/uni-interviews';
import { openSitePath } from '@/lib/web-pages';

/**
 * The pieces of the EFDS and Engineering Interview Practice screens. Both are the interview
 * course engine with their own banks, as on the site, so each module opens /course/[module].
 */

/**
 * The student's best band per course question. /api/app/course lists only the careers tracks,
 * but its progress covers every question, these tracks' included. Loads again on focus, so
 * coming back from a module shows the answers just marked.
 */
export function useCourseBands() {
  const { data, error, refreshing, refresh, reload } = useLoad(getCourse);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void reload();
    }, [reload]),
  );

  const bands = useMemo(() => bandsByQuestion(data?.progress ?? []), [data]);
  return { bands, loaded: !!data, error, refreshing, refresh };
}

/** Open a course module on the existing module screen. */
export function useOpenModule() {
  const router = useRouter();
  return useCallback(
    (id: string) => router.push({ pathname: '/course/[module]', params: { module: id } }),
    [router],
  );
}

/** The blue card: what the practice is, and how far through it the student is. */
export function TrackHero({
  kicker,
  body,
  track,
  bands,
  loaded,
}: {
  kicker: string;
  body: string;
  track: UniTrack;
  bands: Map<string, number>;
  loaded: boolean;
}) {
  const progress = trackProgress(track, bands);
  return (
    <Hero>
      <Kicker color={onHero.secondary}>{kicker}</Kicker>
      <Text style={styles.heroBody}>{body}</Text>
      <HeroStats
        stats={[
          { value: loaded ? String(progress.answered) : '-', label: 'Answered' },
          { value: loaded ? String(progress.ready) : '-', label: 'Interview-ready' },
          { value: String(progress.total), label: 'Questions' },
        ]}
      />
    </Hero>
  );
}

/** Imperial's own pages: they leave the app, so no chevron. */
export function SourceLinks({ links }: { links: { label: string; url: string }[] }) {
  return (
    <Group>
      {links.map((link) => (
        <Row
          key={link.url}
          icon={{ ios: 'safari', android: 'open_in_new' }}
          title={link.label}
          subtitle="imperial.ac.uk"
          onPress={() => void openOutside(link.url, 'browser')}
        />
      ))}
    </Group>
  );
}

/** A small "Source" link to the official page a fact was read from. */
export function SourceLink({ url, label = 'Source' }: { url: string; label?: string }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint="Opens Imperial's page in the browser"
      hitSlop={8}
      onPress={() => void openOutside(url, 'browser')}
      style={({ pressed }) => [styles.source, pressed && { opacity: 0.6 }]}>
      <Text style={[styles.sourceLabel, { color: palette.tint }]}>{label}</Text>
      <SymbolView
        name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
        tintColor={palette.tint}
        size={12}
      />
    </Pressable>
  );
}

/** The track's modules, each with the student's progress, opening the module screen. */
export function ModuleList({
  track,
  bands,
  loaded,
  error,
}: {
  track: UniTrack;
  bands: Map<string, number>;
  loaded: boolean;
  error: string | null;
}) {
  const palette = usePalette();
  const open = useOpenModule();
  return (
    <>
      <SectionHeader title="Topics" icon={{ ios: 'books.vertical.fill', android: 'school' }} count={track.modules.length} />
      {error && !loaded ? (
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          Your progress couldn’t load. Pull down to try again; the questions still open.
        </Text>
      ) : null}
      {track.modules.map((module, index) => (
        <ModuleCard key={module.id} index={index} module={module} bands={bands} loaded={loaded} onOpen={open} />
      ))}
    </>
  );
}

function ModuleCard({
  index,
  module,
  bands,
  loaded,
  onOpen,
}: {
  index: number;
  module: UniModule;
  bands: Map<string, number>;
  loaded: boolean;
  onOpen: (id: string) => void;
}) {
  const palette = usePalette();
  const progress = moduleProgress(module.questionIds, bands);
  const done = progress.total > 0 && progress.ready === progress.total;
  const line =
    loaded && progress.answered > 0
      ? `${progress.answered} of ${progress.total} answered · ${progress.ready} interview-ready`
      : null;
  return (
    <Card
      accessibilityLabel={[module.title, moduleKicker(index, module), line].filter(Boolean).join(', ')}
      onPress={() => onOpen(module.id)}
      style={styles.card}>
      <View style={styles.cardHead}>
        <Kicker>{moduleKicker(index, module)}</Kicker>
        {done ? <Pill label="Done" tone="green" /> : null}
      </View>
      <Text style={[styles.moduleTitle, { color: palette.text }]}>{module.title}</Text>
      {module.objectives[0] ? (
        <Text style={[styles.body, { color: palette.textSecondary }]}>{module.objectives[0]}</Text>
      ) : null}
      {line ? <Text style={[styles.meta, { color: done ? palette.success : palette.tint }]}>{line}</Text> : null}
    </Card>
  );
}

/** A titled section of the page. */
export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      {note ? <Text style={[styles.note, { color: palette.textSecondary }]}>{note}</Text> : null}
      {children}
    </View>
  );
}

/** Paragraphs of body text in one card. */
export function Prose({ heading, intro, paragraphs }: { heading?: string; intro?: string; paragraphs: string[] }) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      {heading ? (
        <Text accessibilityRole="header" style={[styles.cardTitle, { color: palette.text }]}>
          {heading}
        </Text>
      ) : null}
      {intro ? <Text style={[styles.body, { color: palette.textSecondary }]}>{intro}</Text> : null}
      {paragraphs.map((paragraph) => (
        <Text key={paragraph} style={[styles.prose, { color: palette.text }]}>
          {paragraph}
        </Text>
      ))}
    </Card>
  );
}

/** Site paths as tinted pills: native screens and drills open in the app, the rest on the site. */
export function LinkPills({ links }: { links: SiteLink[] }) {
  return (
    <View style={styles.pills}>
      {links.map((link) => (
        <Pill key={`${link.path}-${link.label}`} label={link.label} onPress={() => openSitePath(link.path, link.label)} />
      ))}
    </View>
  );
}

/** The numbered preparation steps, with any page each step points to. */
export function StepList({ steps, note }: { steps: Step[]; note?: string }) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      {steps.map((step, index) => (
        <View key={step.body} style={styles.step}>
          <Text style={[styles.stepNumber, { color: palette.tint }]} accessibilityLabel={`Step ${index + 1}`}>
            {String(index + 1)}
          </Text>
          <View style={styles.stepBody}>
            <Text style={[styles.prose, { color: palette.text }]}>{step.body}</Text>
            {step.links?.length ? <LinkPills links={step.links} /> : null}
          </View>
        </View>
      ))}
      {note ? <Text style={[styles.body, { color: palette.textSecondary }]}>{note}</Text> : null}
    </Card>
  );
}

/** A labelled fact: the label small above, the text, and its source. */
export function FactRow({ label, children, url }: { label: string; children: ReactNode; url?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.fact}>
      <Kicker>{label}</Kicker>
      {typeof children === 'string' ? (
        <Text style={[styles.prose, { color: palette.text }]}>{children}</Text>
      ) : (
        children
      )}
      {url ? <SourceLink url={url} /> : null}
    </View>
  );
}

/** Every question with its answer showing, as the site's FaqList: nothing folded away. */
export function FaqList({ items }: { items: Faq[] }) {
  const palette = usePalette();
  return (
    <Card style={styles.card}>
      {items.map((item, index) => (
        <View key={item.q} style={[styles.faq, index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three }]}>
          <Text accessibilityRole="header" style={[styles.faqQuestion, { color: palette.text }]}>
            {item.q}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{item.a}</Text>
        </View>
      ))}
    </Card>
  );
}

/** How answers are marked and what happens to them, in small print under the FAQ. */
export function SmallPrint({ items }: { items: Faq[] }) {
  const palette = usePalette();
  return (
    <View style={styles.smallPrint}>
      {items.map((item) => (
        <Text key={item.q} style={[styles.small, { color: palette.textSecondary }]}>
          <Text style={[styles.small, styles.strong, { color: palette.text }]}>{`${item.q} `}</Text>
          {item.a}
        </Text>
      ))}
    </View>
  );
}

/** The closing line and the guides it points to. */
export function Before({ body, links }: { body: string; links: SiteLink[] }) {
  const palette = usePalette();
  return (
    <View style={styles.before}>
      <Text style={[styles.prose, { color: palette.textSecondary }]}>{body}</Text>
      <LinkPills links={links} />
    </View>
  );
}

/** The non-affiliation line every page that names Imperial carries. */
export function Disclaimer() {
  const palette = usePalette();
  return <Text style={[styles.disclaimer, { color: palette.faint }]}>{NON_AFFILIATION}</Text>;
}

/** A module to start with, as a tappable line that opens it. */
export function ModuleLink({ module, onOpen }: { module: UniModule; onOpen: (id: string) => void }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${module.title}`}
      onPress={() => onOpen(module.id)}
      style={({ pressed }) => [styles.moduleLink, pressed && { opacity: 0.6, transform: [{ scale: 0.97 }] }]}>
      <Text style={[styles.moduleLinkLabel, { color: palette.tint }]}>{module.title}</Text>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        tintColor={palette.tint}
        size={12}
        weight="semibold"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heroBody: {
    color: onHero.secondary,
    fontSize: 15,
    lineHeight: 21,
  },
  section: {
    gap: Spacing.three,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: -Spacing.two,
  },
  card: {
    gap: Spacing.two,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  moduleTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  meta: {
    fontSize: 13,
    fontWeight: '600',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  prose: {
    fontSize: 15,
    lineHeight: 22,
  },
  strong: {
    fontWeight: '600',
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.one,
  },
  stepNumber: {
    width: 16,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  stepBody: {
    flex: 1,
    gap: Spacing.two,
  },
  fact: {
    gap: Spacing.one,
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
  },
  sourceLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  faq: {
    gap: Spacing.one,
  },
  faqQuestion: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
  },
  smallPrint: {
    gap: Spacing.two,
  },
  small: {
    fontSize: 13,
    lineHeight: 19,
  },
  before: {
    gap: Spacing.three,
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 17,
  },
  moduleLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  moduleLinkLabel: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
});
