import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { GroupTitle, longDate, PrivacyLine, RelatedTools, TalkSupport, TextButton } from '@/components/tool-kit';
import { Button, Card, Chip, Loading, Screen, Title } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { useDiaryStore } from '@/hooks/use-daily-log-sync';
import { usePalette } from '@/hooks/use-palette';
import { localDayKey, shiftDay } from '@/lib/self-improvement/day';
import { daysWritten, MAX_DIARY_CHARS, MOOD_LABELS, promptForDay, wordCount } from '@/lib/self-improvement/diary';
import { hideSplash } from '@/lib/splash';

const MOOD_VALUES = [1, 2, 3, 4, 5];

/** simplytk.com/diary: one private entry a day. */
export default function DiaryScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const today = localDayKey();
  const [day, setDay] = useState(today);
  const store = useDiaryStore(day);
  const { mode } = store;
  const saved = store.entry;
  const [body, setBody] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  // The editor fills from the day's entry once it is there (straight away on the phone,
  // after the site answers otherwise), and again whenever another day is chosen.
  const [filledFor, setFilledFor] = useState<string | null>(null);
  const fillKey = `${mode}:${day}`;
  if (saved !== undefined && mode !== 'loading' && filledFor !== fillKey) {
    setFilledFor(fillKey);
    setBody(saved?.body ?? '');
    setMood(saved?.mood ?? null);
  }
  const ready = saved !== undefined && mode !== 'loading' && filledFor === fillKey;

  const selectDay = (next: string) => {
    setDay(next);
    setError(null);
    setJustSaved(false);
  };

  const save = async () => {
    setSaving(true);
    try {
      await store.save({ day, body, mood });
      setError(null);
      setJustSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Delete this entry?', longDate(day), [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete this entry',
        style: 'destructive',
        onPress: () => {
          store.remove(day).then(
            () => {
              setBody('');
              setMood(null);
              setJustSaved(false);
            },
            (err: Error) => setError(err.message),
          );
        },
      },
    ]);

  const words = wordCount(body);
  const entries = store.summaries;
  const writtenDays = entries.map((summary) => summary.day);
  const lastMonth = daysWritten(writtenDays, today, 30);
  const savedMatchesEditor = saved?.body === body.replace(/\s+$/, '') && saved?.mood === mood;

  return (
    <Screen>
      <Title eyebrow="Self-improvement" title="Daily diary" subtitle="One private entry a day, never read by anyone else." />

      {mode === 'offline' ? (
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          Can’t reach simplytk.com, so this is the copy on this phone. Entries written now stay on this phone.{' '}
          <Text accessibilityRole="button" onPress={() => void store.refresh()} style={{ color: palette.tint, fontWeight: '600' }}>
            Try again
          </Text>
        </Text>
      ) : null}

      <Card>
        <View style={styles.headRow}>
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            {longDate(day)}
          </Text>
          {day !== today ? <TextButton label="Back to today" onPress={() => selectDay(today)} /> : null}
        </View>
        {ready ? (
          <>
            <Field
              minHeight={180}
              label={`Your entry for ${longDate(day)}`}
              value={body}
              onChangeText={(text) => {
                setBody(text);
                setJustSaved(false);
              }}
              placeholder={promptForDay(day)}
              keyboardType="default"
              autoCapitalize="sentences"
              multiline
              maxLength={MAX_DIARY_CHARS}
            />
            <Text style={[styles.label, { color: palette.text }]}>How was the day?</Text>
            <View style={styles.chips}>
              {MOOD_VALUES.map((value) => (
                <Chip
                  key={value}
                  label={MOOD_LABELS[value]}
                  selected={mood === value}
                  onPress={() => {
                    setMood(mood === value ? null : value);
                    setJustSaved(false);
                  }}
                />
              ))}
            </View>
            <Button label={saved ? 'Save changes' : 'Save entry'} disabled={body.trim() === ''} busy={saving} onPress={() => void save()} />
            <View style={styles.headRow}>
              {words > 0 ? (
                <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{`${words} ${words === 1 ? 'word' : 'words'}`}</Text>
              ) : (
                <View />
              )}
              {justSaved && !error && savedMatchesEditor ? (
                <Text accessibilityLiveRegion="polite" style={[styles.small, { color: palette.textSecondary }]}>
                  Saved.
                </Text>
              ) : null}
            </View>
            {error ? (
              <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
                {error}
              </Text>
            ) : null}
            {saved ? <TextButton label="Delete this day" tone="danger" onPress={remove} /> : null}
          </>
        ) : store.failedDay ? (
          <View style={styles.headRow}>
            <Text style={[styles.small, { color: palette.textSecondary }]}>Couldn’t load this day.</Text>
            <TextButton label="Try again" onPress={store.retry} />
          </View>
        ) : (
          <Loading />
        )}
      </Card>

      <Card>
        <Text style={[styles.big, Tabular, { color: palette.text }]}>{lastMonth}</Text>
        <Text style={[styles.small, { color: palette.textSecondary }]}>days written in the last 30</Text>
        <View style={styles.days}>
          {Array.from({ length: 14 }, (_, index) => shiftDay(today, index - 13)).map((entryDay) => {
            const written = writtenDays.includes(entryDay);
            const current = entryDay === day;
            return (
              <Pressable
                key={entryDay}
                accessibilityRole="button"
                accessibilityLabel={`${longDate(entryDay)}${written ? ', written' : ''}`}
                accessibilityState={{ selected: current }}
                onPress={() => selectDay(entryDay)}
                style={({ pressed }) => [
                  styles.day,
                  {
                    backgroundColor: current ? palette.tint : written ? palette.tintSoft : palette.raised,
                  },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}>
                <Text style={[styles.dayText, Tabular, { color: current ? palette.onTint : written ? palette.text : palette.textSecondary }]}>
                  {entryDay.slice(8)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {entries.length > 0 ? (
        <View style={styles.section}>
          <GroupTitle>Earlier</GroupTitle>
          {entries.slice(0, 12).map((summary) => (
            <Card key={summary.id} accessibilityLabel={`${longDate(summary.day)}: ${summary.preview}`} onPress={() => selectDay(summary.day)}>
              <Text style={[styles.label, { color: palette.text }]}>{longDate(summary.day)}</Text>
              <Text style={[styles.small, { color: palette.textSecondary }]} numberOfLines={2}>
                {summary.preview}
              </Text>
            </Card>
          ))}
        </View>
      ) : null}

      <PrivacyLine>
        {mode === 'site'
          ? 'Private to your account and the same as on simplytk.com: never shown to anyone, never on a leaderboard, never read by a model. Delete any of it here.'
          : 'Private to your account and kept on this phone: never shown to anyone, never on a leaderboard, never read by a model. Delete any or all of it here.'}
      </PrivacyLine>

      <RelatedTools
        tools={[
          { to: '/habit-tracker', title: 'Habit tracker', body: 'A diary habit ticks itself when you write.' },
          { to: '/stacks', title: 'Stack tracker', body: 'What you are trying, and whether it works.' },
        ]}
      />
      <TalkSupport />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  heading: { fontSize: 17, fontWeight: '600', flexShrink: 1 },
  label: { fontSize: 14, fontWeight: '600' },
  small: { fontSize: 13, lineHeight: 18 },
  big: { fontSize: 32, fontWeight: '700', letterSpacing: -0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  error: { borderRadius: Radius.small, padding: Spacing.three, fontSize: 14, overflow: 'hidden' },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 13, fontWeight: '600' },
  section: { gap: Spacing.two },
});
