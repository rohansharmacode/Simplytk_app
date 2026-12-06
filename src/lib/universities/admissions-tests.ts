import { IMPERIAL_COURSES, IMPERIAL_TIMELINE, type ImperialCourse, type TimelineEvent } from './imperial';

/**
 * The words on simplytk.com/admissions-tests that live in the page itself on the site:
 * the practice tools, the official steps and what the drills do and do not train. The
 * tests' facts are in imperial.ts.
 */

/** The dates on the timeline that are about the tests, not the UCAS form. */
export function testEvents(events: TimelineEvent[] = IMPERIAL_TIMELINE): TimelineEvent[] {
  return events.filter((event) => event.source === 'UAT-UK');
}

/** The Imperial courses that sit a test, for its table of departments and modules. */
export function coursesSitting(test: 'tmua' | 'esat', courses: ImperialCourse[] = IMPERIAL_COURSES): ImperialCourse[] {
  return courses.filter((course) => course.test === test);
}

/** The pages that practise the specifications themselves, as website paths. */
export const PRACTICE_TOOLS: { name: string; to: string; note: string }[] = [
  {
    name: 'Question Bank',
    to: '/admissions-questions',
    note: 'Every module, by topic and difficulty, with worked solutions.',
  },
  {
    name: 'Timed Sets',
    to: '/admissions-timed',
    note: 'A starter check, a paper-length set or the hardest questions.',
  },
  {
    name: 'Study Plan',
    to: '/admissions-plan',
    note: 'Every topic marked from your answers, weakest first.',
  },
];

/** UAT-UK's own route through its free materials; the last step links to TMUA Logic and Proof. */
export const OFFICIAL_STEPS: { text: string; link?: { label: string; to: string } }[] = [
  { text: 'Read the specification for your test.' },
  { text: 'Work through the past papers, with their worked answers, under timed conditions.' },
  { text: 'Sit the two practice tests on the real test software.' },
  {
    text: 'For TMUA Paper 2, read the Notes on Logic and Proof, then practise in TMUA Logic and Proof.',
    link: { label: 'TMUA Logic and Proof', to: '/tmua-logic' },
  },
];

export const OFFICIAL_INTRO =
  'UAT-UK runs both tests and says its free materials are all you need. It does not endorse any paid preparation, including this site.';

export const PRACTICE_INTRO = 'More questions on the topics the official papers show you drop marks on.';

export const DRILLS_INTRO: string[] = [
  "Apart from the question bank above, TMUA Logic and Proof practises the logic content of Paper 2. The rest were built for employers' online tests: none teaches the maths syllabus and none is a mock paper.",
  'A few drills take a mark off for a wrong answer. The TMUA and ESAT never do, so in the real test answer every question.',
  'A drill score is never a TMUA or ESAT score. UAT-UK says practice results are not necessarily a guide to the real thing, and we agree.',
];
