import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { Text } from '@/components/text';
import { Choice, DayPicker, TextButton } from '@/components/tool-kit';
import { Button, Chip } from '@/components/ui';
import { Radius, Spacing, Tabular } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { shiftDay } from '@/lib/self-improvement/day';
import type { ItemFields } from '@/lib/self-improvement/stack-store';
import {
  durationLabel,
  JUDGE_AFTER_OPTIONS,
  judgeAfterLabel,
  MAX_ITEM_DETAIL,
  MAX_ITEM_EXPECTATION,
  MAX_ITEM_NAME,
  MAX_REVIEW_NOTE,
  RATING_LABELS,
  ratingLabel,
  REVIEW_BACKFILL_DAYS,
  reviewsFor,
  START_BACKFILL_DAYS,
  STACK_KIND_INFO,
  STATUS_LABELS,
  statusEventLabel,
  summariseItem,
  timelineFor,
  type ItemStatus,
  type Stack,
  type StackItem,
  type StackNote,
  type StackReview,
} from '@/lib/self-improvement/stacks';

const RATING_VALUES = [1, 2, 3, 4, 5];

const NEXT_STATUSES: Record<ItemStatus, ItemStatus[]> = {
  trying: ['keeping', 'paused', 'dropped'],
  keeping: ['trying', 'paused', 'dropped'],
  paused: ['trying', 'dropped'],
  dropped: ['trying'],
};

function statusActionLabel(status: ItemStatus, from: ItemStatus): string {
  switch (status) {
    case 'keeping':
      return 'Keep it';
    case 'paused':
      return 'Pause';
    case 'dropped':
      return 'Drop it';
    default:
      return from === 'dropped' ? 'Try it again' : from === 'paused' ? 'Resume' : 'Back to trying';
  }
}

export function shortDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Name, dose, expectation, start day and trial length: adding an item, or fixing one. */
export function ItemFieldsForm({
  stack,
  today,
  value,
  onChange,
  showSuggestions,
}: {
  stack: Stack;
  today: string;
  value: ItemFields;
  onChange: (value: ItemFields) => void;
  showSuggestions: boolean;
}) {
  const palette = usePalette();
  const info = STACK_KIND_INFO[stack.kind];
  const set = (patch: Partial<ItemFields>) => onChange({ ...value, ...patch });
  return (
    <View style={styles.form}>
      <Field
        label="What is it?"
        value={value.name}
        onChangeText={(name) => set({ name })}
        placeholder={info.suggestions[0] ?? 'Name'}
        keyboardType="default"
        autoCapitalize="sentences"
        maxLength={MAX_ITEM_NAME}
      />
      {showSuggestions && info.suggestions.length > 0 ? (
        <View style={styles.chips}>
          {info.suggestions.map((suggestion) => (
            <Chip key={suggestion} label={suggestion} selected={value.name === suggestion} onPress={() => set({ name: suggestion })} />
          ))}
        </View>
      ) : null}
      <Field
        label="Dose, timing, brand"
        value={value.detail}
        onChangeText={(detail) => set({ detail })}
        hint={'Optional. Dose is how you tell "not enough" from "does not work" later.'}
        keyboardType="default"
        autoCapitalize="sentences"
        maxLength={MAX_ITEM_DETAIL}
      />
      <Field
        label="What do you expect to notice, and by when?"
        value={value.expectation}
        onChangeText={(expectation) => set({ expectation })}
        placeholder="Fewer breakouts on my chin by week six"
        hint="Optional. Written now, it stops you deciding later that whatever happened was the point."
        keyboardType="default"
        autoCapitalize="sentences"
        maxLength={MAX_ITEM_EXPECTATION}
      />
      <DayPicker
        label="Started on"
        day={value.startedOn}
        onChange={(startedOn) => set({ startedOn })}
        min={shiftDay(today, -START_BACKFILL_DAYS)}
        max={shiftDay(today, 1)}
        today={today}
      />
      <Choice
        label="Judge it after"
        options={JUDGE_AFTER_OPTIONS.map((days) => ({ value: days, label: judgeAfterLabel(days) }))}
        value={value.judgeAfterDays}
        onChange={(judgeAfterDays) => set({ judgeAfterDays })}
      />
      <Text style={[styles.small, { color: palette.textSecondary }]}>
        {`${info.label}: ${judgeAfterLabel(info.judgeAfterDays).toLowerCase()} is a fair trial.`}
      </Text>
    </View>
  );
}

export interface ItemHandlers {
  /** Each returns false when the change was refused; the screen has already said why. */
  onReview: (input: { itemId: string; day: string; rating: number; note: string }) => boolean;
  onDeleteReview: (input: { itemId: string; day: string }) => boolean;
  onStatus: (input: { id: string; status: ItemStatus; day: string; note: string }) => boolean;
  onUpdate: (id: string, fields: ItemFields) => boolean;
  onDelete: (id: string) => boolean;
}

