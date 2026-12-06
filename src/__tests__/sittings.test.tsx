import { act, cleanup, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { CappStyleDrill, EyStyleDrill } from '@/components/sitting/capp-style';
import { MavenStyleDrill } from '@/components/sitting/maven-style';
import { SigStyleDrill } from '@/components/sitting/sig-style';
import { WonderlicDrill } from '@/components/sitting/wonderlic';
import * as Capp from '@/lib/assessments/capp-style';
import { seededRandom } from '@/lib/assessments/cognitive-sprint';
import * as Maven from '@/lib/assessments/maven-style';
import * as Sig from '@/lib/assessments/sig-style';
import { getBestScore } from '@/lib/best-scores';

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
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));

beforeEach(() => jest.useFakeTimers());
// Unmount while the fake clock still drives React's timers, or the next test waits on them.
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** The drill as the play screen shows it, at `url`. */
async function launch(Drill: () => React.JSX.Element, url = '/play/drill') {
  const app = await renderRouter({ 'play/[slug]': Drill }, { initialUrl: url });
  await flush();
  return app;
}

async function flush(ms = 0) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function press(text: string | RegExp) {
  await act(async () => {
    fireEvent.press(screen.getByText(text));
  });
  await flush();
}

async function tap(label: string | RegExp) {
  await act(async () => {
    fireEvent.press(screen.getByLabelText(label));
  });
  await flush();
}

async function type(label: string, text: string) {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText(label), text);
  });
}

describe('Wonderlic-style test', () => {
  it('runs fifty questions on a twelve minute clock, skip but no going back, then reviews them all', async () => {
    await launch(WonderlicDrill);
    expect(screen.getByText('50 questions in 12 minutes, getting harder as you go.')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('1/50')).toBeTruthy();
    expect(screen.getByLabelText('Time left, 12:00')).toBeTruthy();

    await tap('Skip this question');
    expect(screen.getByText('2/50')).toBeTruthy();
    await flush(60_000);
    expect(screen.getByLabelText('Time left, 11:00')).toBeTruthy();

    await flush(11 * 60_000);
    expect(screen.getByLabelText(/^Score \d+ out of 50$/)).toBeTruthy();
    expect(screen.getByText('Reached 0 in 12:00. Average is about 20.')).toBeTruthy();
    expect(screen.getByText('Answers')).toBeTruthy();
    expect(screen.getByText('Question 50')).toBeTruthy();
    expect(screen.getByText('Sit it again')).toBeTruthy();
  });
});

describe('Capp-style assessment', () => {
  /** The session the sitting draws, known to the test so it can answer from the key. */
  function fixSession() {
    const items = Capp.generateCappSession(seededRandom(7));
    jest.spyOn(Capp, 'generateCappSession').mockReturnValue(structuredClone(items));
    return items;
  }

  it('scores a ranking against the key, keeps the sliders unscored and reviews the rest', async () => {
    const items = fixSession();
    await launch(CappStyleDrill);
    expect(screen.getByText('1. Situational judgement')).toBeTruthy();
    await press('Start');

    // Rank the first scenario in the key's order: full marks.
    const first = items[0] as Capp.CappRankItem | Capp.CappMostLeastItem;
    if (first.kind === 'rank') {
      for (const id of first.key) await press(Capp.cappResponseText(first, id));
    } else {
      const most = Capp.cappResponseText(first, first.key[0]);
      const least = Capp.cappResponseText(first, first.key.at(-1)!);
      await tap(`Most likely: ${most}`);
      await tap(`Least likely: ${least}`);
    }
    await press('Confirm');
    expect(screen.getByText(/· 10 pts$/)).toBeTruthy();

    // Skip everything else; the sitting ends after the last item.
    while (screen.queryByLabelText('Skip this item')) await tap('Skip this item');
    expect(screen.getByLabelText(`Score 10 out of ${Capp.CAPP_MAX_SCORE}`)).toBeTruthy();
    expect(screen.getByText(`1 exact · ${items.length - 1} skipped`)).toBeTruthy();
    expect(screen.getByText('Worth another look')).toBeTruthy();
    expect(screen.getByText(/^10 of 120 · /)).toBeTruthy();
    expect(getBestScore('capp-style-assessment', 'best')).toBe(10);
  });

  it('moves a slider by taps and screen reader steps, and reads it out at the end', async () => {
    const items = fixSession();
    await launch(CappStyleDrill);
    await press('Start');
    const situational = items.filter((item) => item.section === 'situational').length;
    for (let i = 0; i < situational; i += 1) await tap('Skip this item');
    expect(screen.getByText('Which is more like you?')).toBeTruthy();
    const slider = screen.getByLabelText(/^Which statement is more like you/);
    expect(slider.props.accessibilityValue).toEqual({ text: 'not set' });
    await act(async () => {
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    });
    expect(screen.getByLabelText(/^Which statement is more like you/).props.accessibilityValue).toEqual({
      text: '60 of 100, toward the second statement',
    });
    await press('Confirm');
    await flush(Capp.CAPP_DURATION * 1000);
    expect(screen.getByText('Your behavioural readout')).toBeTruthy();
  });

  it('runs the EY variant from the EY banks at its own firm', async () => {
    await launch(EyStyleDrill);
    expect(screen.getByText(/Modelled on the Discover EY online assessment/)).toBeTruthy();
    await press('Start');
    expect(screen.getByText(/at Aldery Nash$/)).toBeTruthy();
  });
});

