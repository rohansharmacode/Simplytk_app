import { Fragment } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { linkTarget, visibleSections, type Block, type Doc, type Inline } from '@/lib/pages/doc';
import { openOutside } from '@/lib/open';
import { openSitePath } from '@/lib/web-pages';

/**
 * Website text pages drawn natively: paragraphs with bold words and links, lists, and
 * sections in cards. Links to simplytk.com open the app's own screen where it has one.
 */

/** Follow a link in a page: a site path in the app, mail in the mail app, the web in a sheet. */
export function openDocLink(to: string, title: string) {
  const target = linkTarget(to);
  if (target.kind === 'site') openSitePath(target.path, title);
  else if (target.kind === 'mail') void openOutside(target.url, 'system');
  else void openOutside(target.url, 'browser');
}

export function RichText({ parts, muted, small }: { parts: Inline[]; muted?: boolean; small?: boolean }) {
  const palette = usePalette();
  return (
    <Text
      style={[small ? styles.small : styles.paragraph, { color: muted ? palette.textSecondary : palette.text }]}>
      {parts.map((part, index) =>
        typeof part === 'string' ? (
          <Fragment key={index}>{part}</Fragment>
        ) : 'bold' in part ? (
          <Text key={index} style={[styles.bold, { color: palette.text }]}>
            {part.bold}
          </Text>
        ) : (
          <Text
            key={index}
            accessibilityRole="link"
            onPress={() => openDocLink(part.to, part.text)}
            style={[styles.link, { color: palette.tint }]}>
            {part.text}
          </Text>
        ),
      )}
    </Text>
  );
}

export function Blocks({ blocks, muted }: { blocks: Block[]; muted?: boolean }) {
  const palette = usePalette();
  return (
    <View style={styles.blocks}>
      {blocks.map((block, index) =>
        block.kind === 'p' ? (
          <RichText key={index} parts={block.parts} muted={muted} />
        ) : (
          <View key={index} style={styles.list}>
            {block.items.map((item, i) => (
              <View key={i} style={styles.listItem}>
                <Text style={[styles.bullet, { color: palette.tint }]}>•</Text>
                <View style={styles.listText}>
                  <RichText parts={item} muted={muted} />
                </View>
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

/** A section heading, numbered like the legal pages when `number` is given. */
export function DocHeading({ title, number }: { title: string; number?: number }) {
  const palette = usePalette();
  return (
    <View style={styles.heading}>
      {number != null ? <Text style={[styles.number, Tabular, { color: palette.tint }]}>{number}</Text> : null}
      <Text accessibilityRole="header" style={[styles.headingText, { color: palette.text }]}>
        {title}
      </Text>
    </View>
  );
}

/** Everything under a page's title: intro, the sections in cards, and the small print. */
export function DocBody({ doc, iosNote }: { doc: Doc; iosNote?: string }) {
  const palette = usePalette();
  const ios = Platform.OS === 'ios';
  const sections = visibleSections(doc, ios);
  const hidden = sections.length < doc.sections.length;
  return (
    <>
      {doc.updated ? <Text style={[styles.small, { color: palette.textSecondary }]}>{doc.updated}</Text> : null}
      {doc.intro.length ? <Blocks blocks={doc.intro} muted /> : null}
      {sections.map((section) => (
        <Card key={section.title}>
          <DocHeading title={section.title} number={doc.numbered ? doc.sections.indexOf(section) + 1 : undefined} />
          <Blocks blocks={section.blocks} />
        </Card>
      ))}
      {hidden && iosNote ? <Text style={[styles.small, { color: palette.textSecondary }]}>{iosNote}</Text> : null}
      {doc.outro ? <Blocks blocks={doc.outro} muted /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  blocks: {
    gap: Spacing.three,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 24,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '600',
  },
  link: {
    fontWeight: '600',
  },
  list: {
    gap: Spacing.two,
  },
  listItem: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  bullet: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  listText: {
    flex: 1,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.three,
  },
  number: {
    fontSize: 19,
    fontWeight: '700',
    minWidth: 22,
  },
  headingText: {
    flex: 1,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
});
