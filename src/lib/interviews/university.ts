/**
 * University interview content, copied from simplytk.com: the Interview Method page
 * (src/routes/interview-method.tsx) and the Imperial facts behind the EFDS and engineering
 * practice pages (src/lib/universities/imperial.ts). Facts were read from Imperial's pages
 * on LAST_CHECKED.
 */

/** The date every Imperial fact here was last read from its source. */
export const LAST_CHECKED = '2026-11-10';

export const NON_AFFILIATION =
  'simplytk is independent: it is not affiliated with, endorsed by or connected to Imperial College London, UAT-UK or UCAS. The practice questions here are original and are not real interview or test questions.';

const COURSE_BASE = 'https://www.imperial.ac.uk/study/courses/undergraduate/2027';

export const OFFICIAL_LINKS = {
  imperialCourses: 'https://www.imperial.ac.uk/study/courses/undergraduate/',
  imperialTests: 'https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/',
  imperialScores:
    'https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/understanding-your-esat-and-tmua-scores/',
  imperialInterviews: 'https://www.imperial.ac.uk/study/apply/undergraduate/process/interviews/',
  imperialDeadlines: 'https://www.imperial.ac.uk/study/apply/undergraduate/process/deadlines/',
  efdsCourse:
    'https://www.imperial.ac.uk/study/courses/undergraduate/economics-finance-data-science/',
  efdsHowToApply:
    'https://www.imperial.ac.uk/business-school/undergraduate/economics-finance-data-science/how-to-apply/',
  efdsInterviewBlog:
    'https://www.imperial.ac.uk/business-school/blogs/student-blog/how-prepare-your-bsc-economics-finance-and-data-science-interview-imperial/',
  eeeInterviews:
    'https://www.imperial.ac.uk/electrical-engineering/study/undergraduate/applications-admissions-test-and-interviews-/',
  eeeEntry:
    'https://www.imperial.ac.uk/electrical-engineering/study/undergraduate/applications-admissions-test-and-interviews-/entry-requirements/',
  aeroProcedure: 'https://www.imperial.ac.uk/aeronautics/study/ug/admissions/admissions-procedure/',
  uatPrepare: 'https://esat-tmua.ac.uk/prepare/',
  uatTmua: 'https://esat-tmua.ac.uk/about-the-tests/tmua-test/',
  uatEsat: 'https://esat-tmua.ac.uk/about-the-tests/esat-test/',
  uatDates: 'https://esat-tmua.ac.uk/deadlines/',
  uatBursary: 'https://esat-tmua.ac.uk/bursary-scheme/',
  uatResults: 'https://esat-tmua.ac.uk/test-results/',
  ucasDates:
    'https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications',
  ucasReplies:
    'https://www.ucas.com/undergraduate/applying-university/advice-parents-guardians-and-carers/what-happens-once-ucas-gets-application',
} as const;

export interface UniversitiesFaq {
  q: string;
  a: string;
}

export interface EfdsFact {
  label: string;
  text: string;
  url: string;
}

const EFDS_COURSE_2027 = `${COURSE_BASE}/economics-finance-data-science/`;

export const EFDS_FACTS: EfdsFact[] = [
  {
    label: 'Grades',
    text: 'A*AA at minimum, including an A* in Mathematics; the typical offer is A*AA or A*A*A. IB: 39 points, with 7 in Mathematics and 6 in two other subjects at Higher Level.',
    url: EFDS_COURSE_2027,
  },
  {
    label: 'Subjects',
    text: 'Maths is the only required subject. Further Maths and Economics are useful but not required, a fourth A-level gives no advantage, and Further Maths does not replace the A* in Maths.',
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: 'GCSEs',
    text: 'There is no specific GCSE requirement. Imperial does look at GCSEs, but says strong A-level results matter more and that weaker GCSEs should not put you off.',
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: 'Personal statement',
    text: 'The ideal statement shows curiosity about how economics, finance and data science fit together, but Imperial says convincing evidence of interest in economics, finance, or the two combined is also acceptable.',
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: 'TMUA',
    text: 'Required, ideally in October. There is no minimum score: a higher score may make an application more competitive, and the whole application is assessed together.',
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: 'Interview',
    text: 'Successful candidates are invited to an online interview with an academic, 20 to 30 minutes, about motivation, analytical thinking and communication. No prior knowledge of the subjects is expected.',
    url: EFDS_COURSE_2027,
  },
  {
    label: 'Widening participation',
    text: "Home fee applicants who meet Imperial's widening participation criteria and are predicted AAA, including an A in Maths (A-levels or equivalent), are invited to interview automatically.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: 'Competition',
    text: "13 applications for every place for 2025 entry, as Imperial's course page states.",
    url: EFDS_COURSE_2027,
  },
];

