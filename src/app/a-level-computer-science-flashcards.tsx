import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Button, Card, Kicker, Screen, SectionHeader, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { A_LEVEL_CS_SAMPLES, A_LEVEL_CS_TOPICS, A_LEVEL_CS_TOTAL } from '@/lib/flashcards/a-level-cs';
import { A_LEVEL_CS_MEDIA, cardMeta, topicsBySection, type FlashcardBlock } from '@/lib/flashcards/past-papers';
import { hideSplash } from '@/lib/splash';
import { openWebPage } from '@/lib/web-pages';

const PATH = '/a-level-computer-science-flashcards';
/** The scans are black print on white paper, so a card face stays white in dark mode too. */
const PAPER = '#FFFFFF';
const PAPER_INK = '#16181D';
const PAPER_LABEL = '#545A66';

/**
 * OCR A Level Computer Science past paper flashcards, as simplytk.com shows them before the
 * deck is unlocked: the three sample cards, turned like the site's, and every topic the deck
 * covers. The full deck is paid content kept on the site's server, so a student who has it
 * studies it on simplytk.com. Nothing is sold here.
 */
export default function ALevelCsFlashcardsScreen() {
  const palette = usePalette();
  useFocusEffect(hideSplash);
  const topicNames = new Map(A_LEVEL_CS_TOPICS.map((topic) => [topic.id, topic]));

  return (
    <Screen>
      <Title
        eyebrow="Past paper flashcards"
        title="OCR A Level Computer Science"
        subtitle={`${A_LEVEL_CS_TOTAL} H446 exam questions, each with its mark scheme.`}
      />
      <SampleStudy topicName={(id) => topicNames.get(id)?.name ?? null} />

      <Card>
        <Kicker>The whole deck</Kicker>
        <Text style={[styles.body, { color: palette.textSecondary }]}>
          {`All ${A_LEVEL_CS_TOTAL} cards, by topic, are studied on simplytk.com. If the deck is on your account, open it there.`}
        </Text>
        <Button variant="secondary" label="Open on simplytk.com" onPress={() => openWebPage(PATH, 'A Level Computer Science')} />
      </Card>

      <View style={styles.section}>
        <SectionHeader title="What the deck covers" count={A_LEVEL_CS_TOPICS.length} />
        {topicsBySection(A_LEVEL_CS_TOPICS).map((group) => (
          <Card key={group.section} style={styles.group}>
            <View>
              <Text style={[styles.groupTitle, { color: palette.text }]}>{group.section}</Text>
              <Text style={[styles.small, { color: palette.textSecondary }]}>{group.paper}</Text>
            </View>
            {group.topics.map((topic) => (
              <View key={topic.id} style={styles.topic} accessible accessibilityLabel={`${topic.id} ${topic.name}, ${topic.count} cards`}>
                <Text style={[styles.topicId, Tabular, { color: palette.textSecondary }]}>{topic.id}</Text>
                <Text style={[styles.topicName, { color: palette.text }]}>{topic.name}</Text>
                <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{topic.count}</Text>
              </View>
            ))}
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function SampleStudy({ topicName }: { topicName: (id: string) => string | null }) {
  const palette = usePalette();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = A_LEVEL_CS_SAMPLES[index];

  if (!card) {
    return (
      <Card>
        <Text style={[styles.groupTitle, { color: palette.text }]}>That is the three sample cards</Text>
        <Button
          label="Go again"
          onPress={() => {
            setIndex(0);
            setRevealed(false);
          }}
        />
      </Card>
    );
  }

  const meta = cardMeta(card);
  const go = (step: number) => {
    setIndex((value) => Math.max(0, value + step));
    setRevealed(false);
  };

  return (
    <View style={styles.section}>
      <View style={styles.cardHead}>
        <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={1}>
          {`${card.topic} ${topicName(card.topic) ?? ''}`}
        </Text>
        <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{`Sample ${index + 1} of ${A_LEVEL_CS_SAMPLES.length}`}</Text>
      </View>
      {meta ? <Text style={[styles.small, { color: palette.faint }]}>{meta}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={revealed ? 'Mark scheme shown. Tap to see the question.' : 'Question shown. Tap to see the mark scheme.'}
        onPress={() => setRevealed((value) => !value)}
        style={({ pressed }) => [
          styles.face,
          { backgroundColor: PAPER, borderColor: palette.hair },
          pressed && { transform: [{ scale: 0.985 }] },
        ]}>
        <Text style={[styles.faceLabel, { color: PAPER_LABEL }]}>{revealed ? 'MARK SCHEME' : 'QUESTION'}</Text>
        {(revealed ? card.back : card.front).map((block, blockIndex) => (
          <Block key={`${revealed ? 'b' : 'f'}${blockIndex}`} block={block} />
        ))}
      </Pressable>
      <View style={styles.buttons}>
        <View style={styles.flex}>
          <Button variant="secondary" label="Previous" disabled={index === 0} onPress={() => go(-1)} />
        </View>
        <View style={styles.flex}>
          {revealed ? <Button label="Next" onPress={() => go(1)} /> : <Button label="Show answer" onPress={() => setRevealed(true)} />}
        </View>
      </View>
    </View>
  );
}

/** One piece of a face: a scan from the paper (on white, as printed), text or a table. */
function Block({ block }: { block: FlashcardBlock }) {
  if (block.t === 'img') {
    return (
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri: `${A_LEVEL_CS_MEDIA}${block.src}` }}
        style={{ width: '100%', aspectRatio: block.w / block.h, maxWidth: block.w }}
        resizeMode="contain"
      />
    );
  }
  if (block.t === 'text') return <Text style={styles.scanText}>{block.text}</Text>;
  return (
    <View>
      {block.rows.map((row, rowIndex) => (
        <Text key={rowIndex} style={styles.scanText}>
          {row.join('   ')}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: Spacing.three },
  body: { fontSize: 14, lineHeight: 21 },
  small: { fontSize: 13 },
  group: { gap: Spacing.two },
  groupTitle: { fontSize: 16, fontWeight: '600' },
  topic: { flexDirection: 'row', gap: Spacing.three, alignItems: 'baseline' },
  topicId: { width: 40, fontSize: 13 },
  topicName: { flex: 1, fontSize: 14 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three },
  face: { borderRadius: Radius.card, borderWidth: 1, padding: Spacing.four, gap: Spacing.three, minHeight: 200 },
  faceLabel: { fontSize: 12, fontWeight: '600', letterSpacing: 0.7 },
  scanText: { fontSize: 15, lineHeight: 21, color: PAPER_INK },
  buttons: { flexDirection: 'row', gap: Spacing.two },
});
