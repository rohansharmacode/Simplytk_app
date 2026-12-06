import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';

import { DigitMatchDrill } from '@/components/drills/digit-match';
import { FigureSeriesDrill } from '@/components/drills/figure-series';
import { GridGapDrill } from '@/components/drills/grid-gap';
import { InductiveReasoningDrill } from '@/components/drills/inductive-reasoning';
import { LogicalStatementsDrill } from '@/components/drills/logical-statements';
import { MotionDrill } from '@/components/drills/motion';
import { SituationalStrengthsDrill } from '@/components/drills/situational-strengths';
import { VerbalStatementsDrill } from '@/components/drills/verbal-statements';
import { readRecentRuns } from '@/lib/drills/recent-runs';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('expo-sqlite/kv-store', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItemSync: (key: string) => store.get(key) ?? null,
      setItemSync: (key: string, value: string) => void store.set(key, value),
    },
  };
});

beforeEach(() => jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

async function flush(ms = 0) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function tap(element: Parameters<typeof fireEvent.press>[0]) {
  await act(async () => {
    fireEvent.press(element);
  });
}

async function start(element: React.ReactElement) {
  await render(element);
  await tap(screen.getByText('Start'));
}

const finalScore = () => screen.getByLabelText('Final score').props.children as number;

describe('Inductive Reasoning', () => {
  it('lights the odd tile after a pick, then lists what was missed', async () => {
    await start(<InductiveReasoningDrill />);
    expect(screen.getByText('1 / 20')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Tile \d:/)).toHaveLength(9);
    await tap(screen.getByLabelText(/^Tile 1:/));
    expect(screen.getAllByLabelText(/the one that breaks the rule$/).length).toBeGreaterThan(0);
    await flush(650);
    expect(screen.getByText('2 / 20')).toBeTruthy();
    for (let i = 0; i < 19; i++) await tap(screen.getByText('Skip'));
    expect(finalScore()).toBeLessThanOrEqual(1);
    expect(screen.getByText('/20')).toBeTruthy();
    expect(screen.getByText(/19 skipped$/)).toBeTruthy();
    expect(screen.getByText('What you missed')).toBeTruthy();
  });

  it('ends when the five minutes run out', async () => {
    await start(<InductiveReasoningDrill />);
    expect(screen.getByLabelText('Time left').props.children).toBe('5:00');
    await flush(300_000);
    expect(finalScore()).toBe(0);
    expect(screen.getByText('0 wrong, 0 skipped')).toBeTruthy();
  });
});

describe('Figure Series', () => {
  it('shows four figures and five options, and moves on at once', async () => {
    await start(<FigureSeriesDrill />);
    expect(screen.getByLabelText('Time left').props.children).toBe('18:00');
    expect(screen.getAllByLabelText(/^Figure [1-4]: /)).toHaveLength(4);
    expect(screen.getByLabelText('Figure 5: the one to find')).toBeTruthy();
    expect(screen.getAllByLabelText(/^Option \d: /)).toHaveLength(5);
    await tap(screen.getByLabelText(/^Option 1: /));
    expect(screen.getByText('2 / 15')).toBeTruthy();
    for (let i = 0; i < 14; i++) await tap(screen.getByText('Skip'));
    expect(screen.getByText('/15')).toBeTruthy();
    expect(screen.getByText(/14 skipped$/)).toBeTruthy();
  });
});

describe('Logical Statements', () => {
  it('reveals the right verdict for a moment and scores one point each', async () => {
    await start(<LogicalStatementsDrill />);
    expect(screen.getByLabelText('Time left').props.children).toBe('10:00');
    await tap(screen.getByText('Always true'));
    expect(screen.getByLabelText(/, the right answer$/)).toBeTruthy();
    await flush(650);
    expect(screen.getByText('2 / 16')).toBeTruthy();
    await flush(600_000);
    expect(screen.getByText('/16')).toBeTruthy();
    expect(finalScore()).toBeLessThanOrEqual(1);
  });
});

