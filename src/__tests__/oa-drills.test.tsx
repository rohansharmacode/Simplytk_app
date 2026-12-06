import { act, cleanup, configure, fireEvent, render, screen } from '@testing-library/react-native';

import { DataStatementsDrill } from '@/components/drills/data-statements';
import { FermiDrill } from '@/components/drills/fermi';
import { NumericalReasoningDrill } from '@/components/drills/numerical-reasoning';
import { ProbabilityDrill, ProbabilityHardDrill } from '@/components/drills/probability';
import { SequencesDrill, SequencesHardDrill } from '@/components/drills/sequences';
import { SequencesTestDrill } from '@/components/drills/sequences-test';
import { fracText, SEQUENCE_BANK } from '@/lib/oa/sequence-bank';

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

configure({ defaultIncludeHiddenElements: true });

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

async function press(text: string | RegExp) {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
  // Past the double-tap guard, so the next answer counts.
  await flush(250);
}

async function pressLabel(label: string | RegExp) {
  await act(async () => {
    fireEvent.press(screen.getByLabelText(label));
  });
  await flush(250);
}

async function pressIn(label: string) {
  await act(async () => {
    fireEvent(screen.getByLabelText(label), 'pressIn');
  });
}

/** The answer to the sequence on screen, looked up in the bank. */
function sequenceAnswer(): string {
  const label = screen.getByLabelText(/^Sequence: /).props.accessibilityLabel as string;
  const terms = label.replace(/^Sequence: /, '').replace(/, then what\?$/, '');
  const question = SEQUENCE_BANK.find((q) => q.terms.join(', ') === terms);
  if (!question) throw new Error(`No bank question for ${terms}`);
  return fracText(question.answer);
}

async function typeOnPad(answer: string) {
  for (const char of answer.replace(/^-/, '')) await pressIn(char);
  if (answer.startsWith('-')) await pressIn('−');
  await pressIn('Submit answer');
  await flush(250);
}

describe('Sequences', () => {
  it('scores a right answer, lists a skip, and keeps the best when the two minutes run out', async () => {
    await render(<SequencesDrill />);
    expect(screen.getByText('120 seconds on the clock')).toBeTruthy();
    await press('Start');

    await typeOnPad(sequenceAnswer());
    expect(screen.getByText('Score 1')).toBeTruthy();

    // A wrong answer waits for another go.
    await pressIn('9');
    await pressIn('9');
    await pressIn('9');
    await pressIn('9');
    await pressIn('Submit answer');
    if (screen.queryByText('Not quite. Try again or skip.')) {
      expect(screen.getByText('Score 1')).toBeTruthy();
    }
    await press('Skip');

    await flush(121_000);
    expect(screen.getByLabelText('Final score 1')).toBeTruthy();
    expect(screen.getByText('New personal best')).toBeTruthy();
    expect(screen.getByText('Missed')).toBeTruthy();
    expect(screen.getByText(/^Skipped\. Answer: /)).toBeTruthy();
    expect(screen.getByText(/^Out of time\. Answer: /)).toBeTruthy();
    expect(screen.getByText('Play again')).toBeTruthy();
  });

  it('serves only the hard tier in hard mode', async () => {
    await render(<SequencesHardDrill />);
    await press('Start');
    const label = screen.getByLabelText(/^Sequence: /).props.accessibilityLabel as string;
    const terms = label.replace(/^Sequence: /, '').replace(/, then what\?$/, '');
    expect(SEQUENCE_BANK.find((q) => q.terms.join(', ') === terms)?.difficulty).toBe(3);
  });
});

describe('Sequences (Full Test)', () => {
  it('sits the paper, warns about blanks, and marks it on submit', async () => {
    await render(<SequencesTestDrill />);
    expect(screen.getByText('26 questions, 25:00 on the clock')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('Question 1 of 26')).toBeTruthy();

    await pressLabel(/^Option 1: /);
    expect(screen.getByText('Clear answer')).toBeTruthy();
    await press('Next');
    expect(screen.getByText('Question 2 of 26')).toBeTruthy();
    await pressLabel('Question 26, not seen');
    await press('Save and submit');
    expect(screen.getByText('25 of 26 have no answer.')).toBeTruthy();
    await press('Submit the paper');

    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByText(/^(1 right · 0 wrong|0 right · 1 wrong) · 25 blank/)).toBeTruthy();
    expect(screen.getByText('Where the points went')).toBeTruthy();
    expect(screen.getByText('New paper')).toBeTruthy();
  });

  it('submits itself when the 25 minutes run out', async () => {
    await render(<SequencesTestDrill />);
    await press('Start');
    await flush(1_500_500);
    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByLabelText('Final score 0 out of 26')).toBeTruthy();
  });
});

