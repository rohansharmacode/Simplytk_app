import {
  ARCTIC,
  ARCTIC_TASKS,
  EMPTY_ARROW_TALLY,
  EMPTY_DOOR_TALLY,
  EMPTY_TICKET_TALLY,
  PREDICTION_PHASE_SIZES,
  arrowsNoticeShown,
  arrowsReadout,
  balloonDiameter,
  balloonReadout,
  batteryTotal,
  clampTaskPoints,
  dialSpot,
  doorReadout,
  doorStopLine,
  equilateralTriangle,
  generatorPressLine,
  generatorReadout,
  hexagonBand,
  pacedDueAt,
  predictionReadout,
  roundPoints,
  roundsReadout,
  salesReadout,
  salesTotals,
  sequenceReadout,
  sequenceSchedule,
  share,
  tallyArrow,
  tallyDoor,
  tallyTicket,
  ticketRemindersShown,
  ticketSwitched,
  ticketsReadout,
  tokenReadout,
  typicalMinutes,
} from '../drills/arctic-shores-style-tasks';
import {
  ARCTIC_BATTERY_CEILING,
  ARCTIC_CEILINGS,
  ARCTIC_TASK_KEYS,
  ARCTIC_TOTAL_MINUTES,
  ARROWS_COUNT,
  ARROWS_REVERSAL_AFTER,
  BALANCE_ROUNDS,
  BALLOON_CEILING,
  BALLOON_COUNT,
  DOOR_MAX_REVOLUTIONS,
  DOOR_POSITIONS,
  DOOR_ROUNDS,
  GENERATOR_COUNT,
  GENERATOR_MAX_PRESSES,
  GENERATOR_TARGET,
  ORDER_ROUNDS,
  PATTERNS_COUNT,
  PREDICTION_CEILING,
  PREDICTION_TRIALS,
  SALES_CEILING,
  SALES_ROUNDS,
  SALES_STRATEGIES,
  SEQUENCE_ATTEMPTS,
  SEQUENCE_CELLS,
  SEQUENCE_MAX,
  TICKETS_COUNT,
  TICKETS_REMINDER_UNTIL,
  TOKEN_ROUNDS,
  TOKEN_ROUND_SIZES,
  defensibleBalanceAnswers,
  determinedOrderFigure,
  doorPointerAt,
  doorTargetAt,
  generateArcticSession,
  generatorMaxWatts,
  generatorPressDelta,
  panWeight,
  playSales,
  predictionPhase,
  salesBestScore,
  salesReply,
  sameOrderFigure,
  samePan,
  scoreBalloon,
  scoreCorrectMinusWrong,
  scoreDoorStop,
  scoreGenerator,
  scorePrediction,
  scoreSales,
  scoreSequence,
  scoreTokenSearch,
  sequencePlaybackMs,
  ticketAnswer,
  type ArcticSession,
  type ArrowTrial,
  type SalesPrice,
  type TicketTrial,
} from '../drills/site/arctic-tasks';
import { INDUCTIVE_TILE_COUNT } from '../drills/site/inductive-reasoning';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = [1, 7, 42, 2024, 99991];
const sessions: ArcticSession[] = SEEDS.map((seed) => generateArcticSession(seeded(seed)));

describe('arctic battery specs', () => {
  it('lists the twelve tasks in the site order with the site ceilings', () => {
    expect(ARCTIC_TASKS.map((task) => task.key)).toEqual([...ARCTIC_TASK_KEYS]);
    for (const task of ARCTIC_TASKS) expect(task.ceiling).toBe(ARCTIC_CEILINGS[task.key]);
    expect(ARCTIC_TASKS.reduce((total, task) => total + task.ceiling, 0)).toBe(ARCTIC_BATTERY_CEILING);
    expect(ARCTIC.ceiling).toBe(ARCTIC_BATTERY_CEILING);
  });

  it('writes briefs for a touch screen: no keys, no em dashes', () => {
    for (const task of ARCTIC_TASKS) {
      const copy = [task.name, task.brief, task.trait, task.measures, task.advice].join(' ');
      expect(copy).not.toMatch(/\u2014/);
      expect(copy).not.toMatch(/\bkeys?\b|space bar|\bspace\b|press [A-Z]\b|\bY or N\b|\bH or L\b/i);
      expect(task.brief.length).toBeGreaterThan(40);
    }
  });

  it('names every token round size in the brief', () => {
    const brief = ARCTIC_TASKS.find((task) => task.key === 'token_search')!.brief;
    expect(brief).toContain('Rounds of 4, 6, 8, 10, 12 and 12 boxes');
  });

  it('gives each task at least a minute on the setup card and about 25 minutes in all', () => {
    for (const key of ARCTIC_TASK_KEYS) expect(typicalMinutes(key)).toBeGreaterThanOrEqual(1);
    expect(ARCTIC_TOTAL_MINUTES).toBe(25);
  });
});

