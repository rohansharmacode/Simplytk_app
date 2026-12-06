/** simplytk.com/contact (src/routes/contact.tsx on the website): one address, a topic per subject line. */
export const CONTACT_EMAIL = 'simplytk.business@gmail.com';

export type ContactTopic = {
  subject: string;
  title: string;
  include: string;
  /** About something bought: left out of the iOS app, which sells nothing. */
  sells?: boolean;
};

export const CONTACT_TOPICS: ContactTopic[] = [
  {
    subject: 'Account or sign-in',
    title: 'Account or sign-in',
    include: 'The email address on the account and what happens when you try to sign in.',
  },
  {
    subject: 'Billing or refund',
    title: 'Billing or a refund',
    include: 'The email address on the account, what you bought and the date.',
    sells: true,
  },
  {
    subject: 'Question error',
    title: 'An error in a practice question',
    include: 'The page, the module and the question number (for example EM1-012), and what you think is wrong.',
  },
  {
    subject: 'Listing correction',
    title: 'A wrong or missing listing',
    include: "The firm, the programme and a link to the employer's own page.",
  },
  {
    subject: 'Mentoring',
    title: 'Mentoring',
    include: 'Your year group, what you are applying for and when. If you are under 18, tell a parent or guardian you are writing.',
  },
  {
    subject: 'Privacy or data request',
    title: 'Privacy or your data',
    include: 'The email address on the account and what you would like us to do.',
  },
];

/** A mailto: link with the site's "simplytk: <topic>" subject line. */
export function contactMailto(subject: string): string {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`simplytk: ${subject}`)}`;
}

/** The website's "post it on Trustpilot too" link (src/lib/site-content.ts). */
export const TRUSTPILOT_REVIEW_URL = 'https://uk.trustpilot.com/evaluate/simplytk.com';
