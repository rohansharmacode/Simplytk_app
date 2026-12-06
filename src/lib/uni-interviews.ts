/**
 * EFDS and Engineering Interview Practice: the content of simplytk.com/efds-interview and
 * /engineering-interview, and the two course tracks' modules, copied from the site
 * (src/lib/universities/imperial.ts and the public fields of course-bank.efds.server.ts and
 * course-bank.engineering.server.ts). Only what the site's public catalogue already sends:
 * ids, titles, objectives, drills and question ids. Never prompts' rubrics, hints or
 * solutions; the module screen loads its questions from /api/app/course?module=<id>.
 *
 * Both tracks run on the interview course engine, so each module opens /course/[module],
 * and the tutor and solution routes take these question ids as they do the careers ones.
 */

import { moduleProgress } from '@/lib/course';

/** A drill or page a module links to, as a simplytk.com path. */
export type UniDrill = { label: string; to: string };

export type UniModule = {
  id: string;
  title: string;
  objectives: string[];
  drills: UniDrill[];
  /** The module's question ids, so progress rows can be counted against it. */
  questionIds: string[];
};

export type UniTrackId = 'efds' | 'engineering';

export type UniTrack = {
  id: UniTrackId;
  label: string;
  description: string;
  /** The question id prefix every module and question of the track starts with. */
  prefix: string;
  modules: UniModule[];
};

/** A link inside a step or a closing line: a site path the app opens natively when it can. */
export type SiteLink = { label: string; path: string };

export type Step = { body: string; links?: SiteLink[] };

export type Faq = { q: string; a: string };

export type Fact = { label: string; text: string; url: string };

/** The date every Imperial fact here was last read from its source, as on the site. */
export const LAST_CHECKED = '2026-11-10';

export const NON_AFFILIATION =
  'simplytk is independent: it is not affiliated with, endorsed by or connected to Imperial College London, UAT-UK or UCAS. The practice questions here are original and are not real interview or test questions.';

const COURSE_BASE = 'https://www.imperial.ac.uk/study/courses/undergraduate/2027';

export const OFFICIAL_LINKS = {
  imperialInterviews: 'https://www.imperial.ac.uk/study/apply/undergraduate/process/interviews/',
  efdsCourse: 'https://www.imperial.ac.uk/study/courses/undergraduate/economics-finance-data-science/',
  efdsHowToApply:
    'https://www.imperial.ac.uk/business-school/undergraduate/economics-finance-data-science/how-to-apply/',
  efdsInterviewBlog:
    'https://www.imperial.ac.uk/business-school/blogs/student-blog/how-prepare-your-bsc-economics-finance-and-data-science-interview-imperial/',
  eeeInterviews:
    'https://www.imperial.ac.uk/electrical-engineering/study/undergraduate/applications-admissions-test-and-interviews-/',
  aeroProcedure: 'https://www.imperial.ac.uk/aeronautics/study/ug/admissions/admissions-procedure/',
} as const;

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

/** "10 November 2026", for the "read from Imperial's pages on" line. */
export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// ---- The tracks ---------------------------------------------------------------------------

