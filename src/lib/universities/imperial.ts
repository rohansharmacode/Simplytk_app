/**
 * The Universities section's facts: which Imperial College London courses ask
 * for which admissions test and what kind of interview, the dates of the
 * 2027 entry cycle, the two tests' formats, and what the site's own drills do
 * and do not train for them.
 *
 * Kept as data so the hub, the tests page, their JSON-LD and the tests all
 * read one copy. Everything here was read from the official page named
 * beside it on LAST_CHECKED; the research and the full source list are in
 * docs/universities-research.md. Requirements and dates change between
 * cycles, so every row carries the page to check, and the pages say when
 * these were last read.
 *
 * Client-safe. Imperial only for now, by decision: the section is built so a
 * second university is a second file like this one.
 *
 * The university's name is used descriptively, in text. No crest, logo or
 * house colours, and the non-affiliation line below goes on every page that
 * mentions it (docs/universities.md has the reasons).
 */

/** The date every fact in this file was last read from its source. */
export const LAST_CHECKED = "2026-11-10";

/** The entry year the dates and requirements below are for. */
export const ENTRY_YEAR = 2027;

export const NON_AFFILIATION =
  "simplytk is independent: it is not affiliated with, endorsed by or connected to Imperial College London, UAT-UK or UCAS. The practice questions here are original and are not real interview or test questions.";

export const OFFICIAL_LINKS = {
  imperialCourses: "https://www.imperial.ac.uk/study/courses/undergraduate/",
  imperialTests: "https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/",
  imperialScores:
    "https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/understanding-your-esat-and-tmua-scores/",
  imperialInterviews: "https://www.imperial.ac.uk/study/apply/undergraduate/process/interviews/",
  imperialDeadlines: "https://www.imperial.ac.uk/study/apply/undergraduate/process/deadlines/",
  efdsCourse:
    "https://www.imperial.ac.uk/study/courses/undergraduate/economics-finance-data-science/",
  efdsHowToApply:
    "https://www.imperial.ac.uk/business-school/undergraduate/economics-finance-data-science/how-to-apply/",
  efdsInterviewBlog:
    "https://www.imperial.ac.uk/business-school/blogs/student-blog/how-prepare-your-bsc-economics-finance-and-data-science-interview-imperial/",
  eeeInterviews:
    "https://www.imperial.ac.uk/electrical-engineering/study/undergraduate/applications-admissions-test-and-interviews-/",
  eeeEntry:
    "https://www.imperial.ac.uk/electrical-engineering/study/undergraduate/applications-admissions-test-and-interviews-/entry-requirements/",
  aeroProcedure: "https://www.imperial.ac.uk/aeronautics/study/ug/admissions/admissions-procedure/",
  uatPrepare: "https://esat-tmua.ac.uk/prepare/",
  uatTmua: "https://esat-tmua.ac.uk/about-the-tests/tmua-test/",
  uatEsat: "https://esat-tmua.ac.uk/about-the-tests/esat-test/",
  uatDates: "https://esat-tmua.ac.uk/deadlines/",
  uatBursary: "https://esat-tmua.ac.uk/bursary-scheme/",
  uatResults: "https://esat-tmua.ac.uk/test-results/",
  ucasDates:
    "https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications",
  ucasReplies:
    "https://www.ucas.com/undergraduate/applying-university/advice-parents-guardians-and-carers/what-happens-once-ucas-gets-application",
} as const;

export type AdmissionsTestId = "tmua" | "esat" | "ucat" | "none";

export const TEST_LABELS: Record<AdmissionsTestId, string> = {
  tmua: "TMUA",
  esat: "ESAT",
  ucat: "UCAT",
  none: "No test",
};

export interface ImperialCourse {
  id: string;
  /** The department or course group, as an applicant would look for it. */
  name: string;
  test: AdmissionsTestId;
  /** For ESAT, the modules; for the others, anything worth one line. */
  testDetail: string;
  /** Whether a live interview is a normal part of selection. */
  interviews: "yes" | "sometimes" | "no" | "recorded";
  /** The interview in the department's own terms, in one or two sentences. */
  interview: string;
  /** The official page these two lines were read from. */
  url: string;
}

const COURSE_BASE = "https://www.imperial.ac.uk/study/courses/undergraduate/2027";