describe('Maven-style assessment', () => {
  it('briefs each section, marks typed maths on the keypad and lists what was missed', async () => {
    const items = Maven.generateMavenSession(seededRandom(11));
    jest.spyOn(Maven, 'generateMavenSession').mockReturnValue(structuredClone(items));
    await launch(MavenStyleDrill);
    expect(screen.getByText('1. Mental maths')).toBeTruthy();
    await press('Start');
    expect(screen.getByText('Mental maths: 50 questions in 5:00')).toBeTruthy();
    expect(screen.getByText('Starts in 30s.')).toBeTruthy();
    await press('Start now');

    const first = items[0] as Maven.MavenMathsItem;
    for (const key of first.display) await act(async () => fireEvent(screen.getByLabelText(key === '-' ? '−' : key), 'pressIn'));
    await act(async () => fireEvent(screen.getByLabelText('Submit answer'), 'pressIn'));
    expect(screen.getByText('2 / 50')).toBeTruthy();

    // The section's clock runs out; the brief for the next one starts it by itself.
    await flush(300_000);
    expect(screen.getByText('Sequences: 30 questions in 6:00')).toBeTruthy();
    await flush(30_000);
    expect(screen.getByText('1 / 30')).toBeTruthy();

    // Run the rest of the sitting out.
    for (const ms of [360_000, 30_000, 1_800_000, 30_000, 120_000]) await flush(ms);
    expect(screen.getByLabelText('Score 1 out of 99')).toBeTruthy();
    expect(screen.getByText('What you missed')).toBeTruthy();
    expect(screen.getAllByText(/the clock ran out before this one/).length).toBe(98);
  });
});

describe('SIG-style assessments', () => {
  it('lists the three papers and opens one', async () => {
    const app = await launch(SigStyleDrill, '/play/sig-style-assessment');
    expect(screen.getByText('SIG-Style Quant Assessment')).toBeTruthy();
    await press('Sit the Quant paper');
    expect(app.getSearchParams()).toMatchObject({ paper: 'quant' });
    expect(screen.getByText('Start')).toBeTruthy();
  });

  it('moves freely, flags, hands in and marks the standing answers', async () => {
    const items = Sig.generateSigPaper('quant', seededRandom(5));
    jest.spyOn(Sig, 'generateSigPaper').mockReturnValue(structuredClone(items));
    await launch(SigStyleDrill, '/play/sig-style-assessment?paper=quant');
    expect(screen.getByText(/Seventeen problems/)).toBeTruthy();
    await press('Start');
    expect(screen.getByText('Answered 0/17')).toBeTruthy();

    // Answer question 1 from its key, in its own boxes.
    const first = items[0];
    if (first.format === 'fraction') {
      const [n, d] = first.answer.split('/');
      await type('Numerator', n);
      await type('Denominator', d);
    } else if (first.format === 'choice') {
      await press(first.answer);
    } else {
      await type(first.format === 'money' ? 'Dollars' : first.format === 'percent' ? 'Percent' : 'Answer', first.answer);
    }
    expect(screen.getByText('Answered 1/17')).toBeTruthy();

    await tap('Flag to revisit');
    await press('Next');
    expect(screen.getByLabelText('Question 1, answered, flagged')).toBeTruthy();
    await tap('Question 17, not answered');
    expect(screen.getByText('Question 17 of 17')).toBeTruthy();

    await tap('Hand in the paper');
    expect(screen.getByText(/Hand in with 1 of 17 answered and 1 flagged\?/)).toBeTruthy();
    await press('Hand in now');
    expect(screen.getByLabelText('Score 1 out of 17')).toBeTruthy();
    expect(screen.getByText('1 answered, 1 right, 0 wrong, 16 left blank.')).toBeTruthy();
    expect(screen.getAllByText('Left blank')).toHaveLength(16);
    expect(getBestScore('sig-style-assessment', 'quant')).toBe(1);
  });
});
