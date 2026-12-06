import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { cardsReadout, PYMETRICS } from '@/lib/drills/pymetrics';
import { CARDS_DRAWS, CARDS_START_BALANCE, isGoodDeck, scoreCards } from '@/lib/drills/site/pymetrics-games';

import { ChoiceButton, gameStyles, Meta, Prompt, type PymetricsGameProps } from './pymetrics-shared';

type LastCard = { label: number; win: number; loss: number };

/** Cards: the Iowa gambling task, four decks and eighty draws. */
export function PymetricsCards({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const decks = session.cards;
  const [drawn, setDrawn] = useState<number[]>(() => decks.map(() => 0));
  const [balance, setBalance] = useState(CARDS_START_BALANCE);
  const [last, setLast] = useState<LastCard | null>(null);
  const goodDraws = useRef<boolean[]>([]);
  const draws = drawn.reduce((total, count) => total + count, 0);
  const finished = draws >= CARDS_DRAWS;

  const draw = (deckIndex: number) => {
    if (finished) return;
    const deck = decks[deckIndex];
    const card = deck.cards[drawn[deckIndex]];
    if (!card) return;
    goodDraws.current.push(isGoodDeck(deck.kind));
    setDrawn(drawn.map((count, index) => (index === deckIndex ? count + 1 : count)));
    setBalance(balance + card.win - card.loss);
    setLast({ label: deck.label, win: card.win, loss: card.loss });
  };

  // The last card stays on screen a moment before the readout.
  const finish = useEffectEvent(() => onDone(scoreCards(balance), cardsReadout(balance, goodDraws.current)));
  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(finish, PYMETRICS.revealMs);
    return () => clearTimeout(timer);
  }, [finished]);

  const net = last ? last.win - last.loss : 0;
  return (
    <View style={gameStyles.game}>
      <Prompt>Draw from any deck. Some decks are better than others. End with as much as you can.</Prompt>
      <View style={styles.balance} accessibilityLiveRegion="polite">
        <Text style={[gameStyles.big, { color: palette.text }]} accessibilityLabel={`Balance ${balance}`}>
          {balance}
        </Text>
        <Meta style={styles.centered}>
          Draw {Math.min(draws + 1, CARDS_DRAWS)}/{CARDS_DRAWS}
        </Meta>
      </View>
      <View style={styles.grid}>
        {[0, 2].map((start) => (
          <View key={start} style={gameStyles.row}>
            {decks.slice(start, start + 2).map((deck, offset) => {
              const index = start + offset;
              return (
                <ChoiceButton
                  key={deck.label}
                  onPress={() => draw(index)}
                  disabled={finished}
                  label={`Deck ${deck.label}, drawn ${drawn[index]} times`}
                  style={[gameStyles.flex, styles.deck]}>
                  <Text style={[gameStyles.choiceTitle, { color: palette.text }]}>Deck {deck.label}</Text>
                  <Text style={[gameStyles.choiceDetail, { color: palette.textSecondary }]}>
                    {drawn[index]} drawn
                  </Text>
                </ChoiceButton>
              );
            })}
          </View>
        ))}
      </View>
      <Text style={[styles.last, { color: palette.textSecondary }]} accessibilityLiveRegion="polite">
        {last ? (
          <>
            Deck {last.label}: <Text style={{ color: palette.success }}>+{last.win}</Text>
            {last.loss > 0 ? (
              <>
                {' '}
                and <Text style={{ color: palette.danger }}>-{last.loss}</Text>
              </>
            ) : null}
            , net{' '}
            <Text style={[styles.net, { color: net < 0 ? palette.danger : palette.text }]}>
              {net > 0 ? '+' : ''}
              {net}
            </Text>
            .
          </>
        ) : (
          'Tap a deck to draw.'
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  balance: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
  },
  centered: {
    alignItems: 'center',
  },
  grid: {
    gap: Spacing.three,
  },
  deck: {
    height: 112,
  },
  last: {
    minHeight: 22,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  net: {
    fontWeight: '600',
  },
});