export const IMPERIAL_COURSES: ImperialCourse[] = [
  {
    id: "efds",
    name: "Economics, Finance and Data Science",
    test: "tmua",
    testDetail: "Required, with no minimum score.",
    interviews: "yes",
    interview:
      "An online interview with an academic, 20 to 30 minutes, about motivation, analytical thinking and communication. No prior knowledge of the subjects is expected, and no interview dates are published. Home fee applicants who meet Imperial's widening participation criteria and are predicted AAA, including an A in Maths (A-levels or equivalent), get an interview automatically.",
    url: `${COURSE_BASE}/economics-finance-data-science/`,
  },
  {
    id: "mathematics",
    name: "Mathematics",
    test: "tmua",
    testDetail: "Required for all eight Mathematics courses.",
    interviews: "no",
    interview: "Interviews are not part of the regular admissions process.",
    url: `${COURSE_BASE}/mathematics-bsc/`,
  },
  {
    id: "computing",
    name: "Computing, and Mathematics and Computer Science",
    test: "tmua",
    testDetail: "Required.",
    interviews: "sometimes",
    interview:
      "Interviews are not standard, but may be offered to some candidates at the admissions tutors' discretion.",
    url: `${COURSE_BASE}/computing-meng/`,
  },
  {
    id: "eee",
    name: "Electrical and Electronic Engineering (including Electronic and Information Engineering)",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Physics.",
    interviews: "yes",
    interview:
      "An online interview of about 20 to 30 minutes with a member of academic staff (the department page says 20 to 25, the 2027 course page 25 to 30): a conversation that mixes problem solving with your motivation.",
    url: `${COURSE_BASE}/electrical-electronic-engineering-meng/`,
  },
  {
    id: "aeronautics",
    name: "Aeronautical Engineering",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Physics.",
    interviews: "yes",
    interview:
      "One online interview of about 25 to 30 minutes, usually scheduled after the ESAT, with roughly a week's notice.",
    url: `${COURSE_BASE}/aeronautical-engineering/`,
  },
  {
    id: "mechanical",
    name: "Mechanical Engineering",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Physics.",
    interviews: "yes",
    interview:
      "An online interview of 25 to 30 minutes with a member of academic staff, held on Wednesday afternoons between November and March, covering your personal statement and some maths and physics.",
    url: `${COURSE_BASE}/mechanical-engineering/`,
  },
  {
    id: "design",
    name: "Design Engineering",
    test: "esat",
    testDetail: "Two modules only: Mathematics 1 and Mathematics 2.",
    interviews: "yes",
    interview:
      "An online interview with questions and problems, typically between November and March. You may show a piece of your own work for up to two minutes.",
    url: `${COURSE_BASE}/design-engineering/`,
  },
  {
    id: "civil",
    name: "Civil Engineering",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Physics.",
    interviews: "recorded",
    interview:
      "No live interview. Applicants are sent an online video submission of about 15 minutes to complete within 48 hours.",
    url: `${COURSE_BASE}/civil-engineering/`,
  },
  {
    id: "chemical",
    name: "Chemical Engineering",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Chemistry.",
    interviews: "sometimes",
    interview:
      "The department says it plans to hold interview days and will publish the details on its course page.",
    url: `${COURSE_BASE}/chemical-engineering/`,
  },
  {
    id: "physics",
    name: "Physics",
    test: "esat",
    testDetail: "Mathematics 1, Mathematics 2 and Physics.",
    interviews: "no",
    interview: "The department does not generally hold interviews.",
    url: `${COURSE_BASE}/physics-bsc/`,
  },
  {
    id: "life-sciences",
    name: "Life Sciences (Biochemistry, Biological Sciences, Biotechnology and related courses)",
    test: "esat",
    testDetail: "Mathematics 1, Chemistry and Biology.",
    interviews: "no",
    interview: "The department does not generally hold interviews.",
    url: "https://www.imperial.ac.uk/study/apply/undergraduate/process/admissions-tests/esat/",
  },
  {
    id: "bioengineering",
    name: "Bioengineering (Biomedical Engineering, Molecular Bioengineering)",
    test: "none",
    testDetail: "No admissions test.",
    interviews: "sometimes",
    interview: "You may be invited to an online interview.",
    url: `${COURSE_BASE}/biomedical-engineering/`,
  },
  {
    id: "chemistry",
    name: "Chemistry",
    test: "none",
    testDetail: "No admissions test.",
    interviews: "yes",
    interview:
      "An online academic interview that starts from your personal statement and moves to unfamiliar problems. Decisions are sent after all interviews are complete, by early March.",
    url: `${COURSE_BASE}/chemistry-msci/`,
  },
  {
    id: "materials",
    name: "Materials Science and Engineering",
    test: "none",
    testDetail: "No admissions test.",
    interviews: "yes",
    interview:
      "An applicant day, held on Wednesdays between November and March, which includes a 30 minute one-to-one interview with a lecturer.",
    url: `${COURSE_BASE}/materials-science-engineering-meng/`,
  },
  {
    id: "medicine",
    name: "Medicine",
    test: "ucat",
    testDetail: "The UCAT is sat between July and September, before you apply.",
    interviews: "yes",
    interview:
      "Multiple mini interviews. Invitations go out on a rolling basis from December and the interviews run through January and February.",
    url: `${COURSE_BASE}/medicine/`,
  },
];

