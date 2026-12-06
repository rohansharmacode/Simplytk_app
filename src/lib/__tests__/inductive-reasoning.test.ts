
import {
  colourItemIsEvident,
  colourMapAgreesOn,
  colourMapReadings,
  defensibleAnswers,
  describeTile,
  generateInductiveItem,
  generateInductiveSession,
  INDUCTIVE_DURATION,
  INDUCTIVE_ITEM_COUNT,
  INDUCTIVE_RULES,
  INDUCTIVE_TILE_COUNT,
  RULE_DESCRIPTIONS,
  RULE_TIERS,
  SHAPE_COLOUR,
  SHAPE_SIDES,
  TILE_COLOURS,
  TILE_SHAPES,
  type Tile,
} from '../batteries/inductive-reasoning';

/** Seeded PRNG, so a failing case can be reproduced from the seed alone. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tile(id: string, over: Partial<Tile> = {}): Tile {
  return {
    id,
    shape: 'square',
    count: 2,
    fill: 'solid',
    colour: 'blue',
    mark: 'none',
    ...over,
  };
}

describe('defensibleAnswers', () => {
  it('finds the tile an eight against one split points at', () => {
    const tiles = [
      ...Array.from({ length: 8 }, (_, i) => tile(`t${i}`)),
      tile('odd', { shape: 'circle' }),
    ];
    expect(defensibleAnswers(tiles)).toContain('odd');
  });

  it('does not call a seven against two split an odd one out', () => {
    const tiles = [
      ...Array.from({ length: 7 }, (_, i) => tile(`t${i}`)),
      tile('a', { colour: 'rose' }),
      tile('b', { colour: 'rose' }),
    ];
    expect(defensibleAnswers(tiles)).toEqual([]);
  });

  it('finds every defensible tile, which is what makes an item rejectable', () => {
    // One tile is the only circle, a different one the only amber tile. Both
    // are answers a solver could defend, so this set must never be served.
    const tiles = [
      ...Array.from({ length: 7 }, (_, i) => tile(`t${i}`)),
      tile('shapeOdd', { shape: 'circle' }),
      tile('colourOdd', { colour: 'amber' }),
    ];
    expect(defensibleAnswers(tiles).sort()).toEqual(['colourOdd', 'shapeOdd']);
  });

  it('reads derived properties, not just the raw ones', () => {
    // Every tile is a different shape, so "shape" splits nothing, but only one
    // has a side count that beats its shape count.
    const tiles = [
      tile('t0', { shape: 'triangle', count: 4 }),
      tile('t1', { shape: 'square', count: 4 }),
      tile('t2', { shape: 'diamond', count: 4 }),
      tile('t3', { shape: 'circle', count: 4 }),
      tile('t4', { shape: 'circle', count: 3 }),
      tile('t5', { shape: 'triangle', count: 3 }),
      tile('t6', { shape: 'square', count: 4 }),
      tile('t7', { shape: 'diamond', count: 4 }),
      tile('odd', { shape: 'hexagon', count: 1 }),
    ];
    expect(defensibleAnswers(tiles)).toContain('odd');
  });
});

describe('generateInductiveItem', () => {
  it('returns an unambiguous item for every rule, across many draws', () => {
    for (const rule of INDUCTIVE_RULES) {
      for (let seed = 0; seed < 150; seed += 1) {
        const item = generateInductiveItem(rule, seeded(seed * 7919 + rule.length));
        expect(item).not.toBeNull();
        const found = defensibleAnswers(item!.tiles);
        expect(found).toEqual([item!.answerId]);
      }
    }
  });

  it('serves nine tiles with distinct ids, one of them the answer', () => {
    for (const rule of INDUCTIVE_RULES) {
      const item = generateInductiveItem(rule, seeded(11))!;
      expect(item.tiles).toHaveLength(INDUCTIVE_TILE_COUNT);
      const ids = new Set(item.tiles.map((t) => t.id));
      expect(ids.size).toBe(INDUCTIVE_TILE_COUNT);
      expect(ids.has(item.answerId)).toBe(true);
    }
  });

  it('carries the rule and its explanation, for the review after the run', () => {
    const item = generateInductiveItem('solidIffEven', seeded(5))!;
    expect(item.rule).toBe('solidIffEven');
    expect(item.ruleText).toBe(RULE_DESCRIPTIONS.solidIffEven);
  });

  it('puts the answer anywhere in the grid rather than always last', () => {
    const positions = new Set<number>();
    for (let seed = 0; seed < 60; seed += 1) {
      const item = generateInductiveItem('sameShape', seeded(seed * 13 + 1))!;
      positions.add(item.tiles.findIndex((t) => t.id === item.answerId));
    }
    // Shuffled, so every slot should turn up over sixty draws.
    expect(positions.size).toBe(INDUCTIVE_TILE_COUNT);
  });

  it('anchors the sides rule on a shape with a sibling, so it is not just shape', () => {
    // Square and diamond both have four sides. Anchored anywhere else the rule
    // would collapse into "same shape" and stop testing anything new.
    let mixed = 0;
    for (let seed = 0; seed < 40; seed += 1) {
      const item = generateInductiveItem('sameSides', seeded(seed * 29 + 3))!;
      const conformers = item.tiles.filter((t) => t.id !== item.answerId);
      expect(new Set(conformers.map((t) => SHAPE_SIDES[t.shape])).size).toBe(1);
      if (new Set(conformers.map((t) => t.shape)).size > 1) mixed += 1;
    }
    expect(mixed).toBeGreaterThan(0);
  });
});

describe('the shape and colour pairing', () => {
  it('gives every shape a colour no other shape has', () => {
    // The rule says "each shape has its own colour", and an item is only
    // answerable if a solver can recover the pairing from the nine tiles. Two
    // shapes sharing a colour breaks that: the conforming tiles would break
    // the stated rule exactly the way the odd tile does, leaving no way to
    // tell which pair was the intended one.
    const colours = TILE_SHAPES.map((shape) => SHAPE_COLOUR[shape]);
    expect(new Set(colours).size).toBe(TILE_SHAPES.length);
    for (const colour of colours) expect(TILE_COLOURS).toContain(colour);
  });

  it('has at least as many colours as shapes, which is what makes that possible', () => {
    expect(TILE_COLOURS.length).toBeGreaterThanOrEqual(TILE_SHAPES.length);
  });

  it('names every colour in the rule text, so the review explains the answer', () => {
    for (const shape of TILE_SHAPES) {
      expect(RULE_DESCRIPTIONS.colourMatchesShape).toContain(shape);
      expect(RULE_DESCRIPTIONS.colourMatchesShape).toContain(SHAPE_COLOUR[shape]);
    }
  });
});

/** The tiles either reading of the pairing points at, pooled, for brevity. */
function pointedAt(tiles: Tile[]): string[] {
  return [...new Set(colourMapReadings(tiles).flatMap((reading) => reading.oddOnes))].sort();
}

