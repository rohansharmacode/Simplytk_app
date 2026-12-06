import {
  clockText,
  durationWords,
  endSection,
  endSitting,
  secondsLeft,
  sittingSeconds,
  startSection,
  startSitting,
  tickSitting,
  type SittingPlan,
} from '../sitting';

const ONE: SittingPlan = { sections: [{ key: 'paper', label: 'Paper', seconds: 720 }] };
const MAVEN: SittingPlan = {
  briefSeconds: 30,
  sections: [
    { key: 'maths', label: 'Mental maths', seconds: 300 },
    { key: 'sequences', label: 'Sequences', seconds: 360 },
  ],
};

describe('a sitting without briefs', () => {
  it('starts straight into the first section on its own clock', () => {
    const clock = startSitting(ONE, 1000);
    expect(clock).toEqual({ phase: 'running', section: 0, endsAt: 1000 + 720_000 });
    expect(secondsLeft(clock, 1000)).toBe(720);
    expect(secondsLeft(clock, 1001)).toBe(720);
    expect(secondsLeft(clock, 1000 + 719_001)).toBe(1);
  });

  it('ends when the clock runs out, naming the section it closed', () => {
    const clock = startSitting(ONE, 0);
    expect(tickSitting(clock, ONE, 719_999)).toEqual({ clock, ended: null });
    expect(tickSitting(clock, ONE, 720_000)).toEqual({ clock: { phase: 'done' }, ended: 0 });
  });

  it('ends early when the last question is answered or the paper is handed in', () => {
    expect(endSection(startSitting(ONE, 0), ONE, 5)).toEqual({ phase: 'done' });
    expect(endSitting()).toEqual({ phase: 'done' });
  });
});

describe('a sitting with briefs', () => {
  it('opens each section on its brief, which starts the section when it runs out', () => {
    const brief = startSitting(MAVEN, 0);
    expect(brief).toEqual({ phase: 'brief', section: 0, endsAt: 30_000 });
    const { clock, ended } = tickSitting(brief, MAVEN, 31_000);
    expect(ended).toBeNull();
    // The section's clock runs from the end of the brief, not from the late tick.
    expect(clock).toEqual({ phase: 'running', section: 0, endsAt: 30_000 + 300_000 });
  });

  it('lets the player start a section before the countdown ends', () => {
    const clock = startSection(startSitting(MAVEN, 0), MAVEN, 4_000);
    expect(clock).toEqual({ phase: 'running', section: 0, endsAt: 304_000 });
    // Starting again does nothing once it runs.
    expect(startSection(clock, MAVEN, 9_000)).toBe(clock);
  });

  it('moves to the next brief, then ends after the last section', () => {
    const first = startSection(startSitting(MAVEN, 0), MAVEN, 0);
    const second = endSection(first, MAVEN, 100_000);
    expect(second).toEqual({ phase: 'brief', section: 1, endsAt: 130_000 });
    const running = startSection(second, MAVEN, 130_000);
    expect(tickSitting(running, MAVEN, 130_000 + 360_000)).toEqual({ clock: { phase: 'done' }, ended: 1 });
  });

  it('adds up the most a sitting can take', () => {
    expect(sittingSeconds(MAVEN)).toBe(300 + 360 + 60);
    expect(sittingSeconds(ONE)).toBe(720);
  });

  it('shows nothing left once over or before it starts', () => {
    expect(secondsLeft({ phase: 'ready' }, 0)).toBe(0);
    expect(secondsLeft({ phase: 'done' }, 0)).toBe(0);
    expect(secondsLeft({ phase: 'running', section: 0, endsAt: 0 }, 5_000)).toBe(0);
  });
});

describe('clock words', () => {
  it('reads minutes and seconds, and hours on an hour-long paper', () => {
    expect(clockText(720)).toBe('12:00');
    expect(clockText(7)).toBe('0:07');
    expect(clockText(3600)).toBe('1:00:00');
    expect(clockText(-3)).toBe('0:00');
  });

  it('says a clock in words', () => {
    expect(durationWords(720)).toBe('12 minutes');
    expect(durationWords(60)).toBe('1 minute');
    expect(durationWords(3600)).toBe('1 hour');
    expect(durationWords(30)).toBe('30 seconds');
  });
});