export const EFDS_TRACK: UniTrack = {
  id: 'efds',
  label: 'EFDS interview practice',
  description:
    'Original practice for the Imperial Economics, Finance and Data Science interview: the motivation questions, then open problems on prices, competition, evidence, incentives, finance and data, each marked on how you reason and not on what you already know.',
  prefix: 'efds-',
  modules: [
  {
    id: 'efds-motivation',
    title: 'Motivation and your personal statement',
    objectives: [
      'Say why this course, with reasons that could not be pasted into another application',
      'Go one level deeper on anything in your personal statement, including where it is weak',
      'Answer in about a minute, in your own words, without reciting',
    ],
    drills: [{ label: 'PS Builder', to: '/ps-builder' }, { label: 'Study Coach', to: '/study-coach' }],
    questionIds: ['efds-mot-1', 'efds-mot-2', 'efds-mot-3', 'efds-mot-4', 'efds-mot-5', 'efds-mot-6', 'efds-mot-7', 'efds-mot-8', 'efds-mot-9'],
  },
  {
    id: 'efds-prices',
    title: 'Prices in the news: supply, demand and trade-offs',
    objectives: [
      'Predict what happens when a price is pushed up, pushed down or left to move',
      'Follow the effects past the first step: who is served, who adjusts, who loses out',
      'Separate what would happen from whether it is fair',
    ],
    drills: [{ label: 'Data Statements', to: '/data-statements' }, { label: 'Fermi Estimation', to: '/fermi' }],
    questionIds: ['efds-pri-1', 'efds-pri-2', 'efds-pri-3', 'efds-pri-4', 'efds-pri-5', 'efds-pri-6', 'efds-pri-7', 'efds-pri-8'],
  },
  {
    id: 'efds-competition',
    title: 'Competition and market power',
    objectives: [
      'Explain why fewer rivals can mean higher prices, and when it need not',
      'Test a claim about a market by asking what counts as a rival and how easy it is to enter',
      'Look for harm beyond price: quality, choice, innovation and lock-in',
    ],
    drills: [{ label: 'Data Statements', to: '/data-statements' }, { label: 'Numerical Reasoning', to: '/numerical-reasoning' }],
    questionIds: ['efds-com-1', 'efds-com-2', 'efds-com-3', 'efds-com-4', 'efds-com-5', 'efds-com-6', 'efds-com-7', 'efds-com-8'],
  },
  {
    id: 'efds-positioning',
    title: 'Where to stand: positioning and competition',
    objectives: [
      'Work out where rivals end up by asking, step by step, whether either could gain by moving',
      'Say what changes where rivals end up: travel limits, price competition, more rivals, uneven customers',
      "Judge the outcome from the customer's side, not only the sellers'",
    ],
    drills: [{ label: 'Fermi Estimation', to: '/fermi' }, { label: 'Data Statements', to: '/data-statements' }],
    questionIds: ['efds-pos-1', 'efds-pos-2', 'efds-pos-3', 'efds-pos-4', 'efds-pos-5', 'efds-pos-6', 'efds-pos-7', 'efds-pos-8'],
  },
  {
    id: 'efds-evidence',
    title: 'Evidence: correlation, causation and study design',
    objectives: [
      "Turn 'correlation is not causation' into specific alternative explanations",
      'Say which way each alternative would push the result',
      'Design a comparison that could separate the explanations',
    ],
    drills: [{ label: 'Data Statements', to: '/data-statements' }, { label: 'Logical Statements', to: '/logical-statements' }],
    questionIds: ['efds-evi-1', 'efds-evi-2', 'efds-evi-3', 'efds-evi-4', 'efds-evi-5', 'efds-evi-6', 'efds-evi-7', 'efds-evi-8', 'efds-evi-9', 'efds-evi-10'],
  },
  {
    id: 'efds-incentives',
    title: 'Incentives, shared resources and strategy',
    objectives: [
      'Explain why sensible individual choices can add up to an outcome nobody wants',
      'Compare fixes by asking who has a reason to protect the resource and how the rule is enforced',
      'Reason about what other people will do, and what their actions tell you',
    ],
    drills: [{ label: 'Logical Statements', to: '/logical-statements' }, { label: 'Probability', to: '/probability' }],
    questionIds: ['efds-inc-1', 'efds-inc-2', 'efds-inc-3', 'efds-inc-4', 'efds-inc-5', 'efds-inc-6', 'efds-inc-7', 'efds-inc-8', 'efds-inc-9'],
  },
  {
    id: 'efds-finance',
    title: 'Finance intuition, without formulas',
    objectives: [
      'Compare money now with money later, and safe money with risky money',
      'Explain why spreading risk works, and when it does not',
      'Explain why beating the market is hard, and what a track record does and does not show',
    ],
    drills: [{ label: 'Mental Maths', to: '/mental-maths' }, { label: 'Probability', to: '/probability' }],
    questionIds: ['efds-fin-1', 'efds-fin-2', 'efds-fin-3', 'efds-fin-4', 'efds-fin-5', 'efds-fin-6', 'efds-fin-7', 'efds-fin-8'],
  },
  {
    id: 'efds-data',
    title: 'Data reasoning and estimation',
    objectives: [
      'Ask how data were collected and who is missing before trusting a figure',
      'Turn percentages into counts of people to reason about tests and risks',
      'Estimate an unfamiliar quantity out loud with assumptions you can defend',
    ],
    drills: [{ label: 'Fermi Estimation', to: '/fermi' }, { label: 'Probability', to: '/probability' }, { label: 'Mental Maths', to: '/mental-maths' }],
    questionIds: ['efds-dat-1', 'efds-dat-2', 'efds-dat-3', 'efds-dat-4', 'efds-dat-5', 'efds-dat-6', 'efds-dat-7', 'efds-dat-8', 'efds-dat-9', 'efds-dat-10'],
  },
  ],
};

