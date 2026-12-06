import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { ActionRow, FormRow, NameInput, NumberInput, SaveStatus } from '@/components/grades/fields';
import { Text } from '@/components/text';
import { Button, Card, Empty, GlassButton, Group, Kicker, Loading, Screen, Segmented, SectionHeader, Stat, Title } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import {
  addAssessment,
  ASSESSMENT_NAME_MAX,
  assessmentWeightsOff,
  assessmentWeightTotal,
  clampMark,
  MODULE_NAME_MAX,
  moduleAverage,
  moduleProgress,
  percent,
  readAmount,
  removeAssessment,
  removeModule,
  SEMESTERS,
  semesterFromKey,
  semesterKey,
  setAssessment,
  updateModule,
  type Assessment,
  type Module,
} from '@/lib/grades/book';
import { gradeBook, useGradeBook } from '@/lib/grades/live';
import { hideSplash } from '@/lib/splash';

/**
 * One module of the grades tracker: its name, credits and semester, and its assessments,
 * each with its share of the module and its mark. The website edits the same module in
 * place under its year; here it opens on its own page.
 */
export default function ModuleScreen() {
  const palette = usePalette();
  const router = useRouter();
  const params = useLocalSearchParams<{ module: string; new?: string }>();
  const state = useGradeBook();
  const module = state.book?.modules.find((m) => m.id === params.module) ?? null;
  // Once removed, the page shows nothing while it slides away.
  const [removed, setRemoved] = useState(false);

  useFocusEffect(
    useCallback(() => {
      hideSplash();
      return () => void gradeBook.flush();
    }, []),
  );

  const change = (next: Module) => gradeBook.update((book) => updateModule(book, next));

  const remove = () => {
    if (!module) return;
    Alert.alert(`Remove ${module.name.trim() || 'this module'}?`, 'Its marks go too, here and on simplytk.com.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setRemoved(true);
          gradeBook.update((book) => removeModule(book, module.id));
          router.back();
        },
      },
    ]);
  };

  if (removed) return <Screen>{null}</Screen>;

  if (state.session === null || (!module && !state.loading && state.book)) {
    return (
      <Screen>
        <Title eyebrow="Grades tracker" title="Module" />
        <Empty
          title={state.session === null ? 'Sign in to track your grades' : 'This module isn’t in your grades'}
          body={state.session === null ? undefined : 'It may have been removed on simplytk.com.'}
          action={
            state.session === null ? (
              <Button label="Sign in" onPress={() => router.push('/sign-in')} />
            ) : (
              <Button variant="secondary" label="Back to your grades" onPress={() => router.back()} />
            )
          }
        />
      </Screen>
    );
  }

  if (!module) {
    return (
      <Screen>
        <Title eyebrow="Grades tracker" title="Module" />
        {state.error && !state.loading ? (
          <Empty
            title="Couldn’t load your grades"
            body={state.error}
            action={<Button variant="secondary" label="Try again" onPress={() => void gradeBook.load()} />}
          />
        ) : (
          <Loading />
        )}
      </Screen>
    );
  }

  const average = moduleAverage(module);
  const progress = moduleProgress(module);
  const off = assessmentWeightsOff(module);
  const total = assessmentWeightTotal(module);

  return (
    <Screen>
      <Title
        eyebrow={`Year ${module.year}`}
        title={module.name.trim() || 'New module'}
        actions={<GlassButton icon={{ ios: 'trash', android: 'delete' }} label="Remove module" onPress={remove} />}
      />
      <SaveStatus state={state.save} error={state.saveError} onRetry={() => void gradeBook.flush()} />

      <Card style={styles.stats}>
        <View style={styles.stat}>
          <Stat value={average === null ? '–' : (percent(average) ?? '–')} label="Module mark" />
        </View>
        <View style={styles.stat}>
          <Stat value={`${progress}%`} label="Of the module marked" />
        </View>
      </Card>

      <Group>
        {[
          <FormRow key="name" label="Name">
            <View style={styles.nameField}>
              <NameInput
                label="Module name"
                placeholder="Module name"
                value={module.name}
                maxLength={MODULE_NAME_MAX}
                autoFocus={params.new === '1' && !module.name}
                alignRight
                onChange={(name) => change({ ...module, name })}
              />
            </View>
          </FormRow>,
          <FormRow key="credits" label="Credits">
            <NumberInput
              label={`Credits for ${module.name || 'module'}`}
              value={module.credits}
              read={readAmount}
              decimals={false}
              onChange={(credits) => change({ ...module, credits: credits || 0 })}
            />
          </FormRow>,
        ]}
      </Group>

      <View style={styles.section}>
        <Kicker>Semester</Kicker>
        <Segmented
          options={SEMESTERS}
          value={semesterKey(module.semester)}
          onChange={(key) => change({ ...module, semester: semesterFromKey(key) })}
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Assessments" count={module.assessments.length} />
        <Text style={[styles.note, { color: palette.textSecondary }]}>
          Each one’s share of the module and its mark out of 100. The module mark counts the marks that are back.
        </Text>
        {module.assessments.length > 0 ? (
          <View style={styles.columns} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Kicker>Assessment</Kicker>
            <View style={styles.flex} />
            <View style={[styles.weightColumn, styles.end]}>
              <Kicker>Weight</Kicker>
            </View>
            <View style={[styles.markColumn, styles.end]}>
              <Kicker>Mark</Kicker>
            </View>
            <View style={styles.removeColumn} />
          </View>
        ) : null}
        <Group>
          {[
            ...module.assessments.map((assessment) => (
              <AssessmentRow
                key={assessment.id}
                assessment={assessment}
                off={off}
                onChange={(patch) => change(setAssessment(module, assessment.id, patch))}
                onRemove={() => change(removeAssessment(module, assessment.id))}
              />
            )),
            <ActionRow
              key="add"
              label="Add assessment"
              icon={{ ios: 'plus.circle.fill', android: 'add_circle' }}
              onPress={() => change(addAssessment(module))}
            />,
          ]}
        </Group>
        {off ? (
          <Text accessibilityRole="alert" style={[styles.note, { color: palette.danger }]}>
            {`Weights total ${Math.round(total)}%`}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

function AssessmentRow({
  assessment,
  off,
  onChange,
  onRemove,
}: {
  assessment: Assessment;
  off: boolean;
  onChange: (patch: Partial<Assessment>) => void;
  onRemove: () => void;
}) {
  const palette = usePalette();
  const name = assessment.name.trim() || 'assessment';
  return (
    <View style={styles.assessment}>
      <NameInput
        label="Assessment name"
        placeholder="Assessment"
        value={assessment.name}
        maxLength={ASSESSMENT_NAME_MAX}
        onChange={(text) => onChange({ name: text })}
      />
      <NumberInput
        label={`Weight of ${name}, percent`}
        value={assessment.weight}
        read={readAmount}
        onChange={(weight) => onChange({ weight: weight ?? 0 })}
        invalid={off}
        suffix="%"
        width={52}
      />
      <NumberInput
        label={`Mark for ${name}`}
        placeholder="Mark"
        value={assessment.mark}
        read={clampMark}
        onChange={(mark) => onChange({ mark })}
        bold
        width={60}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${name}`}
        hitSlop={8}
        onPress={onRemove}
        style={({ pressed }) => [styles.remove, pressed && { opacity: 0.5 }]}>
        <SymbolView
          name={{ ios: 'minus.circle.fill', android: 'do_not_disturb_on', web: 'do_not_disturb_on' }}
          tintColor={palette.danger}
          size={20}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    gap: Spacing.four,
  },
  stat: {
    flex: 1,
  },
  section: {
    gap: Spacing.three,
  },
  nameField: {
    width: 200,
    flexDirection: 'row',
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    marginBottom: -Spacing.two,
  },
  flex: {
    flex: 1,
  },
  weightColumn: {
    width: 52 + Spacing.one + 14,
  },
  end: {
    alignItems: 'flex-end',
  },
  markColumn: {
    width: 60,
  },
  removeColumn: {
    width: 24,
  },
  assessment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 52,
  },
  remove: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
