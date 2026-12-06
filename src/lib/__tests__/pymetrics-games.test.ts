import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';


import {
  applyTowerMove,
  CARD_DECK_SPECS,
  CARDS_BEST_EXPECTED_GAIN,
  CARDS_BLOCK,
  CARDS_DRAWS,
  CARDS_MAX_POINTS,
  CARDS_START_BALANCE,
  deckExpectedValue,
  describeTowerMove,
  DOTS_MIN_GAP,
  EASY_HARD_MAX_EARNINGS,
  EASY_HARD_PROBABILITIES,
  EASY_HARD_ROUNDS,
  easyHardExpectedValue,
  FACES_PHOTO_MS,
  FACES_PULL_TRIALS,
  FACES_STORY_MS,
  FACES_STORY_TRIALS,
  FACES_TRIALS,
  facesReadout,
  generateCardDecks,
  generateEasyHardRounds,
  generateFacesTrials,
  generateLengthsTrials,
  generateMagnitudesTrials,
  generateMoneyExchange,
  generatePymetricsSession,
  generateStopTrials,
  generateTowersPuzzle,
  generateTowersSession,
  HARD_REWARD_MAX,
  HARD_REWARD_MIN,
  hardChoiceRates,
  isGoodDeck,
  isTowerState,
  KEYPRESSES_MAX_PRESSES,
  KEYPRESSES_PER_POINT,
  LENGTHS_JITTER,
  LENGTHS_LONG_SCALE,
  LENGTHS_REWARD_RATE,
  LENGTHS_SHORT_SCALE,
  LENGTHS_TRIALS,
  MAGNITUDES_BLOCK,
  MAGNITUDES_TRIALS,
  magnitudesAnswer,
  MONEY_EXCHANGES,
  MONEY_FAIR_SHARES,
  MONEY_KEEPS_MOST_SHARE,
  MONEY_MULTIPLIER,
  partnerReturn,
  PYMETRICS_BATTERY_CEILING,
  PYMETRICS_CEILINGS,
  PYMETRICS_GAME_KEYS,
  PYMETRICS_TOTAL_MINUTES,
  randomTowerState,
  scoreCards,
  scoreEasyHard,
  scoreFaces,
  scoreKeypresses,
  scoreStop,
  scoreTowers,
  solveTowers,
  STOP_RED_COUNT,
  STOP_SHOW_MS,
  STOP_GAP_MAX_MS,
  STOP_GAP_MIN_MS,
  STOP_TRIALS,
  TOWER_DISCS,
  TOWER_PEG_CAPACITIES,
  towerKey,
  towerMoves,
  TOWERS_MAX_OPTIMAL,
  TOWERS_MIN_OPTIMAL,
  TOWERS_NEAR_SLACK,
  TOWERS_PLAN,
  TOWERS_PUZZLES,
  towerStatesEqual,
  yellowShare,
  type TowerState,
} from '../batteries/pymetrics-games';
import {
  FACE_EMOTIONS,
  FACE_NEIGHBOURS,
  FACE_PHOTOS,
  FACE_STORIES,
  facePhotoCredits,
  facePhotoUrl,
  type FaceEmotion,
} from '../batteries/faces-bank';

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

/**
 * A second, slower solver: iterative deepening depth first search, sharing
 * nothing with the breadth first search in the module except the move
 * rules. The smallest depth at which it finds the target is the optimum.
 */
function slowOptimal(start: TowerState, target: TowerState, maxDepth: number): number | null {
  const targetKey = towerKey(target);
  const reaches = (state: TowerState, depth: number): boolean => {
    if (towerKey(state) === targetKey) return true;
    if (depth === 0) return false;
    for (const move of towerMoves(state)) {
      const next = applyTowerMove(state, move) as TowerState;
      if (reaches(next, depth - 1)) return true;
    }
    return false;
  };
  for (let depth = 0; depth <= maxDepth; depth += 1) {
    if (reaches(start, depth)) return depth;
  }
  return null;
}

