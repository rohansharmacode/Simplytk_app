/**
 * The stack tracker as the app keeps it on the device. Every change follows the website's
 * server functions (src/lib/self-improvement/stacks.functions.ts on simplytk.com): the same
 * caps, date windows, validation, messages and log entries.
 */

import { assertLoggableDay } from './day';
import {
  assertValidNote,
  cleanBlock,
  cleanLine,
  isItemStatus,
  isOn,
  isStackKind,
  isValidItemName,
  isValidRating,
  isValidStackName,
  MAX_ITEM_DETAIL,
  MAX_ITEM_EXPECTATION,
  MAX_ITEMS_PER_STACK,
  MAX_REVIEW_NOTE,
  MAX_STACKS,
  normaliseJudgeAfter,
  REVIEW_BACKFILL_DAYS,
  STACK_KIND_INFO,
  START_BACKFILL_DAYS,
  type ItemStatus,
  type NoteKind,
  type Stack,
  type StackData,
  type StackItem,
  type StackKind,
  type StackNote,
  type StackReview,
} from './stacks';

export const EMPTY_STACKS: StackData = { stacks: [], items: [], reviews: [], notes: [] };

const NOTE_KINDS: NoteKind[] = ['note', 'started', 'trying', 'keeping', 'paused', 'dropped'];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function rows(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object') : [];
}

/** Whatever was stored, as valid stack data. Rows that point at nothing are dropped. */
export function parseStackData(raw: unknown): StackData {
  if (!raw || typeof raw !== 'object') return EMPTY_STACKS;
  const value = raw as Record<string, unknown>;
  const stacks: Stack[] = rows(value.stacks)
    .filter((row) => typeof row.id === 'string' && isValidStackName(str(row.name)))
    .map((row) => ({
      id: str(row.id),
      name: cleanLine(str(row.name)),
      kind: isStackKind(row.kind) ? row.kind : 'other',
      sortOrder: Number(row.sortOrder) || 0,
      createdAt: str(row.createdAt),
    }));
  const stackIds = new Set(stacks.map((stack) => stack.id));
  const items: StackItem[] = rows(value.items)
    .filter((row) => typeof row.id === 'string' && stackIds.has(str(row.stackId)) && DAY.test(str(row.startedOn)))
    .map((row) => ({
      id: str(row.id),
      stackId: str(row.stackId),
      name: str(row.name),
      detail: str(row.detail),
      expectation: str(row.expectation),
      startedOn: str(row.startedOn),
      stoppedOn: DAY.test(str(row.stoppedOn)) ? str(row.stoppedOn) : null,
      status: isItemStatus(row.status) ? row.status : 'trying',
      judgeAfterDays: normaliseJudgeAfter(Number(row.judgeAfterDays), 28),
      sortOrder: Number(row.sortOrder) || 0,
      createdAt: str(row.createdAt),
      updatedAt: str(row.updatedAt),
    }));
  const itemIds = new Set(items.map((item) => item.id));
  const reviews: StackReview[] = rows(value.reviews)
    .filter((row) => itemIds.has(str(row.itemId)) && DAY.test(str(row.day)) && isValidRating(Number(row.rating)))
    .map((row) => ({
      itemId: str(row.itemId),
      day: str(row.day),
      rating: Number(row.rating),
      note: str(row.note),
      createdAt: str(row.createdAt),
    }));
  const notes: StackNote[] = rows(value.notes)
    .filter(
      (row) =>
        typeof row.id === 'string' &&
        stackIds.has(str(row.stackId)) &&
        DAY.test(str(row.day)) &&
        (row.itemId == null || itemIds.has(str(row.itemId))),
    )
    .map((row) => ({
      id: str(row.id),
      stackId: str(row.stackId),
      itemId: row.itemId == null ? null : str(row.itemId),
      day: str(row.day),
      kind: NOTE_KINDS.includes(row.kind as NoteKind) ? (row.kind as NoteKind) : 'note',
      body: str(row.body),
      createdAt: str(row.createdAt),
    }));
  return { stacks, items, reviews, notes };
}

/** Today's UTC day and the student's local today, which the date windows are measured from. */
export interface Today {
  utc: string;
  local: string;
}

function stackOf(data: StackData, id: string): Stack {
  const stack = data.stacks.find((row) => row.id === id);
  if (!stack) throw new Error('That stack is not on your account.');
  return stack;
}

function itemOf(data: StackData, id: string): StackItem {
  const item = data.items.find((row) => row.id === id);
  if (!item) throw new Error('That item is not on your account.');
  return item;
}

