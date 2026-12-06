/**
 * The science reference screens: the periodic table and the physics equations.
 * The first two blocks are simplytk.com's own tests for the two libs (ported from
 * vitest), so the app's copy of the data is held to the same checks; the rest
 * cover what the app adds (category colours, the search's selection, the quiz
 * round, the equation typesetter).
 */
import {
  ACTINIDE_ROW,
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  ELEMENTS,
  EMPTY_TALLY,
  LANTHANIDE_ROW,
  QUIZ_SCOPES,
  checkAnswer,
  elementByNumber,
  formatMass,
  groupLabel,
  matchesElementQuery,
  neighbourElement,
  pickQuestions,
  quizAnswer,
  quizPool,
  quizPrompt,
  recordAnswer,
  shuffled,
  type ChemicalElement,
  CATEGORY_SWATCHES,
  advanceRound,
  currentQuestion,
  elementFacts,
  elementLabel,
  elementsMatching,
  markRound,
  matchSummary,
  missedElements,
  quizLengthLabel,
  roundFinished,
  selectionAfterSearch,
  startRound,
} from '../science/periodic-table';
import {
  LEVEL_LABELS,
  NO_FILTER,
  PHYSICS_EQUATIONS,
  TOPIC_LABELS,
  TOPIC_ORDER,
  filterEquations,
  groupByTopic,
  isFiltered,
  matchesEquationQuery,
  matchesLevel,
  type PhysicsEquation,
  BOARD_NOTE,
  LEVELS,
  appliedFilters,
  isWordSymbol,
} from '../science/physics-equations';
import { layoutMath, parse, type MathNode } from '../science/math-text';

