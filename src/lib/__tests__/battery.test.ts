import {
  ACTIVATE_HIDE_AT,
  NEURO_BATTERY,
  TRADING_BATTERY,
  activateDuration,
  activatePoints,
  balloonSize,
  batteryBreakdown,
  batteryMaxPoints,
  canTapNumber,
  checkNumberBox,
  clampGamePoints,
  indicatorWait,
  numberBoxDifficulty,
  numberBoxDisplay,
  numberBoxSource,
  type NumberBoxToken,
} from '../drills/battery';
import {
  BALLOON_MAX_PUMPS,
  CONNECT_TRIALS,
  NBACK_N,
  NBACK_TRIALS,
  NEURO_BATTERY_CEILING,
  PATTERN_MAX_GUESSES,
  SUSTAINED_TRIALS,
  TRADING_BATTERY_CEILING,
  WITHHOLD_DIGIT,
  balloonBurstAt,
  consistentFigures,
  generateCodeCompare,
  generateConnect,
  generateNBack,
  generateNumberBox,
  generateSustained,
  indicatorWindowMs,
  matchCount,
  numberBoxSolvable,
  randomFigure,
  scorePatternGuess,
  scoreResponses,
} from '../drills/site/battery-games';
import { SPRINT_QUESTIONS, buildSprint } from '../drills/site/cognitive-sprint';
import { countDepartures } from '../drills/site/exam-conditions';
import {
  WONDERLIC,
  answerSprint,
  appStateDeparture,
  bestCorrect,
  departuresLabel,
  newSprintPaper,
  reviewLine,
  sprintBestVariant,
  sprintClock,
  sprintFinished,
  sprintOutcome,
  startSprintRun,
} from '../drills/wonderlic-style-test';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('battery specs', () => {
  it('match the site: five trading games and four neuro tasks, in order', () => {
    expect(TRADING_BATTERY.map((game) => game.key)).toEqual([
      'number_box',
      'code_compare',
      'pattern_guess',
      'balloon',
      'indicator',
    ]);
    expect(NEURO_BATTERY.map((game) => game.key)).toEqual(['collect', 'activate', 'connect', 'synchronise']);
    expect(batteryMaxPoints(TRADING_BATTERY)).toBe(221);
    expect(batteryMaxPoints(NEURO_BATTERY)).toBe(162);
  });

  it('sum their ceilings to the site leaderboard caps', () => {
    expect(TRADING_BATTERY.reduce((sum, game) => sum + game.ceiling, 0)).toBe(TRADING_BATTERY_CEILING);
    expect(NEURO_BATTERY.reduce((sum, game) => sum + game.ceiling, 0)).toBe(NEURO_BATTERY_CEILING);
  });

  it('clamps a game to its ceiling and never below zero', () => {
    const balloon = TRADING_BATTERY[3];
    expect(clampGamePoints(balloon, 9999)).toBe(balloon.ceiling);
    expect(clampGamePoints(balloon, -3)).toBe(0);
    expect(clampGamePoints(balloon, 42)).toBe(42);
  });
});

describe('battery breakdown', () => {
  it('totals the points and draws bars against the strong run', () => {
    const { total, rows, mark } = batteryBreakdown(NEURO_BATTERY, [
      { key: 'collect', points: 9 },
      { key: 'activate', points: 36 },
    ]);
    expect(total).toBe(45);
    expect(rows.map((row) => row.fill)).toEqual([0.5, 1]);
    expect(mark).toBeNull();
  });

  it('rescales when a game beats the strong run, and shows the mark', () => {
    const { rows, mark } = batteryBreakdown(NEURO_BATTERY, [
      { key: 'collect', points: 36 }, // 200% of 18
      { key: 'activate', points: 18 }, // 50% of 36
    ]);
    expect(rows[0].fill).toBe(1);
    expect(rows[1].fill).toBe(0.25);
    expect(mark).toBe(0.5);
  });
});