export const ENGINEERING_TRACK: UniTrack = {
  id: 'engineering',
  label: 'Engineering interview practice',
  description:
    'Original practice for the Imperial Electrical and Electronic, Aeronautical and Mechanical Engineering interviews: motivation and your personal statement, then maths and physics problems on forces, energy, circuits, fluids and structures, marked on how you reason and on whether the numbers are right.',
  prefix: 'eng-',
  modules: [
  {
    id: 'eng-motivation',
    title: 'Motivation and your personal statement (engineering)',
    objectives: [
      'Say why this branch of engineering and why Imperial, with reasons another applicant could not copy',
      'Explain any project or experience in your statement to a non-specialist, including its weakest point',
      'Tell teamwork, time management and mistake stories in about a minute each, using situation, task, action, result',
    ],
    drills: [{ label: 'PS Builder', to: '/ps-builder' }, { label: 'Study Coach', to: '/study-coach' }],
    questionIds: ['eng-mot-1', 'eng-mot-2', 'eng-mot-3', 'eng-mot-4', 'eng-mot-5', 'eng-mot-6', 'eng-mot-7', 'eng-mot-8'],
  },
  {
    id: 'eng-mechanics',
    title: 'Forces, motion and momentum',
    objectives: [
      'Turn a described motion into a sketch, a free-body diagram or a velocity-time graph before reaching for an equation',
      "Use Newton's second law, suvat, momentum and energy with stated assumptions and a units check at each step",
      'Respond to a changed fact or a new relation mid-problem by adapting your working, not starting again',
    ],
    drills: [{ label: 'Mental Maths', to: '/mental-maths' }, { label: 'Fermi Estimation', to: '/fermi' }],
    questionIds: ['eng-mec-1', 'eng-mec-2', 'eng-mec-3', 'eng-mec-4', 'eng-mec-5', 'eng-mec-6', 'eng-mec-7', 'eng-mec-8'],
  },
  {
    id: 'eng-energy',
    title: 'Energy, power and efficiency',
    objectives: [
      'Turn a situation into an energy budget: what goes in, where it ends up, and how much is wasted',
      'Use power as energy per second, including force times speed at a steady speed, with units checked at each step',
      'Estimate with friendly numbers and stated assumptions, then sanity-check the answer against something familiar',
    ],
    drills: [{ label: 'Mental Maths', to: '/mental-maths' }, { label: 'Fermi Estimation', to: '/fermi' }],
    questionIds: ['eng-ene-1', 'eng-ene-2', 'eng-ene-3', 'eng-ene-4', 'eng-ene-5', 'eng-ene-6', 'eng-ene-7', 'eng-ene-8'],
  },
  {
    id: 'eng-circuits',
    title: 'Circuits and electrical reasoning',
    objectives: [
      'Reduce a circuit to series and parallel pieces, describe the sketch in words, and track current and voltage through each piece',
      'Use V = IR and P = IV with stated assumptions (ideal meters, fixed bulb resistance) and check every answer against a sensible limit',
      'Predict what changes when one thing is added or swapped (a load, a bulb, a bigger voltage) and explain it in plain words before calculating',
    ],
    drills: [{ label: 'Mental Maths', to: '/mental-maths' }, { label: 'Sequences', to: '/sequences' }],
    questionIds: ['eng-cir-1', 'eng-cir-2', 'eng-cir-3', 'eng-cir-4', 'eng-cir-5', 'eng-cir-6', 'eng-cir-7', 'eng-cir-8'],
  },
  {
    id: 'eng-flight',
    title: 'Pressure, fluids and flight',
    objectives: [
      'Use pressure as force divided by area, and pressure in a liquid as density × g × depth, with careful unit conversions',
      'Take a stated relation you may not have met, such as lift or drag depending on speed squared, and reason with it by scaling before plugging in numbers',
      'Resolve forces and track energy for balloons, gliders and climbing aircraft, stating assumptions and checking one method against another',
    ],
    drills: [{ label: 'Fermi Estimation', to: '/fermi' }, { label: 'Mental Maths', to: '/mental-maths' }],
    questionIds: ['eng-fli-1', 'eng-fli-2', 'eng-fli-3', 'eng-fli-4', 'eng-fli-5', 'eng-fli-6', 'eng-fli-7', 'eng-fli-8'],
  },
  {
    id: 'eng-design',
    title: 'Structures, materials and design thinking',
    objectives: [
      'Model a structure with a sketch, a pivot and a few forces, then use moments, stress and stiffness to put numbers on it',
      'State your assumptions, check units and sizes, and say how far you would trust the answer before anyone asks',
      'Handle an open design or trade-off question by naming the goal, the failure you fear and what you would test',
    ],
    drills: [{ label: 'Fermi Estimation', to: '/fermi' }, { label: 'Numerical Reasoning', to: '/numerical-reasoning' }],
    questionIds: ['eng-des-1', 'eng-des-2', 'eng-des-3', 'eng-des-4', 'eng-des-5', 'eng-des-6', 'eng-des-7', 'eng-des-8'],
  },
  ],
};

