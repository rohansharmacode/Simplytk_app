import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  emptyMagnitudesTally,
  magnitudesPoints,
  magnitudesReadout,
  PYMETRICS,
  type MagnitudesTally,
} from '@/lib/drills/pymetrics';
import {
  DOTS_GRID,
  DOTS_MS,
  FRACTIONS_MS,
  MAGNITUDES_TRIALS,
  type DotCell,
  type Side,
} from '@/lib/drills/site/pymetrics-games';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

import { ChoiceButton, GAME_COLOURS, gameStyles, Meta, Prompt, type PymetricsGameProps } from './pymetrics-shared';

type Flash = 'none' | 'hit' | 'miss' | 'late';

/** The site draws each dot with a radius of 0.28 grid cells. */
const DOT_RADIUS = 0.28;

/** Magnitudes: the larger share of yellow dots, or the bigger fraction, in alternating blocks. */
export function PymetricsMagnitudes({ session, onDone }: PymetricsGameProps) {
  const palette = usePalette();
  const trials = session.magnitudes;
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Flash>('none');
  const tally = useRef<MagnitudesTally>(emptyMagnitudesTally());
  const trial = trials[index];

  const answer = (side: Side) => {
    if (!trial || flash !== 'none') return;
    const right = side === trial.answer;
    tally.current[trial.kind][1] += 1;
    if (right) tally.current[trial.kind][0] += 1;
    if (right) hapticCorrect();
    else hapticWrong();
    setFlash(right ? 'hit' : 'miss');
  };

  const timeUp = useEffectEvent(() => {
    if (!trial || flash !== 'none') return;
    tally.current[trial.kind][1] += 1;
    tally.current.late += 1;
    hapticWrong();
    setFlash('late');
  });

  const next = useEffectEvent(() => {
    if (index + 1 >= trials.length) {
      onDone(magnitudesPoints(tally.current), magnitudesReadout(tally.current));
      return;
    }
    setFlash('none');
    setIndex(index + 1);
  });

  // Each trial has its own clock; after an answer, or none in time, the next comes quickly.
  useEffect(() => {
    if (index >= trials.length) return;
    if (flash !== 'none') {
      const timer = setTimeout(next, PYMETRICS.nextMs);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(timeUp, trials[index].kind === 'dots' ? DOTS_MS : FRACTIONS_MS);
    return () => clearTimeout(timer);
  }, [index, flash, trials]);

  const tone = {
    none: 'transparent',
    hit: palette.tintSoft,
    miss: palette.dangerSoft,
    late: palette.warningSoft,
  }[flash];
  const status = { none: '', hit: 'right', miss: 'wrong', late: 'too slow' }[flash];

  return (
    <View style={gameStyles.game}>
      <Prompt>
        {trial?.kind === 'fractions' ? 'Pick the bigger fraction.' : 'Pick the larger share of yellow. Share, not count.'}
      </Prompt>
      <View style={[styles.panels, { backgroundColor: tone }]}>
        {(['left', 'right'] as const).map((side) => (
          <ChoiceButton
            key={side}
            onPress={() => answer(side)}
            label={
              trial
                ? trial.kind === 'dots'
                  ? `${side} panel, ${trial[side].yellow + trial[side].blue} dots`
                  : `${side}: ${trial[side].n} over ${trial[side].d}`
                : side
            }
            style={[gameStyles.flex, styles.panel]}>
            {trial ? (
              trial.kind === 'dots' ? (
                <DotsPanel cells={trial[side].cells} />
              ) : (
                <FractionPanel n={trial[side].n} d={trial[side].d} />
              )
            ) : null}
          </ChoiceButton>
        ))}
      </View>
      <Meta>
        {Math.min(index + 1, MAGNITUDES_TRIALS)}/{MAGNITUDES_TRIALS} ·{' '}
        {trial?.kind === 'dots' ? `${DOTS_MS / 1000}s` : `${FRACTIONS_MS / 1000}s`} each
        {status ? ` · ${status}` : ''}
      </Meta>
    </View>
  );
}

function DotsPanel({ cells }: { cells: DotCell[] }) {
  const size = `${((DOT_RADIUS * 2) / DOTS_GRID) * 100}%` as const;
  return (
    <View style={styles.dots}>
      {cells.map((cell, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              left: `${((cell.x - DOT_RADIUS) / DOTS_GRID) * 100}%`,
              top: `${((cell.y - DOT_RADIUS) / DOTS_GRID) * 100}%`,
              width: size,
              height: size,
              backgroundColor: cell.yellow ? GAME_COLOURS.yellow : GAME_COLOURS.blue,
            },
          ]}
        />
      ))}
    </View>
  );
}

function FractionPanel({ n, d }: { n: number; d: number }) {
  const palette = usePalette();
  return (
    <View style={styles.fraction}>
      <Text style={[styles.fractionNumber, { color: palette.text }]}>{n}</Text>
      <View style={[styles.fractionLine, { backgroundColor: palette.text }]} />
      <Text style={[styles.fractionNumber, { color: palette.text }]}>{d}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panels: {
    flexDirection: 'row',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  panel: {
    height: 168,
    padding: Spacing.two,
  },
  dots: {
    width: '100%',
    maxWidth: 144,
    aspectRatio: 1,
  },
  dot: {
    position: 'absolute',
    borderRadius: Radius.pill,
  },
  fraction: {
    alignItems: 'center',
  },
  fractionNumber: {
    fontSize: 32,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  fractionLine: {
    width: 40,
    height: 2,
    marginVertical: 2,
  },
});
