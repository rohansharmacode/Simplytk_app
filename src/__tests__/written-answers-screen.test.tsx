import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import WrittenAnswersScreen from '@/app/written-answers';
import { SiteApiMissing } from '@/lib/site-api';
import * as Api from '@/lib/written-answers-api';

/** The Written Answers screen against a stubbed /api/app/written-answers. */

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
  useNavigation: () => ({ setOptions: jest.fn() }),
  router: { push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));
jest.mock('@/lib/splash', () => ({ hideSplash: jest.fn() }));
jest.mock('@/lib/open', () => ({ copyText: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/pick-cv', () => ({ pickCv: jest.fn(() => Promise.resolve({ fileName: 'cv.pdf', fileBase64: 'JVBERi0=' })) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/written-answers-api', () => ({
  getWrittenAnswers: jest.fn(),
  getWrittenAnswerRun: jest.fn(),
  scoreWrittenAnswer: jest.fn(),
  draftWrittenAnswer: jest.fn(),
  saveWrittenAnswerState: jest.fn(() => Promise.resolve({ ok: true })),
  bankWrittenAnswer: jest.fn(),
  deleteWrittenAnswerRun: jest.fn(() => Promise.resolve({ ok: true })),
}));

const QUOTA = { pass: false, freePerDay: 4, freeLeft: 4, credits: 0, quickPerDay: 2, quickLeft: 2 };
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const NOW = new Date().toISOString();
const LIMIT = { amount: 250, unit: 'words' } as const;

const HOME: Api.WrittenAnswersHome = {
  quota: { scores: QUOTA, drafts: QUOTA },
  state: {
    company: 'Barclays',
    role: '',
    sector: 'investment_banking',
    level: 'internship',
    question: 'Why do you want to work at Barclays?',
    questionType: '',
    limitAmount: 250,
    limitUnit: 'words',
    notes: '',
    answer: `${words(30)} I have a passion for markets and met Goldman staff.`,
  },
  runs: [{ id: 'r1', kind: 'score', company: 'Barclays', question: 'Why Barclays?', questionType: 'motivation', score: 62, createdAt: NOW }],
  bank: { answers: [{ id: 'b1', question: 'Why law?', answer: words(40), updatedAt: NOW }], limit: 40 },
  cvs: [{ id: 'c1', fileName: 'cv.pdf', targetRole: 'IB spring week', score: 70, createdAt: NOW }],
  sectors: [
    { key: 'investment_banking', label: 'Investment banking' },
    { key: 'general', label: 'Something else' },
  ],
  levels: [{ key: 'internship', label: 'Summer or off-cycle internship' }],
  questions: {
    practice: [{ question: 'Why do you want to work at this firm?', type: 'motivation', limit: LIMIT }],
    reported: [
      {
        employer: 'Houlihan Lokey',
        programme: 'Spring Insight Week',
        sector: 'investment_banking',
        question: 'Why are you interested in M&A Advisory?',
        type: 'motivation',
        limit: null,
        cycle: '2026/27',
        source: "the firm's own job posting",
      },
    ],
  },
  disclaimer: { title: 'Read this before you use it', lines: ['Check what this employer says about AI.'] },
};

const SCORE: Api.WrittenAnswerScore = {
  tier: 'full',
  score: 62,
  verdict: 'Close, but generic.',
  question: 'Why?',
  questionType: 'motivation',
  limit: LIMIT,
  used: 41,
  wordCount: 41,
  company: 'Barclays',
  sector: 'investment_banking',
  level: 'internship',
  categories: [{ key: 'research', name: 'Research on them', score: 6, comment: 'Thin.' }],
  checks: [{ name: 'Within the limit', passed: true, detail: '41 of 250 words.' }],
  cliches: [{ phrase: 'passion for', kind: 'cliche', fix: 'Show it.' }],
  deductions: [{ key: 'thin', points: 5, detail: 'Uses 16% of the space.' }],
  flags: ['Swap test fails'],
  missingParts: ['why the division'],
  genericLines: ['I like banks.'],
  rewrites: [{ original: 'I like banks.', improved: 'I followed [deal].', why: 'Specific.' }],
  nextActions: ['Name a deal.'],
};

async function show() {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <WrittenAnswersScreen />
    </SafeAreaProvider>,
  );
  await settle();
}

async function settle(ms = 0) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function tap(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.mocked(jest.requireMock('expo-router').useLocalSearchParams).mockReturnValue({});
  jest.mocked(Api.getWrittenAnswers).mockResolvedValue(HOME);
  jest.mocked(Api.scoreWrittenAnswer).mockResolvedValue(SCORE);
  jest.mocked(Api.getWrittenAnswerRun).mockResolvedValue({
    ...HOME.runs[0],
    role: '',
    sector: 'investment_banking',
    level: 'internship',
    limit: LIMIT,
    answer: 'Old answer',
    result: SCORE,
  });
  jest.mocked(Api.draftWrittenAnswer).mockResolvedValue({
    tier: 'quick',
    answer: 'Drafted [your reason] answer text here.',
    used: 6,
    wordCount: 6,
    usedFromCv: ['The trading society'],
    gaps: ['your reason'],
  });
  jest.mocked(Api.bankWrittenAnswer).mockResolvedValue({ id: 'b9', question: 'q', answer: 'a', updatedAt: NOW });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('restores the site’s working state, warns as they type and saves only real edits', async () => {
  await show();
  expect(screen.getByDisplayValue('Why do you want to work at Barclays?')).toBeTruthy();
  expect(screen.getByText(/This answer names Goldman Sachs/)).toBeTruthy();
  expect(screen.getByText('1 stock phrase to cut')).toBeTruthy();
  expect(screen.getByText(/of 250 words: room for/)).toBeTruthy();

  await settle(2000);
  expect(Api.saveWrittenAnswerState).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText('Employer'), 'Barclays plc');
  await settle(1300);
  expect(Api.saveWrittenAnswerState).toHaveBeenCalledWith(expect.objectContaining({ company: 'Barclays plc' }));
});

it('scores an answer once, banks it and fills a question from the list', async () => {
  await show();
  await tap(screen.getByText('Score my answer'));
  expect(Api.scoreWrittenAnswer).toHaveBeenCalledWith(
    expect.objectContaining({ company: 'Barclays', questionType: 'motivation', limitAmount: 250, limitUnit: 'words' }),
  );
  expect(screen.getByText('Scored. Change it to score again')).toBeTruthy();
  expect(screen.getByText('Marked for investment banking at summer or off-cycle internship stage.')).toBeTruthy();
  expect(screen.getByText('Uses 16% of the space.')).toBeTruthy();

  await tap(screen.getByText('Save to answer bank'));
  expect(Api.bankWrittenAnswer).toHaveBeenCalledWith(expect.objectContaining({ id: null, question: 'Why do you want to work at Barclays?' }));
  expect(screen.getByText('Update in answer bank')).toBeTruthy();

  await tap(screen.getByText('Pick a question'));
  await tap(screen.getAllByText('Investment banking').at(-1)!);
  await tap(screen.getByText('Why are you interested in M&A Advisory?'));
  expect(screen.getByDisplayValue('Why are you interested in M&A Advisory?')).toBeTruthy();
  expect(screen.getByDisplayValue('Houlihan Lokey')).toBeTruthy();
  // A different question is a different entry in the bank.
  expect(screen.getByText('Save to answer bank')).toBeTruthy();
  expect(screen.getByText('Score my answer')).toBeTruthy();
});

it('drafts from a rated CV after asking to replace the answer', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, buttons) => buttons?.[1]?.onPress?.());
  await show();
  await tap(screen.getByText('Draft'));
  await tap(screen.getByText('Write my draft'));
  expect(alert).toHaveBeenCalledWith('Replace the answer in the editor?', expect.any(String), expect.any(Array), expect.any(Object));
  expect(Api.draftWrittenAnswer).toHaveBeenCalledWith(expect.objectContaining({ cvRatingId: 'c1', company: 'Barclays' }));
  expect(screen.getByDisplayValue('Drafted [your reason] answer text here.')).toBeTruthy();
  expect(screen.getByText('Read this before you use it')).toBeTruthy();
  expect(screen.getByText('your reason')).toBeTruthy();
});

