import { router, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, IconTile, Kicker, type Icon } from '@/components/ui';
import { Spacing, Tabular, type Tone } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { openOutside } from '@/lib/open';
import { formatEventDate, isPastEvent, type TimelineEvent } from '@/lib/universities/imperial';
import { leavesApp, type GuideTarget } from '@/lib/universities/links';
import { openSitePath, openWebPage } from '@/lib/web-pages';

/**
 * The reading pieces the university guides share, the app's version of the website's
 * article kit: body copy, icon lists, numbered steps, notes, common questions, link rows
 * and the dated timeline. The words are in src/lib/universities; these only set how they sit.
 */

/** Open a guide link: a native screen, the app's own route for a site path, a web page or an official page. */
export function openTarget(target: GuideTarget) {
  switch (target.kind) {
    case 'app':
      router.push(target.href as Href);
      return;
    case 'site':
      openSitePath(target.path, target.title);
      return;
    case 'web':
      openWebPage(target.path, target.title);
      return;
    case 'external':
      void openOutside(target.url, 'browser');
  }
}

export const ICONS = {
  check: { ios: 'checkmark', android: 'check' },
  cross: { ios: 'xmark', android: 'close' },
  external: { ios: 'arrow.up.right', android: 'open_in_new' },
  info: { ios: 'info.circle', android: 'info' },
  idea: { ios: 'lightbulb', android: 'lightbulb' },
  calendar: { ios: 'calendar', android: 'event' },
} satisfies Record<string, Icon>;

/** Body copy, in the secondary colour, at a reading size. */
export function Body({ children, strong }: { children: ReactNode; strong?: boolean }) {
  const palette = usePalette();
  return <Text style={[styles.body, { color: strong ? palette.text : palette.textSecondary }]}>{children}</Text>;
}

/** A block of paragraphs with the reading gap between them. */
export function Paragraphs({ items }: { items: readonly string[] }) {
  return (
    <View style={styles.stack}>
      {items.map((item) => (
        <Body key={item}>{item}</Body>
      ))}
    </View>
  );
}