describe('number box', () => {
  it('always deals a solvable puzzle with a non-trivial target', () => {
    const random = seeded(7);
    for (let i = 0; i < 150; i += 1) {
      const difficulty = i % 2 === 0 ? 'easy' : 'hard';
      const puzzle = generateNumberBox(random, difficulty);
      expect(puzzle.numbers).toHaveLength(4);
      expect(numberBoxSolvable(puzzle.numbers, puzzle.target)).toBe(true);
      expect(puzzle.target).toBeGreaterThanOrEqual(difficulty === 'easy' ? 10 : 20);
      expect(puzzle.numbers).not.toContain(puzzle.target);
    }
  });

  const puzzle = { numbers: [3, 5, 4, 2], target: 30 };
  const tokens = (...items: (number | '+' | '-' | '*' | '/' | '(' | ')')[]): NumberBoxToken[] =>
    items.map((item) =>
      typeof item === 'number' ? { kind: 'number', tile: puzzle.numbers.indexOf(item) } : { kind: 'op', op: item },
    );

  it('builds the parser text and the shown text from keypad taps', () => {
    const entry = tokens('(', 3, '+', 5, ')', '*', 4, '-', 2);
    expect(numberBoxSource(entry, puzzle.numbers)).toBe('( 3 + 5 ) * 4 - 2');
    expect(numberBoxDisplay(entry, puzzle.numbers)).toBe('(3 + 5) × 4 − 2');
    expect(checkNumberBox(numberBoxSource(entry, puzzle.numbers), puzzle)).toEqual({ ok: true });
  });

  it('gives the site feedback for a wrong total, a missing number and a broken expression', () => {
    expect(checkNumberBox('3 + 5 + 4 + 2', puzzle)).toEqual({ ok: false, message: 'That comes to 14.' });
    expect(checkNumberBox('3 + 5 + 4', puzzle)).toEqual({
      ok: false,
      message: 'Use each of the four numbers exactly once.',
    });
    expect(checkNumberBox('( 3 + 5 * 4 - 2', puzzle)).toEqual({
      ok: false,
      message: 'That is not an expression this can read.',
    });
    expect(checkNumberBox('3 / ( 5 - 5 ) + 4 + 2', { numbers: [3, 5, 5, 4], target: 1 }).ok).toBe(false);
  });

  it('rounds a fractional total to two places in the feedback', () => {
    expect(checkNumberBox('3 / 4 + 5 - 2', puzzle)).toEqual({ ok: false, message: 'That comes to 3.75.' });
  });

  it('only lets a number follow an operator or an open bracket, once per tile', () => {
    expect(canTapNumber([], 0)).toBe(true);
    expect(canTapNumber(tokens(3), 1)).toBe(false);
    expect(canTapNumber(tokens(3, '+'), 1)).toBe(true);
    expect(canTapNumber(tokens(3, '+'), 0)).toBe(false);
    expect(canTapNumber(tokens('(', 3, '+', 5, ')'), 2)).toBe(false);
    expect(canTapNumber(tokens('('), 2)).toBe(true);
  });

  it('deals two easy puzzles, then hard ones', () => {
    expect(numberBoxDifficulty(0)).toBe('easy');
    expect(numberBoxDifficulty(1)).toBe('hard');
    expect(numberBoxDifficulty(5)).toBe('hard');
  });
});

describe('code compare', () => {
  it('has four distinct options and exactly one match', () => {
    const random = seeded(11);
    for (let i = 0; i < 200; i += 1) {
      const puzzle = generateCodeCompare(random);
      expect(new Set(puzzle.options).size).toBe(4);
      expect(puzzle.options.filter((option) => option === puzzle.code)).toHaveLength(1);
      expect(puzzle.answer).toBe(puzzle.code);
    }
  });
});

