import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Choice, TextButton } from '@/components/tool-kit';
import { Button, Chip } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { APP_LINKED_SOURCES, type HabitInput } from '@/lib/self-improvement/daily-log';
import {
  daysFromMask,
  HABIT_CATEGORIES,
  HABIT_CATEGORY_INFO,
  HABIT_WEIGHTS,
  LINKED_SOURCE_INFO,
  MAX_HABIT_NAME,
  MAX_LINKED_COUNT,
  targetLabel,
  WEEKDAY_ORDER,
  WEEKDAY_SHORT,
  WEIGHT_LABELS,
  type Habit,
  type HabitCategory,
  type LinkedSource,
} from '@/lib/self-improvement/habits';

/** What the form holds while it is being filled in (the website's habit-form.tsx). */
export interface HabitDraft {
  name: string;
  category: HabitCategory;
  /** "count" is "four times a week"; "rota" is "Monday, Wednesday, Friday". */
  mode: 'count' | 'rota';
  targetPerWeek: number;
  scheduleDays: number[];
  weight: number;
  linkedSource: LinkedSource | null;
  linkedCount: number;
}

export const EMPTY_DRAFT: HabitDraft = {
  name: '',
  category: 'other',
  mode: 'count',
  targetPerWeek: 7,
  scheduleDays: [],
  weight: 2,
  linkedSource: null,
  linkedCount: 1,
};

export function draftFromHabit(habit: Habit): HabitDraft {
  return {
    name: habit.name,
    category: habit.category,
    mode: habit.scheduleMask > 0 ? 'rota' : 'count',
    targetPerWeek: habit.targetPerWeek,
    scheduleDays: daysFromMask(habit.scheduleMask),
    weight: habit.weight,
    linkedSource: habit.linkedSource,
    linkedCount: habit.linkedCount,
  };
}

export function inputFromDraft(draft: HabitDraft): HabitInput {
  return {
    name: draft.name,
    targetPerWeek: draft.targetPerWeek,
    category: draft.category,
    weight: draft.weight,
    scheduleDays: draft.mode === 'rota' ? draft.scheduleDays : [],
    linkedSource: draft.linkedSource,
    linkedCount: draft.linkedCount,
  };
}

function Step({ step, title, action, children }: { step: number; title: string; action?: ReactNode; children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <Text style={[styles.stepTitle, { color: palette.text }]}>
          <Text style={{ color: palette.tint }}>{`${step}  `}</Text>
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

/** The add and edit form, shared so a habit can be changed with the controls it was made with. */
export function HabitForm({
  initial,
  submitLabel,
  disabled,
  error,
  onSubmit,
  footer,
  linkedSources = APP_LINKED_SOURCES,
}: {
  initial: HabitDraft;
  submitLabel: string;
  disabled?: boolean;
  error?: string | null;
  onSubmit: (input: HabitInput) => void;
  footer?: ReactNode;
  /** The sources a habit can tick itself from: the phone counts two, simplytk.com all three. */
  linkedSources?: LinkedSource[];
}) {
  const palette = usePalette();
  const [draft, setDraft] = useState<HabitDraft>(initial);
  const patch = (next: Partial<HabitDraft>) => setDraft((current) => ({ ...current, ...next }));
  const rotaEmpty = draft.mode === 'rota' && draft.scheduleDays.length === 0;
  const canSubmit = !disabled && draft.name.trim() !== '' && !rotaEmpty;
  const linked = draft.linkedSource ? LINKED_SOURCE_INFO[draft.linkedSource] : null;

  return (
    <View style={styles.form}>
      <Step step={1} title="What are you keeping up?">
        <Field
          label="Habit name"
          value={draft.name}
          onChangeText={(name) => patch({ name })}
          placeholder="The smallest version, like read ten pages"
          keyboardType="default"
          autoCapitalize="sentences"
          maxLength={MAX_HABIT_NAME}
        />
      </Step>
      <Step step={2} title="What is it for?">
        <Choice
          label="Category"
          options={HABIT_CATEGORIES.map((category) => ({ value: category, label: HABIT_CATEGORY_INFO[category].label }))}
          value={draft.category}
          onChange={(category) => patch({ category })}
        />
      </Step>
      <Step
        step={3}
        title="How often"
        action={
          <TextButton
            label={draft.mode === 'count' ? 'Pick days' : 'Weekly count'}
            onPress={() =>
              patch({
                mode: draft.mode === 'count' ? 'rota' : 'count',
                // Starting a rota from the current count keeps the target honest: five a week
                // becomes weekdays, not an empty picker.
                scheduleDays:
                  draft.mode === 'count' && draft.scheduleDays.length === 0
                    ? WEEKDAY_ORDER.slice(0, Math.min(draft.targetPerWeek, 7))
                    : draft.scheduleDays,
              })
            }
          />
        }>
        {draft.mode === 'count' ? (
          <Choice
            label="Days a week"
            options={[7, 6, 5, 4, 3, 2, 1].map((value) => ({ value, label: targetLabel(value) }))}
            value={draft.targetPerWeek}
            onChange={(targetPerWeek) => patch({ targetPerWeek })}
          />
        ) : (
          <>
            <View style={styles.chips} accessibilityLabel="Days of the week">
              {WEEKDAY_ORDER.map((weekday) => {
                const on = draft.scheduleDays.includes(weekday);
                return (
                  <Chip
                    key={weekday}
                    label={WEEKDAY_SHORT[weekday]}
                    selected={on}
                    onPress={() =>
                      patch({
                        scheduleDays: on ? draft.scheduleDays.filter((day) => day !== weekday) : [...draft.scheduleDays, weekday],
                      })
                    }
                  />
                );
              })}
            </View>
            {rotaEmpty ? <Text style={[styles.small, { color: palette.danger }]}>Pick at least one day.</Text> : null}
          </>
        )}
      </Step>
      <Step step={4} title="How much does it matter?">
        <Choice
          label="A missed non-negotiable costs three times a missed nice-to-have."
          options={HABIT_WEIGHTS.map((weight) => ({ value: weight as number, label: WEIGHT_LABELS[weight] }))}
          value={draft.weight}
          onChange={(weight) => patch({ weight })}
        />
      </Step>
      <Step step={5} title="Tick it for me (optional)">
        <Choice
          label={linked ? `Ticks itself from ${linked.where}.` : 'Link it to something you already do'}
          options={[
            { value: 'none', label: 'Nothing, I tick it myself' },
            ...linkedSources.map((source) => ({ value: source as string, label: LINKED_SOURCE_INFO[source].label })),
          ]}
          value={draft.linkedSource ?? 'none'}
          onChange={(value) => patch({ linkedSource: value === 'none' ? null : (value as LinkedSource), linkedCount: 1 })}
        />
        {linked?.countable ? (
          <Field
            label={`${linked.units.charAt(0).toUpperCase()}${linked.units.slice(1)} for a tick`}
            value={String(draft.linkedCount)}
            keyboardType="number-pad"
            onChangeText={(text) => patch({ linkedCount: Math.min(MAX_LINKED_COUNT, Math.max(1, Math.round(Number(text) || 1))) })}
          />
        ) : null}
      </Step>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { backgroundColor: palette.dangerSoft, color: palette.text }]}>
          {error}
        </Text>
      ) : null}
      <Button label={submitLabel} disabled={!canSubmit} onPress={() => canSubmit && onSubmit(inputFromDraft(draft))} />
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: Spacing.four },
  step: { gap: Spacing.two },
  stepHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  stepTitle: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  small: { fontSize: 13 },
  error: { borderRadius: 12, padding: Spacing.three, fontSize: 14, overflow: 'hidden' },
});