export function createStack(data: StackData, input: { name: string; kind: string }, id: string, now: Date): StackData {
  const name = cleanLine(String(input.name ?? ''));
  if (!isValidStackName(name)) throw new Error('Give the stack a name, up to 60 characters.');
  const kind: StackKind = isStackKind(input.kind) ? input.kind : 'other';
  if (data.stacks.length >= MAX_STACKS) {
    throw new Error(`You have ${MAX_STACKS} stacks, which is the limit. Delete one you have finished with first.`);
  }
  const stack: Stack = { id, name, kind, sortOrder: data.stacks.length, createdAt: now.toISOString() };
  return { ...data, stacks: [...data.stacks, stack] };
}

export function renameStack(data: StackData, id: string, name: string): StackData {
  const clean = cleanLine(String(name ?? ''));
  if (!isValidStackName(clean)) throw new Error('Give the stack a name, up to 60 characters.');
  return { ...data, stacks: data.stacks.map((stack) => (stack.id === id ? { ...stack, name: clean } : stack)) };
}

/** A stack and everything in it, as the website's foreign keys cascade. */
export function deleteStack(data: StackData, id: string): StackData {
  const gone = new Set(data.items.filter((item) => item.stackId === id).map((item) => item.id));
  return {
    stacks: data.stacks.filter((stack) => stack.id !== id),
    items: data.items.filter((item) => item.stackId !== id),
    reviews: data.reviews.filter((review) => !gone.has(review.itemId)),
    notes: data.notes.filter((note) => note.stackId !== id),
  };
}

export interface ItemFields {
  name: string;
  detail: string;
  expectation: string;
  startedOn: string;
  judgeAfterDays: number;
}

export function createItem(
  data: StackData,
  stackId: string,
  fields: ItemFields,
  ids: { item: string; note: string },
  today: Today,
  now: Date,
): StackData {
  const stack = stackOf(data, stackId);
  const name = cleanLine(String(fields.name ?? ''));
  if (!isValidItemName(name)) throw new Error('Give it a name, up to 80 characters.');
  const detail = cleanLine(String(fields.detail ?? '')).slice(0, MAX_ITEM_DETAIL);
  const expectation = cleanBlock(String(fields.expectation ?? '')).slice(0, MAX_ITEM_EXPECTATION);
  const startedOn = assertLoggableDay(String(fields.startedOn ?? ''), { utcToday: today.utc, backDays: START_BACKFILL_DAYS });
  const local = assertLoggableDay(today.local, { utcToday: today.utc, backDays: REVIEW_BACKFILL_DAYS });
  const judgeAfterDays = normaliseJudgeAfter(Number(fields.judgeAfterDays), STACK_KIND_INFO[stack.kind].judgeAfterDays);
  const count = data.items.filter((item) => item.stackId === stack.id).length;
  if (count >= MAX_ITEMS_PER_STACK) {
    throw new Error(
      `This stack has ${MAX_ITEMS_PER_STACK} items, which is the limit. Delete some you have finished with first.`,
    );
  }
  const stamp = now.toISOString();
  const item: StackItem = {
    id: ids.item,
    stackId: stack.id,
    name,
    detail,
    expectation,
    startedOn,
    stoppedOn: null,
    status: 'trying',
    judgeAfterDays,
    sortOrder: count,
    createdAt: stamp,
    updatedAt: stamp,
  };
  const note: StackNote = {
    id: ids.note,
    stackId: stack.id,
    itemId: item.id,
    day: startedOn <= local ? startedOn : local,
    kind: 'started',
    body: expectation,
    createdAt: stamp,
  };
  return { ...data, items: [...data.items, item], notes: [...data.notes, note] };
}

/** Fix a typo, a dose or a date. Status changes go through setItemStatus. */
export function updateItem(data: StackData, id: string, fields: ItemFields, today: Today, now: Date): StackData {
  const existing = itemOf(data, id);
  const name = cleanLine(String(fields.name ?? ''));
  if (!isValidItemName(name)) throw new Error('Give it a name, up to 80 characters.');
  const detail = cleanLine(String(fields.detail ?? '')).slice(0, MAX_ITEM_DETAIL);
  const expectation = cleanBlock(String(fields.expectation ?? '')).slice(0, MAX_ITEM_EXPECTATION);
  const startedOn = assertLoggableDay(String(fields.startedOn ?? ''), { utcToday: today.utc, backDays: START_BACKFILL_DAYS });
  if (existing.stoppedOn && existing.stoppedOn < startedOn) {
    throw new Error('The start date cannot be after the day it was stopped.');
  }
  const earliest = data.reviews
    .filter((review) => review.itemId === id)
    .map((review) => review.day)
    .sort()[0];
  if (earliest && earliest < startedOn) {
    throw new Error(
      `You rated this on ${earliest}. Pick a start date on or before that, or remove that review first.`,
    );
  }
  const judgeAfterDays = normaliseJudgeAfter(Number(fields.judgeAfterDays), existing.judgeAfterDays);
  return {
    ...data,
    items: data.items.map((item) =>
      item.id === id ? { ...item, name, detail, expectation, startedOn, judgeAfterDays, updatedAt: now.toISOString() } : item,
    ),
  };
}

