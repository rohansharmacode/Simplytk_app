/**
 * simplytk.com/parents, as words and links. The links are site paths, opened natively
 * where the app has a screen for them.
 */
export type ParentsLink = { label: string; path: string };

export type ParentsSection = {
  title: string;
  paragraphs: string[];
  links?: ParentsLink[];
  /** About paying: left out of the iOS app, which sells nothing. */
  sells?: boolean;
};

/** The longest a parent's payment link buys, in days (the site's lib/pay-link.ts, the yearly pass). */
export const LONGEST_LINK_DAYS = 365;

export const PARENTS_SECTIONS: ParentsSection[] = [
  {
    title: 'What it is',
    paragraphs: [
      'A free site for students aged 16 and over who are applying to university, spring weeks, internships and graduate jobs. It tracks application deadlines, has practice for the online tests employers set, and has AI tools for CVs, interviews and revision.',
      'It was built by Tanuj, a student at Imperial College London who went through these applications himself. It is not a recruiter, and no employer pays to be listed: how listings get on the site sets out where the money comes from.',
    ],
    links: [{ label: 'How listings get on the site', path: '/how-we-list' }],
  },
  {
    title: 'What they can do for free',
    paragraphs: [
      'Follow application deadlines on the internship tracker and, for sixth formers, the pre-uni tracker of work experience, summer schools and degree apprenticeships.',
      'Practise the timed tests employers send, with worked solutions, on the OA prep pages.',
      'Revise with the Study Coach: a tutor for their exam board, exam-style questions marked against a mark scheme, and an essay marker.',
      'Make flashcards that come back on a schedule, time their revision with the focus timer, and look things up on the periodic table and physics equations pages.',
    ],
    links: [
      { label: 'Internship tracker', path: '/internship-tracker' },
      { label: 'Pre-uni tracker', path: '/pre-uni-tracker' },
      { label: 'OA prep', path: '/oa-prep' },
      { label: 'Study Coach', path: '/study-coach' },
      { label: 'Flashcards', path: '/flashcards' },
      { label: 'Focus timer', path: '/focus' },
      { label: 'Periodic table', path: '/periodic-table' },
      { label: 'Physics equations', path: '/physics-equations' },
    ],
  },
  {
    title: 'What the AI tools do, and what they will not',
    paragraphs: [
      'The AI tools mark and explain. The Study Coach is told to coach a student through an essay or a homework question step by step instead of writing it for them, and its hints on a practice question start with a question back and never give the answer.',
      'A model does the marking, and a model can be wrong. Every marked practice question lets the student dispute a mark and have it looked at again, and the page says so beside the result.',
      'If a student tells the tutor they are not safe, it stops teaching and gives them Childline (0800 1111), Samaritans (116 123) and the Shout text line (text SHOUT to 85258).',
    ],
  },
  {
    title: 'The community chat',
    paragraphs: [
      'There is a chat with rooms by topic, open to every member. Before a first message each student accepts the rules: no abuse or harassment, no personal details (their own phone number included), no selling, no leaked test answers. Anyone can report a message, and a reported message is hidden straight away until it has been read. Breaking the rules removes the account from the chat.',
      'Nobody has to use the chat to use anything else on the site.',
    ],
  },
  {
    title: 'What is stored about them',
    paragraphs: [
      'A new account is made with a Google or Apple sign in, so there is no new password to look after. What is kept is what they put in: the applications they track, their practice scores, anything they paste into an AI tool, and their own notes, decks and study time. Leaderboards show a username they choose, not their name.',
      'There are no third party advertising or tracking networks on the site, data is not sold, and nothing a student sends to the AI tools is used to train AI models. The privacy policy has the full list of what is collected and why.',
      'They can delete the account and everything stored against it themselves, at any time, from the delete account page.',
    ],
    links: [
      { label: 'Privacy policy', path: '/privacy' },
      { label: 'Delete account', path: '/delete-account' },
    ],
  },
  {
    title: 'Age',
    paragraphs: [
      'simplytk is for students aged 16 and over. It does not knowingly collect data from anyone under 16.',
    ],
  },
  {
    title: 'Paying for it',
    sells: true,
    paragraphs: [
      'Everything listed above is free. The AI tools have a daily allowance; a paid pass removes it, and a few one-off things such as a human CV review are paid.',
      `If they ask you to pay for a pass, they can send you a link from their account. You pay once by card, without making an account, for a fixed period of up to ${LONGEST_LINK_DAYS} days depending on the plan they chose. It does not renew and nothing else is ever charged to your card; when the period ends they would have to ask you again. The price is shown on the link's page before you pay.`,
    ],
  },
];

export const PARENTS_EMAIL = 'simplytk.business@gmail.com';

/** The sections to show: the paying one only where the app may talk about money. */
export function parentsSections(ios: boolean): ParentsSection[] {
  return PARENTS_SECTIONS.filter((section) => !(ios && section.sells));
}
