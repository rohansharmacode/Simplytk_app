import { FEATURE_SECTIONS, featureShown } from '../home-widgets/catalogue';
import {
  addWidget,
  canResize,
  defaultLayout,
  dropCentres,
  featureTarget,
  gridColumns,
  gridFrames,
  LAYOUT_VERSION,
  moveWidget,
  nearestIndex,
  packRows,
  parseLayout,
  removeWidget,
  resizeWidget,
  serialiseLayout,
  visibleItems,
  WIDGET_GROUPS,
  WIDGETS,
  type HomeLayout,
} from '../home-widgets/layout';

const ids = (layout: HomeLayout) => layout.items.map((item) => item.id);

describe('the feature catalogue', () => {
  it('gives every feature a unique id and a line for its card', () => {
    const features = FEATURE_SECTIONS.flatMap((section) => section.items);
    expect(new Set(features.map((f) => f.id)).size).toBe(features.length);
    for (const feature of features) expect(feature.line.length).toBeGreaterThan(0);
  });

  it('offers every More feature as a widget except Sign out and Personalise', () => {
    const features = FEATURE_SECTIONS.flatMap((section) => section.items).map((f) => f.id);
    const rowsOnly = ['sign-out', 'personalise'];
    for (const id of features.filter((id) => !rowsOnly.includes(id))) expect(WIDGETS.has(id)).toBe(true);
    for (const id of rowsOnly) expect(WIDGETS.has(id)).toBe(false);
  });

  it('groups the picker as More does, after Home’s own cards', () => {
    expect(WIDGET_GROUPS.map((group) => group.title)).toEqual(['Home', ...FEATURE_SECTIONS.map((s) => s.title)]);
  });

  it('hides what sells on iOS only', () => {
    expect(featureShown({ sells: true }, 'ios')).toBe(false);
    expect(featureShown({ sells: true }, 'android')).toBe(true);
    expect(featureShown({}, 'ios')).toBe(true);
  });

  it('says where a feature card goes', () => {
    const find = (id: string) => FEATURE_SECTIONS.flatMap((s) => s.items).find((f) => f.id === id)!;
    expect(featureTarget(find('applications'))).toEqual({ href: '/applications' });
    expect(featureTarget(find('mentoring'))).toEqual({ page: { path: '/', title: '1:1 mentoring' } });
    expect(featureTarget(find('share'))).toEqual({ action: 'share' });
  });
});

describe('the default layout', () => {
  it('is Home as it was before editing', () => {
    expect(defaultLayout()).toEqual({
      version: LAYOUT_VERSION,
      items: [
        { id: 'daily', size: 'large' },
        { id: 'attention', size: 'large' },
        { id: 'deck', size: 'large' },
        { id: 'week', size: 'small' },
        { id: 'league', size: 'small' },
        { id: 'starred', size: 'large' },
      ],
    });
  });

  it('knows every card it holds', () => {
    for (const item of defaultLayout().items) expect(WIDGETS.get(item.id)?.sizes).toContain(item.size);
  });
});