/** A list with an icon in place of each bullet: blue ticks, or red crosses for what to avoid. */
export function IconList({ items, icon, tone = 'blue' }: { items: readonly string[]; icon: Icon; tone?: Tone }) {
  const palette = usePalette();
  const color = tone === 'red' ? palette.danger : tone === 'green' ? palette.success : palette.tint;
  return (
    <View style={styles.stack}>
      {items.map((item) => (
        <View key={item} style={styles.iconItem}>
          <SymbolView name={{ ...icon, web: icon.android }} tintColor={color} size={15} weight="semibold" style={styles.iconGlyph} />
          <Text style={[styles.body, styles.flex, { color: palette.textSecondary }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Plain bullets, for lists that are neither do nor do not. */
export function Bullets({ items }: { items: readonly string[] }) {
  const palette = usePalette();
  return (
    <View style={styles.tightStack}>
      {items.map((item) => (
        <View key={item} style={styles.iconItem}>
          <View style={[styles.dot, { backgroundColor: palette.faint }]} />
          <Text style={[styles.small, styles.flex, { color: palette.text }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Numbered steps: a large blue numeral, a short title, the explanation under it. */
export function NumberedSteps({ steps }: { steps: readonly { title: string; body: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.steps}>
      {steps.map((step, index) => (
        <View key={step.title} style={styles.step}>
          <Text style={[styles.numeral, Tabular, { color: palette.tint }]} accessibilityElementsHidden importantForAccessibility="no">
            {index + 1}
          </Text>
          <View style={styles.flex}>
            <Text accessibilityLabel={`Step ${index + 1}: ${step.title}`} style={[styles.stepTitle, { color: palette.text }]}>
              {step.title}
            </Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>{step.body}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** A note set apart by an icon instead of a box, with any links under it. */
export function Note({ icon, children, links }: { icon: Icon; children: ReactNode; links?: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.iconItem}>
      <SymbolView name={{ ...icon, web: icon.android }} tintColor={palette.tint} size={16} style={styles.iconGlyph} />
      <View style={[styles.flex, styles.tightStack]}>
        <Text style={[styles.small, { color: palette.textSecondary }]}>{children}</Text>
        {links}
      </View>
    </View>
  );
}

/** A page's common questions, every answer shown under its question. */
export function FaqList({ items }: { items: readonly { q: string; a: string }[] }) {
  const palette = usePalette();
  return (
    <View style={styles.faq}>
      {items.map((item) => (
        <View key={item.q} style={styles.faqItem}>
          <Text accessibilityRole="header" style={[styles.stepTitle, { color: palette.text }]}>
            {item.q}
          </Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{item.a}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * A link on its own line: blue, with an arrow when it leaves the app. Used for the official
 * pages each fact was read from, and for the site's inline links.
 */
export function TextLink({ label, target }: { label: string; target: GuideTarget }) {
  const palette = usePalette();
  const external = leavesApp(target);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={external ? `${label}, opens in the browser` : label}
      hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
      onPress={() => openTarget(target)}
      style={({ pressed }) => [styles.textLink, pressed && styles.pressed]}>
      <Text style={[styles.linkLabel, { color: palette.tint }]}>{label}</Text>
      <SymbolView
        name={external ? { ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' } : { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        tintColor={palette.tint}
        size={11}
        weight="semibold"
      />
    </Pressable>
  );
}

/** Links in a row that wraps, as under a course card. */
export function LinkLine({ children }: { children: ReactNode }) {
  return <View style={styles.linkLine}>{children}</View>;
}

/**
 * A row in a `Group` whose note runs to as many lines as it needs, unlike `Row`: the tools
 * the guides point to are explained in a sentence, not a word.
 */
export function LinkRow({
  icon,
  title,
  note,
  target,
  tone = 'blue',
}: {
  icon: Icon;
  title: string;
  note?: string;
  target: GuideTarget;
  tone?: Tone;
}) {
  const palette = usePalette();
  const external = leavesApp(target);
  return (
    <Pressable
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={[title, note, external ? 'opens in the browser' : null].filter(Boolean).join(', ')}
      onPress={() => openTarget(target)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: palette.muted }]}>
      <IconTile icon={icon} tone={tone} />
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
        {note ? <Text style={[styles.rowNote, { color: palette.textSecondary }]}>{note}</Text> : null}
      </View>
      <SymbolView
        name={external ? { ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' } : { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        tintColor={palette.faint}
        size={13}
      />
    </Pressable>
  );
}

/**
 * Dated events in order. A passed one is greyed and says so, the next one is tinted, and
 * each names the official page that states the date.
 */
export function Timeline({
  events,
  today,
  nextId,
  showSource = true,
}: {
  events: readonly TimelineEvent[];
  today: string;
  nextId?: string | null;
  showSource?: boolean;
}) {
  const palette = usePalette();
  return (
    <Card style={styles.timeline}>
      {events.map((event, index) => {
        const past = isPastEvent(event, today);
        const next = event.id === nextId;
        const date = formatEventDate(event);
        return (
          <View
            key={event.id}
            style={[
              styles.event,
              index > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth },
              next && { backgroundColor: palette.tintSoft, borderTopColor: 'transparent' },
            ]}>
            <View
              accessible
              accessibilityLabel={`${date}, ${event.title}${past ? ', passed' : next ? ', next' : ''}. ${event.detail}`}
              style={styles.tightStack}>
              <View style={styles.eventHead}>
                <SymbolView
                  name={{ ios: 'calendar', android: 'event', web: 'event' }}
                  tintColor={past ? palette.faint : palette.tint}
                  size={15}
                />
                <Text style={[styles.eventDate, Tabular, { color: past ? palette.textSecondary : palette.text }]}>{date}</Text>
                {past ? <Text style={[styles.eventFlag, { color: palette.faint }]}>Passed</Text> : null}
                {next ? <Text style={[styles.eventFlag, styles.eventNext, { color: palette.tint }]}>Next</Text> : null}
              </View>
              <Text style={[styles.eventTitle, { color: past ? palette.textSecondary : palette.text }]}>{event.title}</Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>{event.detail}</Text>
            </View>
            {showSource ? <TextLink label={event.source} target={{ kind: 'external', url: event.url }} /> : null}
          </View>
        );
      })}
    </Card>
  );
}

/** A labelled block inside a card, such as "Reading" under a subject. */
export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.tightStack}>
      <Kicker>{label}</Kicker>
      {children}
    </View>
  );
}

/** The non-affiliation line, small at the foot of each guide. */
export function Footnote({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return <Text style={[styles.footnote, { color: palette.faint }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  stack: {
    gap: Spacing.three,
  },
  tightStack: {
    gap: Spacing.one + 2,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  iconItem: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  iconGlyph: {
    marginTop: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 8,
  },
  steps: {
    gap: Spacing.five,
  },
  step: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  numeral: {
    width: 32,
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -1,
  },
  stepTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginBottom: 4,
  },
  faq: {
    gap: Spacing.five,
  },
  faqItem: {
    gap: 2,
  },
  textLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    minHeight: 24,
  },
  pressed: {
    opacity: 0.6,
    transform: [{ scale: 0.97 }],
  },
  linkLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  linkLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.five,
    rowGap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    minHeight: 60,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rowNote: {
    fontSize: 13,
    lineHeight: 18,
  },
  timeline: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  event: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three + 2,
    gap: Spacing.two,
  },
  eventHead: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  eventDate: {
    fontSize: 15,
    fontWeight: '600',
  },
  eventFlag: {
    fontSize: 13,
  },
  eventNext: {
    fontWeight: '600',
  },
  eventTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
  },
});
