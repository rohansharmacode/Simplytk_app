
import {
  ARCTIC_BATTERY_CEILING,
  ARCTIC_CEILINGS,
  ARCTIC_TASK_KEYS,
  ARCTIC_TOTAL_MINUTES,
  ARROWS_COUNT,
  ARROWS_INTERVAL_MS,
  ARROWS_RED_SHARE,
  ARROWS_REVERSAL_AFTER,
  ARROWS_SECONDS,
  BALANCE_MAX_PER_SHAPE,
  BALANCE_MAX_WEIGHT,
  BALANCE_MIN_WEIGHT,
  BALANCE_POINTS,
  BALANCE_ROUNDS,
  BALLOON_BURST_RANGES,
  BALLOON_CEILING,
  BALLOON_COLOURS,
  BALLOON_COUNT,
  BALLOON_OPTIMAL_MEAN_PENCE,
  BALLOON_PENCE_PER_POINT,
  balloonExpectedPence,
  balloonOptimalPumps,
  consistentWeights,
  defensibleBalanceAnswers,
  describePan,
  determinedOrderFigure,
  DOOR_EXACT_POINTS,
  DOOR_MOVING_FROM,
  DOOR_PERIOD_END_MS,
  DOOR_PERIOD_START_MS,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  doorDistance,
  doorPointerAt,
  doorTargetAt,
  generateArcticSession,
  generateArrows,
  generateBalanceRounds,
  generateBalloons,
  generateDoorRounds,
  generateGenerators,
  generateOrderRounds,
  generatePatterns,
  generatePrediction,
  generateSalesSession,
  generateSequences,
  generateTickets,
  generateTokenRounds,
  GENERATOR_BUTTONS,
  GENERATOR_COUNT,
  GENERATOR_MAX_PRESSES,
  GENERATOR_MEMORY_KINDS,
  GENERATOR_POINTS,
  GENERATOR_TARGET,
  generatorMaxWatts,
  generatorPressDelta,
  ORDER_OPTIONS,
  ORDER_POINTS,
  ORDER_ROUNDS,
  ORDER_SHOWN,
  orderPredictedIndices,
  panWeight,
  PATTERNS_COUNT,
  PATTERNS_POINTS,
  playSales,
  PREDICTION_CEILING,
  PREDICTION_CHANCE_RATE,
  PREDICTION_DOORS,
  PREDICTION_RATES,
  PREDICTION_SWAPS,
  PREDICTION_TRIALS,
  predictionPhase,
  SALES_CEILING,
  SALES_DEFECT_FROM,
  SALES_PAYOFFS,
  SALES_ROUNDS,
  SALES_STRATEGIES,
  salesBestScore,
  salesReply,
  sameOrderFigure,
  samePan,
  sameScale,
  scoreBalloon,
  scoreCorrectMinusWrong,
  scoreDoorStop,
  scoreGenerator,
  scorePrediction,
  scoreSales,
  scoreSequence,
  scoreTokenSearch,
  SEQUENCE_ATTEMPTS,
  SEQUENCE_CELLS,
  SEQUENCE_FAST_AT,
  SEQUENCE_FAST_MS,
  SEQUENCE_MAX,
  SEQUENCE_MISSES,
  SEQUENCE_SLOW_MS,
  SEQUENCE_START,
  sequencePlaybackMs,
  ticketAnswer,
  TICKETS_COUNT,
  TICKETS_SWITCH_RATE,
  TOKEN_GRID,
  TOKEN_POINTS_PER_ROUND,
  TOKEN_ROUND_SIZES,
  TOKEN_ROUNDS,
  type Generator,
  type PanCounts,
  type SalesPrice,
  type SalesSession,
} from '../batteries/arctic-tasks';
import { defensibleAnswers, RULE_TIERS } from '../batteries/inductive-reasoning';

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