describe('Towers', () => {
  it('only draws legal arrangements', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const state = randomTowerState(seeded(seed));
      expect(isTowerState(state)).toBe(true);
      state.forEach((peg, index) => {
        expect(peg.length).toBeLessThanOrEqual(TOWER_PEG_CAPACITIES[index]);
      });
      expect(state.flat().sort()).toEqual([0, 1, 2, 3, 4]);
    }
  });

  it('refuses moves from an empty peg, onto a full peg, or to the same peg', () => {
    const state: TowerState = [[0, 1, 2], [3, 4], []];
    expect(applyTowerMove(state, { from: 2, to: 0 })).toBeNull();
    expect(applyTowerMove(state, { from: 0, to: 0 })).toBeNull();
    expect(applyTowerMove([[0, 1, 2], [], [3, 4]], { from: 0, to: 2 })).toBeNull();
    expect(applyTowerMove(state, { from: 0, to: 2 })).toEqual([[0, 1], [3, 4], [2]]);
    expect(applyTowerMove(state, { from: 3, to: 0 })).toBeNull();
    // The input is never mutated.
    expect(state).toEqual([[0, 1, 2], [3, 4], []]);
  });

  it('serves puzzles whose optimum an independent solver agrees with', () => {
    // Twelve seeds, because the independent solver is deliberately naive and
    // an eight move puzzle costs it a good fraction of a second.
    for (let seed = 0; seed < 12; seed += 1) {
      const puzzle = generateTowersPuzzle(seeded(seed));
      expect(puzzle.optimal).toBeGreaterThanOrEqual(TOWERS_MIN_OPTIMAL);
      expect(puzzle.optimal).toBeLessThanOrEqual(TOWERS_MAX_OPTIMAL);
      expect(towerStatesEqual(puzzle.start, puzzle.target)).toBe(false);
      // The stored solution replays to the target in exactly `optimal` moves.
      let state = puzzle.start;
      for (const move of puzzle.solution) {
        const next = applyTowerMove(state, move);
        expect(next).not.toBeNull();
        state = next as TowerState;
      }
      expect(puzzle.solution).toHaveLength(puzzle.optimal);
      expect(towerStatesEqual(state, puzzle.target)).toBe(true);
      // And nothing shorter exists.
      expect(slowOptimal(puzzle.start, puzzle.target, puzzle.optimal)).toBe(puzzle.optimal);
    }
  });

  it('solves the trivial cases', () => {
    const state: TowerState = [[0, 1, 2], [3, 4], []];
    expect(solveTowers(state, state)).toEqual({ optimal: 0, moves: [] });
    const one = solveTowers(state, [[0, 1], [3, 4], [2]]);
    expect(one?.optimal).toBe(1);
    expect(one?.moves).toEqual([{ from: 0, to: 2 }]);
  });

  it('is reproducible from a seed and follows the plan, easiest first', () => {
    const a = generateTowersSession(seeded(7));
    const b = generateTowersSession(seeded(7));
    expect(a).toEqual(b);
    expect(a).toHaveLength(TOWERS_PUZZLES);
    expect(a.map((puzzle) => puzzle.optimal)).toEqual([...TOWERS_PLAN]);
    expect(generateTowersSession(seeded(8))).not.toEqual(a);
    for (let seed = 0; seed < 20; seed += 1) {
      const optimums = generateTowersSession(seeded(seed)).map((puzzle) => puzzle.optimal);
      expect(optimums).toEqual([...TOWERS_PLAN]);
    }
    // One whole session through the independent solver as well.
    for (const puzzle of a) {
      expect(slowOptimal(puzzle.start, puzzle.target, puzzle.optimal)).toBe(puzzle.optimal);
    }
  });

  it('stops a depth bounded search short of a far target', () => {
    const start: TowerState = [[0, 1, 2, 3, 4], [], []];
    const target: TowerState = [[4, 3], [2, 1, 0], []];
    const full = solveTowers(start, target);
    expect(full?.optimal).toBe(8);
    expect(solveTowers(start, target, 7)).toBeNull();
    expect(solveTowers(start, target, 8)?.optimal).toBe(8);
  });

  it('scores the three tiers and nothing for an unsolved puzzle', () => {
    expect(scoreTowers(5, 5, true)).toBe(3);
    expect(scoreTowers(4, 5, true)).toBe(3);
    expect(scoreTowers(6, 5, true)).toBe(2);
    expect(scoreTowers(5 + TOWERS_NEAR_SLACK, 5, true)).toBe(2);
    expect(scoreTowers(5 + TOWERS_NEAR_SLACK + 1, 5, true)).toBe(1);
    expect(scoreTowers(20, 5, true)).toBe(1);
    expect(scoreTowers(5, 5, false)).toBe(0);
  });

  it('describes a move by colour and peg number', () => {
    expect(describeTowerMove([[0, 1, 2], [3, 4], []], { from: 1, to: 2 })).toBe(
      'Move the purple disc from peg 2 to peg 3.',
    );
  });

  it('rejects malformed arrangements', () => {
    expect(isTowerState([[0, 1, 2, 3, 4], []])).toBe(false);
    expect(isTowerState([[0, 1, 2, 3], [4], [4]])).toBe(false);
    expect(isTowerState([[0, 1], [2, 3, 4, 5], []])).toBe(false);
    expect(isTowerState([[0, 1, 2], [3, 4, 4], []])).toBe(false);
    expect(TOWER_DISCS).toBe(5);
  });
});

