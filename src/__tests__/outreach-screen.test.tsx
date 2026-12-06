import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import OutreachScreen from '@/app/outreach';
import { copyText, openOutside } from '@/lib/open';
import * as Api from '@/lib/outreach-api';
import { SiteApiMissing } from '@/lib/site-api';

/** Cold Email AI against a stubbed /api/app/outreach. */

jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
  useLocalSearchParams: jest.fn(() => ({})),
  useNavigation: () => ({ setOptions: jest.fn() }),
  router: { push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));
jest.mock('@/lib/splash', () => ({ hideSplash: jest.fn() }));
jest.mock('@/lib/open', () => ({
  copyText: jest.fn(() => Promise.resolve()),
  openOutside: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/pick-cv', () => ({ pickCv: jest.fn(() => Promise.resolve({ fileName: 'cv.pdf', fileBase64: 'JVBERi0=' })) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  performAndroidHapticsAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject' },
}));
jest.mock('@/lib/outreach-api', () => ({
  getOutreach: jest.fn(),
  draftOutreach: jest.fn(),
  saveOutreachContact: jest.fn(),
  setOutreachStatus: jest.fn(),
  deleteOutreachContact: jest.fn(() => Promise.resolve({ ok: true })),
}));

const ID = '3f2b8c1e-9a4d-4e6f-8b2a-1c3d5e7f9a0b';
const QUOTA = { pass: false, freePerDay: 2, freeLeft: 2, credits: 0, quickPerDay: 2, quickLeft: 2 };

const CONTACT: Api.OutreachContact = {
  id: ID,
  name: 'Priya Shah',
  role: 'Associate',
  company: 'Goldman Sachs',
  email: 'priya.shah@gs.com',
  linkedinUrl: 'https://www.linkedin.com/in/priya',
  intent: 'coffee_chat',
  status: 'sent',
  subject: 'Your gilts note',
  body: 'Hi Priya, the first email.',
  followUps: [{ dayOffset: 3, tone: 'gentle nudge', body: 'A gentle nudge.' }],
  sentOn: '2020-12-01',
  nextFollowUpOn: '2020-12-04',
  followUpsSent: 0,
  notes: '',
  createdAt: '2020-12-01T10:00:00Z',
  updatedAt: '2020-12-01T10:00:00Z',
};

const HOME: Api.OutreachHome = {
  quota: QUOTA,
  intents: [
    { key: 'coffee_chat', label: 'Coffee chat (15 minutes, no ask)' },
    { key: 'spring_week', label: 'Spring week referral or advice' },
  ],
  cvs: [{ id: 'cv1', fileName: 'cv.pdf', targetRole: 'IB spring week', score: 70, createdAt: '2026-12-03T10:00:00Z' }],
  contacts: [CONTACT],
};

const DRAFT: Api.OutreachDraft = {
  subjects: ['Your gilts note', 'Leeds student, quick question'],
  body: 'Hi Priya,\n\nYour gilts note at Goldman Sachs changed how I read the curve. Could I have 15 minutes?\n\n[Your first name]',
  personalisation: 'Her Q3 note on gilts',
  followUps: [
    { dayOffset: 3, tone: 'gentle nudge', body: 'Hi Priya, a nudge.' },
    { dayOffset: 7, tone: 'closing the loop', body: 'Hi Priya, the last one.' },
  ],
  usedFromCv: ['Investment society treasurer'],
  gaps: ['Your first name'],
  tier: 'quick',
  contactId: ID,
};

async function show() {
  await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
      <OutreachScreen />
    </SafeAreaProvider>,
  );
  await settle();
}

async function settle() {
  await act(async () => {
    jest.advanceTimersByTime(0);
  });
}

async function tap(element: Parameters<typeof fireEvent.press>[0]) {
  await fireEvent.press(element);
  await settle();
}

