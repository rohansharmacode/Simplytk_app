/**
 * The words on simplytk.com/personal-statement-guide, copied from the site's
 * src/lib/universities/personal-statement-guide.ts: how to write the
 * three-question UCAS personal statement for a STEM or economics course, and
 * what to read and do beforehand, subject by subject.
 *
 * The format facts (the questions, the limits) are the site's ps-builder.ts
 * values, which the PS Builder marks against, so the guide and the tool agree.
 * Every book and scheme named here is a real, long-standing one; none is an
 * affiliate link and none is required. The guide never offers to write a
 * statement: UCAS screens for copied and generated text.
 */

/** The three UCAS questions, as the site's PS Builder asks them. */
export const PS_QUESTIONS = [
  'Why do you want to study this course or subject?',
  'How have your qualifications and studies helped you to prepare for this course or subject?',
  'What else have you done outside of education to prepare, and why are these experiences useful?',
] as const;

/** The shared limit for all three answers, spaces included. */
export const PS_TOTAL_LIMIT = 4000;

/** The fewest characters UCAS accepts for one answer. */
export const PS_MIN_PER_ANSWER = 350;

/** What each question is asking for, under the question on the guide. */
export const PS_QUESTION_NOTES = [
  "Your reasons, shown through something you did or thought. Not the subject's importance to the world.",
  'What your courses gave you that this degree needs. Not a list of topics or grades.',
  'What you chose to do beyond school, and what each thing changed in how you think.',
] as const;

export interface MethodStep {
  title: string;
  body: string;
}

export const PS_METHOD: MethodStep[] = [
  {
    title: 'Collect before you write',
    body: 'List everything you have read, built, watched, entered or been taught that touches the subject, however small. Next to each, write one thing it made you think that you did not think before. Anything with nothing next to it is not ready to go in.',
  },
  {
    title: 'Pick two or three things and go deep',
    body: 'A statement that names twelve things can only say one line about each, and one line is a list. Choose the few where you can show a question you asked, what you did to answer it and what you now think. Depth on three beats a mention of ten.',
  },
  {
    title: 'Write the thinking, not the event',
    body: 'For each one, spend a sentence on what it was and three on what you did with it: the step you did not follow at first, the claim you disagreed with, the thing you tried next because of it. Readers already know what the book says. They do not know what you made of it.',
  },
  {
    title: 'Let evidence replace adjectives',
    body: "Cut 'passionate', 'fascinated' and 'from a young age'. If the paragraph still shows interest without them, it is working. If it does not, add what you did, not a stronger adjective.",
  },
  {
    title: 'Put each thing under the right question',
    body: 'Question 1 is why this subject. Question 2 is what your courses and school work have given you for it. Question 3 is what you did beyond school. The same book can open question 1 or sit in question 3, but it should not appear in both.',
  },
  {
    title: 'Tie it to the course you are applying for',
    body: 'One statement goes to all five choices, so write for the subject, not one university. Read the first-year modules of each course and make sure what you discuss is something they teach, or leads to it.',
  },
  {
    title: 'Draft long, then cut hard',
    body: "Write past the limit, leave it for a few days, then cut the weakest third. Read it aloud. Ask a teacher who knows the subject to mark what they do not believe. Every sentence that could appear in someone else's statement should go.",
  },
];

/** The same experience written twice: once as a list, once as analysis. */
export const PS_DEPTH_EXAMPLE = {
  listing:
    'I read Structures by J. E. Gordon, which taught me about stress and strain, and I attended an engineering taster day where we built bridges. I also enjoy my Physics and Maths A-levels.',
  analysing:
    "Gordon's account of why cracks spread made me doubt the bridge I had built at a taster day, which failed at a glued joint long before the balsa itself broke. I rebuilt it with the joints lapped rather than butted, loaded both with the same water bottles and found the second held almost three times as much. I had assumed the material set the limit; in the structures I can actually build, the joints set it.",
  why: 'The second version is one experience, not three. It shows a question, a test and a changed mind, and a reader can see how this person would behave in a lab. It also happens to be shorter than three paragraphs that each list something.',
};

export const PS_DO: string[] = [
  "Open with something specific you did or thought, not a statement about the subject's importance.",
  'Name the exact idea, chapter, problem or result you are talking about.',
  'Say what you found hard, and what you did about it.',
  'Use question 2 for what your A-levels gave you that the course needs, such as proof, modelling or lab method, with one example.',
  'Keep every answer above the minimum and the whole thing under the limit, counting spaces.',
  'Write it yourself, in your own voice, over several weeks.',
];