/** How many questions each track holds, as the site's pages quote them. */
export const EFDS_PRACTICE_QUESTION_COUNT = 70;
export const ENGINEERING_PRACTICE_QUESTION_COUNT = 48;

export function trackQuestionIds(track: UniTrack): string[] {
  return track.modules.flatMap((module) => module.questionIds);
}

/** Answered and interview-ready across a whole track, from the best band per question. */
export function trackProgress(track: UniTrack, bands: Map<string, number>) {
  return moduleProgress(trackQuestionIds(track), bands);
}

/** A module of either track by id, e.g. for the department's "Where to start" list. */
export function findUniModule(track: UniTrack, id: string): UniModule | undefined {
  return track.modules.find((module) => module.id === id);
}

/** "Module 3 · 8 questions", the line over each module's title. */
export function moduleKicker(index: number, module: UniModule): string {
  const count = module.questionIds.length;
  return `Module ${index + 1} · ${count} ${count === 1 ? 'question' : 'questions'}`;
}

// ---- EFDS page ----------------------------------------------------------------------------

export const EFDS_INTRO = `${EFDS_PRACTICE_QUESTION_COUNT} original questions for Imperial's EFDS interview, each marked on your reasoning.`;

export const EFDS_SOURCE_LINKS: { label: string; url: string }[] = [
  { label: "Imperial's course page", url: OFFICIAL_LINKS.efdsCourse },
  { label: 'Imperial students on preparing', url: OFFICIAL_LINKS.efdsInterviewBlog },
];

