import type { Href } from 'expo-router';

import { isWide } from '@/lib/adaptive';

import { FEATURE_SECTIONS, featureShown, type Feature, type FeatureIcon } from './catalogue';

/**
 * Home as a list of widgets the student can reorder, resize, add and remove. A layout is an
 * ordered list of widget ids, each small (two to a row) or large (the full width). Everything
 * here is pure: the screen and its store call these and save the result.
 */

export type WidgetSize = 'small' | 'large';
export type LayoutItem = { id: string; size: WidgetSize };
export type HomeLayout = { version: typeof LAYOUT_VERSION; items: LayoutItem[] };

/** Bump when the saved shape changes; an older copy is read through `parseLayout`. */
export const LAYOUT_VERSION = 1;

/** The key a layout was saved under before it was kept per account; read once to carry it over. */
export const LAYOUT_KEY = 'home-layout';

/** The key one account's layout is saved under, so another student on the phone starts fresh. */
export function layoutKeyFor(userId: string | null | undefined): string {
  return `${LAYOUT_KEY}:${userId ?? 'guest'}`;
}

export type WidgetDef = {
  id: string;
  title: string;
  /** What the picker says the card shows. */
  line: string;
  icon: FeatureIcon;
  /** The sizes it can take, the first being the one it is added at. */
  sizes: readonly WidgetSize[];
  /** Shows the student's own numbers rather than a plain shortcut. */
  live: boolean;
  /** Where a tap goes, for a feature card. */
  feature?: Feature;
  sells?: boolean;
};

const BOTH: readonly WidgetSize[] = ['small', 'large'];
const LARGE: readonly WidgetSize[] = ['large'];

/** Cards only Home has: what it showed before it could be edited, and a few more. */
export const HOME_WIDGETS: WidgetDef[] = [
  {
    id: 'daily',
    title: 'Daily Challenge',
    line: 'Today’s set, your streak and league place',
    icon: { ios: 'bolt', android: 'bolt' },
    sizes: LARGE,
    live: true,
  },
  {
    id: 'attention',
    title: 'Needs attention',
    line: 'A streak at risk and starred roles closing this week',
    icon: { ios: 'bell', android: 'notifications' },
    sizes: LARGE,
    live: true,
  },
  {
    id: 'deck',
    title: 'New openings',
    line: 'Swipe this fortnight’s openings',
    icon: { ios: 'rectangle.stack', android: 'swipe' },
    sizes: ['large', 'small'],
    live: false,
  },
  {
    id: 'week',
    title: 'This week',
    line: 'Days played this week',
    icon: { ios: 'flame', android: 'local_fire_department' },
    sizes: BOTH,
    live: true,
  },
  {
    id: 'league',
    title: 'League',
    line: 'Your place in this week’s league',
    icon: { ios: 'trophy', android: 'emoji_events' },
    sizes: BOTH,
    live: true,
  },
  {
    id: 'next-deadline',
    title: 'Next deadline',
    line: 'The starred opening closing first',
    icon: { ios: 'clock', android: 'schedule' },
    sizes: BOTH,
    live: true,
  },
  {
    id: 'quest',
    title: 'Quest',
    line: 'Your world on the quest road and the next one',
    icon: { ios: 'map', android: 'map' },
    sizes: BOTH,
    live: true,
  },
  {
    id: 'starred',
    title: 'Starred',
    line: 'Your starred openings, nearest deadline first',
    icon: { ios: 'star', android: 'star' },
    sizes: LARGE,
    live: true,
  },
];

/**
 * Features whose card shows the student's own state (src/components/home-widgets/live.tsx);
 * the rest are shortcuts.
 */
export const LIVE_FEATURES: ReadonlySet<string> = new Set([
  'applications',
  'opening-soon',
  'deadlines',
  'my-stats',
  'season',
  'alerts',
  'outreach-queue',
  'cv-rater',
  'cover-letter',
  'written-answers',
  'cold-email',
  'learn',
  'course',
  'interview-prep',
  'mock-interview',
  'drills',
  'duels',
  'oa-prep',
  'practice',
  'rewards',
  'academics',
  'tmua-logic',
  'ps-builder',
  'study-coach',
  'health-fitness',
  'self-improvement',
]);

