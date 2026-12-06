import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArticleBody } from '@/components/article';
import { Text } from '@/components/text';
import { Card, Kicker, Screen, Title } from '@/components/ui';
import { Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { headings, type Block } from '@/lib/article';
import { hideSplash } from '@/lib/splash';

/** The body of a legal page (privacy, terms): title, last updated date, contents and the text. */
export function LegalScreen({ doc }: { doc: { title: string; updated: string; blocks: Block[] } }) {
  const palette = usePalette();
  useFocusEffect(useCallback(() => hideSplash(), []));
  const contents = headings(doc.blocks);

  return (
    <Screen>
      <Title eyebrow="Legal" title={doc.title} subtitle={`Last updated ${doc.updated}`} />

      {contents.length ? (
        <Card style={styles.contents}>
          <Kicker>Contents</Kicker>
          {contents.map((heading, index) => (
            <View key={heading} style={styles.contentsRow}>
              <Text style={[styles.contentsNumber, Tabular, { color: palette.tint }]}>{index + 1}</Text>
              <Text style={[styles.contentsText, { color: palette.text }]}>{heading}</Text>
            </View>
          ))}
        </Card>
      ) : null}

      <ArticleBody blocks={doc.blocks} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  contents: {
    gap: Spacing.two,
  },
  contentsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  contentsNumber: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
    minWidth: 22,
  },
  contentsText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
});
