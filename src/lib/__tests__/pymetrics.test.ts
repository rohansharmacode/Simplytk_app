import { existsSync } from 'fs';
import { join } from 'path';

import { PYMETRICS_FACE_SOURCES } from '@/components/drills/pymetrics/pymetrics-photos';

import {
  cardsReadout,
  clampPoints,
  describePeg,
  easyHardOutcome,
  easyHardReadout,
  emptyMagnitudesTally,
  keypressesReadout,
  lengthsFeedback,
  lengthsReadout,
  listWith,
  magnitudesPoints,
  magnitudesReadout,
  moneyReadout,
  moneyReturnResult,
  moneySendResult,
  moneyStartAmount,
  PYMETRICS,
  PYMETRICS_GAMES,
  pymetricsBars,
  pymetricsStrongRun,
  pymetricsTotal,
  stopReadout,
  tapTower,
  towersMessage,
  towersReadout,
  typicalMinutes,
  type PymetricsResult,
} from '../drills/pymetrics';
import { FACE_EMOTIONS, FACE_PHOTOS } from '../drills/site/faces-bank';
import {
  applyTowerMove,
  CARD_DECK_SPECS,
  CARDS_BLOCK,
  CARDS_DRAWS,
  DOTS_MIN_GAP,
  EASY_HARD_PROBABILITIES,
  EASY_HARD_ROUNDS,
  FACES_PHOTO_MS,
  FACES_PULL_TRIALS,
  FACES_STORY_MS,
  FACES_STORY_TRIALS,
  FACES_TRIALS,
  generatePymetricsSession,
  HARD_REWARD_MAX,
  HARD_REWARD_MIN,
  LENGTHS_TRIALS,
  MAGNITUDES_BLOCK,
  MAGNITUDES_TRIALS,
  magnitudesAnswer,
  MONEY_EXCHANGES,
  PYMETRICS_GAME_KEYS,
  PYMETRICS_TOTAL_MINUTES,
  scoreCards,
  scoreEasyHard,
  scoreFaces,
  scoreKeypresses,
  scoreStop,
  scoreTowers,
  solveTowers,
  STOP_GAP_MAX_MS,
  STOP_GAP_MIN_MS,
  STOP_RED_COUNT,
  STOP_TRIALS,
  TOWER_COLOURS,
  TOWERS_PLAN,
  towerStatesEqual,
  yellowShare,
  type StopTrial,
  type TowerState,
} from '../drills/site/pymetrics-games';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('the site generators (vendored)', () => {
  const sessions = [1, 2, 3].map((seed) => generatePymetricsSession(seeded(seed)));

  it('serves six towers on the plan, each solvable in exactly its optimum', () => {
    for (const session of sessions) {
      expect(session.towers.map((puzzle) => puzzle.optimal)).toEqual([...TOWERS_PLAN]);
      for (const puzzle of session.towers) {
        expect(solveTowers(puzzle.start, puzzle.target)?.optimal).toBe(puzzle.optimal);
        let state: TowerState | null = puzzle.start;
        for (const move of puzzle.solution) state = state ? applyTowerMove(state, move) : null;
        expect(state && towerStatesEqual(state, puzzle.target)).toBe(true);
      }
    }
  });

  it('deals four decks at the Iowa amounts, in a shuffled order on the table', () => {
    for (const session of sessions) {
      expect(session.cards.map((deck) => deck.label)).toEqual([1, 2, 3, 4]);
      expect(session.cards.map((deck) => deck.kind).sort()).toEqual(['A', 'B', 'C', 'D']);
      for (const deck of session.cards) {
        expect(deck.cards).toHaveLength(CARDS_DRAWS);
        const spec = CARD_DECK_SPECS.find((candidate) => candidate.kind === deck.kind)!;
        const blockLoss = spec.blockLosses.reduce((a, b) => a + b, 0);
        for (let block = 0; block < CARDS_DRAWS / CARDS_BLOCK; block++) {
          const cards = deck.cards.slice(block * CARDS_BLOCK, (block + 1) * CARDS_BLOCK);
          expect(cards.reduce((total, card) => total + card.loss, 0)).toBe(blockLoss);
        }
      }
    }
    expect(scoreCards(2000)).toBe(0);
    expect(scoreCards(4000)).toBe(40);
    expect(scoreCards(1000)).toBe(0);
  });

  it('offers eight Easy or Hard rounds at the three chances, hard paying 1.24 to 4.30', () => {
    for (const session of sessions) {
      expect(session.easyHard).toHaveLength(EASY_HARD_ROUNDS);
      for (const round of session.easyHard) {
        expect(EASY_HARD_PROBABILITIES).toContain(round.probability);
        expect(round.hardReward).toBeGreaterThanOrEqual(HARD_REWARD_MIN);
        expect(round.hardReward).toBeLessThanOrEqual(HARD_REWARD_MAX);
      }
    }
    expect(scoreEasyHard(5.5)).toBe(11);
  });

  it('balances the Lengths bars, half short and half long, the long ones longer', () => {
    for (const session of sessions) {
      expect(session.lengths).toHaveLength(LENGTHS_TRIALS);
      const short = session.lengths.filter((trial) => trial.kind === 'short');
      const long = session.lengths.filter((trial) => trial.kind === 'long');
      expect(short).toHaveLength(LENGTHS_TRIALS / 2);
      expect(Math.max(...short.map((t) => t.scale))).toBeLessThan(Math.min(...long.map((t) => t.scale)));
      expect(session.lengths.filter((trial) => trial.reward > 0)).toHaveLength(16);
    }
  });

  it('alternates Magnitudes blocks, dots first, with the answer the larger share or fraction', () => {
    for (const session of sessions) {
      expect(session.magnitudes).toHaveLength(MAGNITUDES_TRIALS);
      session.magnitudes.forEach((trial, index) => {
        expect(trial.kind).toBe(Math.floor(index / MAGNITUDES_BLOCK) % 2 === 0 ? 'dots' : 'fractions');
        expect(trial.answer).toBe(magnitudesAnswer(trial));
        if (trial.kind === 'dots') {
          expect(Math.abs(yellowShare(trial.left) - yellowShare(trial.right))).toBeGreaterThanOrEqual(DOTS_MIN_GAP);
          expect(trial.left.cells).toHaveLength(trial.left.yellow + trial.left.blue);
          for (const cell of [...trial.left.cells, ...trial.right.cells]) {
            expect(cell.x).toBeGreaterThan(0);
            expect(cell.x).toBeLessThan(6);
          }
        } else {
          expect(trial.left.d).not.toBe(trial.right.d);
        }
      });
    }
  });

  it('shows sixty Stop circles, eighteen red, with jittered gaps; hits less false alarms', () => {
    for (const session of sessions) {
      expect(session.stop).toHaveLength(STOP_TRIALS);
      expect(session.stop.filter((trial) => trial.red)).toHaveLength(STOP_RED_COUNT);
      for (const trial of session.stop) {
        expect(trial.gapMs).toBeGreaterThanOrEqual(STOP_GAP_MIN_MS);
        expect(trial.gapMs).toBeLessThanOrEqual(STOP_GAP_MAX_MS);
      }
    }
    const trials: StopTrial[] = [
      { red: true, gapMs: 500 },
      { red: false, gapMs: 500 },
      { red: true, gapMs: 500 },
    ];
    expect(scoreStop(trials, [true, true, true])).toBe(1);
    expect(scoreStop(trials, [false, true, false])).toBe(0);
  });

  it('gives Money Exchange three partners a round, one of whom keeps most', () => {
    for (const session of sessions) {
      expect(session.money.send).toHaveLength(MONEY_EXCHANGES);
      expect(session.money.send.filter((exchange) => exchange.keepsMost)).toHaveLength(1);
      expect(session.money.receive).toHaveLength(MONEY_EXCHANGES);
    }
  });

  it('shows fourteen different faces covering all ten words, six with a story and two that pull', () => {
    for (const session of sessions) {
      const faces = session.faces;
      expect(faces).toHaveLength(FACES_TRIALS);
      expect(new Set(faces.map((trial) => trial.photo.file)).size).toBe(FACES_TRIALS);
      expect(new Set(faces.map((trial) => trial.photo.emotion)).size).toBe(FACE_EMOTIONS.length);
      const stories = faces.filter((trial) => trial.story !== null);
      expect(stories).toHaveLength(FACES_STORY_TRIALS);
      expect(stories.every((trial) => trial.ms === FACES_STORY_MS)).toBe(true);
      expect(faces.filter((trial) => trial.story === null).every((trial) => trial.ms === FACES_PHOTO_MS)).toBe(true);
      expect(faces.filter((trial) => trial.accepted.length === 2)).toHaveLength(FACES_PULL_TRIALS);
      const perfect = faces.map((trial) => ({ chosen: trial.photo.emotion, ms: 1000 }));
      expect(scoreFaces(faces, perfect)).toBe(FACES_TRIALS);
      expect(scoreFaces(faces, [])).toBe(0);
    }
  });
});