describe('Cards', () => {
  it('has two decks that net minus 25 a draw and two that net plus 25', () => {
    const values = CARD_DECK_SPECS.map((spec) => ({
      kind: spec.kind,
      ev: deckExpectedValue(spec),
    }));
    expect(values).toEqual([
      { kind: 'A', ev: -25 },
      { kind: 'B', ev: -25 },
      { kind: 'C', ev: 25 },
      { kind: 'D', ev: 25 },
    ]);
    expect(isGoodDeck('A')).toBe(false);
    expect(isGoodDeck('D')).toBe(true);
    expect(CARDS_BEST_EXPECTED_GAIN).toBe(CARDS_DRAWS * 25);
  });

  it('deals every block of every deck to exactly its stated total', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const decks = generateCardDecks(seeded(seed));
      expect(decks.map((deck) => deck.label).sort()).toEqual([1, 2, 3, 4]);
      expect(decks.map((deck) => deck.kind).sort()).toEqual(['A', 'B', 'C', 'D']);
      for (const deck of decks) {
        const spec = CARD_DECK_SPECS.find((candidate) => candidate.kind === deck.kind)!;
        expect(deck.cards).toHaveLength(CARDS_DRAWS);
        for (let block = 0; block < CARDS_DRAWS / CARDS_BLOCK; block += 1) {
          const cards = deck.cards.slice(block * CARDS_BLOCK, (block + 1) * CARDS_BLOCK);
          const net = cards.reduce((total, card) => total + card.win - card.loss, 0);
          expect(net).toBe(deckExpectedValue(spec) * CARDS_BLOCK);
          const losses = cards.map((card) => card.loss).filter((loss) => loss > 0);
          expect([...losses].sort((a, b) => a - b)).toEqual(
            [...spec.blockLosses].sort((a, b) => a - b),
          );
        }
      }
    }
  });

  it('moves the good decks around the table', () => {
    const positions = new Set<number>();
    for (let seed = 0; seed < 40; seed += 1) {
      const decks = generateCardDecks(seeded(seed));
      positions.add(decks.find((deck) => deck.kind === 'C')!.label);
    }
    expect(positions.size).toBe(4);
  });

  it('scores the best expected strategy at the cap, and losses at zero', () => {
    expect(scoreCards(CARDS_START_BALANCE)).toBe(0);
    expect(scoreCards(0)).toBe(0);
    expect(scoreCards(CARDS_START_BALANCE + CARDS_BEST_EXPECTED_GAIN)).toBe(CARDS_MAX_POINTS);
    expect(scoreCards(CARDS_START_BALANCE + CARDS_BEST_EXPECTED_GAIN / 2)).toBe(
      CARDS_MAX_POINTS / 2,
    );
    expect(scoreCards(CARDS_START_BALANCE + CARDS_BEST_EXPECTED_GAIN * 3)).toBe(CARDS_MAX_POINTS);
  });
});