export const PS_DONT: string[] = [
  'Do not start with a quotation, a childhood memory or a dictionary definition.',
  'Do not list books, courses or prizes without saying what you took from each.',
  'Do not name one university or one course title: all five choices read the same text.',
  'Do not repeat your grades or subjects, which are elsewhere on the form.',
  'Do not claim to have read something you could not discuss for five minutes at an interview.',
  'Do not paste in text written by someone else or by an AI tool. UCAS runs every statement through similarity checks and tells the universities what it finds.',
];

export interface TimelineStage {
  when: string;
  what: string;
}

export const PS_TIMELINE: TimelineStage[] = [
  {
    when: 'Spring and summer of Year 12',
    what: 'Read, build and enter things. This is the only stage that cannot be done later, because the statement can only describe what has happened.',
  },
  {
    when: 'June and July',
    what: 'Make the list with a thought next to each item. Choose the two or three to go deep on. Draft question 1.',
  },
  {
    when: 'August',
    what: 'Draft all three answers, long. Leave them for a week.',
  },
  {
    when: 'September',
    what: 'Cut to the limit. Get one subject teacher and one other reader to mark what they do not believe. Redraft.',
  },
  {
    when: 'Before your deadline',
    what: 'Medicine, and every course at Oxford and Cambridge, has the earlier October UCAS deadline; everything else has the January one. Schools set their own internal deadlines weeks earlier, so ask for yours.',
  },
];

export interface MistakeFix {
  mistake: string;
  fix: string;
}

export const PS_MISTAKES: MistakeFix[] = [
  {
    mistake: 'It reads like a CV.',
    fix: 'Delete half the items and triple the words on the ones that stay.',
  },
  {
    mistake: 'Question 2 is a list of A-level topics.',
    fix: 'Choose one piece of school work and show the skill it built that the degree needs.',
  },
  {
    mistake: 'The three answers could be by three people.',
    fix: 'Universities receive them as one document. Read them in a row and make one thread run through all three.',
  },
  {
    mistake: 'It explains the subject to the reader.',
    fix: 'The reader teaches the subject. Replace explanation with what you did or questioned.',
  },
  {
    mistake: 'An answer is under the minimum.',
    fix: 'UCAS will not accept it. Move material between answers rather than padding one.',
  },
  {
    mistake: "Every sentence starts with 'I'.",
    fix: 'Start some with the idea, the problem or the result instead.',
  },
];

export interface SubjectGuide {
  id: string;
  name: string;
  /** The Imperial courses this covers, as plain description. */
  courses: string;
  /** What a strong statement in the subject tends to be about. */
  writeAbout: string[];
  reading: { title: string; author: string; why: string }[];
  /** Competitions, schemes and free resources, by their own names. */
  beyondSchool: string[];
  projects: string[];
}