describe('the battery', () => {
  it('plays the nine games in the site order', () => {
    expect(PYMETRICS_GAMES.map((game) => game.key)).toEqual([...PYMETRICS_GAME_KEYS]);
  });

  it('calls a strong run 201, as the site does', () => {
    expect(pymetricsStrongRun()).toBe(201);
  });

  it('lists each game in whole minutes, at least one', () => {
    expect(typicalMinutes('towers')).toBe(5);
    expect(typicalMinutes('keypresses')).toBe(1);
    expect(PYMETRICS_TOTAL_MINUTES).toBeGreaterThanOrEqual(20);
  });

  it('clamps a game to its ceiling and never below zero', () => {
    expect(clampPoints('towers', 99)).toBe(18);
    expect(clampPoints('stop', -3)).toBe(0);
    expect(clampPoints('cards', Number.NaN)).toBe(0);
    expect(clampPoints('keypresses', scoreKeypresses(10_000))).toBe(60);
  });

  it('totals the games and scales the bars when one beats its strong run', () => {
    const results: PymetricsResult[] = [
      { key: 'towers', points: 7, readout: '' },
      { key: 'cards', points: 40, readout: '' },
    ];
    expect(pymetricsTotal(results)).toBe(47);
    const { bars, mark } = pymetricsBars(results);
    expect(bars.map((bar) => bar.share)).toEqual([50, 160]);
    expect(bars[1].fill).toBe(1);
    expect(bars[0].fill).toBeCloseTo(50 / 160);
    expect(mark).toBeCloseTo(100 / 160);
    expect(pymetricsBars([{ key: 'towers', points: 14, readout: '' }]).mark).toBeNull();
  });

  it('writes its copy without em dashes or keyboard keys', () => {
    for (const game of PYMETRICS_GAMES) {
      for (const text of [game.brief, game.measures, game.advice]) {
        expect(text).not.toMatch(/\u2014/);
        expect(text).not.toMatch(/space|arrow key|number key|keyboard/i);
      }
    }
  });

  it('spells out the lists in the briefs', () => {
    expect(listWith(['12%', '50%', '88%'], 'or')).toBe('12%, 50% or 88%');
    expect(PYMETRICS_GAMES[3].brief).toContain('(12%, 50% or 88%)');
    expect(PYMETRICS_GAMES[8].brief).toContain('Sadness, Surprise and Puzzlement.');
  });
});

