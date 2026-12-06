import { applyKey } from '../daily/answers';
import {
  canSubmitSequence,
  currentSequence,
  missedSequences,
  practiceSequences,
  pressSequenceKey,
  SEQUENCES,
  sequenceAnswer,
  sequencePrompt,
  sequencesExhausted,
  skipSequence,
  startSequenceRun,
  submitSequence,
  type SequenceRun,
} from '../drills/sequences';
import { generateHardSequence, generateSequence } from '../drills/site/oa-games';
import {
  fracText,
  HARD_SEQUENCES_PER_SESSION,
  SEQUENCE_BANK,
  SEQUENCE_WARM_UPS,
  SEQUENCES_PER_SESSION,
  sequenceAnswerMatches,
} from '../drills/site/sequence-bank';
import { explainSequence } from '../drills/site/sequence-explain';
import {
  applyOperator,
  composeOperators,
  generateSwitchPuzzle,
  isOperator,
  MAX_SWITCH_LEVEL,
  operatorBetween,
  operatorToString,
  SWITCH_LEVELS,
} from '../drills/site/switch-puzzle';
import {
  isSwitchAnswer,
  nextSwitchPuzzle,
  pickSwitch,
  startSwitchRun,
  SWITCH,
  switchNote,
  switchQuestion,
  switchSummary,
  type SwitchRun,
} from '../drills/switch';

/** Deterministic random numbers (mulberry32), so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Types a string on the number pad, key by key. */
function type(run: SequenceRun, text: string): SequenceRun {
  return [...text].reduce((r, key) => pressSequenceKey(r, key), run);
}

describe('sequence bank (vendored)', () => {
  it('has 500 questions, each with its answer matching itself', () => {
    expect(SEQUENCE_BANK).toHaveLength(500);
    for (const q of SEQUENCE_BANK) {
      expect(q.terms.length).toBeGreaterThan(2);
      expect(sequenceAnswerMatches(fracText(q.answer), q.answer)).toBe(true);
    }
  });

  it('lets every answer be typed on the number pad, which has no space or ^ key', () => {
    for (const q of SEQUENCE_BANK) {
      const text = fracText(q.answer);
      const typed = [...text].reduce((value, key) => applyKey(value, key, true), '');
      expect(typed).toBe(text);
      expect(sequenceAnswerMatches(typed, q.answer)).toBe(true);
    }
  });

  it('draws practice questions from the bank, the hard ones from the hard tier', () => {
    for (let i = 0; i < 50; i++) {
      const normal = generateSequence();
      expect(SEQUENCE_BANK[normal.id].terms).toEqual(normal.terms);
      const hard = generateHardSequence();
      expect(SEQUENCE_BANK[hard.id].difficulty).toBe(3);
    }
  });

  it('explains every bank question after a run', () => {
    for (const q of SEQUENCE_BANK) {
      expect(explainSequence({ terms: q.terms, answer: q.answer, id: q.id })).toEqual(expect.any(String));
    }
  });

  it('accepts a fraction, an equal fraction and a rounded decimal, and rejects near misses', () => {
    const answer = { n: 5000, d: 3 };
    expect(sequenceAnswerMatches('5000/3', answer)).toBe(true);
    expect(sequenceAnswerMatches('10000/6', answer)).toBe(true);
    expect(sequenceAnswerMatches('1666.667', answer)).toBe(true);
    expect(sequenceAnswerMatches('1666', answer)).toBe(false);
    expect(sequenceAnswerMatches('0.013', { n: 27, d: 2048 })).toBe(false);
  });
});