export const PS_SUBJECTS: SubjectGuide[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    courses: 'Mathematics and its joint degrees',
    writeAbout: [
      'A proof you worked through until you could reproduce it, and the step that would not go in at first.',
      'A problem you could not do, what you tried, and what finally worked.',
      'An idea beyond the A-level course that you met, such as groups, countability or modular arithmetic, and one consequence you checked yourself.',
    ],
    reading: [
      {
        title: 'How to Think Like a Mathematician',
        author: 'Kevin Houston',
        why: 'What university mathematics asks of you: definitions, proof and how to read both.',
      },
      {
        title: 'How to Solve It',
        author: 'George Pólya',
        why: 'A method for attacking a problem you do not know how to start.',
      },
      {
        title: 'The Music of the Primes',
        author: 'Marcus du Sautoy',
        why: 'The Riemann hypothesis as a story, with enough mathematics to follow up.',
      },
      {
        title: "Fermat's Last Theorem",
        author: 'Simon Singh',
        why: 'How a proof is actually found, including the wrong turns.',
      },
    ],
    beyondSchool: [
      'UKMT Senior Mathematical Challenge and the British Mathematical Olympiad',
      'The STEP Support Programme from the University of Cambridge, free and useful whether or not you sit STEP',
      "NRICH's problems for ages 16 to 18",
      '3Blue1Brown and Numberphile for ideas to chase, not to cite',
    ],
    projects: [
      'Take one olympiad problem you could not do, and write up three failed approaches and the one that works.',
      'Prove a result you have only ever been told, such as the irrationality of √2 or the formula for the sum of squares, in two different ways and compare them.',
    ],
  },
  {
    id: 'computing',
    name: 'Computing',
    courses: 'Computing, and Mathematics and Computer Science',
    writeAbout: [
      'Something you built, the design decision you got wrong first, and what you changed.',
      'An algorithm you implemented and then made faster, with how you measured it.',
      'A question about what computers can and cannot do that a book or course raised for you.',
    ],
    reading: [
      {
        title: 'Code: The Hidden Language of Computer Hardware and Software',
        author: 'Charles Petzold',
        why: 'Builds a computer from switches upward, so nothing above it is magic.',
      },
      {
        title: 'Algorithms to Live By',
        author: 'Brian Christian and Tom Griffiths',
        why: 'Classic algorithms through everyday decisions, with pointers to the real theory.',
      },
      {
        title: 'The Pragmatic Programmer',
        author: 'David Thomas and Andrew Hunt',
        why: 'How working software is written and kept working.',
      },
    ],
    beyondSchool: [
      'The British Informatics Olympiad, whose first round is sat in school',
      'Project Euler, for problems where the mathematics and the code both matter',
      "Harvard's CS50, free online",
      'Advent of Code each December',
    ],
    projects: [
      'Write the same program twice with different data structures and measure where each wins.',
      'Build a small interpreter, solver or simulation, and write up one bug that took a day to find.',
    ],
  },
  {
    id: 'engineering',
    name: 'Engineering',
    courses: 'Aeronautics and Chemical, Civil, Design, Electrical and Mechanical Engineering',
    writeAbout: [
      'Something you made that failed, why it failed, and what the second version did differently.',
      'A real structure, machine or system you investigated, and the trade-off its designers faced.',
      'A piece of A-level maths or physics you used on a problem nobody set you.',
    ],
    reading: [
      {
        title: "Structures: Or Why Things Don't Fall Down",
        author: 'J. E. Gordon',
        why: 'Stress, strain and failure in buildings, boats and bones, with very little algebra.',
      },
      {
        title: 'To Engineer Is Human',
        author: 'Henry Petroski',
        why: 'Why failure is how engineering learns, through real collapses.',
      },
      {
        title: 'Sustainable Energy: Without the Hot Air',
        author: 'David MacKay',
        why: 'Energy policy done with estimates you can check yourself. Free online.',
      },
    ],
    beyondSchool: [
      'Isaac Physics, free, for the problem solving every engineering course assumes',
      'The Arkwright Engineering Scholarship, applied for in Year 11',
      'Industrial Cadets and the Engineering Education Scheme, which pair schools with firms',
      'A Headstart or Inspire course from the EDT',
    ],
    projects: [
      'Design, build and test something to a number: a bridge to a load, a glider to a distance, a circuit to a tolerance. Report the number you got.',
      'Estimate something about a real system from first principles, then find the true figure and explain the gap.',
    ],
  },
  {
    id: 'physics',
    name: 'Physics',
    courses: 'Physics and Physics with Theoretical Physics',
    writeAbout: [
      'A result you derived yourself instead of looking up, and where your first attempt went wrong.',
      'An experiment you ran, the largest source of error, and how you would cut it.',
      'A place where the school model breaks down, and what replaces it.',
    ],
    reading: [
      {
        title: 'Six Easy Pieces',
        author: 'Richard Feynman',
        why: 'Six of the Feynman Lectures chosen for newcomers. The full lectures are free online.',
      },
      {
        title: 'Thinking Physics',
        author: 'Lewis Carroll Epstein',
        why: 'Conceptual puzzles that expose what you only think you understand.',
      },
      {
        title: 'Seven Brief Lessons on Physics',
        author: 'Carlo Rovelli',
        why: 'A short map of modern physics, good for finding what to read next.',
      },
    ],
    beyondSchool: [
      'Isaac Physics, free, with problems from GCSE to first-year university level',
      "The British Physics Olympiad's Senior Physics Challenge and Round 1 paper",
      'Institute of Physics public lectures and its student membership',
    ],
    projects: [
      'Measure a constant, such as g or the speed of sound, three different ways with what you have at home and compare the uncertainties.',
      'Write a simulation of something you cannot solve by hand, such as a pendulum at large angles, and check it against the case you can solve.',
    ],
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    courses: 'Chemistry and its joint degrees',
    writeAbout: [
      'A mechanism or trend you can now explain from bonding and energetics instead of remembering.',
      'A practical where the yield or result surprised you, and your explanation.',
      'A material, drug or process whose chemistry you followed back to first principles.',
    ],
    reading: [
      {
        title: 'Why Chemical Reactions Happen',
        author: 'James Keeler and Peter Wothers',
        why: 'The bridge from A-level rules to university explanations.',
      },
      {
        title: 'Periodic Tales',
        author: 'Hugh Aldersey-Williams',
        why: 'The elements through their history and uses.',
      },
      {
        title: 'The Disappearing Spoon',
        author: 'Sam Kean',
        why: 'The periodic table told through the people who filled it in.',
      },
    ],
    beyondSchool: [
      "The Royal Society of Chemistry's UK Chemistry Olympiad",
      'The Cambridge Chemistry Challenge for Year 12',
      'RSC ChemNet events and Chemistry World magazine',
    ],
    projects: [
      'Take one reaction from your course and work out, from data book values, whether and why it should go.',
      'Investigate a rate at home, safely, with a variable you control, and fit the result to an order of reaction.',
    ],
  },
  {
    id: 'life-sciences',
    name: 'Life sciences',
    courses: 'Biological Sciences, Biochemistry and Biotechnology',
    writeAbout: [
      'A paper or article whose method you examined, including what its data cannot show.',
      'An experiment or field study you designed, and what you would change.',
      'A mechanism, such as an enzyme, a signalling pathway or a selection pressure, that you followed further than the syllabus.',
    ],
    reading: [
      {
        title: 'Life Ascending',
        author: 'Nick Lane',
        why: 'Ten inventions of evolution, each argued from the biochemistry.',
      },
      {
        title: 'The Selfish Gene',
        author: 'Richard Dawkins',
        why: 'The gene-centred view of selection. Worth reading critically.',
      },
      {
        title: 'The Gene: An Intimate History',
        author: 'Siddhartha Mukherjee',
        why: 'Genetics from Mendel to gene editing, with the ethics alongside.',
      },
    ],
    beyondSchool: [
      'The British Biology Olympiad and the Intermediate Biology Olympiad from the Royal Society of Biology',
      'Nuffield Research Placements in the summer of Year 12',
      'News and comment pieces in Nature and New Scientist, read for their methods',
    ],
    projects: [
      'Design and run a small sampling study, state its limits, and say what sample would settle the question.',
      'Take a published data set and test one claim made about it yourself.',
    ],
  },
  {
    id: 'economics',
    name: 'Economics, finance and data',
    courses: 'Economics, Finance and Data Science',
    writeAbout: [
      'A question about prices, incentives or policy that you tried to answer with real data.',
      'A model from your course, where it predicted well and where it failed.',
      'A piece of mathematics or statistics you used to check a claim you had read.',
    ],
    reading: [
      {
        title: 'The Undercover Economist',
        author: 'Tim Harford',
        why: 'How economists reason about everyday prices.',
      },
      {
        title: 'Poor Economics',
        author: 'Abhijit Banerjee and Esther Duflo',
        why: 'Policy questions settled by experiment, and what the experiments could not settle.',
      },
      {
        title: 'Naked Statistics',
        author: 'Charles Wheelan',
        why: 'What the numbers in an argument can and cannot support.',
      },
      {
        title: 'Thinking, Fast and Slow',
        author: 'Daniel Kahneman',
        why: 'Where people depart from the rational model. Some of its studies have not replicated, which is itself worth writing about.',
      },
    ],
    beyondSchool: [
      "The Royal Economic Society's Young Economist of the Year essay competition",
      'Office for National Statistics and Bank of England data, both free to download',
      "Marginal Revolution University's free courses",
      'The Financial Times, free to schools that register',
    ],
    projects: [
      'Download a public data set, ask one question of it, and write up what the data shows and what it cannot.',
      'Take a headline claim about the economy and trace it to its source figures.',
    ],
  },
];

/** The subject guide for an id, or the first subject for one that is not known. */
export function psSubject(id: string): SubjectGuide {
  return PS_SUBJECTS.find((subject) => subject.id === id) ?? PS_SUBJECTS[0];
}

export const PS_GUIDE_FAQS: { q: string; a: string }[] = [
  {
    q: 'How long is the UCAS personal statement now?',
    a: 'It is three questions with one shared limit of 4,000 characters including spaces, and each answer must be at least 350 characters. You choose how to divide the rest.',
  },
  {
    q: 'Do universities read the three answers separately?',
    a: "No. They receive them as one document and read them as one statement, so the answers should not repeat each other and should read as one person's argument.",
  },
  {
    q: 'Should I mention a university by name?',
    a: 'No. The same statement goes to all of your choices, so write about the subject.',
  },
  {
    q: 'Can I use AI to write it?',
    a: 'Use it, at most, to question a draft you wrote. UCAS screens statements for similarity to other text and reports what it finds to your universities, and a statement in a voice that is not yours is easy to spot at interview.',
  },
];