describe('towers', () => {
  const start: TowerState = [[0, 1], [2, 3, 4], []];
  const target: TowerState = [[0], [2, 3, 4], [1]];

  it('lifts the top disc, puts it back, refuses an empty peg and a full one', () => {
    expect(tapTower(start, null, 0, target)).toEqual({ kind: 'select', peg: 0 });
    expect(tapTower(start, 0, 0, target)).toEqual({ kind: 'deselect' });
    expect(tapTower(start, null, 2, target)).toEqual({ kind: 'refused', message: 'That peg is empty.' });
    expect(tapTower(start, 0, 1, target)).toEqual({ kind: 'refused', message: 'Peg 2 is full.' });
  });

  it('moves a disc and says when the board matches the target', () => {
    expect(tapTower(start, 0, 2, target)).toEqual({ kind: 'move', state: target, solved: true });
    const move = tapTower(start, 1, 2, target);
    expect(move.kind === 'move' && move.solved).toBe(false);
  });

  it('scores three for the optimum, two within two extra, one for any solve', () => {
    expect(scoreTowers(4, 4, true)).toBe(3);
    expect(scoreTowers(6, 4, true)).toBe(2);
    expect(scoreTowers(9, 4, true)).toBe(1);
    expect(scoreTowers(4, 4, false)).toBe(0);
  });

  it('reads out each puzzle and the run', () => {
    expect(towersMessage(true, 5, 4, 2)).toBe('Solved in 5. Fewest possible: 4. 2 points.');
    expect(towersMessage(true, 4, 4, 1)).toBe('Solved in 4. Fewest possible: 4. 1 point.');
    expect(towersMessage(false, 9, 6, 0)).toBe('Out of time. Fewest possible was 6.');
    expect(
      towersReadout(
        [
          { solved: true, optimal: true, firstMoveMs: 4000 },
          { solved: true, optimal: false, firstMoveMs: 2000 },
          { solved: false, optimal: false, firstMoveMs: null },
        ],
        6,
      ),
    ).toBe('1 of 6 in the fewest moves, 2 solved. About 3.0s of thinking before the first move.');
  });

  it('describes a peg bottom to top', () => {
    expect(describePeg([0, 1], TOWER_COLOURS)).toBe('red, blue on top');
    expect(describePeg([], TOWER_COLOURS)).toBe('empty');
  });
});