export const INTERVIEW_LABELS: Record<ImperialCourse["interviews"], string> = {
  yes: "Interview",
  sometimes: "Sometimes",
  recorded: "Recorded video",
  no: "No interview",
};

export interface TimelineEvent {
  id: string;
  /** ISO date, the first day when the event spans several. */
  date: string;
  /** ISO date of the last day, for a window. */
  endDate?: string;
  title: string;
  detail: string;
  /** The body whose page states the date. */
  source: "UAT-UK" | "UCAS" | "Imperial";
  url: string;
}

/**
 * The 2027 entry cycle, in order. Times are UK time. A date that has passed
 * stays in the list: an applicant who sat the October test still needs to
 * know when its results arrive.
 */
export const IMPERIAL_TIMELINE: TimelineEvent[] = [
  {
    id: "oct-sitting",
    date: "2026-10-12",
    endDate: "2026-10-16",
    title: "First TMUA and ESAT sitting",
    detail:
      "The October test window. Imperial accepts either sitting, and you can sit each test only once in a cycle.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "ucas-october",
    date: "2026-10-15",
    title: "UCAS deadline for Medicine",
    detail:
      "18:00. The earlier UCAS deadline, which covers Medicine at Imperial and all courses at Oxford and Cambridge.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasDates,
  },
  {
    id: "oct-results",
    date: "2026-11-16",
    title: "October test results released",
    detail:
      "Scores for the October sitting appear in your UAT-UK account. Universities receive them directly.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "jan-access",
    date: "2026-12-07",
    title: "Access arrangements deadline for the January sitting",
    detail: "18:00. Apply before this if you need extra time or other adjustments in the test.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "jan-bursary",
    date: "2026-12-14",
    title: "Bursary deadline for the January sitting",
    detail:
      "18:00. The bursary covers the whole test fee for eligible UK candidates, and it has to be approved before you book.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatBursary,
  },
  {
    id: "jan-booking",
    date: "2026-12-21",
    title: "Booking closes for the January sitting",
    detail: "18:00. After this you cannot book the TMUA or ESAT for 2027 entry.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "jan-sitting",
    date: "2027-01-04",
    endDate: "2027-01-08",
    title: "Second TMUA and ESAT sitting",
    detail: "The last test window for 2027 entry.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "ucas-january",
    date: "2027-01-13",
    title: "UCAS equal consideration deadline",
    detail:
      "18:00. Applications received by this time are guaranteed equal consideration. Your personal statement has to be finished by now.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasDates,
  },
  {
    id: "jan-results",
    date: "2027-02-08",
    title: "January test results released",
    detail: "Scores for the January sitting appear in your UAT-UK account.",
    source: "UAT-UK",
    url: OFFICIAL_LINKS.uatDates,
  },
  {
    id: "ucas-extra",
    date: "2027-02-25",
    title: "UCAS Extra opens",
    detail:
      "If you have used all five choices and hold no offers, Extra lets you add one more choice at a time.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasDates,
  },
  {
    id: "imperial-decisions",
    date: "2027-03-31",
    title: "Imperial aims to have made its decisions",
    detail:
      "Departments make decisions right up to the end of March, so applying in October does not mean hearing early.",
    source: "Imperial",
    url: OFFICIAL_LINKS.imperialDeadlines,
  },
  {
    id: "reply-may",
    date: "2027-05-05",
    title: "Reply deadline, if all your decisions arrived by 31 March",
    detail: "Choose your firm and insurance offers in UCAS by this date.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasReplies,
  },
  {
    id: "reply-june",
    date: "2027-06-02",
    title: "Reply deadline, if all your decisions arrived by 12 May",
    detail: "The later reply date, for applicants whose last decision came after 31 March.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasReplies,
  },
  {
    id: "clearing",
    date: "2027-07-02",
    title: "Clearing opens",
    detail:
      "For applicants without a place. Applications sent after 30 June go straight into Clearing.",
    source: "UCAS",
    url: OFFICIAL_LINKS.ucasDates,
  },
];

