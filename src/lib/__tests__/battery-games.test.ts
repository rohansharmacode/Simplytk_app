
import {
  balloonBurstAt,
  balloonOptimalPumps,
  BALLOON_MAX_PUMPS,
  BALLOON_PENCE_PER_PUMP,
  CODE_LENGTH,
  CODE_OPTIONS,
  consistentFigures,
  evaluateExpression,
  figuresEqual,
  generateCodeCompare,
  generateNBack,
  generateNumberBox,
  indicatorWindowMs,
  INDICATOR_ROUNDS,
  matchCount,
  NUMBER_BOX_SIZE,
  numberBoxSolvable,
  PATTERN_ATTRIBUTES,
  PATTERN_VALUES,
  PATTERN_MAX_GUESSES,
  randomFigure,
  generateConnect,
  generateSustained,
  ACTIVATE_POINTS_PER_ROUND,
  ACTIVATE_ROUNDS,
  BALLOON_ROUNDS,
  CODE_COMPARE_POINTS_PER_ITEM,
  CONNECT_TRIALS,
  INDICATOR_POINTS_PER_HIT,
  NBACK_N,
  NBACK_TRIALS,
  NEURO_BATTERY_CEILING,
  NEURO_CEILINGS,
  NUMBER_BOX_POINTS_PER_SOLVE,
  SUSTAINED_TRIALS,
  TRADING_BATTERY_CEILING,
  TRADING_CEILINGS,
  scoreNBack,
  scorePatternGuess,
  scoreResponses,
  WITHHOLD_DIGIT,
  type PatternFigure,
} from '../batteries/battery-games';

/**
 * The games in the batteries are only worth playing if a puzzle always has an
 * answer and the feedback that leads to it is exact. Both are checked here by
 * deriving the property a second way rather than by trusting the generator.
 */

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  for (let i = 0; i < 8; i += 1) next();
  return next;
}

describe('Number Box', () => {
  it('only ever sets a target the four numbers can actually reach', () => {
    // The generator builds forwards; this solves the puzzle from scratch.
    for (let seed = 0; seed < 150; seed += 1) {
      const puzzle = generateNumberBox(seeded(seed));
      expect(puzzle.numbers).toHaveLength(NUMBER_BOX_SIZE);
      expect(Number.isInteger(puzzle.target)).toBe(true);
      expect(numberBoxSolvable(puzzle.numbers, puzzle.target)).toBe(true);
    }
  });

  it('does the same on the harder setting', () => {
    for (let seed = 0; seed < 150; seed += 1) {
      const puzzle = generateNumberBox(seeded(seed), 'hard');
      expect(numberBoxSolvable(puzzle.numbers, puzzle.target)).toBe(true);
      expect(puzzle.target).toBeGreaterThanOrEqual(20);
    }
  });

  it('never hands out a target that is just one of the numbers', () => {
    for (let seed = 0; seed < 150; seed += 1) {
      const puzzle = generateNumberBox(seeded(seed));
      expect(puzzle.numbers).not.toContain(puzzle.target);
    }
  });

  it('solves puzzles that need division and brackets', () => {
    // (3 / (1 - 3 / 4)) === 12, which no left-to-right evaluation reaches.
    expect(numberBoxSolvable([3, 1, 3, 4], 12)).toBe(true);
    // The classic 24 from 1, 3, 4, 6: 6 / (1 - 3 / 4).
    expect(numberBoxSolvable([1, 3, 4, 6], 24)).toBe(true);
  });

  it('says no when the target really is unreachable', () => {
    expect(numberBoxSolvable([1, 1, 1, 1], 97)).toBe(false);
    expect(numberBoxSolvable([2, 2], 7)).toBe(false);
  });

  it('never divides by zero into a false positive', () => {
    // 0 is not in the generator's range, but the solver must still be safe.
    expect(numberBoxSolvable([0, 0], 1)).toBe(false);
    expect(numberBoxSolvable([5, 0], 5)).toBe(true);
  });

  it('is deterministic for a given seed', () => {
    expect(generateNumberBox(seeded(11))).toEqual(generateNumberBox(seeded(11)));
  });
});