function featureWidget(feature: Feature): WidgetDef {
  return {
    id: feature.id,
    title: feature.label,
    line: feature.line,
    icon: feature.icon,
    sizes: BOTH,
    live: LIVE_FEATURES.has(feature.id),
    feature,
    sells: feature.sells,
  };
}

/** The picker's groups: Home's own cards, then More's sections in More's order. */
export const WIDGET_GROUPS: { title: string; widgets: WidgetDef[] }[] = [
  { title: 'Home', widgets: HOME_WIDGETS },
  ...FEATURE_SECTIONS.map((section) => ({
    title: section.title,
    widgets: section.items.filter((item) => item.pinnable !== false).map(featureWidget),
  })),
];

export const WIDGETS: ReadonlyMap<string, WidgetDef> = new Map(
  WIDGET_GROUPS.flatMap((group) => group.widgets).map((widget) => [widget.id, widget]),
);

/** Home as it was before it could be edited, and as "Reset to default" puts it back. */
export function defaultLayout(): HomeLayout {
  return {
    version: LAYOUT_VERSION,
    items: [
      { id: 'daily', size: 'large' },
      { id: 'attention', size: 'large' },
      { id: 'deck', size: 'large' },
      { id: 'week', size: 'small' },
      { id: 'league', size: 'small' },
      { id: 'starred', size: 'large' },
    ],
  };
}

function fit(widget: WidgetDef, size: unknown): WidgetSize {
  return widget.sizes.includes(size as WidgetSize) ? (size as WidgetSize) : widget.sizes[0];
}

/**
 * Reads a saved layout. Anything damaged, from another version or empty of known cards gives
 * the default; ids the app no longer knows and repeats are dropped, and a size a card can't
 * take becomes its first one.
 */
export function parseLayout(raw: unknown, known: ReadonlyMap<string, WidgetDef> = WIDGETS): HomeLayout {
  let value = raw;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return defaultLayout();
    }
  }
  if (!value || typeof value !== 'object') return defaultLayout();
  const { version, items } = value as { version?: unknown; items?: unknown };
  if (version !== LAYOUT_VERSION || !Array.isArray(items)) return defaultLayout();
  const seen = new Set<string>();
  const kept: LayoutItem[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const { id, size } = item as { id?: unknown; size?: unknown };
    if (typeof id !== 'string' || seen.has(id)) continue;
    const widget = known.get(id);
    if (!widget) continue;
    seen.add(id);
    kept.push({ id, size: fit(widget, size) });
  }
  // A student who removed every card keeps an empty Home; only a copy that held cards the
  // app no longer knows, and nothing else, falls back.
  if (kept.length === 0 && items.length > 0) return defaultLayout();
  return { version: LAYOUT_VERSION, items: kept };
}

export function serialiseLayout(layout: HomeLayout): string {
  return JSON.stringify({ version: LAYOUT_VERSION, items: layout.items });
}

export function hasWidget(layout: HomeLayout, id: string): boolean {
  return layout.items.some((item) => item.id === id);
}

/** Adds a card at the end, at its first size. A card already on Home or unknown is left out. */
export function addWidget(layout: HomeLayout, id: string, known: ReadonlyMap<string, WidgetDef> = WIDGETS): HomeLayout {
  const widget = known.get(id);
  if (!widget || hasWidget(layout, id)) return layout;
  return { ...layout, items: [...layout.items, { id, size: widget.sizes[0] }] };
}

export function removeWidget(layout: HomeLayout, id: string): HomeLayout {
  if (!hasWidget(layout, id)) return layout;
  return { ...layout, items: layout.items.filter((item) => item.id !== id) };
}

/** Moves the card at `from` to `to`, the others closing up. Out of range clamps. */
export function moveWidget(layout: HomeLayout, from: number, to: number): HomeLayout {
  const count = layout.items.length;
  if (from < 0 || from >= count) return layout;
  const target = Math.max(0, Math.min(count - 1, to));
  if (target === from) return layout;
  const items = [...layout.items];
  const [moved] = items.splice(from, 1);
  items.splice(target, 0, moved);
  return { ...layout, items };
}

export function canResize(id: string, known: ReadonlyMap<string, WidgetDef> = WIDGETS): boolean {
  return (known.get(id)?.sizes.length ?? 0) > 1;
}