describe('ported from the site: periodic table', () => {
  function bySymbol(symbol: string): ChemicalElement {
    const element = ELEMENTS.find((entry) => entry.symbol === symbol);
    if (!element) throw new Error(`no element ${symbol}`);
    return element;
  }

  /**
   * The group an atomic number falls in, worked out here from the shape of
   * the table and not read from the data, so a mistyped group in one row
   * shows up as a disagreement. Null for the lanthanides and actinides.
   */
  function expectedGroup(number: number): number | null {
    if (number === 1) return 1;
    if (number === 2) return 18;
    // Periods 2 and 3: two s-block columns, then groups 13 to 18.
    for (const start of [3, 11]) {
      if (number >= start && number < start + 8) {
        const offset = number - start;
        return offset < 2 ? offset + 1 : offset + 11;
      }
    }
    // Periods 4 and 5 fill all 18 columns in order.
    for (const start of [19, 37]) {
      if (number >= start && number < start + 18) return number - start + 1;
    }
    // Periods 6 and 7: two s-block columns, 15 f-block elements, then 4 to 18.
    for (const start of [55, 87]) {
      if (number >= start && number < start + 32) {
        const offset = number - start;
        if (offset < 2) return offset + 1;
        if (offset < 17) return null;
        return offset - 13;
      }
    }
    throw new Error(`no group for ${number}`);
  }

  describe('the element data', () => {
    it('has all 118 elements, numbered 1 to 118 in order', () => {
      expect(ELEMENTS).toHaveLength(118);
      ELEMENTS.forEach((element, index) => expect(element.number).toBe(index + 1));
    });

    it('has no repeated symbol or name', () => {
      expect(new Set(ELEMENTS.map((element) => element.symbol)).size).toBe(118);
      expect(new Set(ELEMENTS.map((element) => element.name)).size).toBe(118);
    });

    it('writes every symbol as one capital and at most one small letter', () => {
      for (const element of ELEMENTS) expect(element.symbol).toMatch(/^[A-Z][a-z]?$/);
    });

    it('keeps groups and periods in range', () => {
      for (const element of ELEMENTS) {
        expect(element.period).toBeGreaterThanOrEqual(1);
        expect(element.period).toBeLessThanOrEqual(7);
        if (element.group !== null) {
          expect(Number.isInteger(element.group)).toBe(true);
          expect(element.group).toBeGreaterThanOrEqual(1);
          expect(element.group).toBeLessThanOrEqual(18);
        }
      }
    });

    it('puts every element in the group its atomic number implies', () => {
      for (const element of ELEMENTS) {
        expect(element.group).toBe(expectedGroup(element.number));
      }
    });

    it('has the right number of elements in each period', () => {
      const sizes = [1, 2, 3, 4, 5, 6, 7].map(
        (period) => ELEMENTS.filter((element) => element.period === period).length,
      );
      expect(sizes).toEqual([2, 8, 8, 18, 18, 32, 32]);
    });

    it('gives every element its own cell in the drawn table', () => {
      const cells = new Set(ELEMENTS.map((element) => `${element.gridRow}:${element.gridColumn}`));
      expect(cells.size).toBe(118);
      for (const element of ELEMENTS) {
        expect(element.gridColumn).toBeGreaterThanOrEqual(1);
        expect(element.gridColumn).toBeLessThanOrEqual(18);
        expect([1, 2, 3, 4, 5, 6, 7, LANTHANIDE_ROW, ACTINIDE_ROW]).toContain(element.gridRow);
      }
    });

    it('draws the main table by group and period, and the two series in detached rows', () => {
      for (const element of ELEMENTS) {
        if (element.category === 'lanthanide') expect(element.gridRow).toBe(LANTHANIDE_ROW);
        else if (element.category === 'actinide') expect(element.gridRow).toBe(ACTINIDE_ROW);
        else {
          expect(element.gridRow).toBe(element.period);
          expect(element.gridColumn).toBe(element.group);
        }
      }
      const lanthanides = ELEMENTS.filter((element) => element.category === 'lanthanide');
      const actinides = ELEMENTS.filter((element) => element.category === 'actinide');
      expect(lanthanides.map((element) => element.number)).toEqual(
        Array.from({ length: 15 }, (_, i) => 57 + i),
      );
      expect(actinides.map((element) => element.number)).toEqual(
        Array.from({ length: 15 }, (_, i) => 89 + i),
      );
      // Each sits under the one before it: lanthanum under nothing, cerium next along.
      expect(bySymbol('La').gridColumn).toBe(bySymbol('Ac').gridColumn);
      expect(bySymbol('Lu').gridColumn - bySymbol('La').gridColumn).toBe(14);
    });

    it('has a plausible mass for every element, rising with a few known exceptions', () => {
      for (const element of ELEMENTS) {
        const mass = Number(element.mass);
        expect(Number.isFinite(mass)).toBe(true);
        // No nucleus is lighter than its protons or much past 2.6 times them.
        expect(mass).toBeGreaterThanOrEqual(element.number);
        expect(mass).toBeLessThan(element.number * 2.7);
        if (element.massNumberOnly) expect(element.mass).toMatch(/^\d+$/);
        else expect(element.mass).toMatch(/^\d+\.\d+$/);
      }
      // The pairs where the heavier element comes first, among those with a
      // standard atomic weight: the famous reversals, and no others.
      const reversals: string[] = [];
      for (let i = 1; i < ELEMENTS.length; i++) {
        const before = ELEMENTS[i - 1];
        const after = ELEMENTS[i];
        if (before.massNumberOnly || after.massNumberOnly) continue;
        if (Number(after.mass) < Number(before.mass)) {
          reversals.push(`${before.symbol}>${after.symbol}`);
        }
      }
      expect(reversals).toEqual(['Ar>K', 'Co>Ni', 'Te>I', 'Th>Pa']);
    });

    it('marks a mass number only where there is no standard atomic weight', () => {
      const marked = ELEMENTS.filter((element) => element.massNumberOnly).map(
        (element) => element.symbol,
      );
      expect(marked.slice(0, 8)).toEqual(['Tc', 'Pm', 'Po', 'At', 'Rn', 'Fr', 'Ra', 'Ac']);
      // Thorium, protactinium and uranium have one; everything after does not.
      for (const symbol of ['Th', 'Pa', 'U', 'Bi'])
        expect(bySymbol(symbol).massNumberOnly).toBe(false);
      for (const element of ELEMENTS.filter((entry) => entry.number >= 93)) {
        expect(element.massNumberOnly).toBe(true);
      }
      expect(marked).toHaveLength(8 + 26);
    });

    it('gets the well-known elements right', () => {
      const known: [number, string, string, string, number | null, number, ChemicalElement['category'], string][] = [
        [1, 'H', 'Hydrogen', '1.008', 1, 1, 'reactive-non-metal', 'gas'],
        [2, 'He', 'Helium', '4.0026', 18, 1, 'noble-gas', 'gas'],
        [3, 'Li', 'Lithium', '6.94', 1, 2, 'alkali-metal', 'solid'],
        [6, 'C', 'Carbon', '12.011', 14, 2, 'reactive-non-metal', 'solid'],
        [7, 'N', 'Nitrogen', '14.007', 15, 2, 'reactive-non-metal', 'gas'],
        [8, 'O', 'Oxygen', '15.999', 16, 2, 'reactive-non-metal', 'gas'],
        [11, 'Na', 'Sodium', '22.990', 1, 3, 'alkali-metal', 'solid'],
        [12, 'Mg', 'Magnesium', '24.305', 2, 3, 'alkaline-earth-metal', 'solid'],
        [13, 'Al', 'Aluminium', '26.982', 13, 3, 'post-transition-metal', 'solid'],
        [14, 'Si', 'Silicon', '28.085', 14, 3, 'metalloid', 'solid'],
        [17, 'Cl', 'Chlorine', '35.45', 17, 3, 'halogen', 'gas'],
        [19, 'K', 'Potassium', '39.098', 1, 4, 'alkali-metal', 'solid'],
        [20, 'Ca', 'Calcium', '40.078', 2, 4, 'alkaline-earth-metal', 'solid'],
        [26, 'Fe', 'Iron', '55.845', 8, 4, 'transition-metal', 'solid'],
        [29, 'Cu', 'Copper', '63.546', 11, 4, 'transition-metal', 'solid'],
        [30, 'Zn', 'Zinc', '65.38', 12, 4, 'transition-metal', 'solid'],
        [35, 'Br', 'Bromine', '79.904', 17, 4, 'halogen', 'liquid'],
        [47, 'Ag', 'Silver', '107.87', 11, 5, 'transition-metal', 'solid'],
        [50, 'Sn', 'Tin', '118.71', 14, 5, 'post-transition-metal', 'solid'],
        [53, 'I', 'Iodine', '126.90', 17, 5, 'halogen', 'solid'],
        [74, 'W', 'Tungsten', '183.84', 6, 6, 'transition-metal', 'solid'],
        [79, 'Au', 'Gold', '196.97', 11, 6, 'transition-metal', 'solid'],
        [80, 'Hg', 'Mercury', '200.59', 12, 6, 'transition-metal', 'liquid'],
        [82, 'Pb', 'Lead', '207.2', 14, 6, 'post-transition-metal', 'solid'],
        [92, 'U', 'Uranium', '238.03', null, 7, 'actinide', 'solid'],
        [118, 'Og', 'Oganesson', '294', 18, 7, 'noble-gas', 'unknown'],
      ];
      for (const [number, symbol, name, mass, group, period, category, state] of known) {
        const element = elementByNumber(number);
        expect(element).toBeDefined();
        expect(element).toMatchObject({ number, symbol, name, mass, group, period, category, state });
      }
      expect(bySymbol('Og').massNumberOnly).toBe(true);
      expect(formatMass(bySymbol('Og'))).toBe('[294]');
      expect(formatMass(bySymbol('Ne'))).toBe('20.180');
    });

    it('names the members of the groups a student has to know', () => {
      const inGroup = (group: number) =>
        ELEMENTS.filter((element) => element.group === group).map((element) => element.symbol);
      expect(inGroup(1)).toEqual(['H', 'Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
      expect(inGroup(2)).toEqual(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);
      expect(inGroup(17)).toEqual(['F', 'Cl', 'Br', 'I', 'At', 'Ts']);
      expect(inGroup(18)).toEqual(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og']);
    });

    it('sorts the elements into categories that agree with their groups', () => {
      const symbols = (category: ChemicalElement['category']) =>
        ELEMENTS.filter((element) => element.category === category).map((element) => element.symbol);
      expect(symbols('alkali-metal')).toEqual(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
      expect(symbols('alkaline-earth-metal')).toEqual(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);
      expect(symbols('halogen')).toEqual(['F', 'Cl', 'Br', 'I', 'At', 'Ts']);
      expect(symbols('noble-gas')).toEqual(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og']);
      expect(symbols('metalloid')).toEqual(['B', 'Si', 'Ge', 'As', 'Sb', 'Te']);
      expect(symbols('reactive-non-metal')).toEqual(['H', 'C', 'N', 'O', 'P', 'S', 'Se']);
      for (const element of ELEMENTS.filter((entry) => entry.category === 'transition-metal')) {
        expect(element.group).toBeGreaterThanOrEqual(3);
        expect(element.group).toBeLessThanOrEqual(12);
      }
      for (const category of CATEGORY_ORDER) {
        expect(CATEGORY_LABELS[category]).toBeTruthy();
        expect(symbols(category).length).toBeGreaterThan(0);
      }
      expect(CATEGORY_ORDER).toHaveLength(Object.keys(CATEGORY_LABELS).length);
    });

    it('knows which elements are not solid at room temperature', () => {
      const withState = (state: ChemicalElement['state']) =>
        ELEMENTS.filter((element) => element.state === state).map((element) => element.symbol);
      expect(withState('liquid')).toEqual(['Br', 'Hg']);
      expect(withState('gas')).toEqual([
        'H',
        'He',
        'N',
        'O',
        'F',
        'Ne',
        'Cl',
        'Ar',
        'Kr',
        'Xe',
        'Rn',
      ]);
      expect(withState('unknown').every((symbol) => bySymbol(symbol).number >= 104)).toBe(true);
    });
  });

  describe('naming a group', () => {
    it('gives the GCSE number beside the IUPAC one where they differ', () => {
      expect(groupLabel(bySymbol('Na'))).toBe('1');
      expect(groupLabel(bySymbol('Mg'))).toBe('2');
      expect(groupLabel(bySymbol('Fe'))).toBe('8');
      expect(groupLabel(bySymbol('Al'))).toBe('13 (Group 3 at GCSE)');
      expect(groupLabel(bySymbol('Cl'))).toBe('17 (Group 7 at GCSE)');
      expect(groupLabel(bySymbol('Ne'))).toBe('18 (Group 0 at GCSE)');
      expect(groupLabel(bySymbol('U'))).toBe('None (f-block)');
    });
  });

  describe('searching the table', () => {
    const matches = (query: string) =>
      ELEMENTS.filter((element) => matchesElementQuery(element, query)).map(
        (element) => element.symbol,
      );

    it('matches everything for an empty search', () => {
      expect(matches('')).toHaveLength(118);
      expect(matches('   ')).toHaveLength(118);
    });

    it('matches an atomic number exactly', () => {
      expect(matches('8')).toEqual(['O']);
      expect(matches('118')).toEqual(['Og']);
      expect(matches('0')).toEqual([]);
    });

    it('matches a symbol or the start of a name for one or two letters', () => {
      expect(matches('fe')).toEqual(['Fe', 'Fm']);
      expect(matches('K')).toEqual(['K', 'Kr']);
      expect(matches('au')).toEqual(['Au']);
    });

    it('matches part of a name, in either spelling, whatever the case', () => {
      expect(matches('Sodium')).toEqual(['Na']);
      expect(matches('ALUMINUM')).toEqual(['Al']);
      expect(matches('sulph')).toEqual(['S']);
      expect(matches('cesium')).toEqual(['Cs']);
      expect(matches('gen')).toEqual(['H', 'N', 'O', 'Rg']);
      expect(matches('zzz')).toEqual([]);
    });
  });

  describe('moving round the table with the arrow keys', () => {
    const move = (symbol: string, direction: Parameters<typeof neighbourElement>[1]) =>
      neighbourElement(bySymbol(symbol), direction).symbol;

    it('steps to the next filled cell along a row', () => {
      expect(move('H', 'right')).toBe('He');
      expect(move('He', 'left')).toBe('H');
      expect(move('Be', 'right')).toBe('B');
      expect(move('Ba', 'right')).toBe('Hf');
      expect(move('La', 'right')).toBe('Ce');
    });

    it('steps along a column, across the gap to the detached rows', () => {
      expect(move('H', 'down')).toBe('Li');
      expect(move('Fe', 'up')).toBe('Fe');
      expect(move('Fe', 'down')).toBe('Ru');
      expect(move('Y', 'down')).toBe('La');
      expect(move('La', 'down')).toBe('Ac');
      expect(move('Ce', 'up')).toBe('Rf');
      expect(move('Og', 'down')).toBe('Og');
    });

    it('stays put at an edge', () => {
      expect(move('H', 'left')).toBe('H');
      expect(move('H', 'up')).toBe('H');
      expect(move('Og', 'right')).toBe('Og');
    });

    it('can reach every element from hydrogen', () => {
      const seen = new Set<number>([1]);
      const queue = [bySymbol('H')];
      while (queue.length > 0) {
        const current = queue.pop()!;
        for (const direction of ['up', 'down', 'left', 'right'] as const) {
          const next = neighbourElement(current, direction);
          if (!seen.has(next.number)) {
            seen.add(next.number);
            queue.push(next);
          }
        }
      }
      expect(seen.size).toBe(118);
    });
  });

  describe('the symbol quiz', () => {
    /** A repeatable stand-in for Math.random. */
    function seeded(seed: number): () => number {
      let state = seed;
      return () => {
        state = (state * 1664525 + 1013904223) % 4294967296;
        return state / 4294967296;
      };
    }

    it('draws each scope from the start of the table', () => {
      expect(quizPool('first-20').map((element) => element.number)).toEqual(
        Array.from({ length: 20 }, (_, i) => i + 1),
      );
      expect(quizPool('first-36').at(-1)?.symbol).toBe('Kr');
      expect(quizPool('all')).toHaveLength(118);
      for (const scope of QUIZ_SCOPES) expect(quizPool(scope.id)).toHaveLength(scope.size);
    });

    it('picks different elements from the scope, without touching the data', () => {
      const before = ELEMENTS.map((element) => element.number);
      for (const seed of [1, 2, 3, 99]) {
        const questions = pickQuestions('first-36', 10, seeded(seed));
        expect(questions).toHaveLength(10);
        expect(new Set(questions.map((element) => element.number)).size).toBe(10);
        for (const element of questions) expect(element.number).toBeLessThanOrEqual(36);
      }
      expect(ELEMENTS.map((element) => element.number)).toEqual(before);
    });

    it('asks the whole scope when it is smaller than the round', () => {
      const questions = pickQuestions('first-20', 50, seeded(7));
      expect(questions.map((element) => element.number).sort((a, b) => a - b)).toEqual(
        Array.from({ length: 20 }, (_, i) => i + 1),
      );
      expect(pickQuestions('all', Infinity, seeded(7))).toHaveLength(118);
      expect(pickQuestions('first-20', 0, seeded(7))).toHaveLength(1);
    });

    it('shuffles, and the same random numbers give the same round', () => {
      const first = pickQuestions('all', 118, seeded(5)).map((element) => element.number);
      const again = pickQuestions('all', 118, seeded(5)).map((element) => element.number);
      expect(first).toEqual(again);
      expect(first).not.toEqual(ELEMENTS.map((element) => element.number));
      // A generator that returns 1 (which Math.random never does) stays in range.
      expect(pickQuestions('first-20', 20, () => 1)).toHaveLength(20);
    });

    it('shuffles a copy and leaves the list it was given alone', () => {
      const list = [1, 2, 3, 4, 5, 6, 7, 8];
      const mixed = shuffled(list, seeded(11));
      expect(list).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect([...mixed].sort((a, b) => a - b)).toEqual(list);
      expect(mixed).not.toEqual(list);
      expect(shuffled([], seeded(1))).toEqual([]);
    });

    it('shows the symbol and wants the name, or the reverse', () => {
      const iron = bySymbol('Fe');
      expect(quizPrompt(iron, 'symbol-to-name')).toBe('Fe');
      expect(quizAnswer(iron, 'symbol-to-name')).toBe('Iron');
      expect(quizPrompt(iron, 'name-to-symbol')).toBe('Iron');
      expect(quizAnswer(iron, 'name-to-symbol')).toBe('Fe');
    });

    it('accepts a name whatever the case or spacing', () => {
      const sodium = bySymbol('Na');
      expect(checkAnswer(sodium, 'symbol-to-name', 'sodium')).toBe(true);
      expect(checkAnswer(sodium, 'symbol-to-name', '  SODIUM ')).toBe(true);
      expect(checkAnswer(sodium, 'symbol-to-name', 'Sodum')).toBe(false);
      expect(checkAnswer(sodium, 'symbol-to-name', 'Na')).toBe(false);
      expect(checkAnswer(sodium, 'symbol-to-name', '')).toBe(false);
      expect(checkAnswer(sodium, 'symbol-to-name', '   ')).toBe(false);
    });

    it('accepts both spellings of aluminium, caesium and sulfur', () => {
      for (const [symbol, spellings] of [
        ['Al', ['aluminium', 'Aluminum', 'ALUMINIUM']],
        ['Cs', ['caesium', 'Cesium']],
        ['S', ['sulfur', 'Sulphur', 'SULPHUR']],
      ] as const) {
        for (const spelling of spellings) {
          expect(checkAnswer(bySymbol(symbol), 'symbol-to-name', spelling)).toBe(true);
        }
      }
      // The other spelling belongs to that element only.
      expect(checkAnswer(bySymbol('Si'), 'symbol-to-name', 'sulphur')).toBe(false);
    });

    it('accepts a symbol in either case, and nothing but the symbol', () => {
      const gold = bySymbol('Au');
      expect(checkAnswer(gold, 'name-to-symbol', 'Au')).toBe(true);
      expect(checkAnswer(gold, 'name-to-symbol', 'au')).toBe(true);
      expect(checkAnswer(gold, 'name-to-symbol', ' AU ')).toBe(true);
      expect(checkAnswer(gold, 'name-to-symbol', 'Ag')).toBe(false);
      expect(checkAnswer(gold, 'name-to-symbol', 'Gold')).toBe(false);
      expect(checkAnswer(gold, 'name-to-symbol', '')).toBe(false);
    });

    it("marks every element's own answer right in both directions", () => {
      for (const element of ELEMENTS) {
        for (const direction of ['symbol-to-name', 'name-to-symbol'] as const) {
          expect(checkAnswer(element, direction, quizAnswer(element, direction))).toBe(true);
        }
      }
    });

    it('keeps the score, the streak and what was missed', () => {
      let tally = EMPTY_TALLY;
      tally = recordAnswer(tally, bySymbol('H'), true);
      tally = recordAnswer(tally, bySymbol('He'), true);
      expect(tally).toMatchObject({ correct: 2, asked: 2, streak: 2, bestStreak: 2, missed: [] });
      tally = recordAnswer(tally, bySymbol('Li'), false);
      expect(tally).toMatchObject({ correct: 2, asked: 3, streak: 0, bestStreak: 2, missed: [3] });
      tally = recordAnswer(tally, bySymbol('Be'), true);
      tally = recordAnswer(tally, bySymbol('B'), false);
      expect(tally).toMatchObject({ correct: 3, asked: 5, streak: 0, bestStreak: 2, missed: [3, 5] });
      expect(EMPTY_TALLY.missed).toEqual([]);
    });
  });
});

describe('ported from the site: physics equations', () => {
  function byId(id: string): PhysicsEquation {
    const equation = PHYSICS_EQUATIONS.find((entry) => entry.id === id);
    if (!equation) throw new Error(`no equation ${id}`);
    return equation;
  }

  const ids = (equations: PhysicsEquation[]) => equations.map((equation) => equation.id);

  describe('the equation data', () => {
    it('has between 90 and 130 equations', () => {
      expect(PHYSICS_EQUATIONS.length).toBeGreaterThanOrEqual(90);
      expect(PHYSICS_EQUATIONS.length).toBeLessThanOrEqual(130);
    });

    it('gives every equation its own id, written as a slug', () => {
      expect(new Set(ids([...PHYSICS_EQUATIONS])).size).toBe(PHYSICS_EQUATIONS.length);
      for (const equation of PHYSICS_EQUATIONS)
        expect(equation.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    it('does not list the same equation twice under different names', () => {
      const written = PHYSICS_EQUATIONS.map((equation) => equation.equation.replace(/\s+/g, ''));
      expect(new Set(written).size).toBe(written.length);
      const names = PHYSICS_EQUATIONS.map((equation) => equation.name.toLowerCase());
      expect(new Set(names).size).toBe(names.length);
    });

    it('explains at least two symbols for every equation, each with a meaning and a unit', () => {
      for (const equation of PHYSICS_EQUATIONS) {
        expect(equation.symbols.length).toBeGreaterThanOrEqual(2);
        const symbols = equation.symbols.map((entry) => entry.symbol);
        expect(new Set(symbols).size).toBe(symbols.length);
        for (const entry of equation.symbols) {
          expect(entry.symbol.trim()).not.toBe('');
          expect(entry.meaning.trim()).not.toBe('');
          expect(entry.unit.trim()).not.toBe('');
        }
      }
    });

    it('uses every symbol it explains in the equation itself', () => {
      for (const equation of PHYSICS_EQUATIONS) {
        const written = equation.equation.replace(/\s+/g, '');
        for (const entry of equation.symbols) {
          for (const symbol of entry.symbol.split(',')) {
            expect(written).toContain(
              symbol.replace(/\s+/g, ''),
            );
          }
        }
      }
    });

    it('writes every equation as an equation, with a name and a known level', () => {
      for (const equation of PHYSICS_EQUATIONS) {
        expect(equation.equation).toMatch(/[=≈]/);
        expect(equation.name.trim()).not.toBe('');
        expect(Object.keys(LEVEL_LABELS)).toContain(equation.level);
      }
    });

    it('has equations in every topic, and a label for each', () => {
      expect(new Set(TOPIC_ORDER).size).toBe(TOPIC_ORDER.length);
      expect([...TOPIC_ORDER].sort()).toEqual(Object.keys(TOPIC_LABELS).sort());
      for (const topic of TOPIC_ORDER) {
        const count = PHYSICS_EQUATIONS.filter((equation) => equation.topic === topic).length;
        expect(count).toBeGreaterThan(0);
      }
      for (const equation of PHYSICS_EQUATIONS) expect(TOPIC_ORDER).toContain(equation.topic);
    });

    it('covers both courses', () => {
      const count = (level: PhysicsEquation['level']) =>
        PHYSICS_EQUATIONS.filter((equation) => equation.level === level).length;
      expect(count('both')).toBeGreaterThan(20);
      expect(count('a-level')).toBeGreaterThan(40);
      expect(count('gcse') + count('both')).toBeGreaterThan(25);
    });

    it('makes no claim about any exam board', () => {
      const text = JSON.stringify(PHYSICS_EQUATIONS);
      expect(text).not.toMatch(/\b(AQA|OCR|Edexcel|WJEC|Eduqas|CCEA|Pearson)\b/i);
    });

    it('writes the well-known equations correctly', () => {
      expect(byId('newton-second-law').equation).toBe('F = m a');
      expect(byId('kinetic-energy').equation).toBe('Eₖ = ½ m v²');
      expect(byId('wave-speed').equation).toBe('v = f λ');
      expect(byId('potential-difference-current-resistance').equation).toBe('V = I R');
      expect(byId('suvat-s').equation).toBe('s = u t + ½ a t²');
      expect(byId('de-broglie-wavelength').equation).toContain('λ = h / p');
      expect(byId('mass-energy').equation).toBe('E = m c²');
      expect(byId('newtons-law-of-gravitation').equation).toBe('F = G m₁ m₂ / r²');
      expect(byId('newton-second-law').symbols).toEqual([
        { symbol: 'F', meaning: 'resultant force', unit: 'N' },
        { symbol: 'm', meaning: 'mass', unit: 'kg' },
        { symbol: 'a', meaning: 'acceleration', unit: 'm/s²' },
      ]);
    });
  });

  describe('filtering the equations', () => {
    it('shows everything with no filter on', () => {
      expect(filterEquations(PHYSICS_EQUATIONS, NO_FILTER)).toHaveLength(PHYSICS_EQUATIONS.length);
      expect(isFiltered(NO_FILTER)).toBe(false);
      expect(isFiltered({ ...NO_FILTER, query: '   ' })).toBe(false);
      expect(isFiltered({ ...NO_FILTER, query: 'force' })).toBe(true);
      expect(isFiltered({ ...NO_FILTER, level: 'gcse' })).toBe(true);
      expect(isFiltered({ ...NO_FILTER, topic: 'waves' })).toBe(true);
    });

    it('shows an equation used in both courses under either level', () => {
      const gcse = filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, level: 'gcse' });
      const aLevel = filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, level: 'a-level' });
      expect(gcse.every((equation) => equation.level !== 'a-level')).toBe(true);
      expect(aLevel.every((equation) => equation.level !== 'gcse')).toBe(true);
      expect(ids(gcse)).toContain('newton-second-law');
      expect(ids(aLevel)).toContain('newton-second-law');
      expect(ids(gcse)).not.toContain('suvat-s');
      expect(ids(aLevel)).toContain('suvat-s');
      expect(ids(gcse)).toContain('magnification');
      expect(ids(aLevel)).not.toContain('magnification');
      expect(gcse.length).toBeLessThan(PHYSICS_EQUATIONS.length);
      expect(matchesLevel(byId('magnification'), 'all')).toBe(true);
    });

    it('narrows to one topic', () => {
      const waves = filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, topic: 'waves' });
      expect(waves.length).toBeGreaterThan(0);
      expect(waves.every((equation) => equation.topic === 'waves')).toBe(true);
      const total = TOPIC_ORDER.reduce(
        (sum, topic) => sum + filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, topic }).length,
        0,
      );
      expect(total).toBe(PHYSICS_EQUATIONS.length);
    });

    it('searches names, meanings and topics in any case and any word order', () => {
      const search = (query: string) =>
        ids(filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, query }));
      expect(search('hooke')).toEqual(['hookes-law']);
      expect(search('HOOKE')).toEqual(['hookes-law']);
      expect(search('energy kinetic')).toContain('kinetic-energy');
      expect(search('wavelength')).toContain('wave-speed');
      expect(search('wavelength')).toContain('de-broglie-wavelength');
      expect(search('spring constant')).toEqual(
        expect.arrayContaining(['hookes-law', 'elastic-potential-energy', 'mass-spring-period']),
      );
      expect(search('capacitors')).toEqual(
        ids(filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, topic: 'capacitors' })),
      );
      expect(search('no such thing')).toEqual([]);
    });

    it('reads one or two characters as a symbol, capitals included', () => {
      const search = (query: string) =>
        ids(filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, query }));
      expect(search('λ')).toEqual(expect.arrayContaining(['wave-speed', 'photon-energy-wavelength']));
      expect(search('λ')).not.toContain('newton-second-law');
      expect(search('F')).toContain('newton-second-law');
      expect(search('F')).not.toContain('wave-speed');
      expect(search('f')).toContain('wave-speed');
      expect(search('f')).not.toContain('newton-second-law');
      // A subscripted pair is two symbols.
      expect(search('m₁')).toContain('newtons-law-of-gravitation');
      expect(matchesEquationQuery(byId('wave-speed'), 'f λ')).toBe(true);
      expect(matchesEquationQuery(byId('wave-speed'), 'f Q')).toBe(false);
    });

    it('applies level, topic and search together', () => {
      const found = filterEquations(PHYSICS_EQUATIONS, {
        level: 'gcse',
        topic: 'electricity',
        query: 'power',
      });
      expect(found.length).toBeGreaterThan(0);
      for (const equation of found) {
        expect(equation.topic).toBe('electricity');
        expect(equation.level).not.toBe('a-level');
      }
      expect(ids(found)).toContain('electrical-power');
      expect(ids(found)).not.toContain('power-voltage-resistance');
    });

    it("groups by topic in the page's order and drops empty topics", () => {
      const all = groupByTopic(PHYSICS_EQUATIONS);
      expect(all.map((group) => group.topic)).toEqual(TOPIC_ORDER);
      expect(all.reduce((sum, group) => sum + group.equations.length, 0)).toBe(
        PHYSICS_EQUATIONS.length,
      );
      const some = groupByTopic(filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, query: 'hooke' }));
      expect(some.map((group) => group.topic)).toEqual(['forces-and-motion']);
      expect(groupByTopic([])).toEqual([]);
    });
  });
});