describe('Balloon', () => {
  it('gives each colour one of the ranges and ten balloons, bursting inside the range', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const session = generateBalloons(seeded(seed));
      expect(Object.values(session.ranges).sort((a, b) => a - b)).toEqual(
        [...BALLOON_BURST_RANGES].sort((a, b) => a - b),
      );
      expect(session.balloons).toHaveLength(BALLOON_COUNT);
      for (const colour of BALLOON_COLOURS) {
        const of = session.balloons.filter((balloon) => balloon.colour === colour);
        expect(of).toHaveLength(BALLOON_COUNT / BALLOON_COLOURS.length);
        for (const balloon of of) {
          expect(balloon.maxPumps).toBe(session.ranges[colour]);
          expect(balloon.burstAt).toBeGreaterThanOrEqual(1);
          expect(balloon.burstAt).toBeLessThanOrEqual(balloon.maxPumps);
        }
      }
    }
  });

  it('moves the ranges around between runs', () => {
    const reds = new Set<number>();
    for (let seed = 0; seed < 40; seed += 1) reds.add(generateBalloons(seeded(seed)).ranges.red);
    expect(reds.size).toBe(BALLOON_BURST_RANGES.length);
  });

  it('finds the expected-value optimum at half the range and derives the ceiling from it', () => {
    for (const range of BALLOON_BURST_RANGES) {
      expect(balloonOptimalPumps(range)).toBe(range / 2);
      expect(balloonExpectedPence(range, range)).toBe(0);
      expect(balloonExpectedPence(range, 0)).toBe(0);
    }
    // Ten balloons a colour at 5p a pump: 10 * (10 + 20 + 40) pence.
    expect(BALLOON_OPTIMAL_MEAN_PENCE).toBe(700);
    expect(BALLOON_CEILING).toBe(70);
    expect(BALLOON_CEILING).toBeGreaterThanOrEqual(
      BALLOON_OPTIMAL_MEAN_PENCE / BALLOON_PENCE_PER_POINT,
    );
    expect(BALLOON_CEILING % 10).toBe(0);
  });

  it('scores pence banked and clamps luck at the ceiling', () => {
    expect(scoreBalloon(0)).toBe(0);
    expect(scoreBalloon(-40)).toBe(0);
    expect(scoreBalloon(255)).toBe(25);
    expect(scoreBalloon(BALLOON_OPTIMAL_MEAN_PENCE)).toBe(BALLOON_CEILING);
    expect(scoreBalloon(5000)).toBe(BALLOON_CEILING);
  });
});

describe('Arrows', () => {
  it('fills the clock, balances congruency, and keeps red for after the notice', () => {
    expect(ARROWS_COUNT).toBe(Math.floor((ARROWS_SECONDS * 1000) / ARROWS_INTERVAL_MS));
    for (let seed = 0; seed < 50; seed += 1) {
      const arrows = generateArrows(seeded(seed));
      expect(arrows).toHaveLength(ARROWS_COUNT);
      expect(arrows.filter((arrow) => arrow.congruent)).toHaveLength(ARROWS_COUNT / 2);
      arrows.forEach((arrow, index) => {
        if (index < ARROWS_REVERSAL_AFTER) expect(arrow.red).toBe(false);
        expect(arrow.answer).toBe(
          arrow.red ? (arrow.centre === 'left' ? 'right' : 'left') : arrow.centre,
        );
      });
      expect(arrows.filter((arrow) => arrow.red)).toHaveLength(
        Math.round((ARROWS_COUNT - ARROWS_REVERSAL_AFTER) * ARROWS_RED_SHARE),
      );
    }
  });

  it('scores correct less wrong, floored at zero and capped', () => {
    expect(scoreCorrectMinusWrong(40, 10, ARROWS_COUNT)).toBe(30);
    expect(scoreCorrectMinusWrong(10, 40, ARROWS_COUNT)).toBe(0);
    expect(scoreCorrectMinusWrong(500, 0, ARROWS_COUNT)).toBe(ARROWS_COUNT);
  });
});