/** The next event on or after `today` (an ISO date), or null once the cycle is over. */
export function nextTimelineEvent(
  today: string,
  events: TimelineEvent[] = IMPERIAL_TIMELINE,
): TimelineEvent | null {
  return events.find((event) => (event.endDate ?? event.date) >= today) ?? null;
}

/** Whether an event is wholly in the past on `today`. */
export function isPastEvent(event: TimelineEvent, today: string): boolean {
  return (event.endDate ?? event.date) < today;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "13 January 2027", or "4 to 8 January 2027" for a window inside one month. */
export function formatEventDate(event: Pick<TimelineEvent, "date" | "endDate">): string {
  const [year, month, day] = event.date.split("-").map(Number);
  const start = `${day} ${MONTHS[month - 1]} ${year}`;
  if (!event.endDate) return start;
  const [endYear, endMonth, endDay] = event.endDate.split("-").map(Number);
  if (endYear === year && endMonth === month)
    return `${day} to ${endDay} ${MONTHS[month - 1]} ${year}`;
  return `${start} to ${endDay} ${MONTHS[endMonth - 1]} ${endYear}`;
}

/** "10 November 2026", for the "last checked" line. */
export function formatIsoDate(iso: string): string {
  return formatEventDate({ date: iso });
}

export interface TestPaper {
  name: string;
  questions: number;
  minutes: number;
  content: string;
}

export interface AdmissionsTest {
  id: "tmua" | "esat";
  name: string;
  fullName: string;
  /** Who at Imperial sits it. */
  whoSitsIt: string;
  papers: TestPaper[];
  /** Short facts that hold for every paper or module. */
  rules: string[];
  scoring: string;
  url: string;
}

export const ADMISSIONS_TESTS: AdmissionsTest[] = [
  {
    id: "tmua",
    name: "TMUA",
    fullName: "Test of Mathematics for University Admission",
    whoSitsIt:
      "Economics, Finance and Data Science, Mathematics, Computing, and Mathematics and Computer Science.",
    papers: [
      {
        name: "Paper 1: Applications of Mathematical Knowledge",
        questions: 20,
        minutes: 75,
        content:
          "AS-level pure maths (algebra and functions, sequences and series, coordinate geometry, trigonometry, exponentials and logarithms, differentiation, integration, graphs) and Higher GCSE maths, applied to unfamiliar problems.",
      },
      {
        name: "Paper 2: Mathematical Reasoning",
        questions: 20,
        minutes: 75,
        content:
          "The same maths, plus the logic of arguments (if and only if, converse and contrapositive, necessary and sufficient, for all and there exists, negation), proof, and spotting the error in a proof.",
      },
    ],
    rules: [
      "Two papers taken one after the other on a computer at a test centre: 2 hours 30 minutes in all.",
      "Multiple choice, about 3 minutes 45 seconds a question.",
      "No calculator and no formula booklet.",
      "Every question carries the same weight and nothing is deducted for a wrong answer, so answer all of them.",
    ],
    scoring:
      "One overall score from 1.0 to 9.0. Imperial says there are no pass marks or grade boundaries: the score is read alongside the rest of your application. You can sit the test only once in a cycle.",
    url: OFFICIAL_LINKS.uatTmua,
  },
  {
    id: "esat",
    name: "ESAT",
    fullName: "Engineering and Science Admissions Test",
    whoSitsIt:
      "Aeronautics, Chemical, Civil, Design, Electrical and Mechanical Engineering, Physics and Life Sciences. Your department fixes the modules.",
    papers: [
      {
        name: "Mathematics 1",
        questions: 27,
        minutes: 40,
        content:
          "Higher GCSE maths: number, ratio and proportion, algebra, geometry, statistics and probability. Every other module assumes it.",
      },
      {
        name: "Mathematics 2",
        questions: 27,
        minutes: 40,
        content: "AS-level pure maths, the same content list as TMUA Paper 1.",
      },
      {
        name: "Physics",
        questions: 27,
        minutes: 40,
        content:
          "Electricity, magnetism, mechanics, thermal physics, matter, waves and radioactivity.",
      },
      {
        name: "Chemistry",
        questions: 27,
        minutes: 40,
        content:
          "Atomic structure, bonding, quantitative chemistry, redox, rates, energetics, organic chemistry and the rest of the published list.",
      },
      {
        name: "Biology",
        questions: 27,
        minutes: 40,
        content:
          "Cells, inheritance, DNA and gene technologies, enzymes, physiology and ecosystems.",
      },
    ],
    rules: [
      "Most courses ask for Mathematics 1 and two more modules, each timed separately: two hours for three modules.",
      "Multiple choice, about 90 seconds a question.",
      "No calculator.",
      "One mark for each correct answer and nothing deducted for a wrong one, so answer all of them.",
      "You cannot change modules on the day, so book the ones your course lists.",
    ],
    scoring:
      "Each module is scored separately from 1.0 to 9.0. Imperial says there are no pass marks or grade boundaries. You can sit the test only once in a cycle.",
    url: OFFICIAL_LINKS.uatEsat,
  },
];

/** What a sitting costs, as UAT-UK lists it for the 2027 entry cycle. */
export const TEST_FEE = {
  uk: "£78",
  elsewhere: "£133",
  note: "The fee depends on where you sit the test, not where you live. A bursary covers the whole fee for eligible UK candidates and has to be approved before you book.",
} as const;

export interface DrillForTests {
  name: string;
  to: string;
  /** What the drill does train that the tests use. */
  trains: string;
  /** What it leaves out, said plainly. */
  doesNotCover: string;
  tests: ("tmua" | "esat")[];
}

/**
 * TMUA Logic and Proof is built for the TMUA's logic content. The site's
 * other drills were built for employers' online assessments, not for these
 * tests: they train the speed and the reasoning underneath, none of them
 * teaches the syllabus, and the page says so before it lists them.
 */
export const DRILLS_FOR_TESTS: DrillForTests[] = [
  {
    name: "TMUA Logic and Proof",
    to: "/tmua-logic",
    trains:
      "The logic content of TMUA Paper 2, item by item: counterexamples, necessary and sufficient conditions, converse and contrapositive, if and only if, negation, equivalent statements and errors in proofs.",
    doesNotCover:
      "Paper 1, the algebra and calculus in Paper 2, and the longer mixed items the real paper sets. It is practice for one part of the test, not a mock paper.",
    tests: ["tmua"],
  },
  {
    name: "Mental Maths",
    to: "/mental-maths",
    trains:
      "Fast, accurate arithmetic with no calculator: products, decimals, fractions and percentages. Both tests ban calculators, and slow arithmetic is where the time goes.",
    doesNotCover: "Algebra, calculus or anything else on the syllabus.",
    tests: ["tmua", "esat"],
  },
  {
    name: "Fast Fractions",
    to: "/fast-fractions",
    trains:
      "Moving between fractions and decimals without thinking, which the number and ratio questions lean on.",
    doesNotCover: "Problem solving: it is a fluency drill and nothing more.",
    tests: ["tmua", "esat"],
  },
  {
    name: "Sequences",
    to: "/sequences",
    trains: "Spotting the rule behind a run of numbers quickly.",
    doesNotCover:
      "The sequences and series content itself: nth terms, arithmetic and geometric series, and the binomial expansion.",
    tests: ["tmua", "esat"],
  },
  {
    name: "Numerical Reasoning",
    to: "/numerical-reasoning",
    trains:
      "Reading a table carefully under time pressure, choosing the right base for a percentage, and estimating to rule options out.",
    doesNotCover: "Maths beyond GCSE number work. The questions are business tables.",
    tests: ["esat", "tmua"],
  },
  {
    name: "Logical Statements",
    to: "/logical-statements",
    trains:
      "Careful reading of statements with all, some and none, and deciding what must follow from them.",
    doesNotCover:
      "TMUA Paper 2's own logic: converse and contrapositive, necessary and sufficient conditions, negation, and finding the error in a proof. TMUA Logic and Proof covers those.",
    tests: ["tmua"],
  },
  {
    name: "Probability",
    to: "/probability",
    trains: "Quick probability with dice, cards and conditional questions.",
    doesNotCover:
      "It goes beyond the GCSE probability the tests set, in the style of trading interviews, and it takes a mark off for a wrong answer, which the tests do not.",
    tests: ["tmua", "esat"],
  },
  {
    name: "Fermi Estimation",
    to: "/fermi",
    trains:
      "Estimating with round numbers and powers of ten, which is how you check an answer when there is no calculator.",
    doesNotCover: "Any test content. It is more use for the interview than for the tests.",
    tests: ["esat", "tmua"],
  },
];

/**
 * The facts for an EFDS applicant, each read from Imperial's own pages on
 * LAST_CHECKED and linked to it. Where the founder's own guide (written for
 * the 2024/25 cycle) gave an impression, such as a TMUA score that "should"
 * get an interview, Imperial's wording is used instead: it says there is no
 * minimum, and the site does not invent one.
 */
export interface EfdsFact {
  label: string;
  text: string;
  url: string;
}

const EFDS_COURSE_2027 = `${COURSE_BASE}/economics-finance-data-science/`;

export const EFDS_FACTS: EfdsFact[] = [
  {
    label: "Grades",
    text: "A*AA at minimum, including an A* in Mathematics; the typical offer is A*AA or A*A*A. IB: 39 points, with 7 in Mathematics and 6 in two other subjects at Higher Level.",
    url: EFDS_COURSE_2027,
  },
  {
    label: "Subjects",
    text: "Maths is the only required subject. Further Maths and Economics are useful but not required, a fourth A-level gives no advantage, and Further Maths does not replace the A* in Maths.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: "GCSEs",
    text: "There is no specific GCSE requirement. Imperial does look at GCSEs, but says strong A-level results matter more and that weaker GCSEs should not put you off.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: "Personal statement",
    text: "The ideal statement shows curiosity about how economics, finance and data science fit together, but Imperial says convincing evidence of interest in economics, finance, or the two combined is also acceptable.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: "TMUA",
    text: "Required, ideally in October. There is no minimum score: a higher score may make an application more competitive, and the whole application is assessed together.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: "Interview",
    text: "Successful candidates are invited to an online interview with an academic, 20 to 30 minutes, about motivation, analytical thinking and communication. No prior knowledge of the subjects is expected.",
    url: EFDS_COURSE_2027,
  },
  {
    label: "Widening participation",
    text: "Home fee applicants who meet Imperial's widening participation criteria and are predicted AAA, including an A in Maths (A-levels or equivalent), are invited to interview automatically.",
    url: OFFICIAL_LINKS.efdsHowToApply,
  },
  {
    label: "Competition",
    text: "13 applications for every place for 2025 entry, as Imperial's course page states.",
    url: EFDS_COURSE_2027,
  },
];

/**
 * How many questions EFDS Interview Practice holds. The bank is server-only,
 * so the pages quote this and the tests hold it to the bank's real count.
 */
export const EFDS_PRACTICE_QUESTION_COUNT = 70;

/**
 * From the founder's own interview, paraphrased from his public guide. One
 * interview, in the 2024/25 cycle: questions differ between interviewers,
 * and nothing here says what anyone else will be asked. The interviewer is
 * never named, and the practice bank deliberately does not repeat this
 * problem or its follow-ups (the test holds that).
 */
export const FOUNDER_INTERVIEW = {
  cycle: "2024/25 cycle",
  shape:
    "Mine started with why EFDS and why Imperial, then one open problem: whether locking up young offenders makes them more likely to commit crime later. The follow-ups were about prison education, how I would collect the data, judges who differ in how harsh they are, and whether a big sample is enough.",
  prepTime:
    "Locking in for around two weeks should be enough, but take that with a pinch of salt: I had also prepared extensively for an Oxford interview, so it could take you longer or less time.",
  mocks:
    "Mock interviews with current students ended up being the highest-return preparation I did.",
  recording:
    "Every day after the invite, I recorded myself answering questions and reviewed the recordings to improve clarity, structure and confidence.",
} as const;

export const EFDS_FAQS: UniversitiesFaq[] = [
  {
    q: "What grades do I need for Economics, Finance and Data Science?",
    a: "A*AA at minimum, including an A* in Maths, and the typical offer is A*AA or A*A*A (IB 39, with 7 in Maths and 6 in two other Higher Level subjects). Imperial has no specific GCSE requirement and says strong A-levels matter more.",
  },
  {
    q: "Do I need Further Maths or Economics?",
    a: "No. Imperial says both are useful but not required, that a fourth subject gives no advantage, and that Further Maths does not replace an A* in Maths. They do make the first year easier, which is a reason to take them if you enjoy them, not an admissions requirement.",
  },
  {
    q: "Does my personal statement need to cover all three subjects?",
    a: "Showing how economics, finance and data science fit together is ideal, but Imperial says convincing evidence of interest in economics, finance, or the two combined is also acceptable.",
  },
  {
    q: "What TMUA score do I need?",
    a: "Imperial sets no minimum score for this course. A higher score can make an application more competitive, but the whole application is assessed together, so no score guarantees or rules out an interview.",
  },
  {
    q: "Who gets an interview?",
    a: "Imperial invites successful candidates to an online interview with an academic. Home fee applicants who meet Imperial's widening participation criteria and are predicted AAA, including an A in Maths (A-levels or equivalent), are invited automatically; for everyone else the decision is based on the whole application.",
  },
  {
    q: "Are these real interview questions?",
    a: "No. Every question here is original, written to match the format Imperial and its students describe. Questions differ between interviewers, and nobody outside the interview knows what you will be asked.",
  },
];

export interface UniversitiesFaq {
  q: string;
  a: string;
}

export const UNIVERSITIES_FAQS: UniversitiesFaq[] = [
  {
    q: "Is simplytk connected to Imperial College London?",
    a: "No. simplytk is an independent site run by a current Imperial student. It is not affiliated with or endorsed by Imperial College London, UAT-UK or UCAS, and nothing here is official guidance. Each fact on this page links to the official page it was read from.",
  },
  {
    q: "Does Imperial interview for every course?",
    a: "No. For 2027 entry, Economics, Finance and Data Science, Medicine, Chemistry, Materials and most engineering departments interview, Civil Engineering uses a recorded video submission, and Mathematics, Physics and Life Sciences do not routinely interview. The course finder on the Universities page has each department's own description.",
  },
  {
    q: "What TMUA or ESAT score do I need for Imperial?",
    a: "Imperial says there are no pass marks or grade boundaries for either test. The score is read alongside your grades, personal statement and reference. Imperial publishes a dashboard of last cycle's scores by outcome, and says it is not a guide to future cycles.",
  },
  {
    q: "Do I need to pay for test preparation?",
    a: "No. UAT-UK, which runs the TMUA and ESAT, says the free materials it publishes are all you need: the specification, notes, past papers with worked answers and two practice tests on the real test software. It does not endorse any paid preparation, including this site. The drills here train speed and reasoning, and are free.",
  },
  {
    q: "Are the interview practice questions real Imperial interview questions?",
    a: "No. They are original practice questions, written to match what Imperial and its students have published about the format: a conversation about your motivation, then an open problem for Economics, Finance and Data Science, or maths and physics problems for engineering, where how you reason matters as much as the answer. Nobody outside the interview knows what you will be asked.",
  },
  {
    q: "Is this free?",
    a: "Yes. The guide to applying and the tests guide are free to read. The drills and the interview practice are free with an account, with the same daily limits as every other tool on the site.",
  },
];

/* -------------------------------------------------------------------------
 * Engineering interviews: Electrical and Electronic (with Electronic and
 * Information), Aeronautical and Mechanical Engineering, 2027 entry.
 * ---------------------------------------------------------------------- */

/** The number of questions in the engineering bank; a test keeps it honest. */
export const ENGINEERING_PRACTICE_QUESTION_COUNT = 48;

export interface EngineeringDepartment {
  id: "eee" | "aeronautics" | "mechanical";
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
    id: "eee",
    name: "Electrical and Electronic Engineering, and Electronic and Information Engineering",
    length:
      "About 20 to 30 minutes, one to one, online with one of the academic staff. The department page says 20 to 25 minutes and the 2027 course pages say 25 to 30.",
    looksFor:
      'The department aims for "more of a conversation". You will be asked questions "to understand your thought process and to see how you solve problems", and about your motivation for the course.',
    advice:
      "Be ready to explain why this course and why Imperial, to talk about teamwork and how you have used your time, to be asked about your personal statement, and to discuss an Extended Project if you are doing one. No formal clothes are expected.",
    focusModules: ["eng-circuits", "eng-energy", "eng-mechanics"],
    url: OFFICIAL_LINKS.eeeInterviews,
  },
  {
    id: "aeronautics",
    name: "Aeronautical Engineering",
    length:
      "About 25 to 30 minutes, online, with one of the academic staff, for applicants invited on their ESAT and UCAS application together. Interviews are usually scheduled in November and February, with about a week's notice.",
    looksFor:
      'Your motivation and suitability, then "critical thinking, problem-solving skills, communication skills and coachability", typically through "a mathematics, physics or engineering question". The department says it wants to see whether you can absorb new content, approach a problem from more than one side and respond to counter questions.',
    advice:
      "Talk through how you solve the problem, stating your assumptions and why you chose an approach. The department suggests the STAR method (Situation, Task, Action, Result) for motivation answers, practice interviews with friends, family and teachers, and recording yourself.",
    focusModules: ["eng-flight", "eng-mechanics", "eng-energy"],
    url: OFFICIAL_LINKS.aeroProcedure,
  },
  {
    id: "mechanical",
    name: "Mechanical Engineering",
    length:
      "25 to 30 minutes, online, with a member of academic staff, on Wednesday afternoons between November and March, with at least two weeks' notice where possible.",
    looksFor:
      'The department will "try to assess your potential": it may ask about things in your personal statement, "some maths and physics", and "explore your ability to think like an engineer". It wants to know about your interest in engineering.',
    advice:
      "Tell the department in your personal statement what you have done to find out about mechanical engineering, such as work placements, industrial visits, projects or hobbies, and be ready to talk about each one.",
    focusModules: ["eng-mechanics", "eng-design", "eng-energy"],
    url: `${COURSE_BASE}/mechanical-engineering/`,
  },
];