describe('arctic totals', () => {
  it('clamps a task to its ceiling, rounds it and never goes below zero', () => {
    expect(clampTaskPoints(12.6, 60)).toBe(13);
    expect(clampTaskPoints(99, 60)).toBe(60);
    expect(clampTaskPoints(-4, 60)).toBe(0);
    expect(clampTaskPoints(Number.NaN, 60)).toBe(0);
  });

  it('adds the clamped points', () => {
    expect(
      batteryTotal([
        { key: 'balloon', points: 30, readout: '' },
        { key: 'arrows', points: 0, readout: 'Skipped.' },
        { key: 'sequence', points: 9, readout: '' },
      ]),
    ).toBe(39);
  });

  it('pays a fixed share per right round', () => {
    expect(roundPoints(3, ARCTIC_CEILINGS.order, ORDER_ROUNDS)).toBe(15);
    expect(roundPoints(BALANCE_ROUNDS, ARCTIC_CEILINGS.balance, BALANCE_ROUNDS)).toBe(ARCTIC_CEILINGS.balance);
    expect(roundPoints(1, ARCTIC_CEILINGS.patterns, PATTERNS_COUNT)).toBe(5);
    expect(roundsReadout(4, 12, 2)).toBe('4 of 12 right, 2 out of time.');
  });
});

