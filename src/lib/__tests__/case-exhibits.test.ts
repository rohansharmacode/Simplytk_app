import {
  CASE_EXHIBIT_MAX_SCORE,
  CASE_EXHIBIT_QUESTIONS,
  CASE_EXHIBITS,
  drawCaseExhibits,
  withShuffledExhibitOptions,
} from '../interviews/case-exhibits';

describe('the exhibit bank', () => {
  it('has unique ids, four distinct options and a correct index on every exhibit', () => {
    const ids = new Set<string>();
    for (const exhibit of CASE_EXHIBITS) {
      expect(ids.has(exhibit.id)).toBe(false);
      ids.add(exhibit.id);
      expect(exhibit.options).toHaveLength(4);
      expect(new Set(exhibit.options).size).toBe(4);
      expect(exhibit.correct).toBeGreaterThanOrEqual(0);
      expect(exhibit.correct).toBeLessThan(4);
      expect(exhibit.explanation.length).toBeGreaterThan(40);
      for (const row of exhibit.rows) expect(row).toHaveLength(exhibit.columns.length);
    }
    expect(CASE_EXHIBITS.length).toBeGreaterThanOrEqual(CASE_EXHIBIT_QUESTIONS * 2);
  });

  it('covers all three skills', () => {
    const skills = new Set(CASE_EXHIBITS.map((e) => e.skill));
    expect([...skills].sort()).toEqual(['compute', 'insight', 'judgment']);
  });

  it('does not cluster the right answer in one slot', () => {
    const counts = [0, 0, 0, 0];
    for (const exhibit of CASE_EXHIBITS) counts[exhibit.correct] += 1;
    // The draw shuffles anyway; this guards the hand-written bank itself.
    for (const count of counts) expect(count).toBeLessThan(CASE_EXHIBITS.length * 0.6);
  });

  it('keeps the arithmetic the explanations rely on honest', () => {
    const byId = new Map(CASE_EXHIBITS.map((e) => [e.id, e]));
    // Profit by region: revenue times margin.
    const region = byId.get('region-profit')!;
    const profit = region.rows.map((row) => [
      row[0],
      (row[1] as number) * parseFloat(String(row[2])),
    ]);
    const best = profit.sort((a, b) => (b[1] as number) - (a[1] as number))[0][0];
    expect(region.options[region.correct]).toContain(String(best));
    // Price test: profit at each price with a £6 unit cost.
    const price = byId.get('price-test')!;
    const profits = price.rows.map(
      (row) => (parseFloat(String(row[0]).slice(1)) - 6) * (row[1] as number),
    );
    const max = profits.indexOf(Math.max(...profits));
    expect(price.options[price.correct]).toBe(String(price.rows[max][0]));
    // Capacity: shifts x hours x days x rate.
    const capacity = byId.get('capacity')!;
    expect(2 * 8 * 300 * 50).toBe(240_000);
    expect(capacity.options[capacity.correct]).toContain('240,000');
    // Payback ramp: cumulative savings reach 12 at the end of year three.
    const ramp = byId.get('payback-ramp')!;
    let cumulative = 0;
    let year = 0;
    for (const row of ramp.rows) {
      year += 1;
      cumulative += row[1] as number;
      if (cumulative >= 12) break;
    }
    expect(year).toBe(3);
    expect(ramp.options[ramp.correct]).toBe('3 years');
  });
});

describe('drawCaseExhibits', () => {
  it('has the maximum the score registry repeats as a literal', () => {
    expect(CASE_EXHIBIT_MAX_SCORE).toBe(10);
  });

  it('draws distinct exhibits and remaps the correct option when it shuffles', () => {
    const run = drawCaseExhibits(CASE_EXHIBIT_QUESTIONS, () => 0.37);
    expect(new Set(run.map((e) => e.id)).size).toBe(CASE_EXHIBIT_QUESTIONS);
    for (const drawn of run) {
      const original = CASE_EXHIBITS.find((e) => e.id === drawn.id)!;
      expect(drawn.options[drawn.correct]).toBe(original.options[original.correct]);
    }
  });

  it('puts the right answer in every slot across shuffles', () => {
    const exhibit = CASE_EXHIBITS[0];
    const slots = new Set<number>();
    let seed = 1;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 200; i += 1) slots.add(withShuffledExhibitOptions(exhibit, random).correct);
    expect(slots.size).toBe(4);
  });
});