describe('Code Compare', () => {
  const puzzles = Array.from({ length: 200 }, (_, seed) => generateCodeCompare(seeded(seed)));

  it('offers four distinct options with exactly one exact match', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.options).toHaveLength(CODE_OPTIONS);
      expect(new Set(puzzle.options).size).toBe(CODE_OPTIONS);
      expect(puzzle.options.filter((option) => option === puzzle.code)).toHaveLength(1);
      expect(puzzle.answer).toBe(puzzle.code);
    }
  });

  it('keeps every option the same length as the code', () => {
    for (const puzzle of puzzles) {
      expect(puzzle.code).toHaveLength(CODE_LENGTH);
      for (const option of puzzle.options) expect(option).toHaveLength(CODE_LENGTH);
    }
  });

  it('keeps every distractor close, so it cannot be spotted at a glance', () => {
    for (const puzzle of puzzles) {
      for (const option of puzzle.options) {
        if (option === puzzle.code) continue;
        let differences = 0;
        for (let i = 0; i < CODE_LENGTH; i += 1) {
          if (option[i] !== puzzle.code[i]) differences += 1;
        }
        // One substitution, or one transposition, which shows as two.
        expect(differences).toBeGreaterThan(0);
        expect(differences).toBeLessThanOrEqual(2);
      }
    }
  });

  it('puts the answer in every position across many puzzles', () => {
    const positions = new Set(puzzles.map((p) => p.options.indexOf(p.answer)));
    expect(positions.size).toBe(CODE_OPTIONS);
  });
});

describe('Pattern Guess', () => {
  it('counts matches the same way a direct comparison does', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const a = randomFigure(seeded(seed));
      const b = randomFigure(seeded(seed + 5000));
      let expected = 0;
      for (const attribute of PATTERN_ATTRIBUTES) if (a[attribute] === b[attribute]) expected += 1;
      expect(matchCount(a, b)).toBe(expected);
      expect(matchCount(a, b)).toBe(matchCount(b, a));
    }
  });

  it('scores a figure against itself as a full match', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const figure = randomFigure(seeded(seed));
      expect(matchCount(figure, figure)).toBe(PATTERN_ATTRIBUTES.length);
      expect(figuresEqual(figure, figure)).toBe(true);
    }
  });

  it('enumerates the whole space when nothing has been guessed', () => {
    const total = PATTERN_ATTRIBUTES.reduce(
      (product, attribute) => product * PATTERN_VALUES[attribute].length,
      1,
    );
    expect(consistentFigures([])).toHaveLength(total);
    expect(total).toBe(81);
  });

  it('always keeps the hidden figure in the consistent set', () => {
    // Whatever is guessed, the truth must survive its own feedback, or the
    // game could tell a player their correct answer is impossible.
    for (let seed = 0; seed < 120; seed += 1) {
      const rand = seeded(seed);
      const hidden = randomFigure(rand);
      const history = Array.from({ length: 3 }, () => {
        const guess = randomFigure(rand);
        return { guess, matches: matchCount(guess, hidden) };
      });
      const consistent = consistentFigures(history);
      expect(consistent.some((figure) => figuresEqual(figure, hidden))).toBe(true);
    }
  });

  it('is deducible: feedback narrows the field to one within the guess budget', () => {
    // Play the honest strategy (always guess something still possible) and
    // check the hidden figure is always pinned down in time. If this fails the
    // game is a lottery rather than a deduction. The budget was set from this
    // simulation, not the other way round: match-count-only feedback splits 81
    // figures into five buckets a turn, so the tail is long.
    let worst = 0;
    for (let seed = 0; seed < 600; seed += 1) {
      const rand = seeded(seed);
      const hidden = randomFigure(rand);
      const history: Array<{ guess: PatternFigure; matches: number }> = [];
      let guesses = 0;
      for (let turn = 0; turn < 10; turn += 1) {
        const candidates = consistentFigures(history);
        const guess = candidates[0];
        guesses += 1;
        if (figuresEqual(guess, hidden)) break;
        history.push({ guess, matches: matchCount(guess, hidden) });
      }
      worst = Math.max(worst, guesses);
    }
    expect(worst).toBeLessThanOrEqual(PATTERN_MAX_GUESSES);
  });

  it('scores efficiency, and scores nothing for a round that never got there', () => {
    expect(scorePatternGuess(1, true)).toBe(PATTERN_MAX_GUESSES);
    expect(scorePatternGuess(PATTERN_MAX_GUESSES, true)).toBe(1);
    expect(scorePatternGuess(4, true)).toBeGreaterThan(scorePatternGuess(7, true));
    expect(scorePatternGuess(3, false)).toBe(0);
  });
});