describe('Keypresses', () => {
  it('scales presses to points and caps at the plausible rate', () => {
    expect(scoreKeypresses(0)).toBe(0);
    expect(scoreKeypresses(KEYPRESSES_PER_POINT - 1)).toBe(0);
    expect(scoreKeypresses(KEYPRESSES_PER_POINT)).toBe(1);
    expect(scoreKeypresses(120)).toBe(30);
    expect(scoreKeypresses(KEYPRESSES_MAX_PRESSES)).toBe(PYMETRICS_CEILINGS.keypresses);
    expect(scoreKeypresses(KEYPRESSES_MAX_PRESSES * 10)).toBe(PYMETRICS_CEILINGS.keypresses);
    expect(scoreKeypresses(-5)).toBe(0);
  });
});

describe('Easy or Hard', () => {
  it('draws probabilities from the three the task uses and rewards inside the range', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const rounds = generateEasyHardRounds(seeded(seed));
      expect(rounds).toHaveLength(EASY_HARD_ROUNDS);
      for (const round of rounds) {
        expect(EASY_HARD_PROBABILITIES).toContain(round.probability);
        expect(round.hardReward).toBeGreaterThanOrEqual(HARD_REWARD_MIN);
        expect(round.hardReward).toBeLessThanOrEqual(HARD_REWARD_MAX);
        expect(Math.round(round.hardReward * 100) / 100).toBe(round.hardReward);
        expect(round.easyReward).toBe(1);
      }
    }
  });

  it('pays out at about the displayed probability', () => {
    const paid: Record<string, { pays: number; total: number }> = {};
    for (let seed = 0; seed < 400; seed += 1) {
      for (const round of generateEasyHardRounds(seeded(seed))) {
        const key = String(round.probability);
        paid[key] ??= { pays: 0, total: 0 };
        paid[key].total += 1;
        if (round.pays) paid[key].pays += 1;
      }
    }
    for (const probability of EASY_HARD_PROBABILITIES) {
      const { pays, total } = paid[String(probability)];
      expect(total).toBeGreaterThan(500);
      expect(Math.abs(pays / total - probability)).toBeLessThan(0.05);
    }
  });

  it('scores earnings at two points a unit up to the top reward on every round', () => {
    expect(scoreEasyHard(0)).toBe(0);
    expect(scoreEasyHard(-1)).toBe(0);
    expect(scoreEasyHard(4.3)).toBe(9);
    expect(scoreEasyHard(EASY_HARD_MAX_EARNINGS)).toBe(PYMETRICS_CEILINGS.easy_hard);
    expect(scoreEasyHard(EASY_HARD_MAX_EARNINGS + 50)).toBe(PYMETRICS_CEILINGS.easy_hard);
  });

  it('reports the hard rate per probability and null where it never came up', () => {
    const rates = hardChoiceRates([
      { probability: 0.88, hard: true },
      { probability: 0.88, hard: false },
      { probability: 0.12, hard: false },
    ]);
    expect(rates).toEqual([
      { probability: 0.12, rate: 0 },
      { probability: 0.5, rate: null },
      { probability: 0.88, rate: 0.5 },
    ]);
    expect(
      easyHardExpectedValue({ probability: 0.5, hardReward: 3, easyReward: 1, pays: true }, true),
    ).toBe(1.5);
  });
});

describe('Lengths', () => {
  it('balances long and short, keeps them about ten percent apart, and rewards a fixed share', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const trials = generateLengthsTrials(seeded(seed));
      expect(trials).toHaveLength(LENGTHS_TRIALS);
      expect(trials.filter((trial) => trial.kind === 'short')).toHaveLength(LENGTHS_TRIALS / 2);
      for (const trial of trials) {
        const base = trial.kind === 'short' ? LENGTHS_SHORT_SCALE : LENGTHS_LONG_SCALE;
        expect(Math.abs(trial.scale - base)).toBeLessThanOrEqual(LENGTHS_JITTER + 1e-9);
      }
      const shortest = Math.max(...trials.filter((t) => t.kind === 'short').map((t) => t.scale));
      const longest = Math.min(...trials.filter((t) => t.kind === 'long').map((t) => t.scale));
      expect(longest).toBeGreaterThan(shortest);
      expect(trials.filter((trial) => trial.reward > 0)).toHaveLength(
        Math.round(LENGTHS_TRIALS * LENGTHS_REWARD_RATE),
      );
    }
  });
});