describe('Sequence', () => {
  it('serves one full sequence per attempt with no cell lit twice running', () => {
    expect(SEQUENCE_ATTEMPTS).toBe(SEQUENCE_MAX - SEQUENCE_START + 1 + SEQUENCE_MISSES);
    for (let seed = 0; seed < 50; seed += 1) {
      const sequences = generateSequences(seeded(seed));
      expect(sequences).toHaveLength(SEQUENCE_ATTEMPTS);
      for (const sequence of sequences) {
        expect(sequence).toHaveLength(SEQUENCE_MAX);
        sequence.forEach((cell, index) => {
          expect(cell).toBeGreaterThanOrEqual(0);
          expect(cell).toBeLessThan(SEQUENCE_CELLS);
          if (index > 0) expect(cell).not.toBe(sequence[index - 1]);
        });
      }
    }
  });

  it('speeds playback up to length ten and holds it there', () => {
    expect(sequencePlaybackMs(SEQUENCE_START)).toBe(SEQUENCE_SLOW_MS);
    expect(sequencePlaybackMs(SEQUENCE_FAST_AT)).toBe(SEQUENCE_FAST_MS);
    expect(sequencePlaybackMs(SEQUENCE_MAX)).toBe(SEQUENCE_FAST_MS);
    for (let length = SEQUENCE_START; length < SEQUENCE_MAX; length += 1) {
      expect(sequencePlaybackMs(length + 1)).toBeLessThanOrEqual(sequencePlaybackMs(length));
    }
  });

  it('scores the longest length and caps at the longest served', () => {
    expect(scoreSequence(0)).toBe(0);
    expect(scoreSequence(9)).toBe(9);
    expect(scoreSequence(SEQUENCE_MAX + 5)).toBe(SEQUENCE_MAX);
  });
});

describe('Tickets', () => {
  it('switches position on exactly the stated share and answers each ticket its own question', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const tickets = generateTickets(seeded(seed));
      expect(tickets).toHaveLength(TICKETS_COUNT);
      let switches = 0;
      tickets.forEach((ticket, index) => {
        if (index > 0 && ticket.position !== tickets[index - 1].position) switches += 1;
        expect(ticket.number).toBeGreaterThanOrEqual(1);
        expect(ticket.number).toBeLessThanOrEqual(9);
        expect(ticket.answer).toBe(ticketAnswer(ticket));
        expect(ticket.answer).toBe(
          ticket.position === 'top' ? ticket.number % 2 === 0 : ticket.shape === 'circle',
        );
      });
      expect(switches).toBe(Math.round((TICKETS_COUNT - 1) * TICKETS_SWITCH_RATE));
    }
  });
});

describe('Security Door', () => {
  it('speeds up across the rounds and moves the target from round thirteen', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const rounds = generateDoorRounds(seeded(seed));
      expect(rounds).toHaveLength(DOOR_ROUNDS);
      expect(rounds[0].periodMs).toBe(DOOR_PERIOD_START_MS);
      expect(rounds[DOOR_ROUNDS - 1].periodMs).toBe(DOOR_PERIOD_END_MS);
      rounds.forEach((round, index) => {
        if (index > 0) expect(round.periodMs).toBeLessThanOrEqual(rounds[index - 1].periodMs);
        expect(round.moving).toBe(index + 1 >= DOOR_MOVING_FROM);
        expect(round.target).toBeGreaterThanOrEqual(0);
        expect(round.target).toBeLessThan(DOOR_POSITIONS);
      });
    }
  });

  it('reads the pointer and target off the clock', () => {
    const still = { target: 3, periodMs: 1200, moving: false };
    expect(doorPointerAt(still, 0)).toBe(0);
    expect(doorPointerAt(still, 100)).toBe(1);
    expect(doorPointerAt(still, 1199)).toBe(11);
    expect(doorPointerAt(still, 1200)).toBe(0);
    expect(doorTargetAt(still, 5000)).toBe(3);
    const moving = { target: 11, periodMs: 1000, moving: true };
    expect(doorTargetAt(moving, 999)).toBe(11);
    expect(doorTargetAt(moving, 1000)).toBe(0);
    expect(doorTargetAt(moving, 2500)).toBe(1);
  });

  it('scores exact, one off, and nothing further', () => {
    expect(doorDistance(0, 11)).toBe(1);
    expect(doorDistance(2, 8)).toBe(6);
    expect(scoreDoorStop(5, 5)).toBe(DOOR_EXACT_POINTS);
    expect(scoreDoorStop(0, 11)).toBe(1);
    expect(scoreDoorStop(6, 8)).toBe(0);
  });
});