/** The answer box's prompt on the site's EFDS page. */
export const EFDS_ANSWER_PLACEHOLDER =
  'Say your answer out loud first, as you would to the interviewer. Then type what you said...';

export const EFDS_INTERVIEW_SHAPE =
  'Imperial describes 20 to 30 minutes online with an academic on your motivation, analytical thinking and communication, with no prior knowledge expected. Students describe a few minutes on why you applied, then one open problem.';

/**
 * From the founder's own interview, paraphrased from his public guide, as on the site. One
 * interview, in the 2024/25 cycle: questions differ between interviewers.
 */
export const FOUNDER_INTERVIEW = {
  heading: "Tanuj's own interview (2024/25 cycle)",
  intro:
    'Tanuj, a current EFDS student, built this practice. Questions differ between interviewers, and the practice questions do not repeat his problem.',
  paragraphs: [
    'Mine started with why EFDS and why Imperial, then one open problem: whether locking up young offenders makes them more likely to commit crime later. The follow-ups were about prison education, how I would collect the data, judges who differ in how harsh they are, and whether a big sample is enough.',
    'Locking in for around two weeks should be enough, but take that with a pinch of salt: I had also prepared extensively for an Oxford interview, so it could take you longer or less time.',
    'Mock interviews with current students ended up being the highest-return preparation I did.',
    'Every day after the invite, I recorded myself answering questions and reviewed the recordings to improve clarity, structure and confidence.',
  ],
};

export const EFDS_STEPS: Step[] = [
  {
    body: 'Read your personal statement as an interviewer would and list every follow-up it invites.',
    links: [{ label: 'PS Builder', path: '/ps-builder' }],
  },
  {
    body: 'Answer, get marked, answer again. Spend most of your time on the open problems, as the interview does.',
  },
  {
    body: 'The real thing is spoken: talk it through, record yourself, then run the spoken mock interview.',
    links: [{ label: 'Spoken mock interview', path: '/efds-mock' }],
  },
  {
    body: "Do one mock with a person, ideally a first-year reached through LinkedIn, as Imperial's students suggest.",
  },
];

export const EFDS_STEPS_NOTE =
  'Practise themes, not scripts: no help of any kind is allowed in the interview itself.';

const EFDS_COURSE_2027 = `${COURSE_BASE}/economics-finance-data-science/`;