export const EFDS_PRACTICE_QUESTION_COUNT = 70;

/**
 * From the founder's own interview, paraphrased from his public guide. One
 * interview, in the 2024/25 cycle: questions differ between interviewers,
 * and nothing here says what anyone else will be asked. The interviewer is
 * never named, and the practice bank deliberately does not repeat this
 * problem or its follow-ups (the test holds that).
 */
export const FOUNDER_INTERVIEW = {
  cycle: '2024/25 cycle',
  shape:
    'Mine started with why EFDS and why Imperial, then one open problem: whether locking up young offenders makes them more likely to commit crime later. The follow-ups were about prison education, how I would collect the data, judges who differ in how harsh they are, and whether a big sample is enough.',
  prepTime:
    'Locking in for around two weeks should be enough, but take that with a pinch of salt: I had also prepared extensively for an Oxford interview, so it could take you longer or less time.',
  mocks:
    'Mock interviews with current students ended up being the highest-return preparation I did.',
  recording:
    'Every day after the invite, I recorded myself answering questions and reviewed the recordings to improve clarity, structure and confidence.',
} as const;

export const EFDS_FAQS: UniversitiesFaq[] = [
  {
    q: 'What grades do I need for Economics, Finance and Data Science?',
    a: 'A*AA at minimum, including an A* in Maths, and the typical offer is A*AA or A*A*A (IB 39, with 7 in Maths and 6 in two other Higher Level subjects). Imperial has no specific GCSE requirement and says strong A-levels matter more.',
  },
  {
    q: 'Do I need Further Maths or Economics?',
    a: 'No. Imperial says both are useful but not required, that a fourth subject gives no advantage, and that Further Maths does not replace an A* in Maths. They do make the first year easier, which is a reason to take them if you enjoy them, not an admissions requirement.',
  },
  {
    q: 'Does my personal statement need to cover all three subjects?',
    a: 'Showing how economics, finance and data science fit together is ideal, but Imperial says convincing evidence of interest in economics, finance, or the two combined is also acceptable.',
  },
  {
    q: 'What TMUA score do I need?',
    a: 'Imperial sets no minimum score for this course. A higher score can make an application more competitive, but the whole application is assessed together, so no score guarantees or rules out an interview.',
  },
  {
    q: 'Who gets an interview?',
    a: "Imperial invites successful candidates to an online interview with an academic. Home fee applicants who meet Imperial's widening participation criteria and are predicted AAA, including an A in Maths (A-levels or equivalent), are invited automatically; for everyone else the decision is based on the whole application.",
  },
  {
    q: 'Are these real interview questions?',
    a: 'No. Every question here is original, written to match the format Imperial and its students describe. Questions differ between interviewers, and nobody outside the interview knows what you will be asked.',
  },
];

export const ENGINEERING_PRACTICE_QUESTION_COUNT = 48;

export interface EngineeringDepartment {
  id: 'eee' | 'aeronautics' | 'mechanical';
  name: string;
  /** The length, as the department's own pages give it. */
  length: string;
  /** What the department says it looks for, in its own words where quoted. */
  looksFor: string;
  /** Advice the department publishes for the interview. */
  advice: string;
  /** Practice modules to start with, by id, after motivation. */
  focusModules: string[];
  url: string;
}

/**
 * Each department's interview in its own terms, read from its pages on
 * LAST_CHECKED. None publishes sample technical questions, so the practice
 * bank is original and built from these descriptions.
 */