describe('Token Search', () => {
  it('lays each round out on distinct cells with a full hiding order', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const rounds = generateTokenRounds(seeded(seed));
      expect(rounds.map((round) => round.boxes)).toEqual([...TOKEN_ROUND_SIZES]);
      for (const round of rounds) {
        expect(round.cells).toHaveLength(round.boxes);
        expect(new Set(round.cells).size).toBe(round.boxes);
        for (const cell of round.cells) expect(cell).toBeLessThan(TOKEN_GRID * TOKEN_GRID);
        expect([...round.order].sort((a, b) => a - b)).toEqual(
          Array.from({ length: round.boxes }, (_, index) => index),
        );
      }
    }
  });

  it('scores rounds less errors, floored and capped', () => {
    expect(scoreTokenSearch(0, 0)).toBe(0);
    expect(scoreTokenSearch(3, 4)).toBe(26);
    expect(scoreTokenSearch(1, 30)).toBe(0);
    expect(scoreTokenSearch(TOKEN_ROUNDS, 0)).toBe(TOKEN_ROUNDS * TOKEN_POINTS_PER_ROUND);
  });
});

/** Every sequence of `presses` presses, the slow way, for checking the exact search. */
function bruteForceMaxWatts(generator: Generator, presses: number): number {
  let best = 0;
  const walk = (depth: number, watts: number, counts: number[], last: number): void => {
    best = Math.max(best, watts);
    if (depth === presses) return;
    generator.rules.forEach((rule, button) => {
      const delta = generatorPressDelta(rule, counts[button], last === button);
      const next = [...counts];
      next[button] += 1;
      walk(depth + 1, Math.max(0, watts + delta), next, button);
    });
  };
  walk(
    0,
    0,
    generator.rules.map(() => 0),
    -1,
  );
  return best;
}

describe('Power Generator', () => {
  it('applies each rule kind the way its description says', () => {
    expect(generatorPressDelta({ kind: 'flat', amount: 15 }, 7, true)).toBe(15);
    expect(generatorPressDelta({ kind: 'drain', amount: 10 }, 0, false)).toBe(-10);
    expect(generatorPressDelta({ kind: 'repeatPenalty', amount: 20 }, 3, false)).toBe(20);
    expect(generatorPressDelta({ kind: 'repeatPenalty', amount: 20 }, 3, true)).toBe(-30);
    expect(generatorPressDelta({ kind: 'alternate', amount: 15 }, 0, false)).toBe(15);
    expect(generatorPressDelta({ kind: 'alternate', amount: 15 }, 1, false)).toBe(-5);
    expect(generatorPressDelta({ kind: 'doubleThird', amount: 10 }, 1, false)).toBe(10);
    expect(generatorPressDelta({ kind: 'doubleThird', amount: 10 }, 2, false)).toBe(20);
    expect(generatorPressDelta({ kind: 'parity', amount: 25 }, 0, false)).toBe(-10);
    expect(generatorPressDelta({ kind: 'parity', amount: 25 }, 1, false)).toBe(25);
  });

  it('serves generators with distinct rules, memory in them, and the target in reach', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const generators = generateGenerators(seeded(seed));
      expect(generators).toHaveLength(GENERATOR_COUNT);
      for (const generator of generators) {
        expect(generator.rules).toHaveLength(GENERATOR_BUTTONS);
        expect(new Set(generator.rules.map((rule) => rule.kind)).size).toBe(GENERATOR_BUTTONS);
        expect(
          generator.rules.filter((rule) => GENERATOR_MEMORY_KINDS.includes(rule.kind)).length,
        ).toBeGreaterThanOrEqual(2);
        expect(generatorMaxWatts(generator, GENERATOR_MAX_PRESSES)).toBeGreaterThanOrEqual(
          GENERATOR_TARGET,
        );
      }
    }
  });

  it('searches the press space exactly, as a brute force over short runs agrees', () => {
    for (let seed = 0; seed < 6; seed += 1) {
      for (const generator of generateGenerators(seeded(seed))) {
        expect(generatorMaxWatts(generator, 7)).toBe(bruteForceMaxWatts(generator, 7));
      }
    }
  });

  it('scores a share of the target, full at the target', () => {
    expect(scoreGenerator(0)).toBe(0);
    expect(scoreGenerator(-50)).toBe(0);
    expect(scoreGenerator(GENERATOR_TARGET / 3)).toBe(GENERATOR_POINTS / 3);
    expect(scoreGenerator(GENERATOR_TARGET)).toBe(GENERATOR_POINTS);
    expect(scoreGenerator(GENERATOR_TARGET * 3)).toBe(GENERATOR_POINTS);
  });
});