describe('Magnitudes', () => {
  it('alternates blocks and marks the answer the way a second computation does', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const trials = generateMagnitudesTrials(seeded(seed));
      expect(trials).toHaveLength(MAGNITUDES_TRIALS);
      trials.forEach((trial, index) => {
        const block = Math.floor(index / MAGNITUDES_BLOCK);
        expect(trial.kind).toBe(block % 2 === 0 ? 'dots' : 'fractions');
        expect(magnitudesAnswer(trial)).toBe(trial.answer);
        if (trial.kind === 'dots') {
          expect(
            Math.abs(yellowShare(trial.left) - yellowShare(trial.right)),
          ).toBeGreaterThanOrEqual(DOTS_MIN_GAP);
          for (const panel of [trial.left, trial.right]) {
            expect(panel.cells).toHaveLength(panel.yellow + panel.blue);
            expect(panel.cells.filter((cell) => cell.yellow)).toHaveLength(panel.yellow);
          }
        } else {
          expect(trial.left.d).not.toBe(trial.right.d);
          expect(trial.left.n).toBeLessThan(trial.left.d);
        }
      });
    }
  });
});

describe('Stop', () => {
  it('holds red at thirty percent of trials with jittered gaps', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const trials = generateStopTrials(seeded(seed));
      expect(trials).toHaveLength(STOP_TRIALS);
      const reds = trials.filter((trial) => trial.red).length;
      expect(reds).toBe(STOP_RED_COUNT);
      expect(reds / STOP_TRIALS).toBeCloseTo(0.3, 5);
      for (const trial of trials) {
        expect(trial.gapMs).toBeGreaterThanOrEqual(STOP_GAP_MIN_MS);
        expect(trial.gapMs).toBeLessThanOrEqual(STOP_GAP_MAX_MS);
      }
    }
    expect(STOP_SHOW_MS).toBe(700);
  });

  it('scores hits less false alarms, floored at zero', () => {
    const trials = generateStopTrials(seeded(3));
    const perfect = trials.map((trial) => trial.red);
    expect(scoreStop(trials, perfect)).toBe(STOP_RED_COUNT);
    expect(
      scoreStop(
        trials,
        trials.map(() => true),
      ),
    ).toBe(0);
    expect(
      scoreStop(
        trials,
        trials.map(() => false),
      ),
    ).toBe(0);
    const oneMiss = perfect.map((wanted, index) =>
      index === perfect.indexOf(true) ? false : wanted,
    );
    expect(scoreStop(trials, oneMiss)).toBe(STOP_RED_COUNT - 1);
  });
});

describe('Money Exchange', () => {
  it('gives one stingy partner in round one and fair partners otherwise', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const session = generateMoneyExchange(seeded(seed));
      expect(session.send).toHaveLength(MONEY_EXCHANGES);
      expect(session.receive).toHaveLength(MONEY_EXCHANGES);
      expect(session.send.filter((exchange) => exchange.keepsMost)).toHaveLength(1);
      for (const exchange of session.send) {
        if (exchange.keepsMost) expect(exchange.returnShare).toBe(MONEY_KEEPS_MOST_SHARE);
        else expect(MONEY_FAIR_SHARES).toContain(exchange.returnShare);
      }
      for (const exchange of session.receive) {
        expect(exchange.sent).toBeGreaterThanOrEqual(3);
        expect(exchange.sent).toBeLessThanOrEqual(8);
      }
    }
  });

  it('returns whole units of the tripled amount', () => {
    expect(partnerReturn(10, 0.5)).toBe(15);
    expect(partnerReturn(4, 0.45)).toBe(Math.round(4 * MONEY_MULTIPLIER * 0.45));
    expect(partnerReturn(0, 0.5)).toBe(0);
  });
});