async function writeDraft() {
  await fireEvent.changeText(screen.getByLabelText('Firm'), 'Goldman Sachs');
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Priya Shah');
  await tap(screen.getByText('Write the email and both follow-ups'));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.mocked(jest.requireMock('expo-router').useLocalSearchParams).mockReturnValue({});
  jest.mocked(Api.getOutreach).mockResolvedValue(HOME);
  jest.mocked(Api.draftOutreach).mockResolvedValue(DRAFT);
  jest.mocked(Api.saveOutreachContact).mockResolvedValue(CONTACT);
  jest.mocked(Api.setOutreachStatus).mockResolvedValue({ ...CONTACT, sentOn: '2026-12-07', nextFollowUpOn: '2026-12-10' });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('offers the web page until the site serves the route', async () => {
  jest.mocked(Api.getOutreach).mockRejectedValue(new SiteApiMissing('/api/app/outreach'));
  await show();
  expect(screen.getByText('Coming to the app soon')).toBeTruthy();
  expect(screen.getByText('Open on simplytk.com')).toBeTruthy();
});

it('writes a sequence from a rated CV and shows it with the checks and the address guesses', async () => {
  await show();
  expect(screen.getByText('2 full-depth drafts left today, then 2 quick ones.')).toBeTruthy();
  expect(screen.getByText('Coffee chat (15 minutes, no ask)')).toBeTruthy();
  await tap(screen.getByText('Spring week'));
  expect(screen.getByText('Spring week referral or advice')).toBeTruthy();
  await tap(screen.getByText('IB spring week · Thu 3 Dec'));
  await writeDraft();

  expect(Api.draftOutreach).toHaveBeenCalledWith(
    expect.objectContaining({ company: 'Goldman Sachs', recipientName: 'Priya Shah', intent: 'spring_week' }),
    { cvRatingId: 'cv1' },
  );
  expect(screen.getByText('Read this before you send it')).toBeTruthy();
  expect(screen.getByText(/Quick run/)).toBeTruthy();
  expect(screen.getByDisplayValue('Your gilts note')).toBeTruthy();
  expect(screen.getByText(/Opener built on: Her Q3 note on gilts/)).toBeTruthy();
  expect(screen.getByText('The first ten seconds')).toBeTruthy();
  expect(screen.getByText('7/8')).toBeTruthy();
  expect(screen.getByText(/Reported format for Goldman Sachs: first\.last/)).toBeTruthy();
  expect(screen.getByText('priya.shah@gs.com')).toBeTruthy();
  expect(screen.getByDisplayValue('Hi Priya, the last one.')).toBeTruthy();
  expect(screen.getByText('Investment society treasurer')).toBeTruthy();

  // A shorter subject from the list, and an edit to the email, re-run the checks.
  await tap(screen.getByText('Leeds student, quick question (29)'));
  expect(screen.getByDisplayValue('Leeds student, quick question')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('The email'), DRAFT.body.replace('[Your first name]', 'Sam'));
  await settle();
  expect(screen.getByText('8/8')).toBeTruthy();
});

it('opens the email in their own mail app, falls back to the web, and copies it', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await show();
  await writeDraft();
  await tap(screen.getByLabelText('Use priya.shah@gs.com'));
  expect(screen.getByText('Using this')).toBeTruthy();

  await tap(screen.getByText('Open in your mail app'));
  expect(openURL).toHaveBeenLastCalledWith(expect.stringMatching(/^mailto:priya\.shah@gs\.com\?subject=Your%20gilts%20note&body=Hi%20Priya%2C/));

  openURL.mockRejectedValue(new Error('No app'));
  await tap(screen.getByLabelText('Open in Outlook'));
  expect(openURL).toHaveBeenLastCalledWith(expect.stringMatching(/^ms-outlook:\/\/compose\?to=priya\.shah%40gs\.com/));
  expect(openOutside).toHaveBeenLastCalledWith(expect.stringMatching(/^https:\/\/outlook\.office\.com\/mail\/deeplink\/compose\?/), 'browser');

  await tap(screen.getByText('Open in your mail app'));
  expect(screen.getByText('No mail app opened it. Copy the email and paste it into yours.')).toBeTruthy();

  await tap(screen.getByText('Copy email'));
  expect(copyText).toHaveBeenLastCalledWith(DRAFT.body);
  expect(screen.getByText('Copied')).toBeTruthy();
});