it('opens the bank and past runs from Saved', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, buttons) => buttons?.[1]?.onPress?.());
  await show();
  await tap(screen.getByText('Saved'));
  expect(screen.getByText('Why law?')).toBeTruthy();
  await tap(screen.getByText('Why Barclays?'));
  expect(Api.getWrittenAnswerRun).toHaveBeenCalledWith('r1');
  expect(screen.getByText('Old answer')).toBeTruthy();
  await tap(screen.getByText('Load into the editor'));
  expect(screen.getByDisplayValue('Old answer')).toBeTruthy();
});

it('offers a link from an opening over unfinished writing', async () => {
  jest.mocked(jest.requireMock('expo-router').useLocalSearchParams).mockReturnValue({ company: 'Citi', role: 'Spring week' });
  await show();
  expect(screen.getByText(/A new answer for Citi would replace it/)).toBeTruthy();
  await tap(screen.getByText('Replace it'));
  expect(screen.getByDisplayValue('Citi')).toBeTruthy();
  expect(screen.getByDisplayValue('Spring week')).toBeTruthy();
  expect(screen.queryByText('You have an unfinished answer in the editor')).toBeNull();
});

it('offers the web page while the site has no route, and saves nothing', async () => {
  jest.mocked(Api.getWrittenAnswers).mockRejectedValue(new SiteApiMissing('/api/app/written-answers'));
  await show();
  expect(screen.getByText('Coming to the app soon')).toBeTruthy();
  await settle(2000);
  expect(Api.saveWrittenAnswerState).not.toHaveBeenCalled();
});