describe('pattern guess', () => {
  it('can always narrow the field to the hidden figure', () => {
    const random = seeded(3);
    for (let i = 0; i < 40; i += 1) {
      const hidden = randomFigure(random);
      const history: { guess: ReturnType<typeof randomFigure>; matches: number }[] = [];
      let guess = randomFigure(random);
      let guesses = 1;
      while (matchCount(guess, hidden) < 4) {
        history.push({ guess, matches: matchCount(guess, hidden) });
        const left = consistentFigures(history);
        expect(left).toContainEqual(hidden);
        guess = left[0];
        guesses += 1;
      }
      expect(guesses).toBeLessThanOrEqual(PATTERN_MAX_GUESSES);
    }
  });

  it('scores fewer guesses higher', () => {
    expect(scorePatternGuess(1, true)).toBe(10);
    expect(scorePatternGuess(10, true)).toBe(1);
    expect(scorePatternGuess(3, false)).toBe(0);
  });
});

describe('motor games', () => {
  it('bursts the balloon uniformly in 1..24 and grows it 7 points a pump', () => {
    expect(balloonBurstAt(() => 0)).toBe(1);
    expect(balloonBurstAt(() => 0.999999)).toBe(BALLOON_MAX_PUMPS);
    expect(balloonSize(0)).toBe(40);
    expect(balloonSize(10)).toBe(110);
  });

  it('waits 0.7 to 2.5 seconds for green, with a window that shrinks to 320 ms', () => {
    expect(indicatorWait(() => 0)).toBe(700);
    expect(indicatorWait(() => 1)).toBe(2500);
    expect(indicatorWindowMs(0)).toBe(900);
    expect(indicatorWindowMs(11)).toBe(350);
    expect(indicatorWindowMs(30)).toBe(320);
  });

  it('runs Activate for 1.4 to 3 seconds and scores it in three bands', () => {
    expect(activateDuration(() => 0)).toBe(1400);
    expect(activateDuration(() => 1)).toBe(3000);
    expect(ACTIVATE_HIDE_AT).toBe(0.66);
    expect(activatePoints(0)).toBe(3);
    expect(activatePoints(-79)).toBe(3);
    expect(activatePoints(80)).toBe(2);
    expect(activatePoints(-199)).toBe(2);
    expect(activatePoints(399)).toBe(1);
    expect(activatePoints(400)).toBe(0);
  });
});

describe('response tasks', () => {
  it('two-back targets are exactly the repeats two back', () => {
    const trials = generateNBack(NBACK_TRIALS, NBACK_N, seeded(5));
    expect(trials).toHaveLength(NBACK_TRIALS);
    trials.forEach((trial, i) => {
      expect(trial.isTarget).toBe(i >= 2 && trial.item === trials[i - 2].item);
    });
    expect(trials.filter((trial) => trial.isTarget).length).toBeGreaterThan(5);
  });

  it('connect trials want a tap exactly when the letter fits the rule', () => {
    const trials = generateConnect(CONNECT_TRIALS, seeded(9));
    expect(trials).toHaveLength(CONNECT_TRIALS);
    for (const trial of trials) {
      expect(trial.go).toBe('AEIOU'.includes(trial.letter) === (trial.rule === 'vowel'));
    }
  });

  it('synchronise wants a tap on every digit but the withhold one', () => {
    const trials = generateSustained(SUSTAINED_TRIALS, seeded(13));
    expect(trials).toHaveLength(SUSTAINED_TRIALS);
    for (const trial of trials) expect(trial.go).toBe(trial.digit !== WITHHOLD_DIGIT);
  });

  it('scores hits less false alarms, never below zero', () => {
    expect(scoreResponses([true, false, true], [true, false, false])).toBe(1);
    expect(scoreResponses([true, false, true], [true, true, true])).toBe(1);
    expect(scoreResponses([false, false], [true, true])).toBe(0);
  });
});