export const ENGINEERING_DEPARTMENTS: EngineeringDepartment[] = [
  {
    id: 'eee',
    name: 'Electrical and Electronic Engineering, and Electronic and Information Engineering',
    length:
      'About 20 to 30 minutes, one to one, online with one of the academic staff. The department page says 20 to 25 minutes and the 2027 course pages say 25 to 30.',
    looksFor:
      'The department aims for "more of a conversation". You will be asked questions "to understand your thought process and to see how you solve problems", and about your motivation for the course.',
    advice:
      'Be ready to explain why this course and why Imperial, to talk about teamwork and how you have used your time, to be asked about your personal statement, and to discuss an Extended Project if you are doing one. No formal clothes are expected.',
    focusModules: ['eng-circuits', 'eng-energy', 'eng-mechanics'],
    url: OFFICIAL_LINKS.eeeInterviews,
  },
  {
    id: 'aeronautics',
    name: 'Aeronautical Engineering',
    length:
      "About 25 to 30 minutes, online, with one of the academic staff, for applicants invited on their ESAT and UCAS application together. Interviews are usually scheduled in November and February, with about a week's notice.",
    looksFor:
      'Your motivation and suitability, then "critical thinking, problem-solving skills, communication skills and coachability", typically through "a mathematics, physics or engineering question". The department says it wants to see whether you can absorb new content, approach a problem from more than one side and respond to counter questions.',
    advice:
      'Talk through how you solve the problem, stating your assumptions and why you chose an approach. The department suggests the STAR method (Situation, Task, Action, Result) for motivation answers, practice interviews with friends, family and teachers, and recording yourself.',
    focusModules: ['eng-flight', 'eng-mechanics', 'eng-energy'],
    url: OFFICIAL_LINKS.aeroProcedure,
  },
  {
    id: 'mechanical',
    name: 'Mechanical Engineering',
    length:
      "25 to 30 minutes, online, with a member of academic staff, on Wednesday afternoons between November and March, with at least two weeks' notice where possible.",
    looksFor:
      'The department will "try to assess your potential": it may ask about things in your personal statement, "some maths and physics", and "explore your ability to think like an engineer". It wants to know about your interest in engineering.',
    advice:
      'Tell the department in your personal statement what you have done to find out about mechanical engineering, such as work placements, industrial visits, projects or hobbies, and be ready to talk about each one.',
    focusModules: ['eng-mechanics', 'eng-design', 'eng-energy'],
    url: `${COURSE_BASE}/mechanical-engineering/`,
  },
];

export const ENGINEERING_FAQS: UniversitiesFaq[] = [
  {
    q: 'Do I need Further Maths for an Imperial engineering interview?',
    a: 'No. Electrical and Electronic Engineering says applicants without Further Maths are considered equally and will not be disadvantaged, Aeronautics says it is recommended but not essential, and the Mechanical Engineering course page does not ask for it. Every practice question here uses only AS or first-year A-level Maths and Physics, and gives any other formula it needs.',
  },
  {
    q: 'What maths and physics should I revise?',
    a: 'No department publishes a list for the interview. The closest guide is the ESAT Mathematics 1, Mathematics 2 and Physics specification, which all three require: forces and motion, energy and power, circuits, pressure and density, graphs and rates of change. Interviews start in November of Year 13, so second-year topics may not have been taught yet.',
  },
  {
    q: 'Are these real Imperial engineering interview questions?',
    a: 'No. None of the departments publishes sample technical questions, and nobody outside the interview knows what you will be asked. These are original practice problems written to match what each department says it assesses: how you think through a problem, whether you can take a hint and adapt, and why you want to study engineering.',
  },
  {
    q: 'What if I get stuck in the interview?',
    a: 'Say what you know and where you are stuck. Aeronautics says it assesses coachability, whether you can respond to counter questions and new ideas, so taking a hint well counts in your favour. Each practice question has a hint for the same reason: use it, then finish the problem.',
  },
  {
    q: 'How is my answer marked?',
    a: 'An AI tutor marks each answer from 1 to 5 against a rubric written for that question. On a calculation, the number has to be right, and stating your assumptions, carrying units and checking that the answer is sensible score higher. It can be wrong, so treat the band as a prompt to think again.',
  },
  {
    q: 'Is it free?',
    a: 'Yes. All 48 practice questions are free with an account, up to the same daily limit as every other AI tool on the site.',
  },
];