describe('layout changes', () => {
  it('adds a card at the end at its first size, once', () => {
    const added = addWidget(defaultLayout(), 'applications');
    expect(added.items.at(-1)).toEqual({ id: 'applications', size: 'small' });
    expect(addWidget(added, 'applications')).toBe(added);
    expect(addWidget(added, 'no-such-card')).toBe(added);
    expect(addWidget(added, 'sign-out')).toBe(added);
  });

  it('removes a card', () => {
    const removed = removeWidget(defaultLayout(), 'deck');
    expect(ids(removed)).toEqual(['daily', 'attention', 'week', 'league', 'starred']);
    expect(removeWidget(removed, 'deck')).toBe(removed);
  });

  it('moves a card, the others closing up', () => {
    const layout = defaultLayout();
    expect(ids(moveWidget(layout, 0, 2))).toEqual(['attention', 'deck', 'daily', 'week', 'league', 'starred']);
    expect(ids(moveWidget(layout, 5, 0))).toEqual(['starred', 'daily', 'attention', 'deck', 'week', 'league']);
    expect(ids(moveWidget(layout, 1, 99))).toEqual(['daily', 'deck', 'week', 'league', 'starred', 'attention']);
    expect(moveWidget(layout, 2, 2)).toBe(layout);
    expect(moveWidget(layout, -1, 2)).toBe(layout);
  });

  it('resizes only to a size the card can take', () => {
    const layout = defaultLayout();
    const big = resizeWidget(layout, 'week', 'large');
    expect(big.items.find((item) => item.id === 'week')?.size).toBe('large');
    expect(resizeWidget(layout, 'daily', 'small')).toBe(layout);
    expect(resizeWidget(layout, 'week', 'small')).toBe(layout);
    expect(resizeWidget(layout, 'applications', 'large')).toBe(layout);
    expect(canResize('daily')).toBe(false);
    expect(canResize('league')).toBe(true);
  });

  it('resets to the default', () => {
    const edited = removeWidget(addWidget(defaultLayout(), 'drills'), 'daily');
    expect(edited).not.toEqual(defaultLayout());
    expect(defaultLayout()).toEqual(parseLayout(serialiseLayout(defaultLayout())));
  });
});

describe('loading a saved layout', () => {
  it('reads back what it saved', () => {
    const layout = resizeWidget(addWidget(defaultLayout(), 'drills'), 'drills', 'large');
    expect(parseLayout(serialiseLayout(layout))).toEqual(layout);
  });

  it('drops ids it no longer knows, and repeats', () => {
    const saved = JSON.stringify({
      version: LAYOUT_VERSION,
      items: [
        { id: 'retired-card', size: 'small' },
        { id: 'league', size: 'large' },
        { id: 'league', size: 'small' },
        { id: 'drills', size: 'small' },
        { id: 7 },
        null,
      ],
    });
    expect(parseLayout(saved).items).toEqual([
      { id: 'league', size: 'large' },
      { id: 'drills', size: 'small' },
    ]);
  });

  it('puts a card at a size it can take', () => {
    const saved = { version: LAYOUT_VERSION, items: [{ id: 'daily', size: 'small' }, { id: 'week', size: 'huge' }] };
    expect(parseLayout(saved).items).toEqual([
      { id: 'daily', size: 'large' },
      { id: 'week', size: 'small' },
    ]);
  });

  it('falls back to the default for nothing, damage or another version', () => {
    expect(parseLayout(null)).toEqual(defaultLayout());
    expect(parseLayout('{not json')).toEqual(defaultLayout());
    expect(parseLayout({ version: 99, items: [] })).toEqual(defaultLayout());
    expect(parseLayout({ version: LAYOUT_VERSION, items: 'daily' })).toEqual(defaultLayout());
    expect(parseLayout({ version: LAYOUT_VERSION, items: [{ id: 'gone', size: 'small' }] })).toEqual(defaultLayout());
  });

  it('keeps a Home the student emptied', () => {
    expect(parseLayout({ version: LAYOUT_VERSION, items: [] }).items).toEqual([]);
  });

  it('leaves out what sells on iOS', () => {
    const layout = addWidget(addWidget(defaultLayout(), 'pricing'), 'browser');
    expect(visibleItems(layout, 'ios').map((item) => item.id)).not.toContain('pricing');
    expect(visibleItems(layout, 'android').map((item) => item.id)).toContain('browser');
  });
});

