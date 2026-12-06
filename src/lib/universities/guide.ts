import {
  EFDS_PRACTICE_QUESTION_COUNT,
  ENGINEERING_PRACTICE_QUESTION_COUNT,
  INTERVIEW_LABELS,
  OFFICIAL_LINKS,
  TEST_LABELS,
  type AdmissionsTestId,
  type ImperialCourse,
} from './imperial';

/**
 * The words and links on simplytk.com/universities that live in the page itself rather
 * than in imperial.ts: the course finder's short facts, which practice each course gets,
 * and the four stages with their free tools. Paid tools are left out: the app sells nothing.
 */

/** Today as an ISO day on the phone's clock, the clock the student reads deadlines against. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const TEST_FILTERS: { id: AdmissionsTestId | 'all'; label: string }[] = [
  { id: 'all', label: 'All courses' },
  { id: 'tmua', label: 'TMUA' },
  { id: 'esat', label: 'ESAT' },
  { id: 'none', label: 'No test' },
  { id: 'ucat', label: 'UCAT' },
];

export function coursesFor(courses: readonly ImperialCourse[], filter: AdmissionsTestId | 'all'): ImperialCourse[] {
  return courses.filter((course) => filter === 'all' || course.test === filter);
}

const ENGINEERING_PRACTICE_COURSES = new Set(['eee', 'aeronautics', 'mechanical']);

/** Each course's test and interview in a few words; the full lines sit under them. */
const SHORT_FACTS: Record<string, { test: string; interview: string }> = {
  efds: { test: 'TMUA, no minimum score', interview: 'Online interview, 20 to 30 min' },
  mathematics: { test: 'TMUA', interview: 'No interview' },
  computing: { test: 'TMUA', interview: "Interview at the tutors' discretion" },
  eee: { test: 'ESAT: Maths 1, Maths 2, Physics', interview: 'Online interview, about 20 to 30 min' },
  aeronautics: { test: 'ESAT: Maths 1, Maths 2, Physics', interview: 'Online interview, about 25 to 30 min' },
  mechanical: { test: 'ESAT: Maths 1, Maths 2, Physics', interview: 'Online interview, 25 to 30 min' },
  design: { test: 'ESAT: Maths 1 and Maths 2 only', interview: 'Online interview' },
  civil: { test: 'ESAT: Maths 1, Maths 2, Physics', interview: 'Recorded video, about 15 min' },
  chemical: { test: 'ESAT: Maths 1, Maths 2, Chemistry', interview: 'Interview days planned' },
  physics: { test: 'ESAT: Maths 1, Maths 2, Physics', interview: 'No interview, generally' },
  'life-sciences': { test: 'ESAT: Maths 1, Chemistry, Biology', interview: 'No interview, generally' },
  bioengineering: { test: 'No test', interview: 'Online interview possible' },
  chemistry: { test: 'No test', interview: 'Online interview' },
  materials: { test: 'No test', interview: 'Applicant day, 30 min interview' },
  medicine: { test: 'UCAT, sat July to September', interview: 'Multiple mini interviews' },
};

export function shortFacts(course: ImperialCourse): { test: string; interview: string } {
  return SHORT_FACTS[course.id] ?? { test: TEST_LABELS[course.test], interview: INTERVIEW_LABELS[course.interviews] };
}

/** The site page that practises a course's interview, if there is one. */
export function interviewPracticeFor(course: ImperialCourse): string | null {
  if (course.id === 'efds') return '/efds-interview';
  if (ENGINEERING_PRACTICE_COURSES.has(course.id)) return '/engineering-interview';
  return null;
}

export type StageTool = { label: string; path: string; note: string };

export type Stage = {
  n: string;
  title: string;
  body: string;
  official: { label: string; href: string };
  free: StageTool[];
};