/** One item in a stack: its trial so far, and when opened, the review, the verdict and its history. */
export function StackItemCard({
  item,
  stack,
  reviews,
  notes,
  today,
  handlers,
}: {
  item: StackItem;
  stack: Stack;
  reviews: StackReview[];
  notes: StackNote[];
  today: string;
  handlers: ItemHandlers;
}) {
  const palette = usePalette();
  const [expanded, setExpanded] = useState(false);
  const summary = useMemo(() => summariseItem(item, reviews, today), [item, reviews, today]);
  const on = item.status === 'trying' || item.status === 'keeping';
  const startsLater = item.startedOn > today;
  const line = [
    item.detail || null,
    on
      ? startsLater
        ? 'Starts tomorrow'
        : `${durationLabel(summary.daysOn)} on`
      : `${STATUS_LABELS[item.status]} after ${durationLabel(summary.daysOn)}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const last =
    summary.reviewCount > 0
      ? `Last: ${ratingLabel(summary.lastRating)}${
          summary.daysSinceReview > 0 ? `, ${summary.daysSinceReview} ${summary.daysSinceReview === 1 ? 'day' : 'days'} ago` : ''
        }${summary.trend === 'up' ? ' · Trending up' : summary.trend === 'down' ? ' · Trending down' : ''}`
      : on
        ? 'Not rated yet'
        : 'Never rated';

  return (
    <View style={[styles.item, { borderColor: palette.hair, backgroundColor: palette.surface }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${item.name}, ${line}, ${last}${summary.dueVerdict ? ', due a verdict' : ''}`}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [styles.itemHead, pressed && { opacity: 0.7 }]}>
        <View style={styles.flex}>
          <Text style={[styles.itemName, { color: palette.text }]}>{item.name}</Text>
          <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>{line}</Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>{last}</Text>
        </View>
        {summary.dueVerdict ? (
          <Text style={[styles.badge, { color: palette.warning, backgroundColor: palette.warningSoft }]}>Due a verdict</Text>
        ) : null}
        <Text style={[styles.chevron, { color: palette.faint }]}>{expanded ? '⌃' : '⌄'}</Text>
      </Pressable>
      {expanded ? (
        <ItemDetail item={item} stack={stack} reviews={reviews} notes={notes} today={today} handlers={handlers} summary={summary} />
      ) : null}
    </View>
  );
}

