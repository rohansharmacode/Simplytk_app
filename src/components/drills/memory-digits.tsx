import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { LevelShell, type LevelRun } from '@/components/drills/level-shell';
import { useFlash } from '@/components/drills/use-flash';
import { Text, TextInput } from '@/components/text';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { MEMORY_DIGITS, cleanDigits, digitSpanReached, generateDigits, markDigits } from '@/lib/drills/memory-digits';
import { hapticCorrect, hapticWrong } from '@/lib/haptics';

export function MemoryDigitsDrill() {
  return (
    <LevelShell
      slug="memory-digits"
      intro="Memorise the flashing digits, then type them back in order."
      rules={[`Starts at ${MEMORY_DIGITS.startSpan} digits, one more each round. One mistake ends it.`]}
      resultLabel="Digit span">
      {(run) => <Board run={run} />}
    </LevelShell>
  );
}

function Board({ run }: { run: LevelRun }) {
  const palette = usePalette();
  const [digits, setDigits] = useState(() => generateDigits(MEMORY_DIGITS.startSpan));
  const [showing, setShowing] = useState(true);
  const [input, setInput] = useState('');
  const shown = useFlash(showing, digits.length, MEMORY_DIGITS.digitOnMs, MEMORY_DIGITS.gapMs, digits, () =>
    setShowing(false),
  );

  const onChangeText = (text: string) => {
    const cleaned = cleanDigits(text, digits.length);
    const right = markDigits(cleaned, digits);
    if (right === null) {
      setInput(cleaned);
    } else if (right) {
      hapticCorrect();
      setDigits(generateDigits(digits.length + 1));
      setInput('');
      setShowing(true);
    } else {
      hapticWrong();
      run.finish({ value: digitSpanReached(digits.length), detail: 'Average is 7.' });
    }
  };

  if (showing) {
    return (
      <View style={styles.container}>
        <Text style={[styles.caption, { color: palette.textSecondary }]}>{digits.length} DIGITS</Text>
        <Text style={[styles.digit, { color: palette.text }]} accessibilityLabel={shown !== null ? `Digit ${digits[shown]}` : 'Next digit'} accessibilityLiveRegion="polite">
          {shown !== null ? digits[shown] : '·'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.caption, { color: palette.textSecondary }]}>TYPE THE {digits.length} DIGITS</Text>
      <TextInput
        value={input}
        onChangeText={onChangeText}
        autoFocus
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="off"
        autoCorrect={false}
        maxLength={digits.length}
        accessibilityLabel="The digit sequence you memorised"
        selectionColor={palette.tint}
        style={[styles.input, { color: palette.text, backgroundColor: palette.surface, borderColor: palette.tint }]}
      />
      <Text style={[styles.note, { color: palette.textSecondary }]}>Submits when complete.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.five,
    gap: Spacing.five,
  },
  caption: {
    marginTop: Spacing.four,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
    ...Tabular,
  },
  digit: {
    fontSize: 96,
    fontWeight: '700',
    ...Tabular,
  },
  input: {
    width: '80%',
    maxWidth: 300,
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: 6,
    paddingVertical: Spacing.three,
    borderWidth: 2,
    borderRadius: Radius.small,
    ...Tabular,
  },
  note: {
    fontSize: 13,
  },
});
