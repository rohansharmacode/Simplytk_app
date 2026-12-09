import { SITE_ORIGIN } from '@/lib/site';

/**
 * The free CV template page, as simplytk.com/cv-template has it (the site's
 * src/lib/cv-template.ts): what the one-page template holds and how UK graduate recruiters
 * read each part. Content only; the screen renders it.
 */

/** Where the site serves the template, a Word file that opens in Word, Google Docs and Pages. */
export const CV_TEMPLATE_PATH = '/cv-template/simplytk-cv-template.docx';

export const CV_TEMPLATE_FILE_NAME = 'simplytk-cv-template.docx';

export const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export function cvTemplateUrl(): string {
  return `${SITE_ORIGIN}${CV_TEMPLATE_PATH}`;
}

export type TemplateSection = {
  title: string;
  points: string[];
  /** A weak and a strong version of the same line, where the section has one. */
  weak?: string;
  strong?: string;
};

export const CV_TEMPLATE_SECTIONS: TemplateSection[] = [
  {
    title: 'Name and contact details',
    points: [
      'Your name, the town you live in, one phone number, one email and your LinkedIn.',
      'Use a professional email address: your university one, or firstname.lastname.',
      'Set a custom LinkedIn URL and make sure the profile says the same as the CV.',
      'Leave out a photo, your date of birth and your full address. Your town is enough.',
    ],
  },
  {
    title: 'Education',
    points: [
      'Most recent first. University, degree, dates, then your predicted or expected classification.',
      'Two or three modules relevant to the role, with marks where they help.',
      'A Levels (or equivalent) with each grade. GCSEs can be one line: 10 GCSEs at grades 9 to 7 including Maths and English.',
      'Spring weeks and insight days go here or under experience, not both.',
    ],
  },
  {
    title: 'Experience',
    points: [
      'Start each bullet with a verb and end it with the result. Numbers wherever you have them.',
      'Part-time jobs count. A till job that trained new starters says more than a title.',
      'Two to four bullets a role; the most recent role gets the most.',
    ],
    weak: 'Responsible for social media.',
    strong: 'Grew the society’s Instagram from 400 to 1,200 followers in one term.',
  },
  {
    title: 'Positions of responsibility',
    points: [
      'Committee roles in societies and sports clubs, volunteering, anything you ran.',
      'Same rule as experience: what you did and what came of it.',
    ],
  },
  {
    title: 'Skills and interests',
    points: [
      'Languages with a level: native, fluent or conversational.',
      'Software you could be tested on: Excel, Python, PowerPoint, anything from the posting.',
      'Interests that say something: half-marathon runner over sport, chess club captain over chess.',
    ],
  },
  {
    title: 'Programming languages and tools',
    points: ['Optional, for technology and quant roles.', 'Only list what you could answer questions on in an interview.'],
  },
];

export type TemplateTip = { title: string; body: string };

export const CV_TEMPLATE_TIPS: TemplateTip[] = [
  {
    title: 'Keep every version',
    body: 'Name versions by sector and month, such as Finance, Oct. Your Documents tab holds up to ten, ready to attach to any application.',
  },
  {
    title: 'Record which one you sent',
    body: 'On each application’s Docs, pick the version the firm read. Three months on, when the interview invite lands, you will know what they are looking at.',
  },
  {
    title: 'See which version works',
    body: 'Your statistics show how far applications sent with each version get: past screening, to interview, to an offer. Retire the ones that stall at the first screen.',
  },
  {
    title: 'Rate each version before it goes out',
    body: 'The CV Rater scores a version against the firm you are applying to, with the three things to fix first. Free, every day.',
  },
];