/**
 * Move an item between trying, keeping, paused and dropped, and log why. A drop needs a
 * reason, as on the website.
 */
export function setItemStatus(
  data: StackData,
  id: string,
  input: { status: string; day: string; note: string },
  noteId: string,
  today: Today,
  now: Date,
): StackData {
  const existing = itemOf(data, id);
  if (!isItemStatus(input.status)) throw new Error('Pick one of the four statuses.');
  const status: ItemStatus = input.status;
  const day = assertLoggableDay(String(input.day ?? ''), { utcToday: today.utc, backDays: REVIEW_BACKFILL_DAYS });
  const note = cleanBlock(String(input.note ?? '')).slice(0, MAX_REVIEW_NOTE);
  if (status === 'dropped' && note.trim().length === 0) {
    throw new Error('Say why you are dropping it, even in three words. You will want that later.');
  }
  if (status === existing.status) return data;
  const stoppedOn = isOn(status) ? null : day < existing.startedOn ? existing.startedOn : day;
  const stamp = now.toISOString();
  return {
    ...data,
    items: data.items.map((item) => (item.id === id ? { ...item, status, stoppedOn, updatedAt: stamp } : item)),
    notes: [
      ...data.notes,
      { id: noteId, stackId: existing.stackId, itemId: id, day, kind: status, body: note, createdAt: stamp },
    ],
  };
}

export function deleteItem(data: StackData, id: string): StackData {
  return {
    ...data,
    items: data.items.filter((item) => item.id !== id),
    reviews: data.reviews.filter((review) => review.itemId !== id),
    notes: data.notes.filter((note) => note.itemId !== id),
  };
}

/** One review per item per day: rating it again the same day changes your mind. */
export function saveReview(
  data: StackData,
  input: { itemId: string; day: string; rating: number; note: string },
  today: Today,
  now: Date,
): StackData {
  const item = itemOf(data, input.itemId);
  const day = assertLoggableDay(String(input.day ?? ''), { utcToday: today.utc, backDays: REVIEW_BACKFILL_DAYS });
  if (day < item.startedOn) throw new Error('You cannot review something before the day you started it.');
  const rating = Number(input.rating);
  if (!isValidRating(rating)) throw new Error('Pick one of the five ratings.');
  const note = cleanBlock(String(input.note ?? '')).slice(0, MAX_REVIEW_NOTE);
  const previous = data.reviews.find((review) => review.itemId === item.id && review.day === day);
  const review: StackReview = { itemId: item.id, day, rating, note, createdAt: previous?.createdAt ?? now.toISOString() };
  return {
    ...data,
    reviews: [...data.reviews.filter((row) => !(row.itemId === item.id && row.day === day)), review],
  };
}

export function deleteReview(data: StackData, itemId: string, day: string): StackData {
  return { ...data, reviews: data.reviews.filter((review) => !(review.itemId === itemId && review.day === day)) };
}

/** A free text note on the stack, or on one item in it. */
export function addNote(
  data: StackData,
  input: { stackId: string; itemId: string | null; day: string; body: string },
  id: string,
  today: Today,
  now: Date,
): StackData {
  const stack = stackOf(data, input.stackId);
  let itemId: string | null = null;
  if (input.itemId) {
    const item = itemOf(data, input.itemId);
    if (item.stackId !== stack.id) throw new Error('That item is not in this stack.');
    itemId = item.id;
  }
  const day = assertLoggableDay(String(input.day ?? ''), { utcToday: today.utc, backDays: REVIEW_BACKFILL_DAYS });
  const body = assertValidNote(String(input.body ?? ''));
  return {
    ...data,
    notes: [...data.notes, { id, stackId: stack.id, itemId, day, kind: 'note', body, createdAt: now.toISOString() }],
  };
}

export function deleteNote(data: StackData, id: string): StackData {
  return { ...data, notes: data.notes.filter((note) => note.id !== id) };
}