describe('arctic readouts', () => {
  it('reads out the balloon run by colour', () => {
    expect(
      balloonReadout(85, 3, { red: 8, blue: 16, green: 32 }, { red: [3, 5], blue: [], green: [10] }),
    ).toBe(
      'Banked 85p, 3 burst. Mean pumps by colour: red 4.0 (burst anywhere up to 8), blue 0.0 (burst anywhere up to 16), green 10.0 (burst anywhere up to 32).',
    );
  });

  it('grows the balloon from 48 to 192 points', () => {
    expect(balloonDiameter(0)).toBe(48);
    expect(balloonDiameter(10)).toBeCloseTo(92.8);
    expect(balloonDiameter(500)).toBe(192);
  });

  it('tallies arrows by kind and shares them', () => {
    const congruent: ArrowTrial = { centre: 'left', congruent: true, red: false, answer: 'left' };
    const red: ArrowTrial = { centre: 'left', congruent: false, red: true, answer: 'right' };
    let tally = tallyArrow(EMPTY_ARROW_TALLY, congruent, true);
    tally = tallyArrow(tally, red, false);
    tally = tallyArrow(tally, red, true);
    expect(tally.correct).toBe(2);
    expect(tally.wrong).toBe(1);
    expect(arrowsReadout(tally)).toBe(
      '2 right, 1 wrong or missed. Congruent 100%, incongruent none seen, red 50%.',
    );
    expect(EMPTY_ARROW_TALLY.correct).toBe(0);
  });

  it('shows the reversal notice for five arrows after the rule arrives', () => {
    expect(arrowsNoticeShown(ARROWS_REVERSAL_AFTER - 1)).toBe(false);
    expect(arrowsNoticeShown(ARROWS_REVERSAL_AFTER)).toBe(true);
    expect(arrowsNoticeShown(ARROWS_REVERSAL_AFTER + 4)).toBe(true);
    expect(arrowsNoticeShown(ARROWS_REVERSAL_AFTER + 5)).toBe(false);
  });

  it('paces items off the start time, not the last one', () => {
    expect(pacedDueAt(1000, 0, 900)).toBe(1900);
    expect(pacedDueAt(1000, 9, 900)).toBe(10000);
  });

  it('plays a sequence with a lead-in and gaps', () => {
    const { steps, done } = sequenceSchedule([3, 7], 450);
    expect(steps).toEqual([
      { at: 500, lit: 3 },
      { at: 950, lit: null },
      { at: 1100, lit: 7 },
      { at: 1550, lit: null },
    ]);
    expect(done).toBe(1700);
    expect(sequenceReadout(6, 1, [7])).toBe('Longest replayed 6. 1 miss at length 7.');
    expect(sequenceReadout(4, 0, [])).toBe('Longest replayed 4. 0 misses.');
  });

  it('tallies tickets by switch and repeat', () => {
    const tickets: TicketTrial[] = [
      { position: 'top', shape: 'circle', number: 2, answer: true },
      { position: 'bottom', shape: 'square', number: 3, answer: false },
      { position: 'bottom', shape: 'circle', number: 3, answer: true },
    ];
    expect(ticketSwitched(tickets, 0)).toBe(false);
    expect(ticketSwitched(tickets, 1)).toBe(true);
    expect(ticketSwitched(tickets, 2)).toBe(false);
    let tally = tallyTicket(EMPTY_TICKET_TALLY, false, true);
    tally = tallyTicket(tally, true, false);
    expect(ticketsReadout(tally)).toBe(
      '1 right, 1 wrong or missed. 0% right when the question switched, 100% when it stayed.',
    );
    expect(ticketRemindersShown(TICKETS_REMINDER_UNTIL - 1)).toBe(true);
    expect(ticketRemindersShown(TICKETS_REMINDER_UNTIL)).toBe(false);
  });

  it('reads a door stop and tallies the rounds', () => {
    expect(doorStopLine(0, true, 3, 3)).toBe('No stop. Nothing this round.');
    expect(doorStopLine(3, false, 3, 3)).toBe('Exact: 3 points.');
    expect(doorStopLine(1, false, 2, 3)).toBe('One off: 1 point.');
    expect(doorStopLine(0, false, 0, 6)).toBe('Stopped on 1, target 7. Nothing.');
    let tally = tallyDoor(EMPTY_DOOR_TALLY, 3, true);
    tally = tallyDoor(tally, 1, true);
    tally = tallyDoor(tally, 0, false);
    expect(doorReadout(tally)).toBe('1 exact, 1 one off, 1 missed. 1 of the 12 moving-target rounds exact.');
  });

  it('puts dial position 1 at the top and goes clockwise', () => {
    const top = dialSpot(0, 100);
    expect(top.x).toBeCloseTo(0);
    expect(top.y).toBeCloseTo(-100);
    const right = dialSpot(DOOR_POSITIONS / 4, 100);
    expect(right.x).toBeCloseTo(100);
    expect(right.y).toBeCloseTo(0);
  });

  it('words the token, generator, sales and prediction readouts', () => {
    expect(tokenReadout(5, 6, 1)).toBe('5 of 6 rounds completed, 1 return to a box that had already paid.');
    expect(tokenReadout(6, 6, 0)).toBe('6 of 6 rounds completed, 0 returns to a box that had already paid.');
    expect(generatorPressLine(0, 20)).toBe('A: +20');
    expect(generatorPressLine(2, -30)).toBe('C: -30');
    expect(
      generatorReadout(
        [
          {
            rules: [
              { kind: 'flat', amount: 10 },
              { kind: 'drain', amount: 15 },
              { kind: 'parity', amount: 30 },
            ],
          },
        ],
        1,
        34,
      ),
    ).toBe(
      'Reached 300 on 1 of 4, about 9 presses a generator. Rules were 1: A adds 10 every press; B drains 15 every press; C drains 10 on odd presses and adds 30 on even ones.',
    );
    const history: { you: SalesPrice; them: SalesPrice }[] = [
      { you: 'high', them: 'high' },
      { you: 'low', them: 'high' },
      { you: 'low', them: 'low' },
    ];
    expect(salesTotals(history)).toEqual({ mine: 24, theirs: 14 });
    expect(salesReadout(['high', 'low', 'low'], 24, 14, 'titForTat')).toBe(
      `Priced high 1 of ${SALES_ROUNDS} rounds. You 24, the other team 14, company 38. They were playing tit for tat: high first, then whatever you did last round.`,
    );
    expect(PREDICTION_PHASE_SIZES).toEqual([17, 18, 15]);
    expect(PREDICTION_PHASE_SIZES.reduce((a, b) => a + b, 0)).toBe(PREDICTION_TRIALS);
    expect(predictionReadout(30, [12, 10, 9])).toBe(
      '30 hits of 50. Picked the best door on 12 of 17, 10 of 18, 9 of 15 trials across the three stretches.',
    );
    expect(share(0, 0)).toBe('none seen');
  });

  it('keeps every readout free of em dashes', () => {
    const lines = [
      arrowsReadout(EMPTY_ARROW_TALLY),
      ticketsReadout(EMPTY_TICKET_TALLY),
      doorReadout(EMPTY_DOOR_TALLY),
      tokenReadout(0, 6, 0),
      sequenceReadout(0, 3, [4, 4, 4]),
      predictionReadout(0, [0, 0, 0]),
      generatorReadout(sessions[0].generators, 0, 0),
    ];
    for (const line of lines) expect(line).not.toMatch(/\u2014/);
  });
});

