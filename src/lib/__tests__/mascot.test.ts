import {
  caughtUpCue,
  dailyDoneCue,
  emptyCue,
  emptyKindFor,
  firstApplicationCue,
  newBestCue,
  onboardingCue,
  REP_MAX,
  REP_MIN,
  REP_MOTION,
  REP_MOVES_MS,
  repSize,
  streakCue,
  type RepCue,
} from '../mascot';

const EM_DASH = String.fromCharCode(0x2014);

/** Every line Rep can say, for the copy rules. */
function allCues(): RepCue[] {
  return [
    onboardingCue('aims'),
    onboardingCue('aims', { redo: true }),
    onboardingCue('sectors'),
    onboardingCue('year'),
    onboardingCue('home'),
    emptyCue('start')!,
    emptyCue('search')!,
    emptyCue('caught-up')!,
    newBestCue(),
    streakCue({ current: 1, best: 4, playedToday: true })!,
    streakCue({ current: 9, best: 9, playedToday: true })!,
    streakCue({ current: 0, best: 4, playedToday: false })!,
    dailyDoneCue(20, 20),
    dailyDoneCue(15, 20),
    dailyDoneCue(9, 20),
    dailyDoneCue(2, 20),
    firstApplicationCue(1)!,
  ];
}

describe('onboardingCue', () => {
  it('waves on the first question, points through the middle and cheers on Home', () => {
    expect(onboardingCue('aims').pose).toBe('wave');
    expect(onboardingCue('sectors').pose).toBe('point');
    expect(onboardingCue('year').pose).toBe('point');
    expect(onboardingCue('home').pose).toBe('celebrate');
  });

  it('introduces itself on a first visit and says hello again on a redo', () => {
    expect(onboardingCue('aims').line).toBe('Hi, I’m Rep, your spotter. Let’s set up your app.');
    expect(onboardingCue('aims', { redo: true }).line).toMatch(/^Good to see you again/);
  });
});

describe('empty states', () => {
  it('reads the kind from the title', () => {
    expect(emptyKindFor('Couldn’t load your applications')).toBe('error');
    expect(emptyKindFor("Couldn't load this")).toBe('error');
    expect(emptyKindFor('Coming to the app soon')).toBe('unavailable');
    expect(emptyKindFor('Not here yet')).toBe('unavailable');
    expect(emptyKindFor('Today’s challenge isn’t here yet')).toBe('unavailable');
    expect(emptyKindFor('The boards aren’t here yet')).toBe('unavailable');
    expect(emptyKindFor('Opening not found')).toBe('unavailable');
    expect(emptyKindFor('That post is gone')).toBe('unavailable');
    expect(emptyKindFor('Clans aren’t open yet')).toBe('unavailable');
    expect(emptyKindFor('Not in your tracker')).toBe('unavailable');
    expect(emptyKindFor('Nothing matches')).toBe('search');
    expect(emptyKindFor('Nothing tracked yet')).toBe('start');
    expect(emptyKindFor('No CVs saved yet')).toBe('start');
  });

  it('points the way for a start or a search, cheers when caught up, and stays away from errors', () => {
    expect(emptyCue('start')?.pose).toBe('point');
    expect(emptyCue('search')?.pose).toBe('point');
    expect(emptyCue('caught-up')?.pose).toBe('celebrate');
    expect(emptyCue('error')).toBeNull();
    expect(emptyCue('unavailable')).toBeNull();
  });
});

describe('celebrations', () => {
  it('cheers a new best', () => {
    expect(newBestCue().pose).toBe('celebrate');
  });

  it('cheers a kept streak and is kind about a missed one', () => {
    expect(streakCue({ current: 5, best: 9, playedToday: true })).toEqual({
      pose: 'celebrate',
      line: 'Day 5. Streak kept, see you tomorrow.',
    });
    expect(streakCue({ current: 1, best: 9, playedToday: true })?.line).toBe('Day one. A new streak starts here.');
    const missed = streakCue({ current: 0, best: 9, playedToday: false });
    expect(missed?.pose).toBe('sad');
    expect(missed?.line).toMatch(/fresh streak/);
  });

  it('says nothing about a streak that is still to play for or never started', () => {
    expect(streakCue({ current: 5, best: 9, playedToday: false })).toBeNull();
    expect(streakCue({ current: 0, best: 0, playedToday: false })).toBeNull();
  });

  it('cheers the daily challenge by how it went, and waves through a tough day', () => {
    expect(dailyDoneCue(20, 20)).toEqual({ pose: 'celebrate', line: 'Full marks. Brilliant work.' });
    expect(dailyDoneCue(14, 20).line).toBe('Strong set. Same time tomorrow?');
    expect(dailyDoneCue(8, 20).pose).toBe('celebrate');
    expect(dailyDoneCue(3, 20).pose).toBe('wave');
    expect(dailyDoneCue(0, 0).pose).toBe('wave');
  });

  it('cheers only the first application', () => {
    expect(firstApplicationCue(1)?.pose).toBe('celebrate');
    expect(firstApplicationCue(0)).toBeNull();
    expect(firstApplicationCue(2)).toBeNull();
  });

  it('shows Home’s all clear only when nothing needs attention and today is played', () => {
    expect(caughtUpCue(0, true)?.pose).toBe('celebrate');
    expect(caughtUpCue(0, false)).toBeNull();
    expect(caughtUpCue(2, true)).toBeNull();
  });
});

describe('copy', () => {
  it('is short, ends in a full stop or question mark, and has no em dash', () => {
    for (const { line } of allCues()) {
      expect(line.length).toBeLessThanOrEqual(70);
      expect(line).toMatch(/[.?]$/);
      expect(line).not.toContain(EM_DASH);
      expect(line).not.toMatch(/!/);
    }
  });
});

describe('size and motion', () => {
  it('keeps Rep between 48 and 240 points', () => {
    expect(repSize(20)).toBe(REP_MIN);
    expect(repSize(500)).toBe(REP_MAX);
    expect(repSize(96.4)).toBe(96);
    expect(repSize(Number.NaN)).toBeGreaterThanOrEqual(REP_MIN);
  });

  it('keeps every move under 300 ms and every loop finite', () => {
    for (const ms of REP_MOVES_MS) {
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBeLessThan(300);
    }
    expect(REP_MOTION.loops).toBeGreaterThan(0);
    expect(REP_MOTION.loops).toBeLessThan(10);
  });
});