it('saves the edited words and marks the email sent, which starts the follow-ups', async () => {
  await show();
  await writeDraft();
  await fireEvent.changeText(screen.getByLabelText('Day 3 · gentle nudge'), 'Hi Priya, edited nudge.');
  await tap(screen.getByText('I sent it today'));

  expect(Api.saveOutreachContact).toHaveBeenCalledWith(
    expect.objectContaining({
      id: ID,
      name: 'Priya Shah',
      company: 'Goldman Sachs',
      subject: 'Your gilts note',
      followUps: [
        { dayOffset: 3, tone: 'gentle nudge', body: 'Hi Priya, edited nudge.' },
        { dayOffset: 7, tone: 'closing the loop', body: 'Hi Priya, the last one.' },
      ],
    }),
  );
  expect(Api.setOutreachStatus).toHaveBeenCalledWith(ID, 'sent', expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  expect(screen.getByText('Marked as sent. First follow-up due Thu 10 Dec, in Your outreach.')).toBeTruthy();
  expect(screen.getByText('Marked as sent')).toBeTruthy();

  // A different person is a new contact: no id, and the button is back.
  await tap(screen.getByText('Change the details and redraft'));
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Tom Lee');
  await tap(screen.getByText('Back to the draft'));
  expect(screen.getByText('I sent it today')).toBeTruthy();
  await tap(screen.getByText('Save edits'));
  expect(jest.mocked(Api.saveOutreachContact).mock.lastCall?.[0]).not.toHaveProperty('id');
  expect(screen.getByText('Saved to your outreach list.')).toBeTruthy();
});

it('stops the run once every draft today is used, without selling anything', async () => {
  jest.mocked(Api.getOutreach).mockResolvedValue({ ...HOME, quota: { ...QUOTA, freeLeft: 0, quickLeft: 0 } });
  await show();
  await writeDraft();
  expect(Api.draftOutreach).not.toHaveBeenCalled();
  expect(screen.getByText("Today's drafts are used. They come back tomorrow.")).toBeTruthy();
  expect(screen.queryByText(/£|upgrade|premium|\bpass\b/i)).toBeNull();
});

it('shows a refusal from the site under the button', async () => {
  jest.mocked(Api.draftOutreach).mockRejectedValue(new Error('Tell us which firm they work at.'));
  await show();
  await writeDraft();
  expect(screen.getByText('Tell us which firm they work at.')).toBeTruthy();
  expect(Api.getOutreach).toHaveBeenCalledTimes(2);
});

it('runs the outreach queue: follow-ups due, statuses, addresses and removal', async () => {
  jest.mocked(jest.requireMock('expo-router').useLocalSearchParams).mockReturnValue({ view: 'queue' });
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await show();

  expect(screen.getByText('Written to')).toBeTruthy();
  expect(screen.getByText('Due now')).toBeTruthy();
  expect(screen.getByText('First follow-up due Fri 4 Dec · first email Tue 1 Dec')).toBeTruthy();

  await tap(screen.getByLabelText('Open in your mail app, Priya Shah'));
  expect(openURL).toHaveBeenLastCalledWith(expect.stringMatching(/subject=Re%3A%20Your%20gilts%20note&body=A%20gentle%20nudge\./));

  jest.mocked(Api.setOutreachStatus).mockResolvedValue({ ...CONTACT, status: 'followed_up', followUpsSent: 1 });
  await tap(screen.getByLabelText('Sent the follow-up to Priya Shah'));
  expect(Api.setOutreachStatus).toHaveBeenLastCalledWith(ID, 'followed_up', expect.any(String));

  await tap(screen.getByText('Replied'));
  expect(Api.setOutreachStatus).toHaveBeenLastCalledWith(ID, 'replied', expect.any(String));

  jest.mocked(Api.saveOutreachContact).mockResolvedValue({ ...CONTACT, email: 'p.shah@gs.com' });
  await fireEvent.changeText(screen.getByLabelText('Email address for Priya Shah'), ' p.shah@gs.com ');
  await fireEvent(screen.getByLabelText('Email address for Priya Shah'), 'endEditing');
  await settle();
  expect(Api.saveOutreachContact).toHaveBeenLastCalledWith({ id: ID, name: 'Priya Shah', company: 'Goldman Sachs', email: 'p.shah@gs.com' });

  await tap(screen.getByLabelText('Show the email to Priya Shah'));
  expect(screen.getByText('Hi Priya, the first email.')).toBeTruthy();

  await tap(screen.getByLabelText('Priya Shah on LinkedIn'));
  expect(openOutside).toHaveBeenLastCalledWith('https://www.linkedin.com/in/priya', 'system');

  const alert = jest.spyOn(Alert, 'alert');
  await tap(screen.getByLabelText('Remove Priya Shah'));
  const remove = alert.mock.lastCall?.[2]?.find((button) => button.text === 'Remove');
  await act(async () => {
    await remove?.onPress?.();
  });
  expect(Api.deleteOutreachContact).toHaveBeenCalledWith(ID);
});

it('shows the guide in full', async () => {
  await show();
  await tap(screen.getByText('Guide'));
  expect(screen.getByText('The shape of an email that gets a reply')).toBeTruthy();
  expect(screen.getByText('Questions students ask')).toBeTruthy();
  expect(screen.getByText('Does this send the email for me?')).toBeTruthy();
});
