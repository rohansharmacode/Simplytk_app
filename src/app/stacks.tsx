import { useFocusEffect } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Field } from '@/components/field';
import { ItemFieldsForm, shortDate, StackItemCard, type ItemHandlers } from '@/components/stack-item';
import { Text } from '@/components/text';
import { Choice, GroupTitle, Notice, PrivacyLine, RelatedTools, TalkSupport, TextButton } from '@/components/tool-kit';
import { Button, Card, Chip, Screen, Title } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useDeviceLog } from '@/hooks/use-device-log';
import { usePalette } from '@/hooks/use-palette';
import { hapticCorrect } from '@/lib/haptics';
import { localDayKey, utcDayKey } from '@/lib/self-improvement/day';
import {
  addNote,
  createItem,
  createStack,
  deleteItem,
  deleteNote,
  deleteReview,
  deleteStack,
  EMPTY_STACKS,
  parseStackData,
  renameStack,
  saveReview,
  setItemStatus,
  updateItem,
  type ItemFields,
  type Today,
} from '@/lib/self-improvement/stack-store';
import {
  barSpan,
  itemsByStatus,
  MAX_NOTE_BODY,
  MAX_STACK_NAME,
  MAX_STACKS,
  OVERLAP_DAYS,
  STACK_KIND_INFO,
  STACK_KINDS,
  STACK_SUGGESTIONS,
  startedTogether,
  STATUS_GROUP_INTRO,
  STATUS_LABELS,
  STATUS_ORDER,
  type StackKind,
} from '@/lib/self-improvement/stacks';
import { hideSplash } from '@/lib/splash';
import { newId } from '@/lib/uuid';

function emptyFields(kind: StackKind, today: string): ItemFields {
  return { name: '', detail: '', expectation: '', startedOn: today, judgeAfterDays: STACK_KIND_INFO[kind].judgeAfterDays };
}

function showError(error: unknown) {
  Alert.alert('Not saved', (error as Error).message);
}