describe('N-back', () => {
  it('marks a trial as a target exactly when it repeats n places back', () => {
    for (const n of [1, 2, 3]) {
      for (let seed = 0; seed < 40; seed += 1) {
        const trials = generateNBack(40, n, seeded(seed));
        trials.forEach((trial, index) => {
          const expected = index >= n && trials[index - n].item === trial.item;
          expect(trial.isTarget).toBe(expected);
        });
      }
    }
  });

  it('holds the target rate near the rate it was asked for', () => {
    let targets = 0;
    let eligible = 0;
    for (let seed = 0; seed < 60; seed += 1) {
      const trials = generateNBack(60, 2, seeded(seed));
      trials.forEach((trial, index) => {
        if (index < 2) return;
        eligible += 1;
        if (trial.isTarget) targets += 1;
      });
    }
    const rate = targets / eligible;
    // A rate that drifted would make runs incomparable and the board a lottery.
    expect(rate).toBeGreaterThan(0.2);
    expect(rate).toBeLessThan(0.4);
  });

  it('takes false alarms off the score and floors it at zero', () => {
    const trials = generateNBack(30, 2, seeded(4));
    const allYes = trials.map(() => true);
    const allNo = trials.map(() => false);
    const perfect = trials.map((trial) => trial.isTarget);
    const hits = trials.filter((trial) => trial.isTarget).length;
    const nonTargets = trials.length - hits;
    expect(scoreNBack(trials, perfect)).toBe(hits);
    expect(scoreNBack(trials, allNo)).toBe(0);
    // Pressing on everything scores hits minus every non-target, floored.
    expect(scoreNBack(trials, allYes)).toBe(Math.max(0, hits - nonTargets));
  });

  it('is deterministic for a given seed', () => {
    expect(generateNBack(30, 2, seeded(9))).toEqual(generateNBack(30, 2, seeded(9)));
  });
});

describe('Balloon', () => {
  it('bursts somewhere inside the pump range', () => {
    for (let seed = 0; seed < 400; seed += 1) {
      const burst = balloonBurstAt(seeded(seed));
      expect(burst).toBeGreaterThanOrEqual(1);
      expect(burst).toBeLessThanOrEqual(BALLOON_MAX_PUMPS);
    }
  });

  it('puts the optimum where the expected value actually peaks', () => {
    // Expected value of stopping after k pumps: k * pence * P(survived k).
    // With a uniform burst in 1..max, P(survive k pumps) = (max - k) / max.
    let best = 0;
    let bestValue = -1;
    for (let k = 0; k <= BALLOON_MAX_PUMPS; k += 1) {
      const value = (k * BALLOON_PENCE_PER_PUMP * (BALLOON_MAX_PUMPS - k)) / BALLOON_MAX_PUMPS;
      if (value > bestValue) {
        bestValue = value;
        best = k;
      }
    }
    expect(balloonOptimalPumps()).toBe(best);
  });
});

describe('Stock Indicator', () => {
  it('shrinks the window as the rounds go on, and never past a floor', () => {
    let previous = Number.POSITIVE_INFINITY;
    for (let round = 0; round < INDICATOR_ROUNDS; round += 1) {
      const window = indicatorWindowMs(round);
      expect(window).toBeLessThanOrEqual(previous);
      expect(window).toBeGreaterThanOrEqual(320);
      previous = window;
    }
  });
});