describe('the grid', () => {
  const grid = { width: 300, rowHeight: 80, gap: 10 };

  it('pairs small cards and gives a large one its own row', () => {
    expect(packRows(defaultLayout().items)).toEqual([[0], [1], [2], [3, 4], [5]]);
    expect(
      packRows([
        { id: 'a', size: 'small' },
        { id: 'b', size: 'large' },
        { id: 'c', size: 'small' },
        { id: 'd', size: 'small' },
        { id: 'e', size: 'small' },
      ]),
    ).toEqual([[0], [1], [2, 3], [4]]);
  });

  it('places each card', () => {
    const { frames, height } = gridFrames(defaultLayout().items, grid);
    expect(frames[0]).toEqual({ x: 0, y: 0, width: 300, height: 80 });
    expect(frames[3]).toEqual({ x: 0, y: 270, width: 145, height: 80 });
    expect(frames[4]).toEqual({ x: 155, y: 270, width: 145, height: 80 });
    expect(height).toBe(5 * 80 + 4 * 10);
    expect(gridFrames([], grid).height).toBe(0);
  });

  it('finds where a dragged card would land', () => {
    const items = defaultLayout().items;
    // League (small, index 4) dragged to the top.
    const centres = dropCentres(items, 4, grid);
    expect(centres).toHaveLength(items.length);
    expect(centres[4]).toEqual({ x: 155 + 72.5, y: 270 + 40 });
    // At the top it sits alone, left, at half width.
    expect(centres[0]).toEqual({ x: 72.5, y: 40 });
    expect(nearestIndex(centres, 60, 30)).toBe(0);
    expect(nearestIndex(centres, 230, 310)).toBe(4);
    expect(nearestIndex([], 0, 0)).toBe(-1);
  });
});

describe('the grid on a wide window', () => {
  const grid = { width: 630, rowHeight: 80, gap: 10, columns: 4 as const };

  it('has four columns from an iPad in full screen, two on a phone or a narrow split', () => {
    expect(gridColumns(393)).toBe(2);
    expect(gridColumns(507)).toBe(2);
    expect(gridColumns(639)).toBe(2);
    expect(gridColumns(640)).toBe(4);
    expect(gridColumns(690)).toBe(4); // Galaxy Z Fold, open
    expect(gridColumns(834)).toBe(4);
    expect(gridColumns(1194)).toBe(4);
  });

  it('puts four small or two large cards to a row', () => {
    // daily, attention | deck, week, league | starred
    expect(packRows(defaultLayout().items, 4)).toEqual([[0, 1], [2, 3, 4], [5]]);
    expect(
      packRows(
        [
          { id: 'a', size: 'small' },
          { id: 'b', size: 'small' },
          { id: 'c', size: 'small' },
          { id: 'd', size: 'large' },
          { id: 'e', size: 'small' },
        ],
        4,
      ),
    ).toEqual([[0, 1, 2], [3, 4]]);
  });

  it('places each card in quarter or half widths', () => {
    const { frames, height } = gridFrames(defaultLayout().items, grid);
    // Columns are (630 - 3 * 10) / 4 = 150 wide; a large card is two of them and the gap.
    expect(frames[0]).toEqual({ x: 0, y: 0, width: 310, height: 80 });
    expect(frames[1]).toEqual({ x: 320, y: 0, width: 310, height: 80 });
    expect(frames[2]).toEqual({ x: 0, y: 90, width: 310, height: 80 });
    expect(frames[3]).toEqual({ x: 320, y: 90, width: 150, height: 80 });
    expect(frames[4]).toEqual({ x: 480, y: 90, width: 150, height: 80 });
    expect(frames[5]).toEqual({ x: 0, y: 180, width: 310, height: 80 });
    expect(height).toBe(3 * 80 + 2 * 10);
  });

  it('works out drops with the same columns it draws', () => {
    const items = defaultLayout().items;
    // League (small, index 4) dragged to the top lands in the first quarter.
    const centres = dropCentres(items, 4, grid);
    expect(centres[0]).toEqual({ x: 75, y: 40 });
    expect(centres[4]).toEqual({ x: 480 + 75, y: 90 + 40 });
    expect(nearestIndex(centres, 70, 30)).toBe(0);
  });
});
