import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Card, Kicker } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { Block, Inline } from '@/lib/article';
import { openOutside } from '@/lib/open';
import { openSitePath } from '@/lib/web-pages';

/** Long-form text (guides, the free playbook, privacy, terms) in the app's own type. */
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <View style={styles.body}>
      {blocks.map((block, index) => (
        <ArticleBlock key={index} block={block} />
      ))}
    </View>
  );
}

function ArticleBlock({ block }: { block: Block }) {
  const palette = usePalette();
  switch (block.type) {
    case 'h2':
      return (
        <Text accessibilityRole="header" style={[styles.h2, { color: palette.text }]}>
          {block.text}
        </Text>
      );
    case 'h3':
      return (
        <Text accessibilityRole="header" style={[styles.h3, { color: palette.text }]}>
          {block.text}
        </Text>
      );
    case 'p':
      return <Rich text={block.text} style={[styles.p, { color: palette.textSecondary }]} />;
    case 'list':
      return (
        <View style={styles.list}>
          {block.items.map((item, index) => (
            <View key={index} style={styles.item}>
              <Text style={[styles.marker, { color: palette.faint }]}>{block.ordered ? `${index + 1}.` : '•'}</Text>
              <Rich text={item} style={[styles.p, styles.itemText, { color: palette.textSecondary }]} />
            </View>
          ))}
        </View>
      );
    case 'callout':
      return (
        <View style={[styles.callout, { backgroundColor: palette.tintSoft }]}>
          {block.title ? <Kicker color={palette.tint}>{block.title}</Kicker> : null}
          <Rich text={block.text} style={[styles.p, { color: palette.text }]} />
        </View>
      );
    case 'qa':
      return (
        <Card style={styles.qa}>
          <Text style={[styles.q, { color: palette.text }]}>{block.q}</Text>
          <Rich text={block.a} style={[styles.p, { color: palette.textSecondary }]} />
        </Card>
      );
    case 'table':
      return (
        <Card style={styles.table}>
          {block.rows.map((row, r) => (
            <View key={r} style={[styles.tableRow, r > 0 && { borderTopColor: palette.hair, borderTopWidth: StyleSheet.hairlineWidth }]}>
              {row.map((cell, c) => (
                <View key={c} style={styles.tableCell}>
                  <Text style={[styles.tableHead, { color: palette.faint }]}>{block.head[c] ?? ''}</Text>
                  <Text style={[styles.tableText, { color: c === 0 ? palette.text : palette.textSecondary }]}>{cell}</Text>
                </View>
              ))}
            </View>
          ))}
        </Card>
      );
  }
}

/** The browser sheet only opens web links; a mailto: link goes to the mail app. */
const outsideAction = (url: string) => (/^https?:/i.test(url) ? 'browser' : 'system');

/** A paragraph with bold runs and links. */
function Rich({ text, style }: { text: Inline; style: React.ComponentProps<typeof Text>['style'] }) {
  const palette = usePalette();
  if (typeof text === 'string') return <Text style={style}>{text}</Text>;
  return (
    <Text style={style}>
      {text.map((span, index) => {
        if (typeof span === 'string') return span;
        const link = span.path ?? span.url;
        if (!link) {
          return (
            <Text key={index} style={styles.bold}>
              {span.text}
            </Text>
          );
        }
        return (
          <Text
            key={index}
            accessibilityRole="link"
            style={[styles.link, { color: palette.tint }, span.bold && styles.bold]}
            onPress={() => (span.path ? openSitePath(span.path, span.text) : void openOutside(span.url!, outsideAction(span.url!)))}>
            {span.text}
          </Text>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: Spacing.three,
  },
  h2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: Spacing.three,
  },
  h3: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: Spacing.two,
  },
  p: {
    fontSize: 16,
    lineHeight: 24,
  },
  bold: {
    fontWeight: '700',
  },
  link: {
    fontWeight: '600',
  },
  list: {
    gap: Spacing.two,
  },
  item: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  marker: {
    fontSize: 16,
    lineHeight: 24,
    minWidth: 18,
  },
  itemText: {
    flex: 1,
  },
  callout: {
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  qa: {
    gap: Spacing.one,
  },
  q: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  table: {
    paddingVertical: Spacing.one,
  },
  tableRow: {
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  },
  tableCell: {
    gap: 2,
  },
  tableHead: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  tableText: {
    fontSize: 15,
    lineHeight: 21,
  },
});