describe('sequences practice runs', () => {
  it('opens normal mode with the two warm-ups, then a full session', () => {
    const problems = practiceSequences('all', seeded(1));
    expect(problems).toHaveLength(SEQUENCES_PER_SESSION);
    for (const p of problems.slice(0, SEQUENCE_WARM_UPS)) expect(SEQUENCE_BANK[p.id].difficulty).toBe(1);
    expect(new Set(problems.map((p) => p.id)).size).toBe(problems.length);
  });

  it('serves hard mode from the hard tier only', () => {
    const problems = practiceSequences('hard', seeded(2));
    expect(problems).toHaveLength(HARD_SEQUENCES_PER_SESSION);
    for (const p of problems) expect(SEQUENCE_BANK[p.id].difficulty).toBe(3);
  });

  it('gives a different run for a different seed', () => {
    const a = practiceSequences('all', seeded(3)).map((p) => p.id);
    const b = practiceSequences('all', seeded(4)).map((p) => p.id);
    expect(a).not.toEqual(b);
  });

  it('scores a right answer, waits on a wrong one and clears the flag on the next key', () => {
    let run = startSequenceRun('all', seeded(5));
    const first = currentSequence(run)!;
    expect(canSubmitSequence(run)).toBe(false);

    run = type(run, '999999');
    let submitted = submitSequence(run, 1000);
    expect(submitted.outcome).toBe('wrong');
    expect(submitted.run.wrong).toBe(true);
    expect(submitted.run.index).toBe(0);
    expect(submitted.run.score).toBe(0);

    run = pressSequenceKey(submitted.run, 'back');
    expect(run.wrong).toBe(false);
    run = { ...run, input: '' };
    run = type(run, sequenceAnswer(first));
    submitted = submitSequence(run, 2000);
    expect(submitted.outcome).toBe('right');
    expect(submitted.run).toMatchObject({ index: 1, score: 1, input: '', wrong: false, lastAt: 2000 });
  });

  it('drops a second answer or skip inside the human-pace floor', () => {
    let run = startSequenceRun('all', seeded(6));
    run = skipSequence(run, 1000);
    expect(run.index).toBe(1);
    expect(skipSequence(run, 1000 + SEQUENCES.minGapMs - 1)).toBe(run);

    const typed = type(run, sequenceAnswer(currentSequence(run)!));
    expect(submitSequence(typed, 1100).outcome).toBe('ignored');
    expect(submitSequence(typed, 1000 + SEQUENCES.minGapMs).outcome).toBe('right');
  });

  it('does not submit an empty box or a lone minus', () => {
    const run = startSequenceRun('all', seeded(7));
    expect(submitSequence(run, 0).outcome).toBe('ignored');
    expect(submitSequence(pressSequenceKey(run, '-'), 0).outcome).toBe('ignored');
  });

  it('reviews the skips and the question left on screen, at most 12', () => {
    let run = startSequenceRun('all', seeded(8));
    run = skipSequence(run, 1000);
    run = type(run, sequenceAnswer(currentSequence(run)!));
    run = submitSequence(run, 2000).run;
    run = skipSequence(run, 3000);
    const missed = missedSequences(run);
    expect(missed.map((m) => [m.index, m.skipped])).toEqual([
      [0, true],
      [2, true],
      [3, false],
    ]);
    expect(missed[0].prompt).toBe(sequencePrompt(run.problems[0]));
    expect(missed[0].answer).toBe(sequenceAnswer(run.problems[0]));

    for (let i = 0; i < 20; i++) run = skipSequence(run, 4000 + i * 1000);
    expect(missedSequences(run)).toHaveLength(SEQUENCES.reviewLimit);
  });

  it('ends when the questions run out, with nothing left on screen to review', () => {
    let run = startSequenceRun('hard', seeded(9));
    for (let i = 0; i < run.problems.length; i++) run = skipSequence(run, i * 1000);
    expect(sequencesExhausted(run)).toBe(true);
    expect(currentSequence(run)).toBeNull();
    expect(canSubmitSequence(type(run, '1'))).toBe(false);
    expect(missedSequences(run).every((m) => m.skipped)).toBe(true);
  });
});