describe('expression parser', () => {
  it('respects precedence and brackets', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateExpression('6 / (1 - 3 / 4)')).toBe(24);
    expect(evaluateExpression('10 - 2 - 3')).toBe(5);
    expect(evaluateExpression('100 / 5 / 2')).toBe(10);
  });

  it('accepts the operators the game shows on its keys', () => {
    expect(evaluateExpression('3 x 4')).toBe(12);
    expect(evaluateExpression('12 ÷ 4')).toBe(3);
  });

  it('handles unary minus', () => {
    expect(evaluateExpression('-3 + 5')).toBe(2);
    expect(evaluateExpression('2 * -3')).toBe(-6);
  });

  it('rejects anything that is not arithmetic, so nothing can be run', () => {
    // The whole reason this exists instead of eval: none of these evaluate,
    // they throw. A drill must never execute what a player types.
    for (const bad of [
      'alert(1)',
      "fetch('/')",
      '1;2',
      'process.exit()',
      '2 +',
      '(1 + 2',
      '1 + 2)',
      '',
      '1 ** 2',
      'globalThis',
    ]) {
      expect(() => evaluateExpression(bad)).toThrow();
    }
  });

  it('rejects division by zero rather than returning infinity', () => {
    expect(() => evaluateExpression('5 / 0')).toThrow();
    expect(() => evaluateExpression('5 / (3 - 3)')).toThrow();
  });

  it('agrees with the solver on puzzles it says are solvable', () => {
    // Belt and braces across the two halves of Number Box: if the solver says
    // a target is reachable, some expression the parser accepts must reach it.
    expect(numberBoxSolvable([1, 3, 4, 6], 24)).toBe(true);
    expect(evaluateExpression('6 / (1 - 3 / 4)')).toBe(24);
  });
});

describe('Connect', () => {
  const runs = Array.from({ length: 60 }, (_, seed) => generateConnect(120, seeded(seed)));

  it('marks a trial go exactly when the letter satisfies the rule in force', () => {
    const vowels = new Set(['A', 'E', 'I', 'O', 'U']);
    for (const trials of runs) {
      for (const trial of trials) {
        const isVowel = vowels.has(trial.letter);
        expect(trial.go).toBe(trial.rule === 'vowel' ? isVowel : !isVowel);
      }
    }
  });

  it('flips the rule, but never so often that a run cannot settle', () => {
    let flips = 0;
    for (const trials of runs) {
      let sinceFlip = 0;
      for (let i = 1; i < trials.length; i += 1) {
        sinceFlip += 1;
        if (trials[i].rule !== trials[i - 1].rule) {
          flips += 1;
          // Three trials is the floor the generator promises.
          expect(sinceFlip).toBeGreaterThanOrEqual(3);
          sinceFlip = 0;
        }
      }
    }
    // It must actually switch, or it is not measuring switching.
    expect(flips).toBeGreaterThan(runs.length);
  });

  it('keeps both responses live, so neither hand goes idle', () => {
    for (const trials of runs) {
      const goes = trials.filter((trial) => trial.go).length;
      expect(goes).toBeGreaterThan(trials.length * 0.2);
      expect(goes).toBeLessThan(trials.length * 0.8);
    }
  });
});

describe('Synchronise', () => {
  const runs = Array.from({ length: 60 }, (_, seed) => generateSustained(180, seeded(seed)));

  it('withholds on the withhold digit and nowhere else', () => {
    for (const trials of runs) {
      for (const trial of trials) {
        expect(trial.go).toBe(trial.digit !== WITHHOLD_DIGIT);
        expect(trial.digit).toBeGreaterThanOrEqual(1);
        expect(trial.digit).toBeLessThanOrEqual(9);
      }
    }
  });

  it('keeps the withhold trials rare, which is what makes responding automatic', () => {
    const all = runs.flat();
    const rate = all.filter((trial) => !trial.go).length / all.length;
    // Near one in nine. Too many and it stops being a sustained attention task.
    expect(rate).toBeGreaterThan(0.06);
    expect(rate).toBeLessThan(0.18);
  });
});

describe('response scoring', () => {
  it('takes false alarms off the hits and floors at zero', () => {
    expect(scoreResponses([true, true, false], [true, true, false])).toBe(2);
    expect(scoreResponses([true, true, false], [true, true, true])).toBe(1);
    expect(scoreResponses([false, false], [true, true])).toBe(0);
    expect(scoreResponses([true], [false])).toBe(0);
  });

  it('ignores responses past the end of the trials', () => {
    expect(scoreResponses([true], [true, true, true])).toBe(1);
  });
});