describe('The battery', () => {
  it('derives every ceiling from the constants and sums them for the cap', () => {
    expect(PYMETRICS_CEILINGS.towers).toBe(TOWERS_PUZZLES * 3);
    expect(PYMETRICS_CEILINGS.cards).toBe(CARDS_MAX_POINTS);
    expect(PYMETRICS_CEILINGS.keypresses).toBe(
      Math.floor(KEYPRESSES_MAX_PRESSES / KEYPRESSES_PER_POINT),
    );
    expect(PYMETRICS_CEILINGS.easy_hard).toBe(Math.round(EASY_HARD_MAX_EARNINGS * 2));
    expect(PYMETRICS_CEILINGS.lengths).toBe(LENGTHS_TRIALS);
    expect(PYMETRICS_CEILINGS.magnitudes).toBe(MAGNITUDES_TRIALS);
    expect(PYMETRICS_CEILINGS.stop).toBe(STOP_RED_COUNT);
    expect(PYMETRICS_CEILINGS.money_exchange).toBe(10);
    expect(PYMETRICS_CEILINGS.faces).toBe(FACES_TRIALS);
    expect(Object.keys(PYMETRICS_CEILINGS).sort()).toEqual([...PYMETRICS_GAME_KEYS].sort());
    expect(PYMETRICS_BATTERY_CEILING).toBe(
      Object.values(PYMETRICS_CEILINGS).reduce((total, value) => total + value, 0),
    );
    expect(PYMETRICS_BATTERY_CEILING).toBe(18 + 40 + 60 + 69 + 40 + 30 + 18 + 10 + 14);
  });

  it('lands near the twenty minutes the real battery takes', () => {
    expect(PYMETRICS_TOTAL_MINUTES).toBeGreaterThanOrEqual(18);
    expect(PYMETRICS_TOTAL_MINUTES).toBeLessThanOrEqual(25);
  });

  it('generates a whole session reproducibly', () => {
    const a = generatePymetricsSession(seeded(11));
    const b = generatePymetricsSession(seeded(11));
    expect(a).toEqual(b);
    expect(a.towers).toHaveLength(TOWERS_PUZZLES);
    expect(a.cards).toHaveLength(4);
    expect(a.easyHard).toHaveLength(EASY_HARD_ROUNDS);
    expect(a.lengths).toHaveLength(LENGTHS_TRIALS);
    expect(a.magnitudes).toHaveLength(MAGNITUDES_TRIALS);
    expect(a.stop).toHaveLength(STOP_TRIALS);
    expect(a.money.send).toHaveLength(MONEY_EXCHANGES);
    expect(a.faces).toHaveLength(FACES_TRIALS);
  });
});

describe('Faces bank', () => {
  it('has a photograph on disk, with a credit, for every entry and several per emotion', () => {
    const files = new Set<string>();
    for (const photo of FACE_PHOTOS) {
      expect(files.has(photo.file)).toBe(false);
      files.add(photo.file);
      expect(existsSync(join('assets', 'faces', photo.file))).toBe(true);
      expect(photo.author.length).toBeGreaterThan(0);
      expect(photo.pexelsId).toBeGreaterThan(0);
      expect(facePhotoUrl(photo)).toBe(`/faces/${photo.file}`);
    }
    for (const emotion of FACE_EMOTIONS) {
      expect(
        FACE_PHOTOS.filter((photo) => photo.emotion === emotion).length,
      ).toBeGreaterThanOrEqual(4);
      expect(FACE_STORIES[emotion].length).toBeGreaterThanOrEqual(3);
      expect(FACE_NEIGHBOURS[emotion]).not.toContain(emotion);
      for (const neighbour of FACE_NEIGHBOURS[emotion]) {
        expect(FACE_EMOTIONS).toContain(neighbour);
      }
    }
    const credits = facePhotoCredits();
    expect(new Set(credits).size).toBe(credits.length);
    expect(new Set(credits)).toEqual(new Set(FACE_PHOTOS.map((p) => p.author)));
    const lower = credits.map((name) => name.toLowerCase());
    expect(lower).toEqual([...lower].sort());
  });

  it('keeps the photographs small enough to preload before a seven second clock', () => {
    let total = 0;
    for (const photo of FACE_PHOTOS) total += statSync(join('assets', 'faces', photo.file)).size;
    expect(total).toBeLessThan(2_000_000);
  });
});

