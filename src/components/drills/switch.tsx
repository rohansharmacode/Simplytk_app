import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Lobby, RunBar, type FrameResult } from '@/components/drills/sequences-frame';
import { Text } from '@/components/text';
import { Radius, Readable, Spacing, Tabular } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { usePalette } from '@/hooks/use-palette';
import { getBestScore, recordScore } from '@/lib/best-scores';
import { operatorToString, symbolName, type Operator } from '@/lib/drills/site/switch-puzzle';
import {
  nextSwitchPuzzle,
  pickSwitch,
  startSwitchRun,
  SWITCH,
  switchNote,
  switchQuestion,
  switchSummary,
  type SwitchRun,
} from '@/lib/drills/switch';
import { hapticCorrect, hapticFinished, hapticWrong } from '@/lib/haptics';

const SLUG = 'switch';
const VARIANT = `${SWITCH.seconds}s`;

export function SwitchDrill() {
  const [phase, setPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  useLeaveGuard(phase === 'playing');
  const [runId, setRunId] = useState(0);
  const [run, setRun] = useState<SwitchRun | null>(null);
  // The latest run, so a tap or the reveal timer never acts on an old one.
  const runRef = useRef<SwitchRun | null>(null);
  const reveal = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [result, setResult] = useState<FrameResult | null>(null);
  const best = getBestScore(SLUG, VARIANT);

  const update = (next: SwitchRun | null) => {
    runRef.current = next;
    setRun(next);
  };

  const clearReveal = () => {
    if (reveal.current !== null) clearTimeout(reveal.current);
    reveal.current = null;
  };

  // A reveal still pending when the screen closes must not fire.
  useEffect(() => clearReveal, []);

  const finish = () => {
    const final = runRef.current;
    if (!final) return;
    clearReveal();
    runRef.current = null;
    const newBest = recordScore(SLUG, VARIANT, final.score);
    const note = switchNote(final.level);
    setResult({
      seconds: SWITCH.seconds,
      score: final.score,
      lines: note ? [switchSummary(final), note] : [switchSummary(final)],
      newBest,
      best: getBestScore(SLUG, VARIANT),
    });
    hapticFinished();
    setPhase('done');
  };

  const remaining = useCountdown({ ms: SWITCH.seconds * 1000, active: phase === 'playing', resetKey: runId, tickMs: 200 }, finish) / 1000;

  const start = () => {
    clearReveal();
    update(startSwitchRun());
    setRunId((n) => n + 1);
    setPhase('playing');
  };

  const pick = (option: Operator) => {
    const current = runRef.current;
    if (!current) return;
    const picked = pickSwitch(current, option);
    if (!picked) return;
    if (picked.correct) hapticCorrect();
    else hapticWrong();
    update(picked.run);
    // Hold the result on screen briefly, then serve the next puzzle from the new level.
    reveal.current = setTimeout(() => {
      reveal.current = null;
      if (runRef.current !== picked.run) return;
      update(nextSwitchPuzzle(picked.run));
    }, SWITCH.revealMs);
  };

  if (phase === 'playing' && run) {
    return <Board run={run} remaining={remaining} onPick={pick} />;
  }

  return (
    <Lobby
      intro="Name the operator that rearranged the row. Each digit is where a symbol came from."
      rules={[
        'Six minutes on the clock.',
        'Right is +1, wrong is -1, no cap. A run never goes below 0.',
        `${SWITCH.maxLevel} levels. Right moves you up, wrong moves you down. From level ${SWITCH.twoStageLevel} a second operator joins the chain.`,
      ]}
      example={<Example />}
      result={phase === 'done' ? result : null}
      best={best}
      onStart={start}
    />
  );
}

function Board({ run, remaining, onPick }: { run: SwitchRun; remaining: number; onPick: (option: Operator) => void }) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const { puzzle, picked } = run;
  const answer = operatorToString(puzzle.answer);
  const twoStage = puzzle.given !== null;

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <RunBar
        remaining={remaining}
        seconds={SWITCH.seconds}
        stats={[
          { label: 'Level', value: `${run.level}/${SWITCH.maxLevel}` },
          { label: 'Score', value: String(run.score) },
        ]}
      />
      <ScrollView
        contentContainerStyle={[styles.board, { paddingBottom: Math.max(insets.bottom, Spacing.four) }, Readable]}
        contentInsetAdjustmentBehavior="never">
        <View style={styles.chain}>
          <SymbolRow symbols={puzzle.input} label="Input row" />
          {twoStage ? (
            <>
              <StageArrow operator={puzzle.missing === 'second' ? puzzle.given : null} />
              <SymbolRow symbols={null} label="Hidden middle row" />
              <StageArrow operator={puzzle.missing === 'second' ? null : puzzle.given} />
            </>
          ) : (
            <StageArrow operator={null} />
          )}
          <SymbolRow symbols={puzzle.output} label="Output row" />
        </View>

        <Text style={[styles.question, { color: palette.text }]} accessibilityRole="header">
          {switchQuestion(puzzle)}
        </Text>

        <View style={styles.options}>
          {puzzle.options.map((option) => {
            const value = operatorToString(option);
            const showRight = picked !== null && value === answer;
            const showWrong = picked === value && value !== answer;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={value.split('').join(' ')}
                accessibilityState={{ disabled: picked !== null, selected: picked === value }}
                disabled={picked !== null}
                onPress={() => onPick(option)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    backgroundColor: showRight ? palette.successSoft : showWrong ? palette.dangerSoft : palette.surface,
                    borderColor: showRight ? palette.success : showWrong ? palette.danger : palette.border,
                  },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <Text
                  style={[
                    styles.optionLabel,
                    Tabular,
                    { color: showRight ? palette.success : showWrong ? palette.danger : palette.text },
                  ]}>
                  {value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

/** One row of four symbols, or four hidden slots for the row you have to imagine. */
function SymbolRow({ symbols, label }: { symbols: string[] | null; label: string }) {
  const palette = usePalette();
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={
        symbols ? `${label}: ${symbols.map((symbol) => symbolName(symbol)).join(', ')}` : `${label}, hidden`
      }>
      {(symbols ?? ['?', '?', '?', '?']).map((symbol, index) => (
        <View
          key={index}
          style={[styles.tile, { backgroundColor: symbols ? palette.raised : palette.tintSoft }]}>
          <Text style={[symbols ? styles.glyph : styles.hidden, { color: symbols ? palette.text : palette.tint }]}>
            {symbol}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** The arrow between two rows, with a known operator or the gap to fill. */
function StageArrow({ operator }: { operator: Operator | null }) {
  const palette = usePalette();
  return (
    <View
      style={styles.arrow}
      accessible
      accessibilityLabel={operator ? `Operator ${operator.join(' ')}` : 'Missing operator'}>
      <Text style={[styles.arrowGlyph, { color: palette.textSecondary }]}>↓</Text>
      <View style={[styles.operator, { backgroundColor: operator ? palette.raised : palette.tintSoft }]}>
        <Text
          style={[
            styles.operatorLabel,
            Tabular,
            { color: operator ? palette.text : palette.tint },
          ]}>
          {operator ? operatorToString(operator) : '????'}
        </Text>
      </View>
    </View>
  );
}

/** The site's worked example on the ready screen. */
function Example() {
  const palette = usePalette();
  return (
    <View style={[styles.example, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>EXAMPLE</Text>
      <View style={styles.chain}>
        <SymbolRow symbols={['●', '▲', '■', '◆']} label="Example input row" />
        <StageArrow operator={[2, 4, 1, 3]} />
        <SymbolRow symbols={['▲', '◆', '●', '■']} label="Example output row" />
      </View>
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Triangle was second, diamond fourth, circle first, square third: 2413.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  board: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  chain: {
    alignSelf: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  tile: {
    width: 52,
    height: 52,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: 26,
    lineHeight: 32,
  },
  hidden: {
    fontSize: 20,
    fontWeight: '600',
  },
  arrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  arrowGlyph: {
    fontSize: 18,
  },
  operator: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
  },
  operatorLabel: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 1,
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  option: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 56,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 2,
  },
  example: {
    marginTop: Spacing.two,
    borderRadius: Radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  caption: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  note: {
    fontSize: 13,
    lineHeight: 18,
  },
});