describe('readouts', () => {
  it('cards: where the balance finished and the good draws early and late', () => {
    const draws = [...Array(20).fill(false), ...Array(40).fill(true), ...Array(20).fill(true)];
    draws[79] = false;
    expect(cardsReadout(2350, draws)).toBe(
      'Finished on 2350 from 2000. Good decks: 0 of the first 20 draws, 19 of the last 20.',
    );
  });

  it('keypresses: both rounds and how the second held up', () => {
    expect(keypressesReadout([60, 54])).toBe('60 then 54 taps (6.0 then 5.4 a second), the second round 90% of the first.');
    expect(keypressesReadout([0, 0])).toBe('0 then 0 taps (0.0 then 0.0 a second).');
  });

  it('easy or hard: each outcome, and the hard choices at each chance', () => {
    expect(easyHardOutcome(false, false, 3)).toBe('Not enough taps in time. Nothing this round.');
    expect(easyHardOutcome(true, true, 2.5)).toBe('Completed, and it paid: +2.50.');
    expect(easyHardOutcome(true, false, 2.5)).toBe('Completed, but this one did not pay out.');
    expect(
      easyHardReadout(6.2, [
        { probability: 0.88, hard: true },
        { probability: 0.88, hard: true },
        { probability: 0.12, hard: false },
      ]),
    ).toBe('Earned 6.20. Chose hard 0% at 12%, 100% at 88%.');
  });

  it('lengths: feedback after each bar, and the first and last ten', () => {
    expect(lengthsFeedback({ kind: 'long', scale: 1.05, reward: 10 }, true)).toBe('Right, and it paid 10p.');
    expect(lengthsFeedback({ kind: 'long', scale: 1.05, reward: 0 }, true)).toBe('Right.');
    expect(lengthsFeedback({ kind: 'long', scale: 1.05, reward: 10 }, false)).toBe('Wrong, that one was long.');
    const results = [...Array(10).fill(false), ...Array(20).fill(true), ...Array(10).fill(true)];
    expect(lengthsReadout(results)).toBe('30 of 40. 0% right in the first ten, 100% in the last ten.');
  });

  it('magnitudes: each subtest and the timeouts', () => {
    const tally = emptyMagnitudesTally();
    tally.dots = [12, 15];
    tally.fractions = [10, 15];
    tally.late = 2;
    expect(magnitudesPoints(tally)).toBe(22);
    expect(magnitudesReadout(tally)).toBe('Dots 12 of 15, fractions 10 of 15, 2 timed out.');
    expect(magnitudesReadout(emptyMagnitudesTally())).toBe('Dots 0 of 0, fractions 0 of 0.');
  });

  it('stop: hits, taps on green and the reaction time', () => {
    const trials: StopTrial[] = [
      { red: true, gapMs: 500 },
      { red: false, gapMs: 500 },
      { red: false, gapMs: 500 },
    ];
    expect(stopReadout(trials, [true, true, false], [400, 500])).toBe(
      `1 of ${STOP_RED_COUNT} reds hit, 1 tap on green, 450ms to react.`,
    );
    expect(stopReadout(trials, [false, false, false], [])).toBe(`0 of ${STOP_RED_COUNT} reds hit, 0 taps on green.`);
  });

  it('money exchange: each exchange in both seats, and the trust readout', () => {
    expect(moneySendResult(6, 9)).toBe(
      'You sent 6, which became 18. Your partner sent back 9. You end this exchange with 13, they end with 9.',
    );
    expect(moneyReturnResult(5, 7)).toBe(
      'You returned 7 of the 15. You end this exchange with 18, your partner with 12.',
    );
    expect(moneyStartAmount(1, [], 0)).toBe(5);
    expect(moneyStartAmount(2, [{ sent: 5 }], 0)).toBe(8);
    const send = [
      { returnShare: 0.5, keepsMost: false },
      { returnShare: 0.1, keepsMost: true },
      { returnShare: 0.45, keepsMost: false },
    ];
    expect(
      moneyReadout(send, [6, 8, 2], [
        { received: 15, returned: 6 },
        { received: 9, returned: 3 },
        { received: 24, returned: 12 },
      ]),
    ).toBe('Sent 70% of your ten on average up to the partner who kept most, 20% after. Returned 41% of what you were sent.');
    expect(moneyReadout([{ returnShare: 0.1, keepsMost: true }], [10], [])).toBe(
      'Sent 100% of your ten on average up to the partner who kept most. Returned 0% of what you were sent.',
    );
  });
});

describe('the Faces photographs', () => {
  it('ships every photograph the site serves, and maps each one', () => {
    for (const photo of FACE_PHOTOS) {
      expect(existsSync(join(__dirname, '../../../assets/images/pymetrics-faces', photo.file))).toBe(true);
      expect(PYMETRICS_FACE_SOURCES[photo.file]).toBeDefined();
    }
    expect(Object.keys(PYMETRICS_FACE_SOURCES)).toHaveLength(FACE_PHOTOS.length);
  });
});

describe('timings', () => {
  it('keeps the site pauses', () => {
    expect(PYMETRICS).toMatchObject({ revealMs: 900, outcomeMs: 1400, feedbackMs: 650, nextMs: 250, facesGapMs: 350 });
  });
});
