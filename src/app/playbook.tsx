import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useCallback, useContext, useRef, type ComponentRef } from 'react';
import { Platform, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { ArticleBody } from '@/components/article';
import { Group, Kicker, Row, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { Block } from '@/lib/article';
import { FREE_EDITION, PLAYBOOK_PATH, PLAYBOOK_TITLE, type PlaybookChapter } from '@/lib/playbook/free-edition';
import { openWebPage } from '@/lib/web-pages';

/**
 * The free edition of the Spring Week Playbook as one scrolling page: a contents list that
 * jumps to each chapter, then every free chapter. The iOS app says nothing about the full
 * edition (App Store rules); Android has one plain row to the site page.
 */
export default function PlaybookScreen() {
  const palette = usePalette();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const offsets = useRef<Record<string, number>>({});

  const jumpTo = useCallback(
    (id: string) => {
      const y = offsets.current[id];
      if (y === undefined) return;
      // iOS draws the content under the translucent bar, so the bar's height is taken off.
      const under = Platform.OS === 'ios' ? headerHeight : 0;
      scroll.current?.scrollTo({ y: Math.max(0, y - under - Spacing.two), animated: true });
    },
    [headerHeight],
  );

  return (
    <ScrollView
      ref={scroll}
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <Title eyebrow="Free edition" title={PLAYBOOK_TITLE} />

      <View style={styles.contents}>
        <Kicker>Contents</Kicker>
        <Group>
          {FREE_EDITION.map((chapter) => (
            <Row key={chapter.id} title={chapter.title} subtitle={chapter.kicker} onPress={() => jumpTo(chapter.id)} />
          ))}
        </Group>
      </View>

      {FREE_EDITION.map((chapter) => (
        <Chapter
          key={chapter.id}
          chapter={chapter}
          onLayout={(event) => {
            offsets.current[chapter.id] = event.nativeEvent.layout.y;
          }}
        />
      ))}

      {Platform.OS === 'android' ? (
        <Group>
          {[
            <Row
              key="full"
              title="The full playbook is on simplytk.com"
              chevron
              onPress={() => openWebPage(PLAYBOOK_PATH, PLAYBOOK_TITLE)}
            />,
          ]}
        </Group>
      ) : null}
    </ScrollView>
  );
}

function Chapter({ chapter, onLayout }: { chapter: PlaybookChapter; onLayout: (event: LayoutChangeEvent) => void }) {
  const blocks: Block[] = [{ type: 'h2', text: chapter.title, id: chapter.id }, ...chapter.blocks];
  return (
    <View onLayout={onLayout} style={styles.chapter}>
      {chapter.kicker ? <Kicker>{chapter.kicker}</Kicker> : null}
      <ArticleBody blocks={blocks} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },
  contents: {
    gap: Spacing.two,
  },
  chapter: {
    gap: Spacing.one,
  },
});