export const ENGINEERING_FAQS: UniversitiesFaq[] = [
  {
    q: "Do I need Further Maths for an Imperial engineering interview?",
    a: "No. Electrical and Electronic Engineering says applicants without Further Maths are considered equally and will not be disadvantaged, Aeronautics says it is recommended but not essential, and the Mechanical Engineering course page does not ask for it. Every practice question here uses only AS or first-year A-level Maths and Physics, and gives any other formula it needs.",
  },
  {
    q: "What maths and physics should I revise?",
    a: "No department publishes a list for the interview. The closest guide is the ESAT Mathematics 1, Mathematics 2 and Physics specification, which all three require: forces and motion, energy and power, circuits, pressure and density, graphs and rates of change. Interviews start in November of Year 13, so second-year topics may not have been taught yet.",
  },
  {
    q: "Are these real Imperial engineering interview questions?",
    a: "No. None of the departments publishes sample technical questions, and nobody outside the interview knows what you will be asked. These are original practice problems written to match what each department says it assesses: how you think through a problem, whether you can take a hint and adapt, and why you want to study engineering.",
  },
  {
    q: "What if I get stuck in the interview?",
    a: "Say what you know and where you are stuck. Aeronautics says it assesses coachability, whether you can respond to counter questions and new ideas, so taking a hint well counts in your favour. Each practice question has a hint for the same reason: use it, then finish the problem.",
  },
  {
    q: "How is my answer marked?",
    a: "An AI tutor marks each answer from 1 to 5 against a rubric written for that question. On a calculation, the number has to be right, and stating your assumptions, carrying units and checking that the answer is sensible score higher. It can be wrong, so treat the band as a prompt to think again.",
  },
  {
    q: "Is it free?",
    a: "Yes. All 48 practice questions are free with an account, up to the same daily limit as every other AI tool on the site.",
  },
];