describe('Order', () => {
  it('predicts one continuation for the rule shapes and none for a broken strip', () => {
    expect(orderPredictedIndices([0, 1, 2, 3], 5)).toEqual([4]);
    expect(orderPredictedIndices([0, 2, 0, 2], 4)).toEqual([0]);
    expect(orderPredictedIndices([1, 1, 1, 1], 3)).toEqual([1]);
    expect(orderPredictedIndices([2, 0, 1, 2], 3)).toEqual([0]);
    expect(orderPredictedIndices([0, 1, 0, 2], 5)).toEqual([]);
    expect(orderPredictedIndices([3, 1, 3, 1], 5)).toEqual([3]);
  });

  it('only serves rounds whose four figures determine the fifth', () => {
    for (let seed = 0; seed < 80; seed += 1) {
      const rounds = generateOrderRounds(seeded(seed));
      expect(rounds).toHaveLength(ORDER_ROUNDS);
      for (const round of rounds) {
        expect(round.shown).toHaveLength(ORDER_SHOWN);
        const determined = determinedOrderFigure(round.shown);
        expect(determined).not.toBeNull();
        expect(sameOrderFigure(determined!, round.answer)).toBe(true);
        expect(sameOrderFigure(round.answer, round.shown[ORDER_SHOWN - 1])).toBe(false);
        for (const figure of [...round.shown, round.answer]) {
          expect(ORDER_OPTIONS.shape).toContain(figure.shape);
          expect(ORDER_OPTIONS.colour).toContain(figure.colour);
          expect(ORDER_OPTIONS.size).toContain(figure.size);
          expect(ORDER_OPTIONS.rotation).toContain(figure.rotation);
        }
        expect(round.ruleText.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Balance', () => {
  it('shows balanced scales and a target with exactly one defensible filling', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const rounds = generateBalanceRounds(seeded(seed));
      expect(rounds).toHaveLength(BALANCE_ROUNDS);
      for (const round of rounds) {
        expect(new Set(round.weights).size).toBe(3);
        for (const weight of round.weights) {
          expect(weight).toBeGreaterThanOrEqual(BALANCE_MIN_WEIGHT);
          expect(weight).toBeLessThanOrEqual(BALANCE_MAX_WEIGHT);
        }
        expect(round.scales.length).toBeGreaterThanOrEqual(2);
        expect(round.scales.length).toBeLessThanOrEqual(3);
        round.scales.forEach((scale, index) => {
          expect(panWeight(scale.left, round.weights)).toBe(panWeight(scale.right, round.weights));
          for (const other of round.scales.slice(index + 1)) {
            expect(sameScale(scale, other)).toBe(false);
          }
          for (let shape = 0; shape < 3; shape += 1) {
            expect(scale.left[shape] === 0 || scale.right[shape] === 0).toBe(true);
          }
        });
        expect(panWeight(round.answer, round.weights)).toBe(panWeight(round.given, round.weights));
        expect(samePan(round.answer, round.given)).toBe(false);
        for (const count of [...round.given, ...round.answer]) {
          expect(count).toBeGreaterThanOrEqual(0);
          expect(count).toBeLessThanOrEqual(BALANCE_MAX_PER_SHAPE);
        }
        // The real weights are among those the scales allow, and the only
        // filling any allowed weights balance is the answer.
        expect(consistentWeights(round.scales).some((w) => samePan(w, round.weights))).toBe(true);
        const defensible = defensibleBalanceAnswers(round.scales, round.given);
        expect(defensible).toHaveLength(1);
        expect(samePan(defensible[0], round.answer)).toBe(true);
        // And a second brute force, under the real weights alone.
        let solutions = 0;
        for (let a = 0; a <= BALANCE_MAX_PER_SHAPE; a += 1) {
          for (let b = 0; b <= BALANCE_MAX_PER_SHAPE; b += 1) {
            for (let c = 0; c <= BALANCE_MAX_PER_SHAPE; c += 1) {
              const pan: PanCounts = [a, b, c];
              if (a + b + c === 0 || samePan(pan, round.given)) continue;
              if (panWeight(pan, round.weights) === panWeight(round.given, round.weights)) {
                solutions += 1;
              }
            }
          }
        }
        expect(solutions).toBe(1);
      }
    }
  });

  it('describes a pan in words', () => {
    expect(describePan([2, 0, 1])).toBe('2 circles and 1 triangle');
    expect(describePan([0, 0, 0])).toBe('nothing');
  });
});

describe('Team Sales', () => {
  it('pays the stated matrix', () => {
    expect(SALES_PAYOFFS.high.high).toEqual([8, 8]);
    expect(SALES_PAYOFFS.low.high).toEqual([12, 2]);
    expect(SALES_PAYOFFS.high.low).toEqual([2, 12]);
    expect(SALES_PAYOFFS.low.low).toEqual([4, 4]);
  });

  it('replies the way each strategy says', () => {
    const quiet = (strategy: SalesSession['strategy']): SalesSession => ({
      strategy,
      noise: Array<boolean>(SALES_ROUNDS).fill(false),
    });
    const yours: SalesPrice[] = ['high', 'low', 'high', 'high', 'low', 'high', 'high', 'high'];
    expect(salesReply(quiet('titForTat'), 0, yours)).toBe('high');
    expect(salesReply(quiet('titForTat'), 2, yours)).toBe('low');
    expect(salesReply(quiet('titForTat'), 3, yours)).toBe('high');
    expect(salesReply(quiet('grimTrigger'), 1, yours)).toBe('high');
    expect(salesReply(quiet('grimTrigger'), 2, yours)).toBe('low');
    expect(salesReply(quiet('grimTrigger'), 7, yours)).toBe('low');
    const allHigh = Array<SalesPrice>(SALES_ROUNDS).fill('high');
    expect(salesReply(quiet('cooperateThenDefect'), SALES_DEFECT_FROM - 2, allHigh)).toBe('high');
    expect(salesReply(quiet('cooperateThenDefect'), SALES_DEFECT_FROM - 1, allHigh)).toBe('low');
    const noisy: SalesSession = { ...quiet('noisyTitForTat'), noise: [true, false, true] };
    expect(salesReply(noisy, 0, yours)).toBe('low');
    expect(salesReply(noisy, 1, yours)).toBe('high');
    expect(salesReply(noisy, 2, yours)).toBe('high');
  });

  it('draws every strategy, and noise only for the noisy one', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed += 1) {
      const session = generateSalesSession(seeded(seed));
      seen.add(session.strategy);
      expect(session.noise).toHaveLength(SALES_ROUNDS);
      if (session.strategy !== 'noisyTitForTat') {
        expect(session.noise.every((flip) => !flip)).toBe(true);
      }
    }
    expect([...seen].sort()).toEqual([...SALES_STRATEGIES].sort());
  });

  it('derives the ceiling from the best run against any strategy', () => {
    // Against tit for tat the best is to price high throughout and low on the
    // last round: 14 rounds of 16 and one of 19, all over two.
    const session: SalesSession = {
      strategy: 'titForTat',
      noise: Array<boolean>(SALES_ROUNDS).fill(false),
    };
    const yours = Array<SalesPrice>(SALES_ROUNDS).fill('high');
    yours[SALES_ROUNDS - 1] = 'low';
    const totals = playSales(session, yours);
    expect(totals.yours).toBe(14 * 8 + 12);
    expect(totals.theirs).toBe(14 * 8 + 2);
    expect(scoreSales(totals.yours, totals.theirs)).toBe(Math.round((14 * 16 + 19) / 2));
    expect(salesBestScore('titForTat')).toBe(scoreSales(totals.yours, totals.theirs));
    expect(SALES_CEILING).toBe(
      Math.ceil(Math.max(...SALES_STRATEGIES.map((strategy) => salesBestScore(strategy)))),
    );
    expect(SALES_CEILING).toBe(122);
    expect(scoreSales(0, 0)).toBe(0);
  });
});

describe('Patterns', () => {
  it('serves ten unambiguous items, easiest first', () => {
    for (let seed = 0; seed < 15; seed += 1) {
      const items = generatePatterns(seeded(seed));
      expect(items).toHaveLength(PATTERNS_COUNT);
      let tier = 0;
      for (const item of items) {
        expect(defensibleAnswers(item.tiles)).toEqual([item.answerId]);
        expect(RULE_TIERS[item.rule]).toBeGreaterThanOrEqual(tier);
        tier = RULE_TIERS[item.rule];
      }
    }
  });
});

describe('Prediction', () => {
  it('swaps the good door at the scheduled trials and nowhere else', () => {
    expect(predictionPhase(1)).toBe(0);
    expect(predictionPhase(PREDICTION_SWAPS[0] - 1)).toBe(0);
    expect(predictionPhase(PREDICTION_SWAPS[0])).toBe(1);
    expect(predictionPhase(PREDICTION_SWAPS[1])).toBe(2);
    for (let seed = 0; seed < 50; seed += 1) {
      const session = generatePrediction(seeded(seed));
      expect(session.trials).toHaveLength(PREDICTION_TRIALS);
      expect(session.phases).toHaveLength(PREDICTION_SWAPS.length + 1);
      session.phases.forEach((phase, index) => {
        expect([...phase].sort()).toEqual([0, 1, 2]);
        if (index > 0) expect(phase[0]).not.toBe(session.phases[index - 1][0]);
      });
      session.trials.forEach((trial, index) => {
        expect(trial.pays).toHaveLength(PREDICTION_DOORS);
        expect(trial.best).toBe(session.phases[predictionPhase(index + 1)][0]);
        if (index > 0 && !PREDICTION_SWAPS.includes(index + 1)) {
          expect(trial.best).toBe(session.trials[index - 1].best);
        }
      });
    }
  });

  it('pays the best door at about its rate', () => {
    let paid = 0;
    let total = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      for (const trial of generatePrediction(seeded(seed)).trials) {
        total += 1;
        if (trial.pays[trial.best]) paid += 1;
      }
    }
    expect(Math.abs(paid / total - PREDICTION_RATES[0])).toBeLessThan(0.03);
  });

  it('scores hits above chance, doubled, up to the best door every trial', () => {
    expect(PREDICTION_CHANCE_RATE).toBeCloseTo(1 / 3, 10);
    expect(PREDICTION_CEILING).toBe(37);
    expect(scorePrediction(0)).toBe(0);
    expect(scorePrediction(16)).toBe(0);
    expect(scorePrediction(25)).toBe(17);
    expect(scorePrediction(35)).toBe(PREDICTION_CEILING);
    expect(scorePrediction(PREDICTION_TRIALS)).toBe(PREDICTION_CEILING);
  });
});