describe('periodic table: app additions', () => {
  const symbolOf = (number: number) => ELEMENTS[number - 1].symbol;

  it('gives the ten categories ten different looks from four tones and grey', () => {
    const looks = CATEGORY_ORDER.map((category) => {
      const swatch = CATEGORY_SWATCHES[category];
      return `${swatch.hue}-${swatch.outline}`;
    });
    expect(new Set(looks).size).toBe(CATEGORY_ORDER.length);
    for (const category of CATEGORY_ORDER) {
      expect(['blue', 'green', 'amber', 'red', 'grey']).toContain(CATEGORY_SWATCHES[category].hue);
    }
  });

  it('lights what the search and the category both allow', () => {
    expect(elementsMatching('', null)).toHaveLength(118);
    expect(elementsMatching('', 'noble-gas').map((element) => element.symbol)).toEqual([
      'He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Og',
    ]);
    expect(elementsMatching('ne', 'noble-gas').map((element) => element.symbol)).toEqual(['Ne']);
    expect(elementsMatching('26', null).map((element) => element.symbol)).toEqual(['Fe']);
    expect(elementsMatching('zzz', null)).toEqual([]);
  });

  it('moves the selection to the first match only when the selected one stops matching', () => {
    expect(selectionAfterSearch('', null, 5)).toBe(5);
    expect(symbolOf(selectionAfterSearch('iron', null, 1))).toBe('Fe');
    // Carbon matches "c" already, so it stays.
    expect(selectionAfterSearch('c', null, 6)).toBe(6);
    expect(selectionAfterSearch('zzz', null, 6)).toBe(6);
    expect(symbolOf(selectionAfterSearch('o', 'noble-gas', 1))).toBe('Og');
  });

  it('words the status line as the site does', () => {
    expect(matchSummary(false, 118)).toBe('');
    expect(matchSummary(true, 0)).toBe('No element matches that');
    expect(matchSummary(true, 7)).toBe('7 of 118 highlighted');
  });

  it('labels a cell and lists its facts', () => {
    const iron = elementByNumber(26)!;
    expect(elementLabel(iron)).toBe('Iron, symbol Fe, atomic number 26, relative atomic mass 55.845, transition metal');
    expect(elementLabel(elementByNumber(43)!)).toContain('mass number of its longest-lived isotope 97');
    expect(elementFacts(iron)).toEqual([
      ['Atomic number', '26'],
      ['Atomic mass', '55.845'],
      ['Group', '8'],
      ['Period', '4'],
      ['Category', 'Transition metal'],
      ['State', 'Solid'],
    ]);
    expect(elementFacts(elementByNumber(43)!)[1]).toEqual(['Mass number', '[97]']);
    expect(elementFacts(elementByNumber(17)!)[2]).toEqual(['Group', '17 (Group 7 at GCSE)']);
  });

  it('names the whole-set length after the pool', () => {
    expect(quizLengthLabel(10, 'first-20')).toBe('10 questions');
    expect(quizLengthLabel(Infinity, 'first-36')).toBe('All 36');
    expect(quizLengthLabel(Infinity, 'all')).toBe('All 118');
  });

  it('plays a round: marks, ignores blanks and repeats, and lists the misses', () => {
    const questions = [elementByNumber(1)!, elementByNumber(2)!, elementByNumber(3)!];
    let round = startRound(questions);
    expect(currentQuestion(round)?.symbol).toBe('H');
    expect(markRound(round, 'symbol-to-name', '   ')).toBe(round);
    // Moving on before an answer does nothing.
    expect(advanceRound(round)).toBe(round);

    round = markRound(round, 'symbol-to-name', ' HYDROGEN ');
    expect(round.marked).toEqual({ correct: true, given: 'HYDROGEN' });
    // A second answer to the same question is not counted.
    expect(markRound(round, 'symbol-to-name', 'wrong')).toBe(round);
    round = advanceRound(round);

    round = markRound(round, 'symbol-to-name', 'neon');
    expect(round.marked?.correct).toBe(false);
    round = advanceRound(round);

    round = markRound(round, 'name-to-symbol', 'li');
    expect(round.marked?.correct).toBe(true);
    round = advanceRound(round);

    expect(roundFinished(round)).toBe(true);
    expect(currentQuestion(round)).toBeNull();
    expect(markRound(round, 'symbol-to-name', 'x')).toBe(round);
    expect(round.tally).toEqual({ correct: 2, asked: 3, streak: 1, bestStreak: 1, missed: [2] });
    expect(missedElements(round.tally).map((element) => element.symbol)).toEqual(['He']);
  });

  it('marks every element right in both directions with its own answer', () => {
    for (const element of ELEMENTS) {
      let round = markRound(startRound([element]), 'symbol-to-name', element.name.toUpperCase());
      expect(round.tally.correct).toBe(1);
      round = markRound(startRound([element]), 'name-to-symbol', element.symbol);
      expect(round.tally.correct).toBe(1);
      for (const spelling of element.alternativeNames) {
        expect(checkAnswer(element, 'symbol-to-name', spelling)).toBe(true);
      }
    }
  });
});