/* The Interview Method page. */

export const METHOD_TITLE = 'How to approach an academic interview problem';

export const METHOD_LOOKING_FOR = [
  'How you think when you do not know the answer, which is the whole point of asking something unfamiliar.',
  'Whether you can use what you already know from school in a place you have not seen it used.',
  'Whether you can be taught: what you do with a hint or a correction.',
  'Whether you say your reasoning aloud, so there is something to respond to.',
  'Whether you are curious enough to push a problem further once it is solved.',
];

export const METHOD_STEPS: { title: string; body: string }[] = [
  {
    title: 'Say the problem back',
    body: 'Restate it in your own words and ask about anything unclear. It costs ten seconds, catches a misreading before it costs five minutes, and shows the interviewer where you are starting from.',
  },
  {
    title: 'State what you are assuming',
    body: 'Name the simplifications as you make them: no air resistance, a uniform rod, a market with one seller. An assumption said aloud is modelling. The same assumption left silent looks like something you missed.',
  },
  {
    title: 'Try a small or extreme case',
    body: 'Set n to 1 or 2. Let the mass go to zero or the price to infinity. Draw it. A special case tells you what the answer should look like and often shows the general argument.',
  },
  {
    title: 'Reach for what you know',
    body: 'Ask which school topic this looks like: conservation of energy, similar triangles, a geometric series, supply and demand. Interview problems are built from familiar parts put somewhere unfamiliar.',
  },
  {
    title: 'Keep talking while you work',
    body: 'Narrate the plan, not every line of arithmetic: what you are about to try and why. If you go quiet to think, say so and say what you are weighing. Silence gives the interviewer nothing to help with.',
  },
  {
    title: 'Check the answer against sense',
    body: 'Are the units right? Is the sign right? Does it behave correctly in the extreme cases from step three? Finding your own error and fixing it is worth more than not having made it.',
  },
  {
    title: 'Take the hint, then go further',
    body: 'A hint is not a mark against you: it is the interviewer finding out how you learn. Use it straight away and say what it changes. When the problem is done, ask what happens if one of your assumptions is dropped.',
  },
];

export const METHOD_WORKED: { label: string; body: string }[] = [
  {
    label: 'Say it back',
    body: 'A bath has its tap running and its plug out. The question is whether it overflows. So water comes in at some rate, leaves at some rate, and I need to know which wins.',
  },
  {
    label: 'Assume',
    body: 'The tap delivers a constant volume per second. The bath has straight sides, so depth is proportional to volume. The outflow is the part I do not know yet.',
  },
  {
    label: 'Extreme cases',
    body: 'With an empty bath, nothing can leave, so the level must start rising. So the bath never stays empty. The question is whether the level stops rising before the rim.',
  },
  {
    label: 'What I know',
    body: 'Water leaves faster when the bath is deeper, because there is more pressure at the plughole. Using energy, water falling through a depth h leaves at a speed proportional to √h. So outflow grows with depth, and inflow does not.',
  },
  {
    label: 'Put it together',
    body: "The level rises until outflow equals inflow, then stays there. That balance depth is where k√h equals the tap's rate, so h is proportional to the tap's rate squared. If that depth is below the rim, the bath never overflows; if it is above, it does.",
  },
  {
    label: 'Check',
    body: "Doubling the tap's flow multiplies the balance depth by four, which fits experience: a slightly faster tap makes a large difference. A bigger plughole raises k and lowers the depth. Both go the right way.",
  },
  {
    label: 'Go further',
    body: 'How long does it take to get close to the balance depth? The level rises quickly at first and ever more slowly near the balance, so strictly it never quite arrives. That is a differential equation I could set up but might not solve at this stage, and saying so is fine.',
  },
];