describe('colourMapReadings', () => {
  it('settles nothing when nothing on the grid contradicts anything', () => {
    // The grid that prompted this check. Every shape wears one colour, so
    // reading the shapes turns up nothing to explain, and rose sits on both a
    // diamond and a pentagon with no single tile whose leaving repairs it. The
    // old generator served this and marked eight of the nine picks wrong.
    const tiles = [
      tile('a', { shape: 'square', colour: 'emerald' }),
      tile('b', { shape: 'triangle', colour: 'amber' }),
      tile('c', { shape: 'circle', colour: 'blue' }),
      tile('d', { shape: 'hexagon', colour: 'blue' }),
      tile('e', { shape: 'hexagon', colour: 'blue' }),
      tile('f', { shape: 'hexagon', colour: 'blue' }),
      tile('g', { shape: 'circle', colour: 'blue' }),
      tile('h', { shape: 'diamond', colour: 'rose' }),
      tile('odd', { shape: 'pentagon', colour: 'rose' }),
    ];
    expect(pointedAt(tiles)).toEqual([]);
    // Nothing points anywhere, so nothing misdirects either: this grid is
    // rejected for having no answer to find rather than for having two.
    expect(colourMapAgreesOn(tiles, 'odd')).toBe(true);
    expect(colourMapReadings(tiles).some((reading) => reading.oddOnes.length === 1)).toBe(false);
  });

  it('finds the one tile the grid actually pins down', () => {
    // Two other pentagons wear slate, so the rose one is the only tile whose
    // removal leaves the shapes and colours paired off.
    const tiles = [
      tile('a', { shape: 'pentagon', colour: 'slate' }),
      tile('b', { shape: 'pentagon', colour: 'slate' }),
      tile('c', { shape: 'circle', colour: 'blue' }),
      tile('d', { shape: 'circle', colour: 'blue' }),
      tile('e', { shape: 'square', colour: 'emerald' }),
      tile('f', { shape: 'square', colour: 'emerald' }),
      tile('g', { shape: 'diamond', colour: 'rose' }),
      tile('h', { shape: 'diamond', colour: 'rose' }),
      tile('odd', { shape: 'pentagon', colour: 'rose' }),
    ];
    expect(pointedAt(tiles)).toEqual(['odd']);
    expect(colourMapAgreesOn(tiles, 'odd')).toBe(true);
  });

  it('keeps both tiles when only one other tile carries the contradiction', () => {
    // One slate pentagon against one rose pentagon. Dropping either leaves a
    // consistent grid, so the item has two right answers.
    const tiles = [
      tile('slateOne', { shape: 'pentagon', colour: 'slate' }),
      tile('c', { shape: 'circle', colour: 'blue' }),
      tile('d', { shape: 'circle', colour: 'blue' }),
      tile('e', { shape: 'square', colour: 'emerald' }),
      tile('f', { shape: 'square', colour: 'emerald' }),
      tile('g', { shape: 'triangle', colour: 'amber' }),
      tile('h', { shape: 'triangle', colour: 'amber' }),
      tile('i', { shape: 'hexagon', colour: 'purple' }),
      tile('roseOne', { shape: 'pentagon', colour: 'rose' }),
    ];
    expect(pointedAt(tiles)).toEqual(['roseOne', 'slateOne']);
    expect(colourMapAgreesOn(tiles, 'roseOne')).toBe(false);
  });

  it('answers on either half of the pairing, because a solver will', () => {
    // Nothing here gives a shape two colours, so the shapes alone say nothing.
    // Rose is on a diamond and a pentagon though, and dropping the pentagon is
    // the only way to get back to one shape per colour.
    const tiles = [
      tile('a', { shape: 'circle', colour: 'blue' }),
      tile('b', { shape: 'square', colour: 'emerald' }),
      tile('c', { shape: 'triangle', colour: 'amber' }),
      tile('d', { shape: 'hexagon', colour: 'purple' }),
      tile('e', { shape: 'diamond', colour: 'rose' }),
      tile('f', { shape: 'diamond', colour: 'rose' }),
      tile('g', { shape: 'circle', colour: 'blue' }),
      tile('h', { shape: 'square', colour: 'emerald' }),
      tile('odd', { shape: 'pentagon', colour: 'rose' }),
    ];
    expect(pointedAt(tiles)).toEqual(['odd']);
    expect(colourMapAgreesOn(tiles, 'odd')).toBe(true);
  });

  it('does not let one reading cover for the other', () => {
    // The shapes say "slateOdd" and nothing else: four rose squares against
    // one slate square, and only that tile leaving repairs it. The colours are
    // ambiguous, pointing at slateOdd or the slate hexagon. Pooling the two
    // hides the clear reading behind the muddy one, and a player who followed
    // the shapes would be marked wrong.
    const tiles = [
      tile('a', { shape: 'square', colour: 'rose' }),
      tile('b', { shape: 'square', colour: 'rose' }),
      tile('c', { shape: 'square', colour: 'rose' }),
      tile('d', { shape: 'square', colour: 'rose' }),
      tile('slateOdd', { shape: 'square', colour: 'slate' }),
      tile('e', { shape: 'hexagon', colour: 'slate' }),
      tile('f', { shape: 'circle', colour: 'blue' }),
      tile('g', { shape: 'circle', colour: 'blue' }),
      tile('intended', { shape: 'circle', colour: 'blue', count: 4 }),
    ];
    const readings = colourMapReadings(tiles);
    expect(readings.find((r) => r.name === 'shapes')!.oddOnes).toEqual(['slateOdd']);
    expect(colourMapAgreesOn(tiles, 'intended')).toBe(false);
  });
});

