import {
  addDays,
  composeLinks,
  contactLine,
  countEmailWords,
  dueFollowUp,
  emailChecks,
  findStockPhrases,
  followUpBucket,
  followUpDates,
  followUpLine,
  formatDay,
  gmailComposeUrl,
  guessEmails,
  intentOptions,
  knownFormatFor,
  localToday,
  mailtoLink,
  nextWeekday,
  normaliseDomain,
  openableLink,
  outlookAppUrl,
  outreachQueue,
  personKey,
  quotaExhausted,
  relativeTime,
  replySubject,
  splitName,
} from '@/lib/outreach';
import type { OutreachContact } from '@/lib/outreach-api';

function contact(overrides: Partial<OutreachContact> = {}): OutreachContact {
  return {
    id: 'c1',
    name: 'Priya Shah',
    role: 'Associate',
    company: 'Goldman Sachs',
    email: '',
    linkedinUrl: '',
    intent: 'spring_week',
    status: 'drafted',
    subject: 'Your Q3 note on gilts',
    body: 'Hi Priya,',
    followUps: [
      { dayOffset: 3, tone: 'gentle nudge', body: 'Nudge.' },
      { dayOffset: 7, tone: 'closing the loop', body: 'Last one.' },
    ],
    sentOn: null,
    nextFollowUpOn: null,
    followUpsSent: 0,
    notes: '',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

const quota = { pass: false, freePerDay: 2, freeLeft: 0, credits: 0, quickPerDay: 2, quickLeft: 0 };

describe('Cold Email AI: days', () => {
  it('adds calendar days across months and years', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('schedules day 3 and day 7, skipping weekends, as the site does', () => {
    // Thursday 3 Dec: day 3 is Sunday, so Monday 7 Dec; day 7 is Thursday 10 Dec.
    expect(followUpDates('2026-12-03')).toEqual(['2026-12-07', '2026-12-10']);
    expect(nextWeekday('2026-12-05')).toBe('2026-12-07');
    expect(nextWeekday('2026-12-08')).toBe('2026-12-08');
  });

  it('writes a day the way the queue does', () => {
    expect(formatDay('2026-12-09')).toBe('Wed 9 Dec');
    expect(formatDay('2027-01-01T08:00:00Z')).toBe('Fri 1 Jan');
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('groups a due day by how soon it is', () => {
    const today = '2026-12-09';
    expect(followUpBucket('2026-12-08', today)).toBe('overdue');
    expect(followUpBucket('2026-12-09', today)).toBe('today');
    expect(followUpBucket('2026-12-10', today)).toBe('tomorrow');
    expect(followUpBucket('2026-12-15', today)).toBe('this_week');
    expect(followUpBucket('2026-12-16', today)).toBe('later');
  });

  it('says how long ago, as the site does', () => {
    const now = new Date('2026-12-09T12:00:00Z');
    expect(relativeTime('2026-12-09T11:59:30Z', now)).toBe('just now');
    expect(relativeTime('2026-12-09T11:55:00Z', now)).toBe('5 min ago');
    expect(relativeTime('2026-12-09T11:00:00Z', now)).toBe('1 hour ago');
    expect(relativeTime('2026-12-07T12:00:00Z', now)).toBe('2 days ago');
    expect(relativeTime('2026-09-01T12:00:00Z', now)).toBe('3 months ago');
    expect(relativeTime('not a date', now)).toBe('');
  });
});

describe('Cold Email AI: the queue', () => {
  it('counts what was sent, what is due and the replies, and groups the due ones', () => {
    const rows = [
      contact({ id: 'a', status: 'sent', sentOn: '2026-12-03', nextFollowUpOn: '2026-12-08' }),
      contact({ id: 'b', status: 'followed_up', sentOn: '2026-12-03', nextFollowUpOn: '2026-12-10', followUpsSent: 1 }),
      contact({ id: 'c', status: 'sent', sentOn: '2026-12-09', nextFollowUpOn: '2026-12-21' }),
      contact({ id: 'd', status: 'replied', sentOn: '2026-12-01', nextFollowUpOn: null }),
      contact({ id: 'e', status: 'call_booked' }),
      contact({ id: 'f', status: 'drafted' }),
      // A closed chain with a stale date is not due.
      contact({ id: 'g', status: 'no_reply', nextFollowUpOn: '2026-12-08' }),
    ];
    const queue = outreachQueue(rows, '2026-12-09');
    expect(queue.stats).toEqual({ writtenTo: 6, due: 2, replies: 2 });
    expect(queue.buckets.map((group) => [group.label, group.contacts.map((row) => row.id)])).toEqual([
      ['Due now', ['a']],
      ['Tomorrow', ['b']],
      ['Later', ['c']],
    ]);
  });

  it('picks the follow-up due next, and none once the chain is done', () => {
    expect(dueFollowUp(contact({ nextFollowUpOn: '2026-12-08' }))?.body).toBe('Nudge.');
    expect(dueFollowUp(contact({ nextFollowUpOn: '2026-12-10', followUpsSent: 1 }))?.body).toBe('Last one.');
    expect(dueFollowUp(contact({ nextFollowUpOn: null }))).toBeNull();
  });

  it('describes a contact in one line', () => {
    expect(followUpLine(contact({ sentOn: '2026-12-03', nextFollowUpOn: '2026-12-07' }))).toBe(
      'First follow-up due Mon 7 Dec · first email Thu 3 Dec',
    );
    expect(contactLine(contact({ sentOn: '2026-12-03', nextFollowUpOn: '2026-12-10' }), '2 days ago')).toBe(
      'Spring week referral or advice · sent Thu 3 Dec · follow-up Thu 10 Dec',
    );
    expect(contactLine(contact({ intent: 'unknown' }), '2 days ago')).toBe('updated 2 days ago');
  });
});

describe('Cold Email AI: the form', () => {
  it('offers the site’s intents with short chip names, and the app’s own when the site sent none', () => {
    const fromSite = intentOptions([
      { key: 'coffee_chat', label: 'Coffee chat (15 minutes, no ask)' },
      { key: 'new_one', label: 'Something new' },
    ]);
    expect(fromSite).toEqual([
      { key: 'coffee_chat', label: 'Coffee chat', full: 'Coffee chat (15 minutes, no ask)' },
      { key: 'new_one', label: 'Something new', full: 'Something new' },
    ]);
    expect(intentOptions(undefined)).toHaveLength(7);
    expect(intentOptions([])[6]).toEqual({ key: 'networking', label: 'Keep in touch', full: 'Keep in touch after meeting them' });
  });

  it('knows a new person from the same one', () => {
    expect(personKey(' Priya Shah ', 'Goldman Sachs')).toBe(personKey('priya shah', 'goldman sachs '));
    expect(personKey('Priya Shah', 'Goldman Sachs')).not.toBe(personKey('Priya Shah', 'Morgan Stanley'));
  });

  it('only stops the run when every draft today is used', () => {
    expect(quotaExhausted(quota)).toBe(true);
    expect(quotaExhausted({ ...quota, quickLeft: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, freeLeft: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, credits: 1 })).toBe(false);
    expect(quotaExhausted({ ...quota, pass: true })).toBe(false);
    expect(quotaExhausted(undefined)).toBe(false);
  });
});

describe('Cold Email AI: the checks', () => {
  const good = {
    subject: 'Your Q3 note on gilts',
    body: 'Hi Priya,\n\nYour Q3 note on gilts at Goldman Sachs changed how I read the curve.\n\nI am a second year economist at Leeds.\n\nCould I have 15 minutes next Tuesday or Wednesday?\n\nSam',
    company: 'Goldman Sachs',
    recipientName: 'Priya Shah',
  };

  it('passes a short, specific email', () => {
    const checks = emailChecks(good);
    expect(checks).toHaveLength(8);
    expect(checks.filter((check) => !check.passed).map((check) => check.name)).toEqual([]);
    expect(countEmailWords(good.body)).toBeLessThan(100);
  });

  it('flags each failure with the reason', () => {
    const checks = emailChecks({
      subject: 'Internship opportunity at your prestigious and world-class firm, please read this',
      body: `Dear Sir,\n\nI am writing to apply. I have a passion for finance and [your society] experience. ${'word '.repeat(100)}`,
      company: 'Goldman Sachs',
      recipientName: 'Priya Shah',
    });
    const failed = Object.fromEntries(checks.filter((check) => !check.passed).map((check) => [check.name, check.detail]));
    expect(failed['Subject under 30 characters']).toMatch(/Over 69/);
    expect(failed['Under 100 words']).toMatch(/Cut it/);
    expect(failed['Names the firm']).toMatch(/Goldman Sachs is not in the email/);
    expect(failed['Opens on them, not on you']).toMatch(/about you/);
    expect(failed['One small, specific ask']).toMatch(/No clear ask/);
    expect(failed['Uses their name']).toMatch(/Priya is not in the email/);
    expect(failed['No stock phrases']).toBe('2 phrases to cut: "I am writing to apply", "passion for".');
    expect(failed['Nothing left in brackets']).toMatch(/1 placeholder still/);
  });

  it('reads an empty draft without throwing', () => {
    const checks = emailChecks({ subject: '', body: '', company: '', recipientName: '' });
    // As on the site, only the two "nothing wrong in it" checks pass on an empty draft.
    expect(checks.filter((check) => check.passed).map((check) => check.name)).toEqual([
      'No stock phrases',
      'Nothing left in brackets',
    ]);
    expect(checks.find((check) => check.name === 'Addressed to a person')?.detail).toMatch(/Add who/);
  });

  it('treats a firm name with odd characters safely', () => {
    const checks = emailChecks({ ...good, recipientName: 'J.(P) Smith', company: 'J.P. Morgan' });
    expect(checks.find((check) => check.name === 'Names the firm')?.passed).toBe(false);
    expect(findStockPhrases('I am excited to contribute to a fast-paced environment')).toEqual([
      'fast-paced environment',
      'excited to contribute',
    ]);
  });
});

describe('Cold Email AI: their address', () => {
  it('reads names and domains the way directories spell them', () => {
    expect(splitName('Dr Siobhán O’Brien-Kelly')).toEqual({ first: 'siobhan', last: 'obrienkelly' });
    expect(splitName('Priya')).toEqual({ first: 'priya', last: '' });
    expect(normaliseDomain('https://www.GS.com/careers?x=1')).toBe('gs.com');
    expect(normaliseDomain('someone@deloitte.co.uk')).toBe('deloitte.co.uk');
    expect(normaliseDomain('not a domain')).toBe('');
  });

  it('matches firms by whole word only', () => {
    expect(knownFormatFor('EY')?.firm).toBe('EY UK');
    expect(knownFormatFor('Jefferies')?.firm).toBe('Jefferies');
    expect(knownFormatFor('Honeywell')).toBeNull();
    expect(knownFormatFor('J.P. Morgan')?.domain).toBe('jpmorgan.com');
  });

  it('puts the reported format first, then the common ones, without repeats', () => {
    const bcg = knownFormatFor('BCG');
    const guesses = guessEmails('Priya Shah', 'bcg.com', bcg);
    expect(guesses[0]).toEqual({ pattern: 'last.first', email: 'shah.priya@bcg.com', reported: true });
    expect(guesses.map((guess) => guess.email)).toEqual([
      'shah.priya@bcg.com',
      'priya.shah@bcg.com',
      'priyashah@bcg.com',
      'pshah@bcg.com',
      'priya_shah@bcg.com',
      'priya@bcg.com',
      'priya.s@bcg.com',
      'p.shah@bcg.com',
    ]);
    expect(guessEmails('Priya', 'gs.com').map((guess) => guess.email)).toEqual(['priya@gs.com']);
    expect(guessEmails('', 'gs.com')).toEqual([]);
    expect(guessEmails('Priya Shah', '')).toEqual([]);
  });
});

describe('Cold Email AI: sending from their own inbox', () => {
  it('builds a mailto link with everything filled in and the @ readable', () => {
    expect(mailtoLink(' priya.shah@gs.com ', 'Gilts & you?', 'Hi Priya,\n\nSam')).toBe(
      'mailto:priya.shah@gs.com?subject=Gilts%20%26%20you%3F&body=Hi%20Priya%2C%0A%0ASam',
    );
    expect(mailtoLink('', 'S', 'B')).toBe('mailto:?subject=S&body=B');
  });

  it('cannot be steered into another header by what is typed', () => {
    const link = mailtoLink('a@b.com?bcc=x@y.com', 'S&bcc=x@y.com', 'B');
    expect(link.split('?')).toHaveLength(2);
    expect(link).not.toMatch(/&bcc=/);
  });

  it('tries the app first and the web second', () => {
    expect(composeLinks('gmail', 'a@b.com', 'S', 'B', 'ios')).toEqual([
      'googlegmail:///co?to=a%40b.com&subject=S&body=B',
      gmailComposeUrl('a@b.com', 'S', 'B'),
    ]);
    expect(composeLinks('gmail', 'a@b.com', 'S', 'B', 'android')).toEqual([
      'https://mail.google.com/mail/?view=cm&fs=1&to=a%40b.com&su=S&body=B',
    ]);
    expect(composeLinks('outlook', 'a@b.com', 'S', 'B', 'android')[0]).toBe(outlookAppUrl('a@b.com', 'S', 'B'));
    expect(composeLinks('outlook', 'a@b.com', 'S', 'B', 'ios')[1]).toBe(
      'https://outlook.office.com/mail/deeplink/compose?to=a%40b.com&subject=S&body=B',
    );
    expect(composeLinks('mail', 'a@b.com', 'S', 'B', 'ios')).toEqual(['mailto:a@b.com?subject=S&body=B']);
  });

  it('answers a follow-up in the thread', () => {
    expect(replySubject('Your Q3 note')).toBe('Re: Your Q3 note');
    expect(replySubject('RE: Your Q3 note')).toBe('RE: Your Q3 note');
    expect(replySubject('  ')).toBe('');
  });

  it('only opens a saved LinkedIn link that is a web address', () => {
    expect(openableLink(' https://www.linkedin.com/in/priya ')).toBe('https://www.linkedin.com/in/priya');
    expect(openableLink('linkedin.com/in/priya')).toBeNull();
    expect(openableLink('javascript:alert(1)')).toBeNull();
  });
});