export const METHOD_BY_SUBJECT: { subject: string; note: string }[] = [
  {
    subject: 'Mathematics and computing',
    note: 'Expect to be taken past what you can do at once. Try cases, look for a pattern, then try to prove it, and say which of those you are doing. For computing, describe an approach that works before one that is fast, then ask how it scales.',
  },
  {
    subject: 'Engineering and physics',
    note: 'Draw the situation and label forces, flows or energies first. Estimate before you calculate, carry units through, and say what your model leaves out. An order-of-magnitude answer with clear reasoning beats three significant figures with none.',
  },
  {
    subject: 'Chemistry',
    note: 'Explain from structure, bonding and energy instead of recalling a rule. When given an unfamiliar molecule or reaction, say what it resembles and predict from that.',
  },
  {
    subject: 'Life sciences',
    note: 'When shown data or a graph, describe what it shows before explaining it, then say what experiment would separate two explanations. Admit what the data cannot tell you.',
  },
  {
    subject: 'Economics, finance and data',
    note: 'Say who is deciding and what they want before reaching for a diagram. Consider who gains and who loses, what changes next, and what evidence would show you were wrong. No named theory is needed.',
  },
];

export const METHOD_SINKERS = [
  'Going silent. Thinking that cannot be heard cannot be credited or helped.',
  'Reciting a prepared answer to a question that was not quite the one asked.',
  'Bluffing. Saying you have not met something and then reasoning about it anyway is exactly what is wanted.',
  'Defending a wrong step when it is challenged, instead of looking at it again.',
  'Treating the first answer as the end, when the follow-up is where most of the interview happens.',
];

export const METHOD_INTRO =
  'The problem you are given is meant to be one you have not seen. It is a short lesson with you as the student, and what is judged is how you work, not whether you arrive. Here is a method to practise beforehand.';

export const METHOD_NOTE =
  "Whether your course interviews at all, and in what form, is the department's decision. Imperial's interviews page comes first. Practice is for beforehand: no help of any kind is allowed during an interview.";

export const METHOD_PROBLEM =
  'You turn on the tap of a bath and forget to put the plug in. Does the bath overflow?';

export const METHOD_PROBLEM_NOTE =
  'This is a problem written for this page, not one from a real interview. Notice that the final answer is "it depends, and here is on what", which is a complete answer.';

export const METHOD_PRACTICE = [
  { to: '/engineering-interview', label: 'Engineering Interview Practice', note: 'Original maths and physics problems, marked on your reasoning.' },
  { to: '/efds-interview', label: 'EFDS Interview Practice', note: 'Open problems on prices, incentives, evidence and data.' },
  { to: '/efds-mock', label: 'EFDS Mock Interview', note: 'The whole conversation, spoken or typed, then a report.' },
  { to: '/personal-statement-guide', label: 'Personal Statement Guide', note: 'Anything you wrote there can be asked about.' },
] as const;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "10 November 2026", for the "last checked" line. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day || month > 12) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** A practice module of a university track. The course API serves each one by id. */
export type PracticeModule = { id: string; title: string; questionCount: number };

/**
 * The EFDS and engineering tracks of the website's course bank. The app's course route
 * lists only the careers tracks, but serves any module by id, so the lists live here
 * (src/lib/course-bank.efds.server.ts and course-bank.engineering.server.ts on the site).
 */
export const EFDS_MODULES: PracticeModule[] = [
  { id: 'efds-motivation', title: 'Motivation and your personal statement', questionCount: 9 },
  { id: 'efds-prices', title: 'Prices in the news: supply, demand and trade-offs', questionCount: 8 },
  { id: 'efds-competition', title: 'Competition and market power', questionCount: 8 },
  { id: 'efds-positioning', title: 'Where to stand: positioning and competition', questionCount: 8 },
  { id: 'efds-evidence', title: 'Evidence: correlation, causation and study design', questionCount: 10 },
  { id: 'efds-incentives', title: 'Incentives, shared resources and strategy', questionCount: 9 },
  { id: 'efds-finance', title: 'Finance intuition, without formulas', questionCount: 8 },
  { id: 'efds-data', title: 'Data reasoning and estimation', questionCount: 10 },
];