describe('colourItemIsEvident', () => {
  it('rejects a grid whose only route to the answer is the colours reading', () => {
    // The grid a player reported as unfair. The purple triangle is the only
    // triangle, and the only way to pick it is to notice purple also sits on
    // the hexagons and assume no colour may serve two shapes. The emerald
    // square is just as lonely and looks just as suspicious. colourMapAgreesOn
    // passes this grid, because the colours do point at the triangle alone.
    const tiles = [
      tile('a', { shape: 'pentagon', colour: 'slate', count: 2, mark: 'dot' }),
      tile('odd', { shape: 'triangle', colour: 'purple', count: 1 }),
      tile('c', { shape: 'square', colour: 'emerald', count: 1, mark: 'bar' }),
      tile('d', { shape: 'diamond', colour: 'rose', count: 2 }),
      tile('e', { shape: 'hexagon', colour: 'purple', count: 4 }),
      tile('f', { shape: 'diamond', colour: 'rose', count: 3, fill: 'hollow', mark: 'dot' }),
      tile('g', { shape: 'diamond', colour: 'rose', count: 2, fill: 'hollow', mark: 'dot' }),
      tile('h', { shape: 'pentagon', colour: 'slate', count: 2, fill: 'hollow', mark: 'dot' }),
      tile('i', { shape: 'hexagon', colour: 'purple', count: 4, fill: 'hollow', mark: 'dot' }),
    ];
    expect(colourMapAgreesOn(tiles, 'odd')).toBe(true);
    expect(colourMapReadings(tiles).find((r) => r.name === 'shapes')!.oddOnes).toEqual([]);
    expect(colourItemIsEvident(tiles, 'odd')).toBe(false);
  });

  it('rejects a grid where only one other tile shows the odd shape properly', () => {
    // One amber triangle against one purple one. Either could be the odd one,
    // so the shapes reading names both and the grid proves nothing.
    const tiles = [
      tile('amberOne', { shape: 'triangle', colour: 'amber' }),
      tile('b', { shape: 'square', colour: 'emerald' }),
      tile('c', { shape: 'square', colour: 'emerald' }),
      tile('d', { shape: 'circle', colour: 'blue' }),
      tile('e', { shape: 'circle', colour: 'blue' }),
      tile('f', { shape: 'diamond', colour: 'rose' }),
      tile('g', { shape: 'diamond', colour: 'rose' }),
      tile('h', { shape: 'pentagon', colour: 'slate' }),
      tile('odd', { shape: 'triangle', colour: 'purple' }),
    ];
    expect(colourItemIsEvident(tiles, 'odd')).toBe(false);
  });

  it('accepts a grid where the odd shape wears its colour on at least two other tiles', () => {
    // Two amber triangles make the purple one the visible exception, whether
    // or not purple turns up anywhere else.
    const tiles = [
      tile('a', { shape: 'triangle', colour: 'amber' }),
      tile('b', { shape: 'triangle', colour: 'amber' }),
      tile('c', { shape: 'square', colour: 'emerald' }),
      tile('d', { shape: 'square', colour: 'emerald' }),
      tile('e', { shape: 'circle', colour: 'blue' }),
      tile('f', { shape: 'diamond', colour: 'rose' }),
      tile('g', { shape: 'diamond', colour: 'rose' }),
      tile('h', { shape: 'pentagon', colour: 'slate' }),
      tile('odd', { shape: 'triangle', colour: 'purple' }),
    ];
    expect(colourItemIsEvident(tiles, 'odd')).toBe(true);
    expect(colourItemIsEvident(tiles, 'a')).toBe(false);
  });
});