describe('Verbal Statements', () => {
  it('switches company tabs and records the tab open for each answer', async () => {
    await start(<VerbalStatementsDrill />);
    expect(screen.getByLabelText('Time left').props.children).toBe('12:00');
    await tap(screen.getByText('Executive board'));
    expect(screen.getByText(/ · Executive board$/)).toBeTruthy();
    await tap(screen.getByLabelText('True'));
    expect(screen.getByText(/^2\/49/)).toBeTruthy();
    await flush(720_000);
    expect(screen.getByText('/49')).toBeTruthy();
    expect(screen.getByText(/Right tab open for [01] of 1 answers\.$/)).toBeTruthy();
  });
});

describe('Situational Strengths', () => {
  it('ranks four responses, scores against the key and remembers the scenarios', async () => {
    await start(<SituationalStrengthsDrill />);
    expect(screen.getByText('TAP THE MOST EFFECTIVE.')).toBeTruthy();
    const cards = screen.getAllByLabelText(/Tap to rank it 1 of 4\.$/);
    expect(cards).toHaveLength(4);
    await tap(cards[0]);
    expect(screen.getByText('TAP NUMBER 2 OF 4.')).toBeTruthy();
    // Tapping a ranked card again takes its rank away.
    await tap(screen.getAllByLabelText(/Tap to remove the rank\.$/)[0]);
    for (let i = 0; i < 4; i++) await tap(screen.getAllByLabelText(/Tap to rank it \d of 4\.$/)[0]);
    expect(screen.getByText('ALL RANKED. CONFIRM, OR TAP TO CHANGE.')).toBeTruthy();
    await tap(screen.getByText('Confirm'));
    expect(screen.getByText(/^2\/15 · \d+ points$/)).toBeTruthy();
    expect(readRecentRuns('situational_strengths')[0]).toHaveLength(15);
    await flush(900_000);
    expect(screen.getByText(/exact matches, 0 skipped$/)).toBeTruthy();
  });
});

describe('Grid Gap', () => {
  it('climbs or drops a level per answer and pencils working into blanks', async () => {
    await start(<GridGapDrill />);
    expect(screen.getByText('Level 1 / 9 · 0 pts')).toBeTruthy();
    const blank = screen.getAllByLabelText(/blank\. Tap to pencil in a shape as working\.$/)[0];
    await tap(blank);
    expect(screen.getAllByLabelText(/your working says circle\. Tap to change it\.$/)).toHaveLength(1);
    await tap(screen.getByLabelText('star'));
    await flush(550);
    expect(screen.getByText(/^Level [12] \/ 9 · [01] pts$/)).toBeTruthy();
    await flush(360_000);
    expect(screen.getByText(/^[01] right · [01] wrong · level [12]$/)).toBeTruthy();
  });
});

describe('Motion', () => {
  it('slides a picked piece to a lit square and counts the move', async () => {
    await start(<MotionDrill />);
    expect(screen.getByText('0 moves')).toBeTruthy();
    await tap(screen.getByLabelText(/^The ball at row/));
    const targets = screen.queryAllByLabelText(/^Slide the ball /);
    if (targets.length > 0) {
      await tap(targets[0]);
      expect(screen.getByText(/^1 move|^Solved in 1 move/)).toBeTruthy();
    }
    await tap(screen.getByText('Skip'));
    expect(screen.getByText(/^2 \/ 40 · 0 pts$/)).toBeTruthy();
    await flush(360_000);
    expect(screen.getByText('0 solved · 0 in the fewest moves · 1 skipped')).toBeTruthy();
    expect(screen.getByText('Worth another look')).toBeTruthy();
    await tap(screen.getByText('Reveal solution'));
    expect(screen.getByText('The starting layout. Step through the solution with Next move.')).toBeTruthy();
    await tap(screen.getByText('Next move'));
    expect(screen.getByText(/^Move 1 of \d+: Slide /)).toBeTruthy();
  });
});

describe('Digit Match', () => {
  it('pays for the identical copy and moves on when the clock runs out', async () => {
    await start(<DigitMatchDrill />);
    const code = (screen.getByLabelText(/^Code /).props.accessibilityLabel as string).slice(5);
    await tap(screen.getByLabelText(new RegExp(`^Option \\d: ${code}$`)));
    expect(screen.getByText('2/30')).toBeTruthy();
    expect(screen.getByText('1 right')).toBeTruthy();
    for (let i = 0; i < 40; i++) await flush(5_000);
    expect(finalScore()).toBe(20);
    expect(screen.getByText(/^1 right, 0 wrong, 29 timed out, 0\.0s per right answer\./)).toBeTruthy();
  });
});
