import type { OutreachContact, OutreachFollowUp } from '@/lib/outreach-api';
import type { AiQuota, Option } from '@/lib/site-api';

/**
 * Cold Email AI, the pure half: the vocabulary, the checks every draft is held to, the
 * follow-up schedule, the address guesser and the compose links. Ported from the site's
 * src/lib/outreach.ts so a draft reads the same on the phone and on simplytk.com; the
 * numbers are the published ones the site cites (Whali's study of 6,337 student cold emails
 * and Instantly's benchmark of 16.5 million). Nothing here touches the network or React Native.
 */

// ---- Vocabulary ----------------------------------------------------------------------------

export const OUTREACH_INTENTS = [
  'coffee_chat',
  'spring_week',
  'summer_internship',
  'off_cycle',
  'graduate_role',
  'apprenticeship',
  'networking',
] as const;

export type OutreachIntent = (typeof OUTREACH_INTENTS)[number];

/** What the email is for, as the site lists it. */
export const OUTREACH_INTENT_LABELS: Record<OutreachIntent, string> = {
  coffee_chat: 'Coffee chat (15 minutes, no ask)',
  spring_week: 'Spring week referral or advice',
  summer_internship: 'Summer internship',
  off_cycle: 'Off-cycle internship',
  graduate_role: 'Graduate role',
  apprenticeship: 'Apprenticeship or school leaver programme',
  networking: 'Keep in touch after meeting them',
};

/** The name on a chip, short enough to read at a glance; the full one shows under the chips. */
export const OUTREACH_INTENT_SHORT_LABELS: Record<OutreachIntent, string> = {
  coffee_chat: 'Coffee chat',
  spring_week: 'Spring week',
  summer_internship: 'Summer internship',
  off_cycle: 'Off-cycle internship',
  graduate_role: 'Graduate role',
  apprenticeship: 'Apprenticeship',
  networking: 'Keep in touch',
};

export function isOutreachIntent(value: unknown): value is OutreachIntent {
  return typeof value === 'string' && (OUTREACH_INTENTS as readonly string[]).includes(value);
}

export type IntentOption = { key: string; label: string; full: string };

/**
 * The intents to offer: the site's list when it sent one (so a new intent shows up without
 * an app release), else the app's own. Known keys get their short chip label.
 */
export function intentOptions(fromSite: Option[] | null | undefined): IntentOption[] {
  const source: Option[] = fromSite?.length
    ? fromSite
    : OUTREACH_INTENTS.map((key) => ({ key, label: OUTREACH_INTENT_LABELS[key] }));
  return source.map(({ key, label }) => ({
    key,
    label: isOutreachIntent(key) ? OUTREACH_INTENT_SHORT_LABELS[key] : label,
    full: label,
  }));
}

export const OUTREACH_STATUSES = ['drafted', 'sent', 'followed_up', 'replied', 'call_booked', 'no_reply'] as const;

export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];

export const OUTREACH_STATUS_LABELS: Record<OutreachStatus, string> = {
  drafted: 'Drafted',
  sent: 'Sent',
  followed_up: 'Followed up',
  replied: 'Replied',
  call_booked: 'Call booked',
  no_reply: 'No reply',
};

/** Statuses with a live chain: the follow-up schedule applies to these. */
export const OUTREACH_OPEN_STATUSES: readonly OutreachStatus[] = ['sent', 'followed_up'];

/** Subject lines under this opened 83.7% of the time in the student study. */
export const SUBJECT_IDEAL_MAX_CHARS = 30;
/** Over this they opened 69.5% of the time: the costly mistake. */
export const SUBJECT_HARD_MAX_CHARS = 69;
/** Under this replied 11.9% of the time; 100 to 200 words replied 1.9%. */
export const EMAIL_MAX_WORDS = 100;
/** Days after the first email that each follow-up goes. Two, then stop. */
export const FOLLOW_UP_GAPS_DAYS = [3, 7] as const;

/** Today's full-depth and quick drafts are both used, so the button can't run. */
export function quotaExhausted(quota: AiQuota | null | undefined): boolean {
  if (!quota || quota.pass) return false;
  return quota.credits <= 0 && quota.freeLeft <= 0 && quota.quickLeft <= 0;
}

/**
 * Who a saved contact row is for. Changing the name or the firm after a draft means a new
 * person, so the next run and the next save must not land on the previous person's row.
 */
