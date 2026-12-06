import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { Stepper } from '@/components/focus/stepper';
import type { useFocusTimer } from '@/components/focus/use-focus';
import { Text, TextInput } from '@/components/text';
import { Button, Card, Chip, Kicker } from '@/components/ui';
import { MonoFont, Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  LENGTH_MAX,
  LENGTH_MIN,
  labelSuggestions,
  outcomeText,
  parseSetup,
  stepLength,
} from '@/lib/focus/display';
import { cleanLabel, formatClock, formatMinutes, LENGTH_PRESETS, MAX_LABEL_LENGTH } from '@/lib/focus/focus-timer';
import { FOCUS_KEYS, readStored, writeStored } from '@/lib/focus/storage';

type Timer = ReturnType<typeof useFocusTimer>;

const MINUTE_MS = 60_000;

/**
 * The timer: a big countdown, the controls under it, and while nothing runs, the length and
 * what the session is for. The website sets the length on a dial; here the presets are
 * chips and a stepper moves it in the dial's five minute steps.
 */
export function TimerCard({ timer, recentLabels }: { timer: Timer; recentLabels: string[] }) {
  const palette = usePalette();
  const [setup] = useState(() => parseSetup(readStored(FOCUS_KEYS.setup)));
  const [label, setLabel] = useState(setup.label);
  const [minutes, setMinutes] = useState(setup.minutes);
  const suggestions = useMemo(() => labelSuggestions(recentLabels), [recentLabels]);

  const running = timer.timer;
  const active = running !== null;

  const start = () => {
    const cleaned = cleanLabel(label);
    writeStored(FOCUS_KEYS.setup, { label: label.trim() === '' ? '' : cleaned, minutes });
    timer.start({ label: cleaned, lengthMinutes: minutes });
  };

  const discard = () => {
    Alert.alert('Discard this session?', 'Nothing from it is logged.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: timer.discard },
    ]);
  };

  // As on the website's dial: the bar is measured against two hours (or the session, if
  // longer), so setting the length and watching it run down read on one scale.
  const scaleMs = Math.max(LENGTH_MAX * MINUTE_MS, running?.lengthMs ?? 0);
  const shownMs = running ? timer.remainingMs : minutes * MINUTE_MS;
  const fraction = Math.min(1, Math.max(0, shownMs / scaleMs));
  const clock = formatClock(shownMs);
  const status = running ? (timer.paused ? 'Paused' : 'Focus') : outcomeText(timer.outcome);

  return (
    <>
      <Card style={styles.clockCard}>
        <Text
          accessibilityRole={active ? 'timer' : undefined}
          accessibilityLabel={active ? `${clock} left${timer.paused ? ', paused' : ''}` : `Session length ${formatMinutes(minutes)}`}
          style={[styles.clock, Tabular, { color: timer.paused ? palette.textSecondary : palette.text }]}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {clock}
        </Text>
        <Text
          accessibilityLiveRegion={active ? 'none' : 'polite'}
          style={[styles.status, { color: palette.textSecondary }]}
          numberOfLines={1}>
          {status || ' '}
        </Text>
        <View style={[styles.track, { backgroundColor: palette.muted }]}>
          <View
            style={[
              styles.fill,
              { width: `${fraction * 100}%`, backgroundColor: timer.paused ? palette.faint : palette.tint },
            ]}
          />
        </View>
        {running ? (
          <Text style={[styles.runningLabel, { color: palette.textSecondary }]} numberOfLines={1}>
            {running.label}
          </Text>
        ) : null}

        <View style={styles.controls}>
          {running ? (
            <>
              <Button
                label={timer.paused ? 'Resume' : 'Pause'}
                icon={timer.paused ? { ios: 'play.fill', android: 'play_arrow' } : { ios: 'pause.fill', android: 'pause' }}
                onPress={timer.paused ? timer.resume : timer.pause}
              />
              <View style={styles.pair}>
                <View style={styles.half}>
                  <Button label="Discard" variant="secondary" onPress={discard} />
                </View>
                <View style={styles.half}>
                  <Button
                    label="Finish"
                    variant="secondary"
                    icon={{ ios: 'checkmark', android: 'check' }}
                    onPress={timer.finishEarly}
                  />
                </View>
              </View>
            </>
          ) : (
            <Button
              label={`Start ${formatMinutes(minutes)}`}
              icon={{ ios: 'play.fill', android: 'play_arrow' }}
              onPress={start}
            />
          )}
        </View>
      </Card>

      {running ? null : (
        <Card>
          <Kicker>Length</Kicker>
          <View style={styles.lengthRow}>
            <View style={styles.presets}>
              {LENGTH_PRESETS.map((preset) => (
                <Chip
                  key={preset}
                  label={`${preset} min`}
                  selected={minutes === preset}
                  onPress={() => setMinutes(preset)}
                />
              ))}
            </View>
            <Stepper
              label="Session length"
              value={formatMinutes(minutes)}
              onStep={(direction) => setMinutes((value) => stepLength(value, direction))}
              canDecrease={minutes > LENGTH_MIN}
              canIncrease={minutes < LENGTH_MAX}
            />
          </View>

          <Kicker>Working on</Kicker>
          <TextInput
            accessibilityLabel="What you are working on"
            placeholder="Working on..."
            placeholderTextColor={palette.faint}
            value={label}
            onChangeText={setLabel}
            maxLength={MAX_LABEL_LENGTH}
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={start}
            style={[styles.field, { backgroundColor: palette.raised, color: palette.text }]}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.suggestions}
            contentContainerStyle={styles.suggestionsContent}>
            {suggestions.map((entry) => (
              <Chip
                key={entry}
                label={entry}
                selected={label.trim().toLowerCase() === entry.toLowerCase()}
                onPress={() => setLabel(entry)}
              />
            ))}
          </ScrollView>
        </Card>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  clockCard: {
    alignItems: 'stretch',
    paddingTop: Spacing.five,
  },
  clock: {
    fontFamily: MonoFont,
    fontSize: 72,
    lineHeight: 84,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -2,
  },
  status: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    marginTop: Spacing.two,
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
  runningLabel: {
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  controls: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  half: {
    flex: 1,
  },
  lengthRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  presets: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  field: {
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.three,
    minHeight: 46,
    fontSize: 16,
  },
  suggestions: {
    marginHorizontal: -Spacing.four,
    marginVertical: -Spacing.one,
  },
  suggestionsContent: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.one,
    gap: Spacing.two,
  },
});
