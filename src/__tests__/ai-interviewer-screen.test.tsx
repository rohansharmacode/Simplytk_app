import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AiInterviewerScreen from '@/app/ai-interviewer';
import * as Api from '@/lib/ai-interviewer-api';

/**
 * The AI Interviewer screen end to end, with the site's endpoint and the phone's voice mocked:
 * the setup, the opening, a question with its clock, a follow-up, muting, a skipped question,
 * ending early and the report.
 */

const mockPreventRemove = jest.fn();
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({ focus: 'Handed over focus from likely questions' })),
  useNavigation: () => ({ setOptions: jest.fn() }),
  usePreventRemove: (...args: unknown[]) => mockPreventRemove(...args),
  router: { push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('expo-speech', () => ({
  speak: jest.fn((_text: string, options: { onDone?: () => void }) => setTimeout(() => options.onDone?.(), 10)),
  stop: jest.fn(() => Promise.resolve()),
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
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));
jest.mock('@/lib/splash', () => ({ hideSplash: jest.fn() }));
jest.mock('@/lib/open', () => ({ copyText: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/pick-cv', () => ({ pickCv: jest.fn(() => Promise.resolve({ fileName: 'cv.pdf', fileBase64: 'x' })) }));
jest.mock('@/lib/ai-interviewer-api', () => ({
  getAiInterviewer: jest.fn(),
  startInterview: jest.fn(),
  markAnswer: jest.fn(),
  finishInterview: jest.fn(),
  getAnswerReviews: jest.fn(),
}));

const SETUP: Api.AiInterviewerSetup = {
  quota: { pass: false, freePerDay: 1, freeLeft: 1, credits: 0, quickPerDay: 2, quickLeft: 2 },
  pass: false,
  sessions: [],
  cvs: [{ id: 'cv-1', fileName: 'cv.pdf', targetRole: 'Analyst', createdAt: '2026-12-01T00:00:00Z' }],
  lengths: [
    { key: 'short', label: 'Short', detail: 'about 10 minutes', questions: 4 },
    { key: 'full', label: 'Full', detail: 'about 25 minutes', questions: 7 },
  ],
  difficulties: [
    { key: 'standard', label: 'First round', detail: 'Fair questions, one push each' },
    { key: 'tough', label: 'Final round', detail: 'Harder questions, sharper pushback' },
  ],
  examples: ['Goldman Sachs IBD summer analyst: DCF and LBO technicals'],
  kinds: { technical: 'Technical', problem: 'Problem solving', behavioural: 'Behavioural', motivation: 'Motivation', cv: 'Your experience', commercial: 'Commercial awareness', case: 'Case' },
  readiness: {
    ready: { label: 'Interview ready', line: 'Every answer.' },
    nearly: { label: 'Nearly there', line: 'Most answers are there.' },
    work_needed: { label: 'Work needed', line: 'A mix.' },
    not_yet: { label: 'Not yet', line: 'Short of it.' },
  },
  limits: { focusMin: 12, focusMax: 1500, jobMax: 8000 },
};

const INTERVIEW: Api.Interview = {
  id: 'session-0001',
  title: 'Goldman Sachs IBD, first round',
  length: 'short',
  difficulty: 'standard',
  tier: 'full',
  interviewer: 'A VP',
  opening: 'Hi, thanks for joining.',
  questions: [
    { index: 0, topic: 'Valuation', kind: 'technical', prompt: 'Walk me through a DCF.', seconds: 120 },
    { index: 1, topic: 'Motivation', kind: 'motivation', prompt: 'Why banking?', seconds: 90 },
    { index: 2, topic: 'Teamwork', kind: 'behavioural', prompt: 'Tell me about a team.', seconds: 120 },
  ],
};

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

async function show() {
  return await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AiInterviewerScreen />
    </SafeAreaProvider>,
  );
}

async function flush(ms = 50) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.mocked(Api.getAiInterviewer).mockResolvedValue(SETUP);
  jest.mocked(Api.startInterview).mockResolvedValue(INTERVIEW);
  jest.mocked(Api.markAnswer)
    .mockResolvedValueOnce({ band: 3.5, feedback: ['Name the rate.'], interviewerReply: 'Good.', followUp: 'Which discount rate?' })
    .mockResolvedValueOnce({ band: 4, feedback: [], interviewerReply: 'Thanks, moving on.', followUp: null });
  jest.mocked(Api.finishInterview).mockResolvedValue({
    overall: 3.8,
    bands: { '0': 3.8 },
    topics: [{ topic: 'Valuation', band: 3.8 }],
    strengths: ['Clear structure'],
    fixFirst: 'Give numbers.',
    readiness: 'nearly',
    answered: 1,
    asked: 3,
  });
  jest.mocked(Api.getAnswerReviews).mockResolvedValue([
    { index: 0, topic: 'Valuation', prompt: 'Walk me through a DCF.', lookFor: ['Free cash flow'], modelAnswer: 'Project the cash flows.', transcript: 'stored', band: 3.8, feedback: ['Name the rate.'], followUp: 'Which discount rate?', followUpTranscript: 'WACC', followUpFeedback: [] },
  ]);
});

describe('AI Interviewer screen', () => {
  it('runs an interview from the setup to the report', async () => {
    await show();
    await flush();
    expect(screen.getByLabelText('What to be interviewed on').props.value).toBe('Handed over focus from likely questions');
    await act(async () => fireEvent.press(screen.getByText('Analyst')));
    await act(async () => fireEvent.press(screen.getByLabelText('Final round, Harder questions, sharper pushback')));
    await act(async () => fireEvent.press(screen.getByText('Start the interview')));
    await flush();
    expect(Api.startInterview).toHaveBeenCalledWith(expect.objectContaining({ difficulty: 'tough', cv: { cvRatingId: 'cv-1' }, length: 'short' }));
    // Going back now asks first.
    expect(mockPreventRemove).toHaveBeenLastCalledWith(true, expect.any(Function));
    // The opening is read, then the first question.
    expect(screen.getByText('Hi, thanks for joining.')).toBeTruthy();
    await flush(100);
    expect(screen.getByText('Walk me through a DCF.')).toBeTruthy();
    expect(Speech.speak).toHaveBeenCalledWith('Walk me through a DCF.', expect.anything());
    expect(screen.getByText('Skip this question')).toBeTruthy();
    await flush(5000);
    expect(screen.getByText('1:55')).toBeTruthy();
    await act(async () => fireEvent.changeText(screen.getByLabelText('Your answer'), 'I would project free cash flows and discount them.'));
    await act(async () => fireEvent.press(screen.getByText('That’s my answer')));
    await flush(100);
    expect(Api.markAnswer).toHaveBeenCalledWith(expect.objectContaining({ questionIndex: 0, part: 'answer', seconds: 5 }));
    expect(screen.getByText('Which discount rate?')).toBeTruthy();
    expect(screen.getByText('Question 1 of 3 · Follow-up')).toBeTruthy();
    // Muting stops the reading for what comes next.
    await act(async () => fireEvent.press(screen.getByLabelText('Read questions aloud')));
    await act(async () => fireEvent.changeText(screen.getByLabelText('Your answer'), 'The WACC, built from CAPM and the cost of debt.'));
    await act(async () => fireEvent.press(screen.getByText('That’s my answer')));
    await flush(100);
    expect(Api.markAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ questionIndex: 0, part: 'follow_up' }));
    expect(screen.getByText('Why banking?')).toBeTruthy();
    // A skipped question moves on without a mark.
    await act(async () => fireEvent.press(screen.getByText('Skip this question')));
    await flush(100);
    expect(screen.getByText('Tell me about a team.')).toBeTruthy();
    expect(Api.markAnswer).toHaveBeenCalledTimes(2);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => buttons?.[1]?.onPress?.());
    await act(async () => fireEvent.press(screen.getByText('End the interview')));
    await flush(100);
    alert.mockRestore();
    expect(Api.finishInterview).toHaveBeenCalledWith('session-0001');
    expect(screen.getByText('Nearly there')).toBeTruthy();
    expect(screen.getByText(/Project the cash flows/)).toBeTruthy();
    expect(screen.getByText('1 of 3 questions answered. The bands cover the answered ones.')).toBeTruthy();
    expect(screen.getAllByText('Not answered')).toHaveLength(2);
    expect(mockPreventRemove).toHaveBeenLastCalledWith(false, expect.any(Function));
    await act(async () => fireEvent.press(screen.getByText('Run another')));
    await flush();
    expect(screen.getByText('Start the interview')).toBeTruthy();
  });

  it('says so when an interview ends before anything is marked', async () => {
    await show();
    await flush();
    await act(async () => fireEvent.press(screen.getByText('Start the interview')));
    await flush(200);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => buttons?.[1]?.onPress?.());
    await act(async () => fireEvent.press(screen.getByText('End the interview')));
    await flush();
    alert.mockRestore();
    expect(Api.finishInterview).not.toHaveBeenCalled();
    expect(screen.getByText('The interview ended before any answer was marked, so there is no report this time.')).toBeTruthy();
  });
});
