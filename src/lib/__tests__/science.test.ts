import { elementTint } from '../periodic-colors';
import { CATEGORY_ORDER, ELEMENTS, checkAnswer, matchesElementQuery, quizPool } from '../periodic-table';
import { filterEquations, NO_FILTER, PHYSICS_EQUATIONS } from '../physics-equations';
import { equationSheet } from '../physics-sheet';

describe('periodic table', () => {
  it('has all 118 elements and a tint for every category', () => {
    expect(ELEMENTS).toHaveLength(118);
    for (const category of CATEGORY_ORDER) {
      expect(elementTint(category, 'light').fill).toMatch(/^hsl\(/);
      expect(elementTint(category, 'dark').fill).not.toBe(elementTint(category, 'light').fill);
    }
  });

  it('finds elements and marks quiz answers', () => {
    const iron = ELEMENTS.find((element) => element.symbol === 'Fe')!;
    expect(matchesElementQuery(iron, 'iron')).toBe(true);
    expect(matchesElementQuery(iron, 'gold')).toBe(false);
    expect(quizPool('first-20')).toHaveLength(20);
    expect(checkAnswer(iron, 'symbol-to-name', ' Iron ')).toBe(true);
  });
});

describe('physics equations', () => {
  it('filters and prints a sheet', () => {
    expect(filterEquations(PHYSICS_EQUATIONS, NO_FILTER)).toHaveLength(PHYSICS_EQUATIONS.length);
    const gcse = filterEquations(PHYSICS_EQUATIONS, { ...NO_FILTER, level: 'gcse' });
    expect(gcse.length).toBeLessThan(PHYSICS_EQUATIONS.length);
    const sheet = equationSheet(gcse.slice(0, 2), ['GCSE']);
    expect(sheet.startsWith('Physics equations (GCSE)')).toBe(true);
    expect(sheet).toContain(gcse[0].equation);
  });
});