export const EFDS_FACTS: Fact[] = [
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

export const EFDS_FAQS: Faq[] = [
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

export const EFDS_MARKING: Faq[] = [
  {
    q: 'How it is marked.',
    a: "An AI tutor marks each answer 1 to 5 against that question's rubric, on reasoning rather than knowledge. It can be wrong, so treat the band as a prompt, not a verdict.",
  },
  {
    q: 'Your answers.',
    a: 'What you type is sent to an AI model to be marked. We keep the band, not the text, so leave out anything personal.',
  },
];

/** The closing line: the guides for the stages before the interview. */
export const EFDS_BEFORE = {
  body: 'The TMUA guide and PS Builder cover the stages before the interview.',
  links: [
    { label: 'TMUA guide', path: '/admissions-tests' },
    { label: 'PS Builder', path: '/ps-builder' },
  ] as SiteLink[],
};

// ---- Engineering page ---------------------------------------------------------------------

export const ENGINEERING_INTRO = `${ENGINEERING_PRACTICE_QUESTION_COUNT} original questions for Imperial EEE, Aeronautical and Mechanical, marked on reasoning and numbers.`;

export const ENGINEERING_SOURCE_LINKS: { label: string; url: string }[] = [
  { label: "Imperial's interview advice", url: OFFICIAL_LINKS.imperialInterviews },
];

/** The answer box's prompt on the site's engineering page. */
export const ENGINEERING_ANSWER_PLACEHOLDER =
  'Talk it through out loud first: your sketch, your assumptions, the physics, then the numbers with units. Then type what you said...';

export type DepartmentId = 'eee' | 'aeronautics' | 'mechanical';

export type EngineeringDepartment = {
  id: DepartmentId;
  name: string;
  /** The label on the department switcher. */
  short: string;
  length: string;
  looksFor: string;
  advice: string;
  /** Practice modules to start with, by id, after motivation. */
  focusModules: string[];
  url: string;
};

export const ENGINEERING_DEPARTMENTS: EngineeringDepartment[] = [
  {
    id: 'eee',
    name: 'Electrical and Electronic Engineering, and Electronic and Information Engineering',
    short: 'Electrical',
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
    short: 'Aeronautics',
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
    short: 'Mechanical',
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

/** Where a department's students should start: motivation, then its focus modules. */
export function startModules(department: EngineeringDepartment): UniModule[] {
  return ['eng-motivation', ...department.focusModules]
    .map((id) => findUniModule(ENGINEERING_TRACK, id))
    .filter((module): module is UniModule => !!module);
}

export const ENGINEERING_STEPS: Step[] = [
  {
    body: 'Be ready to explain the engineering in everything your personal statement mentions.',
    links: [{ label: 'PS Builder', path: '/ps-builder' }],
  },
  {
    body: 'Work problems out loud, on paper, without a calculator: assumptions, physics, numbers with units, then a size check.',
  },
  {
    body: 'Take the hints: Aeronautics says it assesses coachability. Keep arithmetic quick with Mental Maths and estimates honest with Fermi Estimation.',
    links: [
      { label: 'Mental Maths', path: '/mental-maths' },
      { label: 'Fermi Estimation', path: '/fermi' },
    ],
  },
  {
    body: 'Record a practice interview with someone, as Aeronautics suggests, and check your working is easy to follow.',
  },
];

export const ENGINEERING_FAQS: Faq[] = [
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
    a: `Yes. All ${ENGINEERING_PRACTICE_QUESTION_COUNT} practice questions are free with an account, up to the same daily limit as every other AI tool on the site.`,
  },
];

export const ENGINEERING_MARKING: Faq[] = [
  {
    q: 'How it is marked.',
    a: "An AI tutor marks each answer 1 to 5 against that question's rubric; on a calculation the number has to be right. Questions are original, solutions were rechecked, and only AS and first-year A-level content is used, never Further Maths.",
  },
  {
    q: 'Your answers.',
    a: 'What you type is sent to an AI model to be marked. We keep the band, not the text, so leave out anything personal.',
  },
];

export const ENGINEERING_BEFORE = {
  body: 'The ESAT guide and the Imperial course finder cover the stages before the interview.',
  links: [
    { label: 'ESAT guide', path: '/admissions-tests' },
    { label: 'Imperial course finder', path: '/universities' },
  ] as SiteLink[],
};

// ---- The module screen's words ------------------------------------------------------------

/** The words the site's two pages give the shared module view in place of the course's own. */
export type CourseCopy = { answerPlaceholder: string; solutionHeading: string; web: { path: string; title: string } };

export const EFDS_COURSE_COPY: CourseCopy = {
  answerPlaceholder: EFDS_ANSWER_PLACEHOLDER,
  solutionHeading: 'A strong line of reasoning',
  web: { path: '/efds-interview', title: 'EFDS Interview Practice' },
};

export const ENGINEERING_COURSE_COPY: CourseCopy = {
  answerPlaceholder: ENGINEERING_ANSWER_PLACEHOLDER,
  solutionHeading: 'One clear way through',
  web: { path: '/engineering-interview', title: 'Engineering Interview Practice' },
};

/**
 * The words for a module of either track, or null for the careers course's modules, so
 * /course/[module] can read as the page the student came from.
 */
export function courseCopyFor(moduleId: string): CourseCopy | null {
  if (EFDS_TRACK.modules.some((module) => module.id === moduleId)) return EFDS_COURSE_COPY;
  if (ENGINEERING_TRACK.modules.some((module) => module.id === moduleId)) return ENGINEERING_COURSE_COPY;
  return null;
}