export function personKey(name: string, company: string): string {
  return `${name.trim().toLowerCase()}|${company.trim().toLowerCase()}`;
}

// ---- Days ----------------------------------------------------------------------------------

function parts(day: string): [number, number, number] {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number);
  return [y, m, d];
}

/** YYYY-MM-DD plus n days, in the calendar rather than UTC arithmetic on an instant. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = parts(day);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function weekdayOf(day: string): number {
  const [y, m, d] = parts(day);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** The next weekday on or after the day given. */
export function nextWeekday(day: string): string {
  let next = day.slice(0, 10);
  while (weekdayOf(next) === 0 || weekdayOf(next) === 6) next = addDays(next, 1);
  return next;
}

/** When each follow-up is due, given the day the first email went: day 3 and day 7, weekends skipped. */
export function followUpDates(sentOn: string): string[] {
  return FOLLOW_UP_GAPS_DAYS.map((gap) => nextWeekday(addDays(sentOn, gap)));
}

/** Today in the phone's own calendar, YYYY-MM-DD. */
export function localToday(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Wed 9 Dec" for 2026-12-09, as the site's queue writes a day. */
export function formatDay(day: string): string {
  const [, m, d] = parts(day);
  if (!m || !d) return day;
  return `${WEEKDAYS[weekdayOf(day)]} ${d} ${MONTHS[m - 1]}`;
}

/** "just now", "5 min ago", "3 hours ago", "2 days ago", as the site says when a contact was updated. */
export function relativeTime(iso: string, now = new Date()): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const seconds = Math.max(0, Math.floor((now.getTime() - then) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 31) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? 'month' : 'months'} ago`;
}

export type FollowUpBucket = 'overdue' | 'today' | 'tomorrow' | 'this_week' | 'later';

export const FOLLOW_UP_BUCKET_LABELS: Record<FollowUpBucket, string> = {
  overdue: 'Due now',
  today: 'Today',
  tomorrow: 'Tomorrow',
  this_week: 'This week',
  later: 'Later',
};

const BUCKET_ORDER: FollowUpBucket[] = ['overdue', 'today', 'tomorrow', 'this_week', 'later'];

/** Which group a due day falls into, the way the follow-up queue is laid out. */
export function followUpBucket(dueDay: string, today: string): FollowUpBucket {
  const due = dueDay.slice(0, 10);
  const now = today.slice(0, 10);
  if (due < now) return 'overdue';
  if (due === now) return 'today';
  if (due === addDays(now, 1)) return 'tomorrow';
  if (due <= addDays(now, 6)) return 'this_week';
  return 'later';
}

/** The follow-up body due next for a contact, when one was drafted. */
export function dueFollowUp(contact: OutreachContact): OutreachFollowUp | null {
  if (!contact.nextFollowUpOn) return null;
  return contact.followUps[contact.followUpsSent] ?? null;
}

export type OutreachQueue = {
  stats: { writtenTo: number; due: number; replies: number };
  buckets: { bucket: FollowUpBucket; label: string; contacts: OutreachContact[] }[];
};

/**
 * The queue as the site lays it out: three numbers, then the open contacts with a follow-up
 * scheduled, grouped by when it's due. "Due" counts everything but the later ones.
 */
export function outreachQueue(contacts: OutreachContact[], today: string): OutreachQueue {
  const due = contacts
    .filter((row) => OUTREACH_OPEN_STATUSES.includes(row.status) && row.nextFollowUpOn)
    .map((row) => ({ row, bucket: followUpBucket(row.nextFollowUpOn as string, today) }));
  const buckets = BUCKET_ORDER.map((bucket) => ({
    bucket,
    label: FOLLOW_UP_BUCKET_LABELS[bucket],
    contacts: due.filter((item) => item.bucket === bucket).map((item) => item.row),
  })).filter((group) => group.contacts.length > 0);
  return {
    stats: {
      writtenTo: contacts.filter((row) => row.status !== 'drafted').length,
      due: due.filter((item) => item.bucket !== 'later').length,
      replies: contacts.filter((row) => row.status === 'replied' || row.status === 'call_booked').length,
    },
    buckets,
  };
}

/** "First follow-up due Tue 9 Dec · first email Thu 4 Dec", under a contact in the queue. */
export function followUpLine(contact: OutreachContact): string {
  if (!contact.nextFollowUpOn) return '';
  const which = contact.followUpsSent === 0 ? 'First' : 'Second';
  const sent = contact.sentOn ? ` · first email ${formatDay(contact.sentOn)}` : '';
  return `${which} follow-up due ${formatDay(contact.nextFollowUpOn)}${sent}`;
}

/** "Spring week referral or advice · sent Thu 4 Dec · follow-up Tue 9 Dec", under a contact. */
export function contactLine(contact: OutreachContact, updated: string): string {
  const intent = isOutreachIntent(contact.intent) ? OUTREACH_INTENT_LABELS[contact.intent] : '';
  return [
    intent,
    contact.sentOn ? `sent ${formatDay(contact.sentOn)}` : updated ? `updated ${updated}` : '',
    contact.nextFollowUpOn ? `follow-up ${formatDay(contact.nextFollowUpOn)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

// ---- The checks ----------------------------------------------------------------------------

/** Words as the site counts them. */
export function countEmailWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Whether `needle` appears in `text` as a whole word, so "EY" doesn't fire inside "Jefferies". */
export function matchesWholeWord(text: string, needle: string): boolean {
  if (needle.length === 0) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}($|[^a-z0-9])`, 'i').test(text);
}

/**
 * The stock phrases the site's cover letter tool flags (COVER_LETTER_CLICHES), which the
 * cold email checks reuse: what students have always written, and what an unedited model writes.
 */
const STOCK_PHRASES: { pattern: RegExp; phrase: string }[] = [
  { pattern: /\bi am writing to (apply|express|submit|formally)\b/i, phrase: 'I am writing to apply' },
  { pattern: /\b(from|since) a (very )?young age\b/i, phrase: 'from a young age' },
  { pattern: /\b(a )?(passion|passionate) (for|about)\b/i, phrase: 'passion for' },
  { pattern: /\bteam player\b/i, phrase: 'team player' },
  { pattern: /\bhit the ground running\b/i, phrase: 'hit the ground running' },
  { pattern: /\bfast[- ]paced (and )?(dynamic|challenging)?\s*environment\b/i, phrase: 'fast-paced environment' },
  {
    pattern: /\b(prestigious|esteemed|renowned|world[- ]class|market[- ]leading|industry[- ]leading)\b/i,
    phrase: 'prestigious / world-class',
  },
  { pattern: /\bi believe (i|that i) (would|will|am)\b/i, phrase: 'I believe I would be' },
  { pattern: /\b(perfect|ideal|great|strong) (fit|candidate) for\b/i, phrase: 'perfect fit for' },
  { pattern: /\bwealth of (experience|knowledge)\b/i, phrase: 'wealth of experience' },
  { pattern: /\bthinking outside the box\b/i, phrase: 'thinking outside the box' },
  { pattern: /\bexcellent communication skills\b/i, phrase: 'excellent communication skills' },
  { pattern: /\bthank you for (your time and )?consider(ing|ation)\b/i, phrase: 'thank you for your consideration' },
  { pattern: /\bi would relish the opportunity\b/i, phrase: 'I would relish the opportunity' },
  { pattern: /\bproven track record\b/i, phrase: 'proven track record' },
  { pattern: /\b(detail[- ]oriented|meticulous attention to detail)\b/i, phrase: 'detail-oriented' },
  {
    pattern: /\b(results[- ]driven|highly motivated|self[- ]motivated|motivated individual|dynamic individual)\b/i,
    phrase: 'results-driven / highly motivated',
  },
  {
    pattern: /\balign(s|ed)? (perfectly )?with (your|the company'?s?) (values|mission|vision)\b/i,
    phrase: 'aligns with your values',
  },
  { pattern: /\bleverage my (skills|expertise|experience)\b/i, phrase: 'leverage my skills' },
  { pattern: /\bunique (blend|combination) of\b/i, phrase: 'unique blend of' },
  { pattern: /\bi am (excited|thrilled|eager) to (contribute|apply|join|bring)\b/i, phrase: 'excited to contribute' },
  {
    pattern: /\bin today'?s (fast[- ]paced|ever[- ]changing|competitive) (world|market|landscape)\b/i,
    phrase: 'in today’s fast-paced world',
  },
  { pattern: /\b(delve|delving) into\b/i, phrase: 'delve into' },
  { pattern: /\bhoned my (skills|abilities|craft)\b/i, phrase: 'honed my skills' },
  { pattern: /\bi am confident that my\b/i, phrase: 'I am confident that my' },
  { pattern: /\binvaluable (experience|insight|opportunity)\b/i, phrase: 'invaluable experience' },
  { pattern: /\bto whom it may concern\b/i, phrase: 'To whom it may concern' },
];

/** Every stock phrase in the text, in the order they're listed. */
export function findStockPhrases(text: string): string[] {
  return STOCK_PHRASES.filter((item) => item.pattern.test(text)).map((item) => item.phrase);
}

export type OutreachCheck = { name: string; passed: boolean; detail: string };

const COMMITMENT_PATTERNS = [
  /\b\d{1,2}\s*(?:min|mins|minutes)\b/i,
  /\bquarter of an hour\b/i,
  /\bquick (?:call|chat)\b/i,
  /\bcoffee\b/i,
  /\bcall\b/i,
];

/**
 * The deterministic checks, run on the text itself rather than by the model, so they read
 * the same every time, cost nothing and follow the student's edits as they type.
 */
export function emailChecks(input: { subject: string; body: string; company: string; recipientName: string }): OutreachCheck[] {
  const subject = input.subject.trim();
  const body = input.body.trim();
  const words = countEmailWords(body);
  const company = input.company.trim();
  const companyKey = company.toLowerCase().replace(/[^a-z0-9]/g, '');
  const bodyKey = body.toLowerCase().replace(/[^a-z0-9]/g, '');
  const firstName = input.recipientName.trim().split(/\s+/)[0] ?? '';
  const firstLine = body.split('\n').find((line) => line.trim().length > 0) ?? '';
  const afterGreeting = body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(/^(hi|hello|dear)\b/i.test(firstLine) ? 1 : 0)
    .join(' ');
  const opensOnYou = /^(i\b|i'm\b|i’m\b|my name is\b|i am\b)/i.test(afterGreeting);
  const hasAsk = /\?/.test(body) || COMMITMENT_PATTERNS.some((pattern) => pattern.test(body));
  const stock = findStockPhrases(body);
  const bracketGaps = (body.match(/\[[^\]]+\]/g) ?? []).length;
  const namesThem = firstName.length > 0 && new RegExp(`\\b${escapeRegExp(firstName)}\\b`, 'i').test(body);
  const namesFirm = companyKey.length > 0 && bodyKey.includes(companyKey);

  return [
    {
      name: `Subject under ${SUBJECT_IDEAL_MAX_CHARS} characters`,
      passed: subject.length > 0 && subject.length <= SUBJECT_IDEAL_MAX_CHARS,
      detail:
        subject.length === 0
          ? 'No subject yet.'
          : subject.length <= SUBJECT_IDEAL_MAX_CHARS
            ? `${subject.length} characters. Short subjects opened 83.7% of the time in the student study.`
            : subject.length <= SUBJECT_HARD_MAX_CHARS
              ? `${subject.length} characters. Fine, but under ${SUBJECT_IDEAL_MAX_CHARS} opened noticeably more often.`
              : `${subject.length} characters. Over ${SUBJECT_HARD_MAX_CHARS} opened 69.5% of the time against 83.7% for a short one.`,
    },
    {
      name: `Under ${EMAIL_MAX_WORDS} words`,
      passed: words > 0 && words <= EMAIL_MAX_WORDS,
      detail:
        words === 0
          ? 'Nothing written yet.'
          : words <= EMAIL_MAX_WORDS
            ? `${words} words. Emails this short were replied to about six times as often as ones over ${EMAIL_MAX_WORDS}.`
            : `${words} words. Cut it: 100 to 200 words replied 1.9% of the time, under 100 replied 11.9%.`,
    },
    {
      name: 'Names the firm',
      passed: namesFirm,
      detail:
        companyKey.length === 0
          ? 'Add the firm so the email cannot read as a mail merge.'
          : namesFirm
            ? `Mentions ${company}.`
            : `${company} is not in the email. An email that could have gone to any firm reads like it did.`,
    },
    {
      name: 'Opens on them, not on you',
      passed: afterGreeting.length > 0 && !opensOnYou,
      detail: opensOnYou
        ? 'The first sentence is about you. Lead with something specific they did; who you are comes second, in one line.'
        : 'Good: the first line is about the reader.',
    },
    {
      name: 'One small, specific ask',
      passed: hasAsk,
      detail: hasAsk
        ? 'There is a question or a time-boxed ask in the email.'
        : 'No clear ask. Fifteen minutes on a named topic is the ask that gets answered; a job is not.',
    },
    {
      name: firstName ? 'Uses their name' : 'Addressed to a person',
      passed: namesThem,
      detail: firstName
        ? namesThem
          ? `Addressed to ${firstName}.`
          : `${firstName} is not in the email. A greeting with their name is the cheapest signal that this was written for them.`
        : 'Add who you are writing to. A named person replies; a shared inbox does not.',
    },
    {
      name: 'No stock phrases',
      passed: stock.length === 0,
      detail:
        stock.length === 0
          ? 'None of the phrases a recruiter has read a hundred times this season.'
          : `${stock.length} ${stock.length === 1 ? 'phrase' : 'phrases'} to cut: ${stock
              .slice(0, 3)
              .map((phrase) => `"${phrase}"`)
              .join(', ')}.`,
    },
    {
      name: 'Nothing left in brackets',
      passed: bracketGaps === 0,
      detail:
        bracketGaps === 0
          ? 'No placeholders left.'
          : `${bracketGaps} ${bracketGaps === 1 ? 'placeholder' : 'placeholders'} still in [square brackets]. Fill every one before you send.`,
    },
  ];
}

// ---- Their address -------------------------------------------------------------------------

export const EMAIL_PATTERN_IDS = ['first.last', 'firstlast', 'flast', 'first_last', 'first', 'last.first', 'first.l', 'f.last'] as const;

export type EmailPatternId = (typeof EMAIL_PATTERN_IDS)[number];

export const EMAIL_PATTERN_LABELS: Record<EmailPatternId, string> = {
  'first.last': 'first.last',
  firstlast: 'firstlast',
  flast: 'first initial + last',
  first_last: 'first_last',
  first: 'first name only',
  'last.first': 'last.first',
  'first.l': 'first + last initial',
  'f.last': 'f.last',
};

/** One name part as it appears in an address: lower case, accents stripped, letters only. */
export function normaliseNamePart(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');
}

/** First and last name from a typed full name, dropping middle names and titles. */
export function splitName(fullName: string): { first: string; last: string } {
  const words = fullName
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0 && !/^(mr|mrs|ms|dr|prof|sir|dame)\.?$/i.test(part));
  if (words.length === 0) return { first: '', last: '' };
  if (words.length === 1) return { first: normaliseNamePart(words[0]), last: '' };
  return { first: normaliseNamePart(words[0]), last: normaliseNamePart(words[words.length - 1]) };
}

function localPart(id: EmailPatternId, first: string, last: string): string | null {
  const f = first.charAt(0);
  const l = last.charAt(0);
  switch (id) {
    case 'first.last':
      return first && last ? `${first}.${last}` : null;
    case 'firstlast':
      return first && last ? `${first}${last}` : null;
    case 'flast':
      return f && last ? `${f}${last}` : null;
    case 'first_last':
      return first && last ? `${first}_${last}` : null;
    case 'first':
      return first || null;
    case 'last.first':
      return first && last ? `${last}.${first}` : null;
    case 'first.l':
      return first && l ? `${first}.${l}` : null;
    case 'f.last':
      return f && last ? `${f}.${last}` : null;
  }
}

/** A typed domain or URL reduced to its host: "https://www.gs.com/careers" becomes "gs.com". */
export function normaliseDomain(value: string): string {
  let domain = value.trim().toLowerCase();
  domain = domain.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '');
  domain = domain.split(/[/?#]/)[0] ?? '';
  domain = domain.replace(/^.*@/, '');
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain) ? domain : '';
}

export type KnownEmailFormat = {
  firm: string;
  /** Lower-case fragments; a typed firm name matches when it contains one as a whole word. */
  match: string[];
  domain: string;
  /** Most reported first. */
  patterns: EmailPatternId[];
  note?: string;
};

/**
 * Formats reported for the firms students write to most, as on the site. Reported, not
 * confirmed: the screen says so next to every guess, and the student checks before sending.
 */
export const KNOWN_EMAIL_FORMATS: KnownEmailFormat[] = [
  { firm: 'Goldman Sachs', match: ['goldman'], domain: 'gs.com', patterns: ['first.last'] },
  {
    firm: 'J.P. Morgan',
    match: ['jp morgan', 'j.p. morgan', 'jpmorgan', 'jpm'],
    domain: 'jpmorgan.com',
    patterns: ['first.last'],
    note: 'Some staff are on jpmchase.com with a middle initial.',
  },
  { firm: 'Morgan Stanley', match: ['morgan stanley'], domain: 'morganstanley.com', patterns: ['first.last'] },
  { firm: 'Citi', match: ['citi'], domain: 'citi.com', patterns: ['first.last'] },
  { firm: 'Bank of America', match: ['bank of america', 'bofa', 'baml'], domain: 'bofa.com', patterns: ['first.last'] },
  { firm: 'Barclays', match: ['barclays'], domain: 'barclays.com', patterns: ['first.last'] },
  { firm: 'HSBC', match: ['hsbc'], domain: 'hsbc.com', patterns: ['first.last'] },
  { firm: 'UBS', match: ['ubs'], domain: 'ubs.com', patterns: ['first.last'] },
  { firm: 'Deutsche Bank', match: ['deutsche'], domain: 'db.com', patterns: ['first.last'] },
  {
    firm: 'BNP Paribas',
    match: ['bnp'],
    domain: 'bnpparibas.com',
    patterns: ['first.last'],
    note: 'UK staff are often on uk.bnpparibas.com.',
  },
  { firm: 'Nomura', match: ['nomura'], domain: 'nomura.com', patterns: ['first.last'] },
  { firm: 'Lazard', match: ['lazard'], domain: 'lazard.com', patterns: ['first.last'] },
  { firm: 'Evercore', match: ['evercore'], domain: 'evercore.com', patterns: ['first.last'] },
  { firm: 'Rothschild & Co', match: ['rothschild'], domain: 'rothschildandco.com', patterns: ['first.last'] },
  { firm: 'Jefferies', match: ['jefferies'], domain: 'jefferies.com', patterns: ['flast'] },
  { firm: 'BlackRock', match: ['blackrock'], domain: 'blackrock.com', patterns: ['first.last'] },
  { firm: 'Schroders', match: ['schroders'], domain: 'schroders.com', patterns: ['first.last'] },
  { firm: 'Macquarie', match: ['macquarie'], domain: 'macquarie.com', patterns: ['first.last'] },
  { firm: 'Citadel', match: ['citadel'], domain: 'citadel.com', patterns: ['first.last'] },
  { firm: 'McKinsey', match: ['mckinsey'], domain: 'mckinsey.com', patterns: ['first_last'] },
  {
    firm: 'BCG',
    match: ['bcg', 'boston consulting'],
    domain: 'bcg.com',
    patterns: ['last.first'],
    note: 'Surname first, which catches most people out.',
  },
  { firm: 'Bain', match: ['bain'], domain: 'bain.com', patterns: ['first.last'] },
  { firm: 'Oliver Wyman', match: ['oliver wyman'], domain: 'oliverwyman.com', patterns: ['first.last'] },
  { firm: 'Accenture', match: ['accenture'], domain: 'accenture.com', patterns: ['first.last'] },
  {
    firm: 'Deloitte UK',
    match: ['deloitte'],
    domain: 'deloitte.co.uk',
    patterns: ['flast'],
    note: 'Initial plus surname in the UK; other countries differ.',
  },
  { firm: 'PwC', match: ['pwc', 'pricewaterhouse'], domain: 'pwc.com', patterns: ['first.last'] },
  { firm: 'EY UK', match: ['ey', 'ernst'], domain: 'uk.ey.com', patterns: ['flast', 'first.last'] },
  { firm: 'KPMG UK', match: ['kpmg'], domain: 'kpmg.co.uk', patterns: ['first.last'] },
  { firm: 'Clifford Chance', match: ['clifford chance'], domain: 'cliffordchance.com', patterns: ['first.last'] },
  { firm: 'Linklaters', match: ['linklaters'], domain: 'linklaters.com', patterns: ['first.last'] },
  { firm: 'Freshfields', match: ['freshfields'], domain: 'freshfields.com', patterns: ['first.last'] },
  { firm: 'Slaughter and May', match: ['slaughter'], domain: 'slaughterandmay.com', patterns: ['first.last'] },
  {
    firm: 'Google',
    match: ['google'],
    domain: 'google.com',
    patterns: ['first', 'flast'],
    note: 'Short first-name aliases are common; initial plus surname is the fallback.',
  },
  { firm: 'Microsoft', match: ['microsoft'], domain: 'microsoft.com', patterns: ['flast', 'first.last'] },
];

/** The reported format for a typed firm name, or null when none is known. */
export function knownFormatFor(company: string): KnownEmailFormat | null {
  const key = company.trim().toLowerCase();
  if (key.length < 2) return null;
  return KNOWN_EMAIL_FORMATS.find((format) => format.match.some((fragment) => matchesWholeWord(key, fragment))) ?? null;
}

/** "first.last or first initial + last", the reported format in words. */
export function formatLabel(format: KnownEmailFormat): string {
  return format.patterns.map((pattern) => EMAIL_PATTERN_LABELS[pattern]).join(' or ');
}

export type EmailGuess = { pattern: EmailPatternId; email: string; reported: boolean };

/**
 * Every plausible address for a person at a domain, most likely first: the firm's reported
 * patterns lead, the rest follow in order of how common they are generally.
 */
export function guessEmails(fullName: string, domain: string, known: KnownEmailFormat | null = null): EmailGuess[] {
  const host = normaliseDomain(domain);
  const { first, last } = splitName(fullName);
  if (!host || !first) return [];
  const reported = known?.patterns ?? [];
  const order: EmailPatternId[] = [...reported, ...EMAIL_PATTERN_IDS.filter((id) => !reported.includes(id))];
  const seen = new Set<string>();
  const guesses: EmailGuess[] = [];
  for (const pattern of order) {
    const local = localPart(pattern, first, last);
    if (!local) continue;
    const email = `${local}@${host}`;
    if (seen.has(email)) continue;
    seen.add(email);
    guesses.push({ pattern, email, reported: reported.includes(pattern) });
  }
  return guesses;
}

// ---- Sending: from the student's own inbox -------------------------------------------------

export type MailClient = 'mail' | 'gmail' | 'outlook';

/** A follow-up goes as a reply in the same thread, so its subject starts "Re:". */
export function replySubject(subject: string): string {
  const trimmed = subject.trim();
  if (!trimmed) return '';
  return /^re:/i.test(trimmed) ? trimmed : `Re: ${trimmed}`;
}

function query(params: [string, string][]): string {
  return params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
}

/** The address part of a mailto link: encoded, but with its @ left readable. */
function encodeAddress(to: string): string {
  return encodeURIComponent(to.trim()).replace(/%40/g, '@');
}

/** The phone's own mail app, with everything filled in. */
export function mailtoLink(to: string, subject: string, body: string): string {
  return `mailto:${encodeAddress(to)}?${query([
    ['subject', subject],
    ['body', body],
  ])}`;
}

/** Gmail's app on iOS. Android's Gmail has no compose link, so there it is Gmail on the web. */
export function gmailAppUrl(to: string, subject: string, body: string): string {
  return `googlegmail:///co?${query([
    ['to', to.trim()],
    ['subject', subject],
    ['body', body],
  ])}`;
}

/** Outlook's app, on iOS and Android. */
export function outlookAppUrl(to: string, subject: string, body: string): string {
  return `ms-outlook://compose?${query([
    ['to', to.trim()],
    ['subject', subject],
    ['body', body],
  ])}`;
}

/** Gmail on the web, when the app isn't installed. */
export function gmailComposeUrl(to: string, subject: string, body: string): string {
  return `https://mail.google.com/mail/?${query([
    ['view', 'cm'],
    ['fs', '1'],
    ['to', to.trim()],
    ['su', subject],
    ['body', body],
  ])}`;
}

/** Outlook on the web, when the app isn't installed. */
export function outlookComposeUrl(to: string, subject: string, body: string): string {
  return `https://outlook.office.com/mail/deeplink/compose?${query([
    ['to', to.trim()],
    ['subject', subject],
    ['body', body],
  ])}`;
}

/**
 * The links to try, in order, for one mail client: its app first, then its web compose page.
 * Every one carries the address, subject and body; the student still presses send.
 */
export function composeLinks(client: MailClient, to: string, subject: string, body: string, platform: 'ios' | 'android' | string): string[] {
  if (client === 'mail') return [mailtoLink(to, subject, body)];
  if (client === 'gmail') {
    const web = gmailComposeUrl(to, subject, body);
    return platform === 'ios' ? [gmailAppUrl(to, subject, body), web] : [web];
  }
  return [outlookAppUrl(to, subject, body), outlookComposeUrl(to, subject, body)];
}

/** A LinkedIn link the student saved, if it is one that can be opened. */
export function openableLink(url: string): string | null {
  const trimmed = url.trim();
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(trimmed) ? trimmed : null;
}