describe('items are answerable from the grid alone', () => {
  it('never serves a colour rule item the nine tiles cannot settle', () => {
    // The rule refers to a map the player is never shown before the run ends,
    // so the grid has to pin it down. defensibleAnswers cannot check this: it
    // reads the rule off SHAPE_COLOUR, which is knowledge the solver does not
    // have.
    for (let seed = 0; seed < 400; seed += 1) {
      const item = generateInductiveItem('colourMatchesShape', seeded(seed * 6151 + 17));
      expect(item).not.toBeNull();
      expect(pointedAt(item!.tiles)).toEqual([item!.answerId]);
    }
  });

  it("always shows the odd tile's shape in its proper colour, more than once", () => {
    // The rule is worded shape first, so the shapes have to be what gives the
    // answer away: a solver who sees a shape once cannot tell whether its
    // colour is the rule or the exception.
    for (let seed = 0; seed < 400; seed += 1) {
      const item = generateInductiveItem('colourMatchesShape', seeded(seed * 4093 + 29))!;
      expect(colourItemIsEvident(item.tiles, item.answerId)).toBe(true);
      const odd = item.tiles.find((t) => t.id === item.answerId)!;
      const siblings = item.tiles.filter((t) => t.id !== odd.id && t.shape === odd.shape);
      expect(siblings.length).toBeGreaterThanOrEqual(2);
      for (const sibling of siblings) expect(sibling.colour).toBe(SHAPE_COLOUR[odd.shape]);
    }
  });

  it('never lets either reading point at a tile that is not the answer, whatever the rule', () => {
    // Shapes and colours are worth reading off any grid, not just a colour
    // rule one, so neither reading may point anywhere but at the intended
    // answer even when the rule was about something else.
    for (const rule of INDUCTIVE_RULES) {
      for (let seed = 0; seed < 120; seed += 1) {
        const item = generateInductiveItem(rule, seeded(seed * 3407 + rule.length))!;
        expect(
          colourMapAgreesOn(item.tiles, item.answerId),
        ).toBe(true);
      }
    }
  });

  it('holds across full runs, which is what a player actually sees', () => {
    for (let seed = 0; seed < 25; seed += 1) {
      for (const item of generateInductiveSession(seeded(seed * 65537 + 5))) {
        expect(colourMapAgreesOn(item.tiles, item.answerId)).toBe(true);
        if (item.rule === 'colourMatchesShape') {
          expect(pointedAt(item.tiles)).toEqual([item.answerId]);
          expect(colourItemIsEvident(item.tiles, item.answerId)).toBe(true);
        }
      }
    }
  });
});