describe('Faces', () => {
  it('serves every emotion at least once on distinct photographs, with the reported story split', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const trials = generateFacesTrials(seeded(seed));
      expect(trials).toHaveLength(FACES_TRIALS);
      expect(new Set(trials.map((t) => t.photo.file)).size).toBe(FACES_TRIALS);
      const emotions = new Set(trials.map((t) => t.photo.emotion));
      for (const emotion of FACE_EMOTIONS) expect(emotions.has(emotion)).toBe(true);
      const withStory = trials.filter((t) => t.story !== null);
      expect(withStory).toHaveLength(FACES_STORY_TRIALS);
      expect(new Set(withStory.map((t) => t.story)).size).toBe(FACES_STORY_TRIALS);
      const pulls = withStory.filter((t) => t.storyEmotion !== t.photo.emotion);
      expect(pulls).toHaveLength(FACES_PULL_TRIALS);
      for (const trial of trials) {
        expect(trial.accepted).toContain(trial.photo.emotion);
        if (trial.story === null) {
          expect(trial.ms).toBe(FACES_PHOTO_MS);
          expect(trial.storyEmotion).toBeNull();
          expect(trial.accepted).toEqual([trial.photo.emotion]);
        } else {
          expect(trial.ms).toBe(FACES_STORY_MS);
          const storyEmotion = trial.storyEmotion as FaceEmotion;
          expect(FACE_STORIES[storyEmotion]).toContain(trial.story);
          if (storyEmotion === trial.photo.emotion) {
            expect(trial.accepted).toEqual([trial.photo.emotion]);
          } else {
            expect(FACE_NEIGHBOURS[trial.photo.emotion]).toContain(storyEmotion);
            expect(trial.accepted).toEqual([trial.photo.emotion, storyEmotion]);
          }
        }
      }
    }
  });

  it('is reproducible from a seed', () => {
    expect(generateFacesTrials(seeded(7))).toEqual(generateFacesTrials(seeded(7)));
  });

  it('scores the face, the story where it pulls, and nothing for a timeout', () => {
    const trials = generateFacesTrials(seeded(3));
    const faceAnswers = trials.map((t) => ({ chosen: t.photo.emotion, ms: 1200 }));
    expect(scoreFaces(trials, faceAnswers)).toBe(FACES_TRIALS);
    const storyAnswers = trials.map((t) => ({
      chosen: t.storyEmotion ?? t.photo.emotion,
      ms: 1200,
    }));
    expect(scoreFaces(trials, storyAnswers)).toBe(FACES_TRIALS);
    const wrong = trials.map((t) => ({
      chosen: FACE_EMOTIONS.find((e) => !t.accepted.includes(e)) as FaceEmotion,
      ms: 1200,
    }));
    expect(scoreFaces(trials, wrong)).toBe(0);
    const timeouts = trials.map(() => ({ chosen: null, ms: 7000 }));
    expect(scoreFaces(trials, timeouts)).toBe(0);
    expect(scoreFaces(trials, [])).toBe(0);
  });

  it('reads out the split between photographs alone and with a story, and which way the pulls went', () => {
    const trials = generateFacesTrials(seeded(5));
    const storyAnswers = trials.map((t) => ({
      chosen: t.storyEmotion ?? t.photo.emotion,
      ms: 2000,
    }));
    const line = facesReadout(trials, storyAnswers);
    expect(line).toContain(`${FACES_TRIALS} of ${FACES_TRIALS}.`);
    expect(line).toContain(
      `Photograph alone: ${FACES_TRIALS - FACES_STORY_TRIALS} of ${FACES_TRIALS - FACES_STORY_TRIALS}, about 2.0s each.`,
    );
    expect(line).toContain(`With a story: ${FACES_STORY_TRIALS} of ${FACES_STORY_TRIALS}.`);
    expect(line).toContain(
      `you went with the story ${FACES_PULL_TRIALS} of ${FACES_PULL_TRIALS} times and the face 0.`,
    );
    const nothing = facesReadout(
      trials,
      trials.map(() => ({ chosen: null, ms: 0 })),
    );
    expect(nothing).toContain(`0 of ${FACES_TRIALS}.`);
    expect(nothing).not.toContain('about');
    expect(nothing).toContain('the story 0 of 2 times and the face 0.');
  });
});