export const STAGES: Stage[] = [
  {
    n: 'Before you apply',
    title: 'Year 12: build the evidence',
    body: 'Summer schools, work experience and access programmes give you something real to write and talk about, and several are free.',
    official: { label: "Imperial's undergraduate courses", href: OFFICIAL_LINKS.imperialCourses },
    free: [
      {
        label: 'Pre-uni Tracker',
        path: '/pre-uni-tracker',
        note: 'Year 12 work experience, summer schools and access programmes, with their deadlines.',
      },
    ],
  },
  {
    n: 'The application',
    title: 'Personal statement',
    body: 'Three questions, one character limit. Imperial reads it alongside your grades and test score, and interviewers often start from it.',
    official: { label: 'UCAS dates and deadlines', href: OFFICIAL_LINKS.ucasDates },
    free: [
      {
        label: 'Personal Statement Guide',
        path: '/personal-statement-guide',
        note: 'A method, a worked example, and what to read and do for each subject.',
      },
      { label: 'PS Builder', path: '/ps-builder', note: 'Draft the three answers and get them marked against a rubric.' },
    ],
  },
  {
    n: 'The test',
    title: 'TMUA or ESAT',
    body: 'The official past papers and practice tests are free and are the real preparation. Our question bank adds extra practice on the topics they show you are weak on, and our drills train the speed and the reasoning underneath.',
    official: { label: "UAT-UK's free preparation materials", href: OFFICIAL_LINKS.uatPrepare },
    free: [
      {
        label: 'TMUA and ESAT guide',
        path: '/admissions-tests',
        note: 'The format of each test, which courses need which, the dates, and what our drills do and do not cover.',
      },
      {
        label: 'ESAT and TMUA Question Bank',
        path: '/admissions-questions',
        note: 'Original questions for every ESAT module and both TMUA papers, each with a worked solution.',
      },
      {
        label: 'ESAT and TMUA Timed Sets',
        path: '/admissions-timed',
        note: 'A ten-question starter check or a paper-length set against the clock, marked by topic.',
      },
      {
        label: 'TMUA Logic and Proof',
        path: '/tmua-logic',
        note: 'Timed practice for the logic content of TMUA Paper 2, with every missed item explained.',
      },
    ],
  },
  {
    n: 'The interview',
    title: 'The conversation with an academic',
    body: `Usually one online conversation of 20 to 30 minutes. There are ${EFDS_PRACTICE_QUESTION_COUNT} original practice questions for Economics, Finance and Data Science, and ${ENGINEERING_PRACTICE_QUESTION_COUNT} A-level maths and physics problems for EEE, Aeronautics and Mechanical.`,
    official: { label: "Imperial's interview advice", href: OFFICIAL_LINKS.imperialInterviews },
    free: [
      {
        label: 'Interview Method Guide',
        path: '/interview-method',
        note: 'Seven steps for a problem you have not seen, with one worked through aloud.',
      },
      {
        label: 'EFDS Interview Practice',
        path: '/efds-interview',
        note: 'Motivation questions and open problems, marked on how you think.',
      },
      {
        label: 'EFDS Mock Interview',
        path: '/efds-mock',
        note: 'The whole interview, spoken, about 20 minutes, then a report. Speech stays on your device.',
      },
      {
        label: 'Engineering Interview Practice',
        path: '/engineering-interview',
        note: 'Motivation, then maths and physics problems for EEE, Aeronautics and Mechanical, with hints.',
      },
    ],
  },
];

export const ABOUT = [
  'simplytk is run by Tanuj Kakumani, a current Economics, Finance and Data Science student at Imperial who sat the TMUA and the EFDS interview in the 2024/25 cycle. This covers Imperial only for now, because that is the application he has been through.',
  'Imperial says its interviews need no particular preparation, and UAT-UK says its free materials are all you need for the tests. Practice here is for before the interview, never during it: universities allow no help while you are being interviewed.',
];

/** The middle paragraph of "Who wrote this", which names the date the facts were read. */
export function checkedLine(checked: string): string {
  return `Nothing here is inside information, and every practice question is original. Requirements and dates were read from Imperial, UAT-UK and UCAS on ${checked} and can change, so follow the link before you act on one.`;
}