describe('The battery', () => {
  it('derives every ceiling from the constants and sums them for the cap', () => {
    expect(ARCTIC_CEILINGS.balloon).toBe(BALLOON_CEILING);
    expect(ARCTIC_CEILINGS.arrows).toBe(ARROWS_COUNT);
    expect(ARCTIC_CEILINGS.sequence).toBe(SEQUENCE_MAX);
    expect(ARCTIC_CEILINGS.tickets).toBe(TICKETS_COUNT);
    expect(ARCTIC_CEILINGS.door).toBe(DOOR_ROUNDS * DOOR_EXACT_POINTS);
    expect(ARCTIC_CEILINGS.token_search).toBe(TOKEN_ROUNDS * TOKEN_POINTS_PER_ROUND);
    expect(ARCTIC_CEILINGS.generator).toBe(GENERATOR_COUNT * GENERATOR_POINTS);
    expect(ARCTIC_CEILINGS.order).toBe(ORDER_ROUNDS * ORDER_POINTS);
    expect(ARCTIC_CEILINGS.balance).toBe(BALANCE_ROUNDS * BALANCE_POINTS);
    expect(ARCTIC_CEILINGS.team_sales).toBe(SALES_CEILING);
    expect(ARCTIC_CEILINGS.patterns).toBe(PATTERNS_COUNT * PATTERNS_POINTS);
    expect(ARCTIC_CEILINGS.prediction).toBe(PREDICTION_CEILING);
    expect(Object.keys(ARCTIC_CEILINGS).sort()).toEqual([...ARCTIC_TASK_KEYS].sort());
    expect(ARCTIC_BATTERY_CEILING).toBe(
      Object.values(ARCTIC_CEILINGS).reduce((total, value) => total + value, 0),
    );
    expect(ARCTIC_BATTERY_CEILING).toBe(
      70 + 100 + 14 + 90 + 72 + 60 + 60 + 60 + 60 + 122 + 50 + 37,
    );
  });

  it('no scorer can pass its ceiling', () => {
    expect(scoreBalloon(1e6)).toBeLessThanOrEqual(ARCTIC_CEILINGS.balloon);
    expect(scoreCorrectMinusWrong(1e6, 0, ARROWS_COUNT)).toBeLessThanOrEqual(
      ARCTIC_CEILINGS.arrows,
    );
    expect(scoreSequence(1e6)).toBeLessThanOrEqual(ARCTIC_CEILINGS.sequence);
    expect(scoreCorrectMinusWrong(1e6, 0, TICKETS_COUNT)).toBeLessThanOrEqual(
      ARCTIC_CEILINGS.tickets,
    );
    expect(DOOR_ROUNDS * scoreDoorStop(0, 0)).toBeLessThanOrEqual(ARCTIC_CEILINGS.door);
    expect(scoreTokenSearch(1e6, 0)).toBeLessThanOrEqual(ARCTIC_CEILINGS.token_search);
    expect(GENERATOR_COUNT * scoreGenerator(1e6)).toBeLessThanOrEqual(ARCTIC_CEILINGS.generator);
    expect(scoreSales(15 * 12, 15 * 12)).toBeGreaterThan(ARCTIC_CEILINGS.team_sales);
    expect(Math.min(scoreSales(15 * 12, 15 * 12), ARCTIC_CEILINGS.team_sales)).toBe(SALES_CEILING);
    expect(scorePrediction(1e6)).toBeLessThanOrEqual(ARCTIC_CEILINGS.prediction);
  });

  it('lands near the shortest real sitting', () => {
    expect(ARCTIC_TOTAL_MINUTES).toBeGreaterThanOrEqual(20);
    expect(ARCTIC_TOTAL_MINUTES).toBeLessThanOrEqual(30);
  });

  it('generates a whole session reproducibly', () => {
    const a = generateArcticSession(seeded(11));
    const b = generateArcticSession(seeded(11));
    expect(a).toEqual(b);
    expect(generateArcticSession(seeded(12))).not.toEqual(a);
    expect(a.balloon.balloons).toHaveLength(BALLOON_COUNT);
    expect(a.arrows).toHaveLength(ARROWS_COUNT);
    expect(a.sequences).toHaveLength(SEQUENCE_ATTEMPTS);
    expect(a.tickets).toHaveLength(TICKETS_COUNT);
    expect(a.door).toHaveLength(DOOR_ROUNDS);
    expect(a.tokens).toHaveLength(TOKEN_ROUNDS);
    expect(a.generators).toHaveLength(GENERATOR_COUNT);
    expect(a.order).toHaveLength(ORDER_ROUNDS);
    expect(a.balance).toHaveLength(BALANCE_ROUNDS);
    expect(a.patterns).toHaveLength(PATTERNS_COUNT);
    expect(a.prediction.trials).toHaveLength(PREDICTION_TRIALS);
  });
});