describe('physics equations: app additions', () => {
  it('lists the three levels and the board note', () => {
    expect(LEVELS.map((level) => level.id)).toEqual(['all', 'gcse', 'a-level']);
    expect(BOARD_NOTE).toMatch(/equation sheet/);
  });

  it('tells a quantity written in words from a symbol', () => {
    expect(isWordSymbol('useful output energy')).toBe(true);
    expect(isWordSymbol('efficiency')).toBe(true);
    expect(isWordSymbol('F')).toBe(false);
    expect(isWordSymbol('m₁, m₂')).toBe(false);
    expect(isWordSymbol('Eₖ')).toBe(false);
  });

  it('puts the applied filters into words', () => {
    expect(appliedFilters(NO_FILTER)).toEqual([]);
    expect(appliedFilters({ level: 'gcse', topic: 'waves', query: ' lens ' })).toEqual([
      'GCSE',
      'Waves and optics',
      'matching "lens"',
    ]);
  });
});

describe('equation typesetting', () => {
  /** The tree as a short string, to compare shapes. */
  function show(nodes: MathNode[]): string {
    return nodes
      .map((node): string => {
        switch (node.k) {
          case 'id':
            return node.upright ? node.v : `<i>${node.v}</i>`;
          case 'word':
          case 'num':
          case 'op':
          case 'text':
            return node.v;
          case 'space':
            return ' ';
          case 'group':
            return `(${show(node.body)})`;
          case 'sqrt':
            return `sqrt[${show(node.body)}]`;
          case 'frac':
            return `{${show(node.num)} over ${show(node.den)}}`;
          case 'script':
            return `${show([node.base])}${node.sup ? `^[${show(node.sup)}]` : ''}${node.sub !== undefined ? `_[${node.sub}]` : ''}`;
        }
      })
      .join('');
  }

  // Stacking drops the space before a numerator; the renderer spaces the = itself.
  it('italicises single letters and stacks a fraction', () => {
    expect(show(layoutMath('v = s / t'))).toBe('<i>v</i> ={<i>s</i> over <i>t</i>}');
    expect(show(layoutMath('v = s / t', true))).toBe('<i>v</i> = <i>s</i> / <i>t</i>');
  });

  it('draws Unicode scripts as real ones and ½ as a fraction', () => {
    expect(show(layoutMath('E = m c²'))).toBe('<i>E</i> = <i>m</i> <i>c</i>^[2]');
    expect(show(layoutMath('Eₖ = ½ m v²'))).toBe('<i>E</i>_[k] = {1 over 2} <i>m</i> <i>v</i>^[2]');
    expect(show(layoutMath('F = G m₁ m₂ / r²'))).toBe('<i>F</i> ={<i>G</i> <i>m</i>_[1] <i>m</i>_[2] over <i>r</i>^[2]}');
  });

  it('keeps Δ and π upright, words upright, and reads T½ as a subscript', () => {
    expect(show(parse('a = Δv / t'))).toBe('<i>a</i> = Δ<i>v</i> / <i>t</i>');
    expect(show(parse('T = 2π √(m / k)'))).toBe('<i>T</i> = 2π sqrt[<i>m</i> / <i>k</i>]');
    expect(show(parse('T½ = ln 2 / λ'))).toBe('<i>T</i>_[½] = ln 2 / <i>λ</i>');
  });

  it('sets every equation and symbol on the site without losing a character', () => {
    const letters = (text: string) => Array.from(text.replace(/[^A-Za-zͰ-Ͽ0-9]/g, '')).sort().join('');
    const shown = (nodes: MathNode[]): string =>
      nodes
        .map((node): string => {
          switch (node.k) {
            case 'group':
            case 'sqrt':
              return shown(node.body);
            case 'frac':
              return node.inlineText === '½' ? '' : node.inlineText === '1/3' ? '' : shown(node.num) + shown(node.den);
            case 'script':
              return shown([node.base]) + (node.sup ? shown(node.sup) : '') + (node.sub ?? '');
            case 'space':
              return '';
            default:
              return node.v;
          }
        })
        .join('');
    const plain = (text: string) =>
      text
        .replace(/[½⅓]/g, '')
        .normalize('NFKC');
    for (const equation of PHYSICS_EQUATIONS) {
      for (const text of [equation.equation, ...equation.symbols.map((entry) => entry.symbol)]) {
        expect(letters(plain(shown(layoutMath(text))))).toBe(letters(plain(text)));
      }
    }
  });
});