describe('generateInductiveSession', () => {
  it('serves a full run of unambiguous items', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const items = generateInductiveSession(seeded(seed * 104729 + 13));
      expect(items).toHaveLength(INDUCTIVE_ITEM_COUNT);
      for (const item of items) {
        expect(defensibleAnswers(item.tiles)).toEqual([item.answerId]);
      }
    }
  });

  it('ramps: the easy rules come first and the paired ones last', () => {
    const items = generateInductiveSession(seeded(2026));
    const tiers = items.map((item) => RULE_TIERS[item.rule]);
    expect(tiers.slice(0, 6).every((tier) => tier === 1)).toBe(true);
    expect(tiers.slice(6, 12).every((tier) => tier === 2)).toBe(true);
    expect(tiers.slice(12).every((tier) => tier === 3)).toBe(true);
  });

  it('does not serve the same rule for the whole of a tier', () => {
    const items = generateInductiveSession(seeded(7));
    expect(new Set(items.slice(0, 6).map((i) => i.rule)).size).toBeGreaterThan(1);
    expect(new Set(items.slice(12).map((i) => i.rule)).size).toBeGreaterThan(1);
  });
});

describe('the format constants match the test being practised', () => {
  it('is twenty items in five minutes', () => {
    expect(INDUCTIVE_ITEM_COUNT).toBe(20);
    expect(INDUCTIVE_DURATION).toBe(300);
    expect(INDUCTIVE_TILE_COUNT).toBe(9);
  });

  it('explains every rule it can serve', () => {
    for (const rule of INDUCTIVE_RULES) {
      expect(RULE_DESCRIPTIONS[rule].length).toBeGreaterThan(0);
      expect([1, 2, 3]).toContain(RULE_TIERS[rule]);
    }
  });
});

describe('describeTile', () => {
  it('reads as the sentence a screen reader gets instead of the drawing', () => {
    expect(describeTile(tile('t0', { count: 1, shape: 'circle', fill: 'hollow' }))).toBe(
      '1 hollow blue circle',
    );
    expect(describeTile(tile('t1', { count: 3, mark: 'dot' }))).toBe(
      '3 solid blue squares, each with a dot inside',
    );
  });

  it('does not say "each" of a single shape', () => {
    expect(describeTile(tile('t2', { count: 1, colour: 'emerald', mark: 'bar' }))).toBe(
      '1 solid emerald square with a bar inside',
    );
  });
});