/**
 * The battery ceilings, which are what the leaderboard's plausibility cap is
 * built from. These exist because the caps used to be guessed at instead:
 * a trading battery could score 354 against a cap of 260, and the run was
 * rejected as invalid. Each response game's ceiling is checked against the
 * trials a generated run can actually contain, so a change to a trial count
 * or a points-per-hit that leaves a ceiling behind fails here rather than in
 * somebody's rejected run.
 */
describe('battery ceilings', () => {
  it('sums to the cap each leaderboard uses', () => {
    const sum = (values: Readonly<Record<string, number>>) =>
      Object.values(values).reduce((total, value) => total + value, 0);
    expect(sum(TRADING_CEILINGS)).toBe(TRADING_BATTERY_CEILING);
    expect(sum(NEURO_CEILINGS)).toBe(NEURO_BATTERY_CEILING);
  });

  it('bounds every round-bounded game exactly', () => {
    expect(TRADING_CEILINGS.indicator).toBe(INDICATOR_ROUNDS * INDICATOR_POINTS_PER_HIT);
    expect(NEURO_CEILINGS.activate).toBe(ACTIVATE_ROUNDS * ACTIVATE_POINTS_PER_ROUND);
    // Every balloon banked one pump short of the largest one there is.
    expect(TRADING_CEILINGS.balloon).toBe(BALLOON_ROUNDS * (BALLOON_MAX_PUMPS - 1));
  });

  it('bounds each response game by the trials that can want a response', () => {
    // Hits less false alarms cannot beat the number of go trials, so the
    // ceiling holds if no generated run has more of them than it allows.
    const cases = [
      {
        ceiling: NEURO_CEILINGS.collect,
        gos: (seed: number) =>
          generateNBack(NBACK_TRIALS, NBACK_N, seeded(seed)).filter((t) => t.isTarget).length,
      },
      {
        ceiling: NEURO_CEILINGS.connect,
        gos: (seed: number) =>
          generateConnect(CONNECT_TRIALS, seeded(seed)).filter((t) => t.go).length,
      },
      {
        ceiling: NEURO_CEILINGS.synchronise,
        gos: (seed: number) =>
          generateSustained(SUSTAINED_TRIALS, seeded(seed)).filter((t) => t.go).length,
      },
    ];
    for (const { ceiling, gos } of cases) {
      for (let seed = 0; seed < 400; seed += 1) {
        expect(gos(seed)).toBeLessThanOrEqual(ceiling);
      }
    }
  });

  it('leaves the clock-bounded games far above what a strong run scores', () => {
    // These three pay a fixed amount per success with nothing in the rules to
    // stop them, so their ceilings are a pace judgement rather than a bound.
    // The numbers here are the strong run that was rejected under the old cap,
    // and the ceiling has to sit clear of it or the bug is back.
    expect(TRADING_CEILINGS.number_box).toBeGreaterThan(16 * NUMBER_BOX_POINTS_PER_SOLVE);
    expect(TRADING_CEILINGS.code_compare).toBeGreaterThan(19 * CODE_COMPARE_POINTS_PER_ITEM);
    expect(TRADING_CEILINGS.pattern_guess).toBeGreaterThan(76);
  });

  it('accepts the run that used to be rejected as invalid', () => {
    // The run that started this: 354 points against a cap of 260, refused on
    // submission because the cap had been guessed from figures that were the
    // mean of good play rather than a bound. Nothing here is clamped, and the
    // total clears the cap.
    const run = {
      number_box: 160,
      code_compare: 57,
      pattern_guess: 76,
      balloon: 34,
      indicator: 27,
    };
    let total = 0;
    for (const [key, points] of Object.entries(run)) {
      const ceiling = TRADING_CEILINGS[key as keyof typeof TRADING_CEILINGS];
      expect(points).toBeLessThanOrEqual(ceiling);
      total += Math.min(points, ceiling);
    }
    expect(total).toBe(354);
    expect(total).toBeLessThanOrEqual(TRADING_BATTERY_CEILING);
  });
});
