
import {
  BALLOONS_CEILING,
  BALLOONS_CENTS_PER_PUMP,
  BALLOONS_COLOURS,
  BALLOONS_COUNT,
  BALLOONS_MAX_PUMPS,
  BALLOONS_OPTIMAL_MEAN_CENTS,
  BALLOONS_PER_COLOUR,
  balloonsExpectedCents,
  balloonsOptimalPumps,
  burstBalloon,
  collectBalloon,
  formatCents,
  generateBalloons,
  summariseBalloons,
  totalCents,
} from '../drills/balloons';

/** Deterministic generator, so a failing case can be reproduced from its seed. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('generateBalloons', () => {
  it('splits the balloon count evenly across the colours', () => {
    // BALLOONS_PER_COLOUR is a division and the dealer is a modulo; they only
    // agree, and the ceiling only stays whole, while the count divides.
    expect(BALLOONS_COUNT % BALLOONS_COLOURS.length).toBe(0);
    expect(Number.isInteger(BALLOONS_PER_COLOUR)).toBe(true);
  });

  it("deals thirty nine balloons, thirteen of each colour, bursting inside the colour's range", () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const run = generateBalloons(seeded(seed));
      expect(run).toHaveLength(BALLOONS_COUNT);
      for (const colour of BALLOONS_COLOURS) {
        const mine = run.filter((trial) => trial.colour === colour);
        expect(mine).toHaveLength(BALLOONS_PER_COLOUR);
        for (const trial of mine) {
          expect(trial.burstAt).toBeGreaterThanOrEqual(1);
          expect(trial.burstAt).toBeLessThanOrEqual(BALLOONS_MAX_PUMPS[colour]);
          expect(Number.isInteger(trial.burstAt)).toBe(true);
        }
      }
    }
  });

  it('shuffles the colours rather than dealing them in blocks', () => {
    const run = generateBalloons(seeded(7));
    const firstThird = run.slice(0, BALLOONS_PER_COLOUR).map((trial) => trial.colour);
    expect(new Set(firstThird).size).toBeGreaterThan(1);
  });

  it('reaches both ends of every range over enough runs', () => {
    const seen: Record<string, Set<number>> = {};
    for (const colour of BALLOONS_COLOURS) seen[colour] = new Set();
    for (let seed = 0; seed < 400; seed += 1) {
      for (const trial of generateBalloons(seeded(seed))) seen[trial.colour].add(trial.burstAt);
    }
    for (const colour of BALLOONS_COLOURS) {
      expect(seen[colour].has(1)).toBe(true);
      expect(seen[colour].has(BALLOONS_MAX_PUMPS[colour])).toBe(true);
    }
  });

  it('is reproducible from its seed', () => {
    expect(generateBalloons(seeded(3))).toEqual(generateBalloons(seeded(3)));
  });
});

describe('expected value', () => {
  it('peaks at half the range for every colour', () => {
    for (const colour of BALLOONS_COLOURS) {
      const max = BALLOONS_MAX_PUMPS[colour];
      expect(balloonsOptimalPumps(max)).toBe(max / 2);
    }
  });

  it('pays nothing for no pumps or for pumping past the range', () => {
    expect(balloonsExpectedCents(32, 0)).toBe(0);
    expect(balloonsExpectedCents(32, 32)).toBe(0);
    expect(balloonsExpectedCents(32, 40)).toBe(0);
  });

  it("puts the optimal strategy's mean at 10, 40 and 160 cents a balloon", () => {
    expect(balloonsExpectedCents(8, 4)).toBe(10);
    expect(balloonsExpectedCents(32, 16)).toBe(40);
    expect(balloonsExpectedCents(128, 64)).toBe(160);
    expect(BALLOONS_OPTIMAL_MEAN_CENTS).toBe(BALLOONS_PER_COLOUR * (10 + 40 + 160));
  });

  it("caps the board at every balloon collected one pump short of its colour's largest burst", () => {
    let expected = 0;
    for (const colour of BALLOONS_COLOURS) {
      expected += BALLOONS_PER_COLOUR * (BALLOONS_MAX_PUMPS[colour] - 1) * BALLOONS_CENTS_PER_PUMP;
    }
    expect(BALLOONS_CEILING).toBe(expected);
    expect(BALLOONS_CEILING).toBeGreaterThan(BALLOONS_OPTIMAL_MEAN_CENTS);
  });

  it('never lets a run past the ceiling however the bursts fall', () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const run = generateBalloons(seeded(seed));
      // The best possible play with hindsight: collect on the pump before the burst.
      const outcomes = run.map((trial) =>
        trial.burstAt === 1 ? burstBalloon(trial) : collectBalloon(trial, trial.burstAt - 1),
      );
      expect(totalCents(outcomes)).toBeLessThanOrEqual(BALLOONS_CEILING);
    }
  });
});

describe('outcomes', () => {
  it('pays five cents a pump on a collect and nothing on a burst', () => {
    const trial = { colour: 'blue' as const, burstAt: 40 };
    expect(collectBalloon(trial, 12)).toEqual({
      colour: 'blue',
      pumps: 12,
      burst: false,
      cents: 60,
    });
    expect(burstBalloon(trial)).toEqual({ colour: 'blue', pumps: 40, burst: true, cents: 0 });
  });

  it('summarises each colour with the adjusted average pumps of the balloons that survived', () => {
    const outcomes = [
      collectBalloon({ colour: 'orange', burstAt: 6 }, 3),
      burstBalloon({ colour: 'orange', burstAt: 2 }),
      collectBalloon({ colour: 'orange', burstAt: 8 }, 5),
      burstBalloon({ colour: 'yellow', burstAt: 9 }),
    ];
    const [orange, yellow, blue] = summariseBalloons(outcomes);
    expect(orange).toEqual({ colour: 'orange', played: 3, bursts: 1, adjustedPumps: 4, cents: 40 });
    expect(yellow).toEqual({
      colour: 'yellow',
      played: 1,
      bursts: 1,
      adjustedPumps: null,
      cents: 0,
    });
    expect(blue).toEqual({ colour: 'blue', played: 0, bursts: 0, adjustedPumps: null, cents: 0 });
    expect(totalCents(outcomes)).toBe(40);
  });
});

describe('formatCents', () => {
  it('prints dollars and cents the way the game does', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(5)).toBe('$0.05');
    expect(formatCents(2730)).toBe('$27.30');
    expect(formatCents(10725)).toBe('$107.25');
  });
});