describe('Probability', () => {
  it('runs six minutes, counts skips, and lists them with their route', async () => {
    await render(<ProbabilityDrill />);
    await press('Start');
    expect(screen.getByText('1 · 0 right, 0 wrong')).toBeTruthy();
    await press('Skip');
    expect(screen.getByText('1 skipped')).toBeTruthy();
    await flush(361_000);
    expect(screen.getByLabelText('Final score 0')).toBeTruthy();
    expect(screen.getByText('0 correct, 0 wrong, 1 skipped')).toBeTruthy();
    expect(screen.getByText('Missed')).toBeTruthy();
  });

  it('shows the right option after a pick in the standard drill', async () => {
    await render(<ProbabilityDrill />);
    await press('Start');
    const options = screen.getAllByRole('button').filter((b) => /%|^\d/.test(String(b.props.accessibilityLabel ?? '')));
    await act(async () => {
      fireEvent.press(options[0]);
    });
    expect(screen.getByText(/^1 · [01] right, [01] wrong$/)).toBeTruthy();
    await flush(600);
    expect(screen.getByText(/^2 · /)).toBeTruthy();
  });

  it('skips a hard question when its 90 second clock runs out', async () => {
    await render(<ProbabilityHardDrill />);
    await press('Start');
    expect(screen.getByText('1/30')).toBeTruthy();
    expect(screen.getByText('Pick the closest. The exact answer may not be listed.')).toBeTruthy();
    await flush(90_500);
    expect(screen.getByText('2/30')).toBeTruthy();
    expect(screen.getByText('1 skipped')).toBeTruthy();
    await flush(29 * 90_000 + 1_000);
    expect(screen.getByLabelText('Final score 0 out of 30')).toBeTruthy();
    expect(screen.getAllByText(/ · timed out$/).length).toBe(30);
  });
});

describe('Numerical Reasoning', () => {
  it('ends after the twelfth question and reviews every skip', async () => {
    await render(<NumericalReasoningDrill />);
    expect(screen.getByText('HOW ONE IS SOLVED')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('1/12')).toBeTruthy();
    for (let i = 0; i < 12; i += 1) await press('Skip');
    expect(screen.getByLabelText('Final score 0 out of 12')).toBeTruthy();
    expect(screen.getByText('0 wrong, 12 skipped')).toBeTruthy();
    expect(screen.getAllByText(/^Skipped\. Answer: /)).toHaveLength(12);
  });
});

describe('Data Statements', () => {
  it('records each answer with the tab that was open', async () => {
    await render(<DataStatementsDrill />);
    await press('Start');
    expect(screen.getByText('1 / 37')).toBeTruthy();
    await press('Costs');
    await press('True');
    expect(screen.getByText('2 / 37')).toBeTruthy();
    await press('Skip');
    await flush(721_000);
    expect(screen.getByText('RESULT')).toBeTruthy();
    expect(screen.getByText(/1 skipped/)).toBeTruthy();
    expect(screen.getByText(/^Right tab open for [01] of 1 answers\.$/)).toBeTruthy();
  });

  it('sits it as a paper with real-test navigation', async () => {
    await render(<DataStatementsDrill />);
    await pressLabel('Real-test navigation');
    await press('Start');
    expect(screen.getByText('Statement 1 of 37')).toBeTruthy();
    await press('Cannot say');
    expect(screen.getByText('Statement 2 of 37')).toBeTruthy();
    await press('Previous');
    expect(screen.getByText('Statement 1 of 37')).toBeTruthy();
    await press('Save and submit');
    expect(screen.getByText('36 of 37 have no answer.')).toBeTruthy();
    await press('Submit the paper');
    expect(screen.getByText(/36 left blank/)).toBeTruthy();
  });
});

describe('Fermi Estimation', () => {
  it('scores a capture on width and a timeout as a miss', async () => {
    await render(<FermiDrill />);
    await pressLabel('Questions: 5');
    expect(screen.getByText('Only 8 questions at 45s is ranked.')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('Question 1/5 · Score 0')).toBeTruthy();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Lower bound'), '1');
      fireEvent.changeText(screen.getByLabelText('Upper bound'), '1e20');
    });
    await press('Lock in');
    expect(screen.getByText('Captured · +5')).toBeTruthy();
    await press('Next question');

    await flush(46_000);
    expect(screen.getByText('Missed · +0')).toBeTruthy();
    await press('Next question');
    for (let i = 0; i < 3; i += 1) {
      await flush(46_000);
      await press(i === 2 ? 'See results' : 'Next question');
    }
    expect(screen.getByLabelText('Final score 5')).toBeTruthy();
    expect(screen.getByText('Captured 1/5. Calibrated intervals catch about 9 in 10.')).toBeTruthy();
  });
});