/** Sets a card's size, if it can take it. */
export function resizeWidget(
  layout: HomeLayout,
  id: string,
  size: WidgetSize,
  known: ReadonlyMap<string, WidgetDef> = WIDGETS,
): HomeLayout {
  const widget = known.get(id);
  if (!widget || !widget.sizes.includes(size)) return layout;
  if (!layout.items.some((item) => item.id === id && item.size !== size)) return layout;
  return { ...layout, items: layout.items.map((item) => (item.id === id ? { ...item, size } : item)) };
}

/** The layout without cards this platform can't show (anything that sells, on iOS). */
export function visibleItems(layout: HomeLayout, os: string, known: ReadonlyMap<string, WidgetDef> = WIDGETS): LayoutItem[] {
  return layout.items.filter((item) => {
    const widget = known.get(item.id);
    return !!widget && featureShown(widget, os);
  });
}

/**
 * Columns in Home's grid: two on a phone, four on a wide window (an iPad in full screen). A small
 * card takes one column and a large one two, so a phone shows small cards two to a row and large
 * ones at full width, and a wide window four small or two large to a row.
 */
export type GridColumns = 2 | 4;

export function gridColumns(windowWidth: number): GridColumns {
  return isWide(windowWidth) ? 4 : 2;
}

function spanOf(size: WidgetSize): number {
  return size === 'large' ? 2 : 1;
}

/**
 * Rows as Home draws them, filled in order: a card that does not fit in what is left of a row
 * starts the next one. On a phone that is a large card alone and small cards two to a row, and a
 * small card followed by a large one sits alone, at half width.
 */
export function packRows(items: readonly LayoutItem[], columns: GridColumns = 2): number[][] {
  const rows: number[][] = [];
  let used: number = columns;
  items.forEach((item, index) => {
    const span = spanOf(item.size);
    if (used + span > columns) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push(index);
    used += span;
  });
  return rows;
}

export type Frame = { x: number; y: number; width: number; height: number };

export type Grid = { width: number; rowHeight: number; gap: number; columns?: GridColumns };

/**
 * Where each card sits in the edit grid, where every row is `rowHeight` tall: the positions the
 * drag animates between. Returns one frame per item, in the items' order, and the grid's height.
 */
export function gridFrames(items: readonly LayoutItem[], { width, rowHeight, gap, columns = 2 }: Grid): { frames: Frame[]; height: number } {
  const column = (width - gap * (columns - 1)) / columns;
  const frames: Frame[] = new Array(items.length);
  const rows = packRows(items, columns);
  rows.forEach((row, rowIndex) => {
    const y = rowIndex * (rowHeight + gap);
    let x = 0;
    row.forEach((index) => {
      const span = spanOf(items[index].size);
      const cardWidth = span * column + (span - 1) * gap;
      frames[index] = { x, y, width: cardWidth, height: rowHeight };
      x += cardWidth + gap;
    });
  });
  return { frames, height: rows.length ? rows.length * (rowHeight + gap) - gap : 0 };
}

/**
 * For a card picked up at `from`: the centre it would land on if dropped at each index. The
 * drag compares the finger with these to find where the card goes.
 */
export function dropCentres(items: readonly LayoutItem[], from: number, grid: Grid): { x: number; y: number }[] {
  const layout: HomeLayout = { version: LAYOUT_VERSION, items: [...items] };
  return items.map((_, to) => {
    const moved = moveWidget(layout, from, to).items;
    const frame = gridFrames(moved, grid).frames[to];
    return { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
  });
}

/** The index whose centre is nearest the point. Worklet-safe: plain maths on plain arrays. */
export function nearestIndex(centres: readonly { x: number; y: number }[], x: number, y: number): number {
  'worklet';
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < centres.length; i++) {
    const dx = centres[i].x - x;
    const dy = centres[i].y - y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}

/** Where a tap on a feature card goes, or the in-place action it runs. */
export function featureTarget(feature: Feature): { href: Href } | { page: { path: string; title: string } } | { action: string } {
  if ('href' in feature) return { href: feature.href };
  if ('path' in feature) return { page: { path: feature.path, title: feature.label } };
  return { action: feature.action };
}