describe('wonderlic-style test', () => {
  it('deals a full 50 question paper with one key per question', () => {
    const paper = newSprintPaper(seeded(21));
    expect(paper).toHaveLength(SPRINT_QUESTIONS);
    for (const item of paper) {
      expect(item.answer).toBeGreaterThanOrEqual(0);
      expect(item.answer).toBeLessThan(item.options.length);
      expect(new Set(item.options).size).toBe(item.options.length);
    }
    expect(new Set(paper.map((item) => item.id)).size).toBe(paper.length);
  });

  it('builds the same paper from the same seed', () => {
    expect(buildSprint(42)).toEqual(buildSprint(42));
  });

  it('moves on with every pick or skip, with no going back, and marks the paper', () => {
    const paper = buildSprint(1);
    let run = startSprintRun(paper);
    run = answerSprint(run, paper[0].answer);
    run = answerSprint(run, null);
    run = answerSprint(run, (paper[2].answer + 1) % paper[2].options.length);
    expect(run.index).toBe(3);
    expect(sprintFinished(run)).toBe(false);
    const outcome = sprintOutcome(run, 120);
    expect(outcome.correct).toBe(1);
    expect(outcome.answered).toBe(2);
    expect(bestCorrect(outcome.packed)).toBe(1);
    for (let i = 3; i < paper.length; i += 1) run = answerSprint(run, paper[i].answer);
    expect(sprintFinished(run)).toBe(true);
    expect(answerSprint(run, 0)).toBe(run);
    expect(sprintOutcome(run, 600).correct).toBe(paper.length - 2);
  });

  it('breaks ties on time but never above one more right answer', () => {
    const paper = buildSprint(2);
    const allRight = paper.reduce((run, item) => answerSprint(run, item.answer), startSprintRun(paper));
    const fast = sprintOutcome(allRight, 300).packed;
    const slow = sprintOutcome(allRight, WONDERLIC.seconds).packed;
    expect(fast).toBeGreaterThan(slow);
    const oneWrong = answerSprint(startSprintRun(paper), null);
    expect(sprintOutcome(oneWrong, 1).packed).toBeLessThan(slow);
    expect(bestCorrect(null)).toBeNull();
  });

  it('writes the review lines as the site does', () => {
    const item = buildSprint(3)[0];
    const wrong = (item.answer + 1) % item.options.length;
    expect(reviewLine(item, item.answer)).toEqual({ text: item.options[item.answer], right: true });
    expect(reviewLine(item, null)).toEqual({ text: `${item.options[item.answer]} (skipped)`, right: false });
    expect(reviewLine(item, wrong)).toEqual({
      text: `${item.options[item.answer]} (you picked ${item.options[wrong]})`,
      right: false,
    });
  });

  it('formats the clock as minutes and seconds', () => {
    expect(sprintClock(720)).toBe('12:00');
    expect(sprintClock(59.2)).toBe('1:00');
    expect(sprintClock(5)).toBe('0:05');
    expect(sprintClock(-1)).toBe('0:00');
  });

  it('logs leaving the app as a departure, folding inactive into background', () => {
    expect(appStateDeparture('active', 10)).toBeNull();
    const events = [appStateDeparture('inactive', 1000)!, appStateDeparture('background', 1400)!];
    expect(events).toEqual([
      { type: 'blur', t: 1000 },
      { type: 'hidden', t: 1400 },
    ]);
    expect(countDepartures(events)).toBe(1);
    expect(countDepartures([...events, appStateDeparture('background', 9000)!])).toBe(2);
    expect(departuresLabel(0)).toBe('Never left the app');
    expect(departuresLabel(1)).toBe('Left the app 1 time');
    expect(departuresLabel(3)).toBe('Left the app 3 times');
  });

  it('keeps exam bests apart from ordinary ones', () => {
    expect(sprintBestVariant(true)).toBe('exam');
    expect(sprintBestVariant(false)).toBe('open');
  });
});