describe('arctic geometry', () => {
  it('builds a hexagon from three bands that reach its corners', () => {
    const r = 20;
    const band = hexagonBand(r);
    // A band's corner sits on the circumcircle, so three turned copies make the hexagon.
    expect(Math.hypot(band.width / 2, band.height / 2)).toBeCloseTo(r);
  });

  it('puts an equilateral triangle centroid one third up from its base', () => {
    const r = 30;
    const triangle = equilateralTriangle(r);
    expect(triangle.height - triangle.apexAbove).toBeCloseTo(r / 2);
    // The base corners sit on the circumcircle too.
    expect(Math.hypot(triangle.halfBase, triangle.height - triangle.apexAbove)).toBeCloseTo(r);
  });
});

describe('arctic site logic (vendored)', () => {
  it('draws a full session quickly enough to start on a tap', () => {
    const started = Date.now();
    generateArcticSession(seeded(5));
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('serves ten balloons of each colour with burst points inside their range', () => {
    for (const session of sessions) {
      const { balloons, ranges } = session.balloon;
      expect(balloons).toHaveLength(BALLOON_COUNT);
      expect(new Set(Object.values(ranges))).toEqual(new Set([8, 16, 32]));
      for (const colour of ['red', 'blue', 'green'] as const) {
        expect(balloons.filter((b) => b.colour === colour)).toHaveLength(10);
      }
      for (const balloon of balloons) {
        expect(balloon.burstAt).toBeGreaterThanOrEqual(1);
        expect(balloon.burstAt).toBeLessThanOrEqual(ranges[balloon.colour]);
      }
    }
    expect(scoreBalloon(0)).toBe(0);
    expect(scoreBalloon(95)).toBe(9);
    expect(scoreBalloon(1_000_000)).toBe(BALLOON_CEILING);
  });

  it('serves arrows with no red before the notice and answers that follow the rule', () => {
    for (const session of sessions) {
      expect(session.arrows).toHaveLength(ARROWS_COUNT);
      session.arrows.forEach((trial, index) => {
        if (index < ARROWS_REVERSAL_AFTER) expect(trial.red).toBe(false);
        expect(trial.answer).toBe(trial.red ? (trial.centre === 'left' ? 'right' : 'left') : trial.centre);
      });
      expect(session.arrows.filter((t) => t.congruent)).toHaveLength(ARROWS_COUNT / 2);
    }
    expect(scoreCorrectMinusWrong(60, 20, ARROWS_COUNT)).toBe(40);
    expect(scoreCorrectMinusWrong(10, 20, ARROWS_COUNT)).toBe(0);
  });

  it('serves sequences that never light a cell twice running, faster as they grow', () => {
    for (const session of sessions) {
      expect(session.sequences).toHaveLength(SEQUENCE_ATTEMPTS);
      for (const sequence of session.sequences) {
        expect(sequence).toHaveLength(SEQUENCE_MAX);
        sequence.forEach((cell, i) => {
          expect(cell).toBeGreaterThanOrEqual(0);
          expect(cell).toBeLessThan(SEQUENCE_CELLS);
          if (i > 0) expect(cell).not.toBe(sequence[i - 1]);
        });
      }
    }
    expect(sequencePlaybackMs(4)).toBe(450);
    expect(sequencePlaybackMs(10)).toBe(250);
    expect(sequencePlaybackMs(14)).toBe(250);
    expect(scoreSequence(9)).toBe(9);
    expect(scoreSequence(99)).toBe(SEQUENCE_MAX);
  });

  it('serves tickets whose answers match their position', () => {
    for (const session of sessions) {
      expect(session.tickets).toHaveLength(TICKETS_COUNT);
      for (const ticket of session.tickets) expect(ticket.answer).toBe(ticketAnswer(ticket));
    }
    expect(ticketAnswer({ position: 'top', shape: 'square', number: 4 })).toBe(true);
    expect(ticketAnswer({ position: 'bottom', shape: 'square', number: 4 })).toBe(false);
  });

  it('turns the door dial off the clock and scores a stop', () => {
    for (const session of sessions) {
      expect(session.door).toHaveLength(DOOR_ROUNDS);
      expect(session.door[0].periodMs).toBe(2000);
      expect(session.door[DOOR_ROUNDS - 1].periodMs).toBe(800);
    }
    const round = { target: 11, periodMs: 1200, moving: true };
    expect(doorPointerAt(round, 0)).toBe(0);
    expect(doorPointerAt(round, 1199)).toBe(11);
    expect(doorPointerAt(round, 1200)).toBe(0);
    expect(doorTargetAt(round, 1200)).toBe(0);
    expect(doorTargetAt({ ...round, moving: false }, 5000)).toBe(11);
    expect(scoreDoorStop(0, 11)).toBe(1);
    expect(scoreDoorStop(5, 5)).toBe(3);
    expect(scoreDoorStop(2, 5)).toBe(0);
    expect(DOOR_MAX_REVOLUTIONS).toBeGreaterThan(1);
  });

  it('serves token rounds with distinct cells and a full order', () => {
    for (const session of sessions) {
      expect(session.tokens).toHaveLength(TOKEN_ROUNDS);
      session.tokens.forEach((round, index) => {
        expect(round.boxes).toBe(TOKEN_ROUND_SIZES[index]);
        expect(new Set(round.cells).size).toBe(round.boxes);
        expect([...round.order].sort((a, b) => a - b)).toEqual(
          Array.from({ length: round.boxes }, (_, i) => i),
        );
      });
    }
    expect(scoreTokenSearch(6, 0)).toBe(60);
    expect(scoreTokenSearch(1, 15)).toBe(0);
  });

  it('serves generators that can reach the target', () => {
    for (const session of sessions) {
      expect(session.generators).toHaveLength(GENERATOR_COUNT);
      for (const generator of session.generators) {
        expect(generatorMaxWatts(generator, GENERATOR_MAX_PRESSES)).toBeGreaterThanOrEqual(GENERATOR_TARGET);
      }
    }
    expect(generatorPressDelta({ kind: 'repeatPenalty', amount: 25 }, 1, true)).toBe(-30);
    expect(generatorPressDelta({ kind: 'parity', amount: 30 }, 1, false)).toBe(30);
    expect(scoreGenerator(GENERATOR_TARGET)).toBe(15);
    expect(scoreGenerator(150)).toBe(8);
  });

  it('serves order rounds whose answer the four figures determine', () => {
    for (const session of sessions) {
      expect(session.order).toHaveLength(ORDER_ROUNDS);
      for (const round of session.order) {
        const determined = determinedOrderFigure(round.shown);
        expect(determined).not.toBeNull();
        expect(sameOrderFigure(determined!, round.answer)).toBe(true);
      }
    }
  });

  it('serves balance rounds with exactly one defensible answer', () => {
    for (const session of sessions) {
      expect(session.balance).toHaveLength(BALANCE_ROUNDS);
      for (const round of session.balance) {
        const answers = defensibleBalanceAnswers(round.scales, round.given);
        expect(answers).toHaveLength(1);
        expect(samePan(answers[0], round.answer)).toBe(true);
        expect(panWeight(round.answer, round.weights)).toBe(panWeight(round.given, round.weights));
      }
    }
  });

  it('replies to prices by strategy and caps the score at the searched best', () => {
    const quiet = (strategy: (typeof SALES_STRATEGIES)[number]) => ({
      strategy,
      noise: Array<boolean>(SALES_ROUNDS).fill(false),
    });
    expect(salesReply(quiet('titForTat'), 0, [])).toBe('high');
    expect(salesReply(quiet('titForTat'), 2, ['high', 'low'])).toBe('low');
    expect(salesReply(quiet('grimTrigger'), 3, ['low', 'high', 'high'])).toBe('low');
    expect(salesReply(quiet('cooperateThenDefect'), 7, [])).toBe('low');
    const allHigh = playSales(quiet('titForTat'), Array<SalesPrice>(SALES_ROUNDS).fill('high'));
    expect(allHigh.yours).toBe(8 * SALES_ROUNDS);
    expect(scoreSales(allHigh.yours, allHigh.theirs)).toBe(120);
    expect(Math.max(...SALES_STRATEGIES.map(salesBestScore))).toBe(SALES_CEILING);
  });

  it('serves pattern items of nine tiles with the odd tile among them', () => {
    for (const session of sessions) {
      expect(session.patterns).toHaveLength(PATTERNS_COUNT);
      for (const item of session.patterns) {
        expect(item.tiles).toHaveLength(INDUCTIVE_TILE_COUNT);
        expect(item.tiles.some((tile) => tile.id === item.answerId)).toBe(true);
      }
    }
  });

  it('moves the best prediction door at each swap and scores hits above chance', () => {
    for (const session of sessions) {
      expect(session.prediction.trials).toHaveLength(PREDICTION_TRIALS);
      const [a, b, c] = session.prediction.phases;
      expect(b[0]).not.toBe(a[0]);
      expect(c[0]).not.toBe(b[0]);
      session.prediction.trials.forEach((trial, index) => {
        expect(trial.best).toBe(session.prediction.phases[predictionPhase(index + 1)][0]);
      });
    }
    expect(scorePrediction(0)).toBe(0);
    expect(scorePrediction(PREDICTION_TRIALS)).toBe(PREDICTION_CEILING);
  });
});