function ItemDetail({
  item,
  stack,
  reviews,
  notes,
  today,
  handlers,
  summary,
}: {
  item: StackItem;
  stack: Stack;
  reviews: StackReview[];
  notes: StackNote[];
  today: string;
  handlers: ItemHandlers;
  summary: ReturnType<typeof summariseItem>;
}) {
  const palette = usePalette();
  const own = useMemo(() => reviewsFor(reviews, item.id), [reviews, item.id]);
  const [reviewDay, setReviewDay] = useState(today);
  const existing = own.find((review) => review.day === reviewDay) ?? null;
  const [rating, setRating] = useState<number | null>(existing?.rating ?? null);
  const [reviewNote, setReviewNote] = useState(existing?.note ?? '');
  const [pendingStatus, setPendingStatus] = useState<ItemStatus | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [fields, setFields] = useState<ItemFields>({
    name: item.name,
    detail: item.detail,
    expectation: item.expectation,
    startedOn: item.startedOn,
    judgeAfterDays: item.judgeAfterDays,
  });
  const history = useMemo(
    () => timelineFor(stack.id, [item], reviews, notes.filter((note) => note.itemId === item.id), 30),
    [stack.id, item, reviews, notes],
  );
  const pickDay = (day: string) => {
    setReviewDay(day);
    const found = own.find((review) => review.day === day) ?? null;
    setRating(found?.rating ?? null);
    setReviewNote(found?.note ?? '');
  };
  const earliestReview = [item.startedOn, shiftDay(today, -REVIEW_BACKFILL_DAYS)].sort().pop()!;
  const tooEarly = item.status === 'trying' && !summary.dueVerdict;
  const info = STACK_KIND_INFO[stack.kind];

  return (
    <View style={styles.detail}>
      <Text style={[styles.body, { color: palette.text }]}>
        {item.expectation ? (
          <>
            <Text style={styles.strong}>You expected: </Text>
            {item.expectation}
          </>
        ) : (
          'You did not write down what you expected to notice. Judge it carefully: without that line, whatever happened will look like the point.'
        )}
      </Text>

      <View style={styles.block}>
        <Text accessibilityRole="header" style={[styles.label, { color: palette.textSecondary }]}>
          HOW IS IT GOING?
        </Text>
        {item.startedOn <= today ? (
          <DayPicker label="On" day={reviewDay} onChange={pickDay} min={earliestReview} max={today} today={today} />
        ) : null}
        <Text style={[styles.small, { color: palette.textSecondary }]}>{info.reviewHint}</Text>
        <View style={styles.chips}>
          {RATING_VALUES.map((value) => (
            <Chip key={value} label={RATING_LABELS[value]} selected={rating === value} onPress={() => setRating(rating === value ? null : value)} />
          ))}
        </View>
        <Field
          label="Review note"
          value={reviewNote}
          onChangeText={setReviewNote}
          placeholder="Anything worth remembering. Optional."
          keyboardType="default"
          autoCapitalize="sentences"
          maxLength={MAX_REVIEW_NOTE}
        />
        <View style={styles.actions}>
          <Button
            label={existing ? 'Update review' : 'Save review'}
            disabled={rating === null || item.startedOn > today}
            onPress={() => rating !== null && handlers.onReview({ itemId: item.id, day: reviewDay, rating, note: reviewNote })}
          />
          {existing ? (
            <TextButton
              label="Remove this day's review"
              tone="danger"
              onPress={() => {
                if (!handlers.onDeleteReview({ itemId: item.id, day: reviewDay })) return;
                setRating(null);
                setReviewNote('');
              }}
            />
          ) : null}
        </View>
      </View>

      <View style={styles.block}>
        <Text accessibilityRole="header" style={[styles.label, { color: palette.textSecondary }]}>
          VERDICT
        </Text>
        {tooEarly ? (
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {`Too early to judge: ${summary.daysUntilDue} ${summary.daysUntilDue === 1 ? 'day' : 'days'} to go on the ${judgeAfterLabel(item.judgeAfterDays).toLowerCase()} you set. Stopping for a reaction or a side effect is always the right call, whatever the date says.`}
          </Text>
        ) : null}
        {summary.dueVerdict ? (
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            {`You have given this ${judgeAfterLabel(item.judgeAfterDays).toLowerCase()}. Keep it, drop it, or pause it. "Hard to say" after the full run usually means drop.`}
          </Text>
        ) : null}
        {pendingStatus === null ? (
          <View style={styles.chips}>
            {NEXT_STATUSES[item.status].map((status) => (
              <Chip
                key={status}
                label={statusActionLabel(status, item.status)}
                selected={false}
                onPress={() => {
                  setPendingStatus(status);
                  setStatusNote('');
                }}
              />
            ))}
          </View>
        ) : (
          <>
            <Field
              label={
                pendingStatus === 'dropped'
                  ? 'Why? Side effects, no effect, cost, or learned enough.'
                  : pendingStatus === 'keeping'
                    ? 'What convinced you? Optional.'
                    : 'Anything to note? Optional.'
              }
              value={statusNote}
              onChangeText={setStatusNote}
              keyboardType="default"
              autoCapitalize="sentences"
              maxLength={MAX_REVIEW_NOTE}
            />
            <View style={styles.actions}>
              <Button
                label={`Confirm: ${statusActionLabel(pendingStatus, item.status).toLowerCase()}`}
                disabled={pendingStatus === 'dropped' && statusNote.trim() === ''}
                onPress={() => {
                  if (handlers.onStatus({ id: item.id, status: pendingStatus, day: today, note: statusNote })) setPendingStatus(null);
                }}
              />
              <TextButton label="Cancel" tone="muted" onPress={() => setPendingStatus(null)} />
            </View>
          </>
        )}
      </View>

      {history.length > 0 ? (
        <View style={styles.block}>
          <Text accessibilityRole="header" style={[styles.label, { color: palette.textSecondary }]}>
            HISTORY
          </Text>
          {history.map((entry) => (
            <View key={entry.key} style={styles.history}>
              <Text style={[styles.small, Tabular, { color: palette.textSecondary }]}>
                {`${shortDate(entry.day)} · ${entry.kind === 'review' ? ratingLabel(entry.rating) : statusEventLabel(entry.kind)}`}
              </Text>
              {entry.body ? (
                <Text style={[styles.small, { color: palette.text }]}>
                  {entry.kind === 'started' ? `Expected: ${entry.body}` : entry.body}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {editing ? (
        <View style={styles.block}>
          <ItemFieldsForm stack={stack} today={today} value={fields} onChange={setFields} showSuggestions={false} />
          <View style={styles.actions}>
            <Button
              label="Save changes"
              disabled={fields.name.trim() === ''}
              onPress={() => {
                if (handlers.onUpdate(item.id, fields)) setEditing(false);
              }}
            />
            <TextButton label="Cancel" tone="muted" onPress={() => setEditing(false)} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <TextButton
            label="Edit details"
            onPress={() => {
              setFields({
                name: item.name,
                detail: item.detail,
                expectation: item.expectation,
                startedOn: item.startedOn,
                judgeAfterDays: item.judgeAfterDays,
              });
              setEditing(true);
            }}
          />
          <TextButton
            label="Delete"
            tone="danger"
            accessibilityLabel={`Delete ${item.name}`}
            onPress={() =>
              Alert.alert(`Delete ${item.name}?`, 'Its reviews and history go with it.', [
                { text: 'Keep it', style: 'cancel' },
                { text: 'Delete it and its history', style: 'destructive', onPress: () => handlers.onDelete(item.id) },
              ])
            }
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  form: { gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 21 },
  strong: { fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6 },
  item: { borderWidth: 1, borderRadius: Radius.small + 4, overflow: 'hidden' },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, minHeight: 60 },
  itemName: { fontSize: 16, fontWeight: '600' },
  badge: { fontSize: 12, fontWeight: '600', borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  chevron: { fontSize: 18 },
  detail: { gap: Spacing.four, paddingHorizontal: Spacing.three, paddingBottom: Spacing.three },
  block: { gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  history: { gap: 2 },
});