describe('switch puzzles (vendored)', () => {
  it('has one operator per puzzle, offered once among distinct permutations', () => {
    const random = seeded(10);
    for (let level = 1; level <= MAX_SWITCH_LEVEL; level++) {
      for (let i = 0; i < 40; i++) {
        const puzzle = generateSwitchPuzzle(level, random);
        const spec = SWITCH_LEVELS[level - 1];
        expect(puzzle.options).toHaveLength(spec.options);
        const keys = puzzle.options.map(operatorToString);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys).toContain(operatorToString(puzzle.answer));
        for (const option of puzzle.options) expect(isOperator(option)).toBe(true);

        // Only the answer completes the chain.
        const completes = (op: number[]) => {
          const whole =
            puzzle.given === null
              ? op
              : puzzle.missing === 'second'
                ? composeOperators(puzzle.given, op)
                : composeOperators(op, puzzle.given);
          return applyOperator(puzzle.input, whole).join('') === puzzle.output.join('');
        };
        expect(puzzle.options.filter(completes).map(operatorToString)).toEqual([operatorToString(puzzle.answer)]);
        if (puzzle.given === null) expect(operatorBetween(puzzle.input, puzzle.output)).toEqual(puzzle.answer);
      }
    }
  });
});

describe('switch runs', () => {
  const wrongOption = (run: SwitchRun) => run.puzzle.options.find((o) => !isSwitchAnswer(run.puzzle, o))!;

  it('starts on level 1 at 0', () => {
    const run = startSwitchRun(seeded(11));
    expect(run).toMatchObject({ level: 1, score: 0, solved: 0, missed: 0, picked: null });
    expect(run.used[0]).toBe(1);
    expect(SWITCH.seconds).toBe(360);
  });

  it('climbs on a right answer and serves the next puzzle after the reveal', () => {
    let run = startSwitchRun(seeded(12));
    const picked = pickSwitch(run, run.puzzle.answer)!;
    expect(picked.correct).toBe(true);
    expect(picked.run).toMatchObject({ score: 1, solved: 1, level: 1, nextLevel: 2 });
    expect(pickSwitch(picked.run, picked.run.puzzle.answer)).toBeNull();

    run = nextSwitchPuzzle(picked.run);
    expect(run).toMatchObject({ level: 2, picked: null });
    expect(run.puzzle).toBe(run.bank[1][0]);
    expect(run.used[1]).toBe(1);
  });

  it('costs a point for a wrong answer, never below 0, and holds at level 1', () => {
    let run = startSwitchRun(seeded(13));
    run = nextSwitchPuzzle(pickSwitch(run, wrongOption(run))!.run);
    expect(run).toMatchObject({ score: 0, missed: 1, level: 1 });
    expect(run.puzzle).toBe(run.bank[0][1]);

    run = nextSwitchPuzzle(pickSwitch(run, run.puzzle.answer)!.run);
    run = nextSwitchPuzzle(pickSwitch(run, run.puzzle.answer)!.run);
    expect(run).toMatchObject({ score: 2, level: 3 });
    run = nextSwitchPuzzle(pickSwitch(run, wrongOption(run))!.run);
    expect(run).toMatchObject({ score: 1, level: 2, solved: 2, missed: 2 });
  });

  it('tops out at the last level', () => {
    let run = startSwitchRun(seeded(14));
    for (let i = 0; i < MAX_SWITCH_LEVEL + 3; i++) run = nextSwitchPuzzle(pickSwitch(run, run.puzzle.answer)!.run);
    expect(run.level).toBe(MAX_SWITCH_LEVEL);
    expect(run.score).toBe(MAX_SWITCH_LEVEL + 3);
    expect(switchQuestion(run.puzzle)).toBe('Which operator fills the gap?');
  });

  it('words the result as the site does', () => {
    expect(switchSummary({ solved: 7, missed: 2, level: 4 })).toBe('7 right, 2 wrong, ended on level 4');
    expect(switchNote(4)).toBeNull();
    expect(switchNote(5)).toBe('You reached the two operator puzzles. Most runs stop there.');
    expect(switchQuestion(generateSwitchPuzzle(1, seeded(15)))).toBe('Which operator turns top into bottom?');
  });
});