export const ENGINEERING_MODULES: PracticeModule[] = [
  { id: 'eng-motivation', title: 'Motivation and your personal statement (engineering)', questionCount: 8 },
  { id: 'eng-mechanics', title: 'Forces, motion and momentum', questionCount: 8 },
  { id: 'eng-energy', title: 'Energy, power and efficiency', questionCount: 8 },
  { id: 'eng-circuits', title: 'Circuits and electrical reasoning', questionCount: 8 },
  { id: 'eng-flight', title: 'Pressure, fluids and flight', questionCount: 8 },
  { id: 'eng-design', title: 'Structures, materials and design thinking', questionCount: 8 },
];

export const ENGINEERING_SHORT_NAMES: Record<EngineeringDepartment['id'], string> = {
  eee: 'Electrical and Electronic',
  aeronautics: 'Aeronautics',
  mechanical: 'Mechanical',
};

/** Where a department's students should start: motivation, then its focus modules. */
export function departmentStartModules(department: EngineeringDepartment): PracticeModule[] {
  return ['eng-motivation', ...department.focusModules]
    .map((id) => ENGINEERING_MODULES.find((m) => m.id === id))
    .filter((m): m is PracticeModule => !!m);
}

/** Questions answered and interview-ready across a track, from the caller's bands. */
export function trackProgress(
  modules: PracticeModule[],
  progress: { questionId: string; band: number }[],
): { answered: number; ready: number; total: number } {
  // Question ids carry their track's prefix: eng-mec-1, efds-pri-3.
  const prefix = `${modules[0]?.id.split('-')[0] ?? ''}-`;
  const best = new Map<string, number>();
  for (const row of progress) {
    best.set(row.questionId, Math.max(row.band, best.get(row.questionId) ?? 0));
  }
  let answered = 0;
  let ready = 0;
  for (const [id, band] of best) {
    if (!id.startsWith(prefix)) continue;
    answered += 1;
    if (band >= 5) ready += 1;
  }
  return { answered, ready, total: modules.reduce((n, m) => n + m.questionCount, 0) };
}

/** A module's question ids start with its track and the module's first three letters: eng-mec-1. */
export function moduleQuestionPrefix(moduleId: string): string {
  const [track, name = ''] = moduleId.split('-');
  return `${track}-${name.slice(0, 3)}-`;
}

/** How many of a module's questions the caller has answered, from their best bands. */
export function answeredInModule(moduleId: string, bands: Map<string, number>): number {
  const prefix = moduleQuestionPrefix(moduleId);
  let count = 0;
  for (const id of bands.keys()) if (id.startsWith(prefix)) count += 1;
  return count;
}

/** The words the course's question card shows, which the EFDS and engineering pages change. */
export type CourseCopy = { answerPlaceholder: string; solutionHeading: string; web: { path: string; title: string } };

const CAREERS_COPY: CourseCopy = {
  answerPlaceholder: 'Talk through your reasoning like you would to an interviewer...',
  solutionHeading: 'Worked solution',
  web: { path: '/interview-course', title: 'Interview Course' },
};

const EFDS_COPY: CourseCopy = {
  answerPlaceholder: 'Say your answer out loud first, as you would to the interviewer. Then type what you said...',
  solutionHeading: 'A strong line of reasoning',
  web: { path: '/efds-interview', title: 'EFDS Interview Practice' },
};

const ENGINEERING_COPY: CourseCopy = {
  answerPlaceholder:
    'Talk it through out loud first: your sketch, your assumptions, the physics, then the numbers with units. Then type what you said...',
  solutionHeading: 'One clear way through',
  web: { path: '/engineering-interview', title: 'Engineering Interview Practice' },
};

/** The copy for a course module, as the website page it belongs to words it. */
export function courseCopyFor(moduleId: string): CourseCopy {
  if (EFDS_MODULES.some((m) => m.id === moduleId)) return EFDS_COPY;
  if (ENGINEERING_MODULES.some((m) => m.id === moduleId)) return ENGINEERING_COPY;
  return CAREERS_COPY;
}