/** simplytk.com/stacks: supplements, skincare and routines, each given a fair trial before a verdict. */
export default function StacksScreen() {
  useFocusEffect(hideSplash);
  const palette = usePalette();
  const [data, update] = useDeviceLog('stacks', parseStackData);
  const today: Today = { utc: utcDayKey(), local: localDayKey() };
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<StackKind>('supplements');
  const [adding, setAdding] = useState(false);
  const [fields, setFields] = useState<ItemFields | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [noteBody, setNoteBody] = useState('');

  const stack = data.stacks.find((row) => row.id === chosenId) ?? data.stacks[0] ?? null;
  const items = useMemo(() => (stack ? data.items.filter((item) => item.stackId === stack.id) : []), [data.items, stack]);
  const groups = useMemo(() => itemsByStatus(items), [items]);
  const overlaps = useMemo(() => startedTogether(items.filter((item) => item.status === 'trying')), [items]);
  const stackNotes = useMemo(
    () =>
      stack
        ? data.notes
            .filter((note) => note.stackId === stack.id && note.itemId === null && note.kind === 'note')
            .sort((a, b) => (a.day === b.day ? (a.createdAt < b.createdAt ? 1 : -1) : a.day < b.day ? 1 : -1))
        : [],
    [data.notes, stack],
  );
  const atCap = data.stacks.length >= MAX_STACKS;

  const run = (change: (current: typeof data) => typeof data): boolean => {
    try {
      update(change);
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };

  const addStack = (name: string, kind: StackKind) => {
    const id = newId();
    if (run((current) => createStack(current, { name, kind }, id, new Date()))) {
      setChosenId(id);
      setCreating(false);
      setNewName('');
      setAdding(false);
      hapticCorrect();
    }
  };

  const handlers: ItemHandlers = {
    onReview: (input) => run((current) => saveReview(current, input, today, new Date())),
    onDeleteReview: ({ itemId, day }) => run((current) => deleteReview(current, itemId, day)),
    onStatus: ({ id, status, day, note }) =>
      run((current) => setItemStatus(current, id, { status, day, note }, newId(), today, new Date())),
    onUpdate: (id, next) => run((current) => updateItem(current, id, next, today, new Date())),
    onDelete: (id) => run((current) => deleteItem(current, id)),
  };

  const overlapLine =
    overlaps.length === 0
      ? null
      : (overlaps.length === 1
          ? `${overlaps[0][0].name} and ${overlaps[0][1].name} started within ${OVERLAP_DAYS} days of each other.`
          : `${overlaps.length} pairs of items here started within ${OVERLAP_DAYS} days of each other.`) +
        ' If something changes, you will not know which one did it.';

  const newStackForm = (
    <View style={styles.form}>
      <Field
        label="Stack name"
        value={newName}
        onChangeText={setNewName}
        placeholder="Skincare"
        keyboardType="default"
        autoCapitalize="sentences"
        maxLength={MAX_STACK_NAME}
      />
      <Choice
        label="Kind"
        options={STACK_KINDS.map((kind) => ({ value: kind, label: STACK_KIND_INFO[kind].label }))}
        value={newKind}
        onChange={setNewKind}
      />
      {atCap ? (
        <Text style={[styles.small, { color: palette.textSecondary }]}>
          {`${MAX_STACKS} stacks is the limit. Delete one you have finished with.`}
        </Text>
      ) : null}
      <Button label="Add stack" disabled={atCap || newName.trim() === ''} onPress={() => addStack(newName, newKind)} />
    </View>
  );

  return (
    <Screen>
      <Title
        eyebrow="Self-improvement"
        title="Stacks"
        subtitle="What you are trying, what you expect, and a verdict after a fair trial."
      />

      {data.stacks.length === 0 ? (
        <Card>
          <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
            Start a stack
          </Text>
          <Text style={[styles.small, { color: palette.textSecondary }]}>
            One for each thing you are changing at once: supplements, skincare, a sleep routine.
          </Text>
          <View style={styles.chips}>
            {STACK_SUGGESTIONS.map((suggestion) => (
              <Chip
                key={suggestion.kind}
                label={`+ ${suggestion.name}`}
                selected={false}
                onPress={() => addStack(suggestion.name, suggestion.kind)}
              />
            ))}
          </View>
          {newStackForm}
        </Card>
      ) : (
        <>
          <View style={styles.chips} accessibilityRole="tablist">
            {data.stacks.map((row) => (
              <Chip
                key={row.id}
                label={row.name}
                selected={stack?.id === row.id && !creating}
                onPress={() => {
                  setChosenId(row.id);
                  setCreating(false);
                  setAdding(false);
                  setRenaming(null);
                  setNoteBody('');
                }}
              />
            ))}
            {!atCap ? <Chip label="+ New stack" selected={creating} onPress={() => setCreating((value) => !value)} /> : null}
          </View>
          {creating ? <Card>{newStackForm}</Card> : null}
        </>
      )}

      {stack && !creating ? (
        <>
          <Card>
            {renaming !== null ? (
              <View style={styles.form}>
                <Field
                  label="Stack name"
                  value={renaming}
                  onChangeText={setRenaming}
                  keyboardType="default"
                  autoCapitalize="sentences"
                  maxLength={MAX_STACK_NAME}
                />
                <View style={styles.actions}>
                  <Button
                    label="Save name"
                    disabled={renaming.trim() === ''}
                    onPress={() => run((current) => renameStack(current, stack.id, renaming)) && setRenaming(null)}
                  />
                  <TextButton label="Cancel" tone="muted" onPress={() => setRenaming(null)} />
                </View>
              </View>
            ) : (
              <View style={styles.headRow}>
                <View style={styles.flex}>
                  <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
                    {stack.name}
                  </Text>
                  <Text style={[styles.small, { color: palette.textSecondary }]}>
                    {`${STACK_KIND_INFO[stack.kind].label} · ${items.length} ${items.length === 1 ? 'item' : 'items'}`}
                  </Text>
                </View>
                <TextButton label="Rename" accessibilityLabel={`Rename ${stack.name}`} onPress={() => setRenaming(stack.name)} />
              </View>
            )}

            {stack.kind === 'supplements' ? (
              <Notice>
                This is a log, not advice. A pharmacist will check a supplement against anything you are prescribed for free,
                and that is worth doing before you start it. Iron and anything that treats a diagnosis belong with your GP, not
                with a self-experiment. Stop and get advice if you react to something.
              </Notice>
            ) : stack.kind === 'skincare' ? (
              <Notice>
                This is a log, not advice. Patch test anything new on your inner forearm twice a day for a week before it goes
                on your face, and add one product at a time. A retinoid can make things worse for a few weeks before it helps,
                but stinging, swelling or a rash in new places is not that, and means stop.
              </Notice>
            ) : null}

            {overlapLine ? <Notice>{overlapLine}</Notice> : null}

            {items.length === 0 && !adding ? (
              <Text style={[styles.small, { color: palette.textSecondary }]}>
                Nothing in this stack yet. Add the first thing you are trying, and what you expect it to do.
              </Text>
            ) : null}

            {STATUS_ORDER.map((status) =>
              groups[status].length > 0 ? (
                <View key={status} style={styles.group}>
                  <Text accessibilityRole="header" style={[styles.label, { color: palette.textSecondary }]}>
                    {STATUS_LABELS[status].toUpperCase()}
                  </Text>
                  <Text style={[styles.small, { color: palette.textSecondary }]}>{STATUS_GROUP_INTRO[status]}</Text>
                  {groups[status].map((item) => (
                    <StackItemCard
                      key={item.id}
                      item={item}
                      stack={stack}
                      reviews={data.reviews}
                      notes={data.notes}
                      today={today.local}
                      handlers={handlers}
                    />
                  ))}
                </View>
              ) : null,
            )}

            {adding && fields ? (
              <View style={styles.form}>
                <ItemFieldsForm stack={stack} today={today.local} value={fields} onChange={setFields} showSuggestions={items.length === 0} />
                <View style={styles.actions}>
                  <Button
                    label="Add it"
                    disabled={fields.name.trim() === ''}
                    onPress={() => {
                      const ids = { item: newId(), note: newId() };
                      if (run((current) => createItem(current, stack.id, fields, ids, today, new Date()))) {
                        setAdding(false);
                        hapticCorrect();
                      }
                    }}
                  />
                  <TextButton label="Cancel" tone="muted" onPress={() => setAdding(false)} />
                </View>
              </View>
            ) : (
              <Button
                label={`Add to ${stack.name}`}
                variant="secondary"
                onPress={() => {
                  setFields(emptyFields(stack.kind, today.local));
                  setAdding(true);
                }}
              />
            )}
          </Card>

          {items.length > 0 ? <Timeline items={items} today={today.local} /> : null}

          <GroupTitle>Notes on this stack</GroupTitle>
          <Card>
            <Field
              minHeight={180}
              label="Note"
              value={noteBody}
              onChangeText={setNoteBody}
              placeholder="Skin has been calmer since I dropped the scrub. Wondering whether the niacinamide is doing anything or whether that was the whole story."
              keyboardType="default"
              autoCapitalize="sentences"
              multiline
              maxLength={MAX_NOTE_BODY}
            />
            <Button
              label="Add note"
              disabled={noteBody.trim() === ''}
              onPress={() => {
                const id = newId();
                if (run((current) => addNote(current, { stackId: stack.id, itemId: null, day: today.local, body: noteBody }, id, today, new Date()))) {
                  setNoteBody('');
                }
              }}
            />
            {stackNotes.map((note) => (
              <View key={note.id} style={[styles.note, { borderTopColor: palette.hair }]}>
                <Text style={[styles.small, { color: palette.textSecondary }]}>{shortDate(note.day)}</Text>
                <Text style={[styles.body, { color: palette.text }]}>{note.body}</Text>
                <TextButton
                  label="Delete note"
                  tone="muted"
                  onPress={() => run((current) => deleteNote(current, note.id))}
                />
              </View>
            ))}
          </Card>

          <TextButton
            label={`Delete ${stack.name}`}
            tone="danger"
            onPress={() =>
              Alert.alert(`Delete ${stack.name}?`, 'Everything in it, with its reviews and notes, goes too.', [
                { text: 'Keep it', style: 'cancel' },
                {
                  text: 'Delete the stack',
                  style: 'destructive',
                  onPress: () => {
                    run((current) => deleteStack(current, stack.id));
                    setChosenId(null);
                  },
                },
              ])
            }
          />
        </>
      ) : null}

      <PrivacyLine>
        Only you can see this. Your stacks are kept on this phone for your account; they are not on your simplytk.com
        stacks yet, and nothing here is read by a model.
      </PrivacyLine>
      {data.stacks.length > 0 ? (
        <TextButton
          label="Delete all my stacks"
          tone="danger"
          onPress={() =>
            Alert.alert('Delete all your stacks?', 'Every stack, item, review and note on this phone goes. This cannot be undone.', [
              { text: 'Keep them', style: 'cancel' },
              {
                text: 'Delete everything',
                style: 'destructive',
                onPress: () => {
                  update(() => EMPTY_STACKS);
                  setChosenId(null);
                },
              },
            ])
          }
        />
      ) : null}

      <RelatedTools
        tools={[
          { to: '/habit-tracker', title: 'Habit tracker', body: 'Record whether you took it each day.' },
          { to: '/diary', title: 'Daily diary', body: 'Sleep, stress and exams, for context on a verdict.' },
        ]}
      />
      <TalkSupport />
    </Screen>
  );
}

/** "What was I on in March": one bar per item across the last twelve weeks. */
function Timeline({ items, today }: { items: { id: string; name: string; startedOn: string; stoppedOn: string | null; status: 'trying' | 'keeping' | 'paused' | 'dropped' }[]; today: string }) {
  const palette = usePalette();
  const rows = items
    .map((item) => ({ item, span: barSpan(item, today) }))
    .filter((row): row is { item: (typeof items)[number]; span: NonNullable<ReturnType<typeof barSpan>> } => row.span !== null);
  if (rows.length === 0) return null;
  return (
    <>
      <GroupTitle>Last 12 weeks</GroupTitle>
      <Card>
        {rows.map(({ item, span }) => (
          <View
            key={item.id}
            style={styles.barRow}
            accessible
            accessibilityLabel={`${item.name}: ${STATUS_LABELS[item.status]}, from ${shortDate(item.startedOn)}${
              item.stoppedOn ? ` to ${shortDate(item.stoppedOn)}` : ''
            }`}>
            <Text style={[styles.small, { color: palette.text }]} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={[styles.track, { backgroundColor: palette.raised }]}>
              <View
                style={[
                  styles.bar,
                  {
                    left: `${span.start}%`,
                    width: `${Math.max(span.width, 1.5)}%`,
                    backgroundColor: item.status === 'dropped' ? palette.faint : palette.tint,
                    opacity: item.status === 'paused' ? 0.5 : 1,
                  },
                ]}
              />
            </View>
          </View>
        ))}
        <View style={styles.axis}>
          <Text style={[styles.tiny, { color: palette.textSecondary }]}>12 weeks ago</Text>
          <Text style={[styles.tiny, { color: palette.textSecondary }]}>Today</Text>
        </View>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  form: { gap: Spacing.three },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  heading: { fontSize: 20, fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6 },
  small: { fontSize: 13, lineHeight: 18 },
  tiny: { fontSize: 11 },
  body: { fontSize: 15, lineHeight: 21 },
  group: { gap: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three },
  note: { gap: 4, paddingTop: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth },
  barRow: { gap: 4 },
  track: { height: 10, borderRadius: Radius.pill, overflow: 'hidden' },
  bar: { position: 'absolute', top: 0, bottom: 0, borderRadius: Radius.pill },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
