import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ActionRow, FormRow, NumberInput, SaveStatus } from '@/components/grades/fields';
import { Bands, GradesHero, ModuleRow, YearHeader } from '@/components/grades/summary';
import { Text } from '@/components/text';
import { Button, Chip, Empty, Group, Kicker, Loading, Screen, Segmented, SectionHeader, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  addYear,
  applyTemplate,
  CLASSIFICATION_FLOORS,
  CLASSIFICATION_LABELS,
  MAX_YEARS,
  newModule,
  overallSummary,
  presetKey,
  readAmount,
  removeLastYear,
  setWeight,
  WEIGHT_TEMPLATES,
  weightsProblem,
  yearSummaries,
  type Target,
} from '@/lib/grades/book';
import { gradeBook, useGradeBook } from '@/lib/grades/live';
import { hapticCorrect } from '@/lib/haptics';
import { hideSplash } from '@/lib/splash';
import { openSitePath } from '@/lib/web-pages';

const TARGETS = CLASSIFICATION_FLOORS.map((band) => [band.key as Target, CLASSIFICATION_LABELS[band.key]] as const);

/**
 * The grades tracker, simplytk.com/grades: module marks, weighted year averages and the
 * classification the degree is on track for. The book is the same one the website edits.
 */
export default function GradesScreen() {
  const palette = usePalette();
  const router = useRouter();
  const state = useGradeBook();
  const { book, session } = state;
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await gradeBook.load();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      void gradeBook.load();
      // Leaving the screen saves what is waiting, so the website has it straight away.
      return () => void gradeBook.flush();
    }, []),
  );

  const openModule = (id: string, fresh = false) =>
    router.push({ pathname: '/grades/[module]', params: fresh ? { module: id, new: '1' } : { module: id } });

  const addModule = (year: number) => {
    const module = newModule(year);
    gradeBook.update((current) => ({ ...current, modules: [...current.modules, module] }));
    hapticCorrect();
    openModule(module.id, true);
  };

  const header = (
    <Title eyebrow="Academics" title="Grades tracker" subtitle="Your marks, weighted the way your university counts them." />
  );

  if (session === null) {
    return (
      <Screen>
        {header}
        <Empty
          title="Sign in to track your grades"
          body="Your grades are saved to your simplytk account, so they’re the same here and on simplytk.com."
          action={<Button label="Sign in" onPress={() => router.push('/sign-in')} />}
        />
        <BandsSection />
      </Screen>
    );
  }

  if (!book) {
    return (
      <Screen refreshing={refreshing} onRefresh={refresh}>
        {header}
        {state.error && !state.loading ? (
          <Empty
            title="Couldn’t load your grades"
            body={state.error}
            action={<Button variant="secondary" label="Try again" onPress={() => void gradeBook.load()} />}
          />
        ) : (
          <View accessibilityLabel="Loading your grades">
            <Loading />
          </View>
        )}
      </Screen>
    );
  }

  const summary = overallSummary(book);
  const years = yearSummaries(book);
  const preset = presetKey(book.weights);
  const template = WEIGHT_TEMPLATES.find((t) => t.key === preset);
  const problem = weightsProblem(book.weights);

  const removeYear = () => {
    const last = book.weights.length;
    const inLast = book.modules.filter((m) => m.year === last).length;
    if (inLast === 0) {
      gradeBook.update(removeLastYear);
      return;
    }
    Alert.alert(
      `Remove year ${last}?`,
      `Its ${inLast === 1 ? 'module goes' : `${inLast} modules go`} with it, here and on simplytk.com.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => gradeBook.update(removeLastYear) },
      ],
    );
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {header}
      <SaveStatus state={state.save} error={state.saveError} onRetry={() => void gradeBook.flush()} />

      <GradesHero
        book={book}
        summary={summary}
        years={years}
        onStart={() => addModule(years.find((y) => y.weight > 0)?.year ?? 1)}
      />

      <View style={styles.section}>
        <Kicker>Aiming for</Kicker>
        <Segmented
          options={TARGETS}
          value={book.target}
          onChange={(target) => gradeBook.update((current) => ({ ...current, target }))}
        />
      </View>

      {state.error ? <Text style={[styles.note, { color: palette.danger }]}>{`Couldn’t refresh: ${state.error}`}</Text> : null}

      <View style={styles.section}>
        <SectionHeader title="Weighting" />
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          {template ? template.note : 'Your own weights. Pick a preset to start from a common shape.'}
        </Text>
        <View style={styles.chips} accessibilityLabel="University preset">
          {WEIGHT_TEMPLATES.map((option) => (
            <Chip
              key={option.key}
              label={option.label}
              selected={option.key === preset}
              onPress={() => gradeBook.update((current) => applyTemplate(current, option.key))}
            />
          ))}
          {preset === 'custom' ? <Chip label="Custom" selected onPress={() => {}} /> : null}
        </View>
        <Group>
          {[
            ...book.weights.map((weight, index) => (
              <FormRow key={`year-${index}`} label={`Year ${index + 1}`}>
                <NumberInput
                  label={`Year ${index + 1} weight, percent`}
                  value={weight}
                  read={readAmount}
                  onChange={(value) => gradeBook.update((current) => setWeight(current, index, value ?? 0))}
                  suffix="%"
                  invalid={!!problem}
                  bold
                />
              </FormRow>
            )),
            <ActionRow
              key="add-year"
              label="Add a year"
              icon={{ ios: 'plus.circle.fill', android: 'add_circle' }}
              disabled={book.weights.length >= MAX_YEARS}
              onPress={() => gradeBook.update(addYear)}
            />,
            <ActionRow
              key="remove-year"
              label="Remove the last year"
              icon={{ ios: 'minus.circle.fill', android: 'do_not_disturb_on' }}
              destructive
              disabled={book.weights.length <= 1}
              onPress={removeYear}
            />,
          ]}
        </Group>
        {problem ? (
          <Text accessibilityRole="alert" style={[styles.note, { color: palette.danger }]}>
            {problem}
          </Text>
        ) : null}
      </View>

      {years.map((year) => {
        const modules = book.modules.filter((m) => m.year === year.year);
        return (
          <View key={year.year} style={styles.section}>
            <YearHeader year={year} />
            <Group>
              {[
                ...modules.map((module) => (
                  <ModuleRow key={module.id} module={module} onPress={() => openModule(module.id)} />
                )),
                <ActionRow
                  key="add"
                  label="Add module"
                  icon={{ ios: 'plus.circle.fill', android: 'add_circle' }}
                  onPress={() => addModule(year.year)}
                />,
              ]}
            </Group>
          </View>
        );
      })}

      <BandsSection />
    </Screen>
  );
}

function BandsSection() {
  const palette = usePalette();
  return (
    <View style={styles.section}>
      <SectionHeader title="The bands" />
      <Bands />
      <Text style={[styles.note, { color: palette.textSecondary }]}>
        Many universities round up a point or two under each floor.
      </Text>
      <Button
        variant="secondary"
        label="Put it on your CV"
        icon={{ ios: 'doc.text', android: 'description' }}
        onPress={() => openSitePath('/cv-template', 'CV template')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
