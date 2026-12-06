import type { Guide } from "./data";

/**
 * The how-to guides: a plan in numbered steps, each step pointing at the
 * free tool on the site that does it, then the explanation and the common
 * questions. Kept apart from the explainer guides in guides.ts only to keep
 * each file readable; GUIDES joins the two lists and every page, the
 * sitemap and the assistant read them as one.
 *
 * No statistics here that the site cannot stand behind: dates are stated as
 * the pattern of recent cycles, and anything a firm, a university or an exam
 * board sets for itself is pointed back to that source.
 */
export const HOW_TO_GUIDES: Guide[] = [
  {
    slug: "spring-week-timeline",
    group: "internships",
    title: "Spring week timeline: a month-by-month plan for first years",
    metaTitle: "Spring Week Timeline: A Month-by-Month Plan",
    description:
      "What to do each month from the summer before university to the week itself: CV, alerts, applying in the first days, online tests, video interviews and the assessment at the end of the week.",
    answer:
      "Get your CV and your answers ready over the summer, apply to each spring week in the first few days after it opens (mostly September and October), do the online tests within a day or two of each application, and prepare for video interviews from October. The weeks themselves run in late March and April, and most end with an assessment for the next summer's internship.",
    steps: [
      {
        title: "June to August: get the CV to one page",
        body: "One page, education first, then experience written as what you did and what came of it. School-age jobs, societies and projects all count. Run it through the CV rater against a spring week, fix what it flags, and keep that version as your master.",
        link: { label: "Rate your CV free", to: "/cv-rater" },
      },
      {
        title: "August: know when each firm opens",
        body: "Most firms open within a week or two of the date they opened last cycle. Look up the firms you care about, note last year's dates, and turn on alerts so the opening reaches you rather than the other way round.",
        link: { label: "See expected opening dates", to: "/expected-openings" },
      },
      {
        title: "August: set alerts for spring weeks",
        body: "Choose spring weeks and the sectors you want. The alert emails you when a matching programme goes live, which is what makes applying in the first days possible.",
        link: { label: "Set up your alerts", to: "/dashboard/alerts" },
      },
      {
        title: "September and October: apply in the first days",
        body: "Banks and consultancies review on a rolling basis and close when they have enough strong candidates, often well before the published deadline. Have a short answer to why this firm and why this division that you can adapt in under an hour.",
        link: { label: "Open spring weeks right now", to: "/internship-tracker/spring-weeks" },
      },
      {
        title: "Within days of applying: the online tests",
        body: "Most firms send a test soon after you apply, and the invitation usually has a deadline of a few days. Find which test each firm uses and practise that format before you apply, not after the invitation arrives.",
        link: { label: "Find your firm's test", to: "/oa-prep" },
      },
      {
        title: "October to February: video interviews",
        body: "Many firms follow the test with a recorded video interview: a question on screen, some thinking time, then a fixed time to answer on camera. Practise answering out loud to a timer until the format stops feeling strange.",
        link: { label: "Practise a HireVue-style interview", to: "/mock-interview" },
      },
      {
        title: "All cycle: keep one list",
        body: "Track every application, its stage and its next deadline in one place, so a test invitation that lands during exam season is not missed.",
        link: { label: "Track your applications", to: "/dashboard/applications" },
      },
    ],
    sections: [
      {
        heading: "Why the order matters",
        paragraphs: [
          "Each stage of a spring week process arrives faster than students expect. The application form takes an evening, the online test can arrive the next morning, and a video interview can follow within a fortnight. The students who do well across many firms are rarely the ones who work hardest in October; they are the ones who prepared the CV, the test practice and the interview answers before the first firm opened.",
          "That is why the plan front-loads the summer. Nothing in August is urgent on its own, but each piece removes a bottleneck later, when several firms want something from you in the same week.",
        ],
      },
      {
        heading: "What the week itself looks like",
        paragraphs: [
          "Spring weeks mostly run during the Easter vacation, in late March and April. Expect divisional presentations, time shadowing a team, a group task presented at the end, and conversations with recent graduates. At most banks and many consultancies the week ends with an interview or an assessment that decides whether you are offered, or fast-tracked towards, the following summer's internship.",
          "Treat every session as part of that assessment. Ask questions that show you listened, keep notes on the people you meet, and send a short thank-you to anyone who gave you real time.",
        ],
      },
      {
        heading: "If you start late",
        paragraphs: [
          "If it is already October, do the steps out of order: set alerts first so you stop missing new openings, apply to what is open this week, and practise the test format of each firm the evening you apply. Programmes from law firms, insight days and smaller firms run later into the year, so a late start still leaves real options.",
        ],
      },
    ],
    faq: [
      {
        q: "When should a first year start preparing for spring weeks?",
        a: "The summer before university, or the first weeks of the autumn term at the latest. Applications open from late August, so a CV and some test practice done before then make the first weeks much easier.",
      },
      {
        q: "How many spring weeks should I apply to?",
        a: "As many as you can apply to well. There is no limit across firms, but a rushed application with a generic answer rarely gets through, so pick the firms you would genuinely attend and give each a tailored answer.",
      },
      {
        q: "Do I need to know which division I want?",
        a: "It helps, because many banks run separate spring weeks by division and ask why you chose it. If you are unsure, pick the division whose day-to-day work you can describe most clearly and say what drew you to it.",
      },
    ],
    related: [
      { label: "When do spring weeks open?", to: "/guides/when-do-spring-weeks-open" },
      { label: "What is a spring week?", to: "/guides/what-is-a-spring-week" },
      { label: "How to pass numerical reasoning tests", to: "/guides/numerical-reasoning-tests" },
      { label: "The free spring week playbook", to: "/spring-week-playbook/free" },
    ],
    live: {
      programmes: ["spring_week"],
      label: "spring weeks open right now",
      path: "/internship-tracker/spring-weeks",
    },
    published: "2026-12-05",
    updated: "2026-12-05",
  },
  {
    slug: "numerical-reasoning-tests",
    group: "internships",
    title: "How to pass numerical reasoning tests for internships",
    metaTitle: "How to Pass Numerical Reasoning Tests",
    description:
      "What numerical reasoning tests ask, the handful of calculations that come up again and again, how to pace yourself, and a practice plan with free timed sets in the SHL, Cappfinity and Talent Q styles.",
    answer:
      "Numerical reasoning tests give you tables and charts and ask for a figure: a percentage change, a ratio, a currency conversion, a total across rows. The maths is GCSE level; what fails most people is reading the data wrongly under time pressure. Learn the few calculations that recur, practise in the format your firm uses, and review every wrong answer until you know which slip caused it.",
    steps: [
      {
        title: "Find out which test your firm sends",
        body: "SHL, Cappfinity and Korn Ferry (Talent Q) tests look different: number of questions, time per question, whether there is one shared table or a new one each time. Practise the format you will actually sit.",
        link: { label: "Which test does my firm use?", to: "/oa-prep" },
      },
      {
        title: "Get fast at percentages and ratios",
        body: "Percentage change, percentage of a total, reverse percentages and ratios are most of every paper. Drill them without a table first, so the arithmetic is automatic when the table arrives.",
        link: { label: "Practise mental maths", to: "/mental-maths" },
      },
      {
        title: "Do timed sets in the real format",
        body: "Sit full timed sets with a calculator beside you, exactly as on the day. Aim for accuracy first, then bring the time down.",
        link: { label: "Start a numerical reasoning set", to: "/numerical-reasoning" },
      },
      {
        title: "Practise deciding what data you need",
        body: "Some tests ask whether a statement can be answered from the data given, or which figures you would need. Practising that judgement on its own makes the full questions faster too.",
        link: { label: "Try data statements", to: "/data-statements" },
      },
      {
        title: "Review every wrong answer",
        body: "For each miss, write down which of three things went wrong: you read the wrong row or unit, you chose the wrong calculation, or you slipped on the arithmetic. Most people find one of the three dominates, and that is the one to drill.",
      },
      {
        title: "Warm up on the day",
        body: "Do one short set before the real test, in the same room and on the same device, with your calculator and paper ready. Then sit the real one while your head is in the format.",
        link: { label: "Today's daily challenge", to: "/daily" },
      },
    ],
    sections: [
      {
        heading: "The calculations that come up again and again",
        paragraphs: [
          "Percentage change is new minus old, divided by old. Percentage of a total is the part divided by the whole. A reverse percentage asks for the original figure: if a price after a 20% rise is 240, the original is 240 divided by 1.2, which is 200, not 240 minus 20%. Ratios ask you to split a total in proportion or compare two rates. Currency questions give a rate and ask you to convert, sometimes twice.",
          "Beyond these, expect averages across rows, totals across several columns, and the occasional question that combines two tables. If you can do each of these quickly and without hesitation, the rest of the test is reading.",
        ],
      },
      {
        heading: "Where marks are really lost",
        paragraphs: [
          "Units are the most common trap: a table in thousands and an answer option in millions, or a chart in percentages where the question wants a number. Read the column header and the footnote before you calculate. The second trap is the wrong base year or the wrong row, which is why it helps to put a finger, or a cursor, on the exact cells you are using.",
          "Answer options are often built from the common mistakes. If your answer matches an option exactly, that does not prove it is right; check the unit and the base once more before you move on.",
        ],
      },
      {
        heading: "Pacing",
        paragraphs: [
          "Work out the time per question before you start, from the number of questions and the total time, and check your pace at the halfway point. If a question is taking twice that, choose your best guess and move on. Most of these tests do not take marks off for a wrong answer, so a blank is never better than a guess unless the instructions say otherwise.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I use a calculator in a numerical reasoning test?",
        a: "In most graduate and internship numerical tests, yes, and the instructions say so. Have a physical calculator ready rather than switching to an app on the same screen.",
      },
      {
        q: "How long should I practise before a numerical reasoning test?",
        a: "Enough timed sets that the format no longer surprises you and your review shows the same mistake has stopped recurring. For most students that is a few focused sessions spread over a week or two, not one long night.",
      },
      {
        q: "Is the maths harder than GCSE?",
        a: "Rarely. The calculations are GCSE level. The difficulty is speed, reading dense tables accurately, and choosing the right calculation quickly.",
      },
    ],
    related: [
      { label: "Numerical reasoning practice", to: "/numerical-reasoning" },
      { label: "Every OA drill by firm", to: "/oa-prep" },
      { label: "Spring week timeline", to: "/guides/spring-week-timeline" },
      { label: "Why applications close early", to: "/guides/why-applications-close-early" },
    ],
    live: { label: "programmes open right now", path: "/internship-tracker" },
    published: "2026-12-05",
    updated: "2026-12-05",
  },
  {
    slug: "cold-emailing-for-internships",
    group: "internships",
    title: "How to cold email for an internship, step by step",
    metaTitle: "How to Cold Email for an Internship",
    description:
      "Who to write to, how to find their address, what a short first email should say, when to follow up, and how to keep track, with a free tool that drafts the email and the follow-ups from your CV.",
    answer:
      "Write to one named person whose work you would like to do, not to a careers inbox. Keep the first email under 100 words: who you are, one specific reason you are writing to them, and one small ask, such as a 15-minute call or whether they take interns. Follow up once after three days and once after a week, then stop.",
    steps: [
      {
        title: "Pick firms that hire outside the big cycles",
        body: "Cold email works best at smaller firms, boutiques and startups, which often have no graduate scheme and hire when they need someone. Large banks and consultancies mostly route everything through their application portals.",
        link: { label: "Browse opportunities", to: "/opportunities" },
      },
      {
        title: "Find the right person",
        body: "Look for someone one or two levels above where you would start, in the team you want: they feel the need for help most directly. Alumni of your school or university are more likely to reply.",
      },
      {
        title: "Work out their address",
        body: "Most firms use one pattern, such as first.last at the firm's domain. The outreach tool suggests the likely address from the firm's format.",
        link: { label: "Draft your cold email", to: "/outreach" },
      },
      {
        title: "Write a first email under 100 words",
        body: "One line on who you are, one line on why them in particular (something they built, wrote or said), and one clear, small ask. Attach your CV or link it, and make the subject line say what the email is.",
        link: { label: "Get your CV ready first", to: "/cv-rater" },
      },
      {
        title: "Follow up on day 3 and day 7",
        body: "Most replies come after a follow-up, not the first email. Keep each follow-up to two lines, in the same thread, and add something new if you can. After the second, move on.",
      },
      {
        title: "Track who you wrote to",
        body: "Keep a list of each person, the date you wrote and when the next follow-up is due, so nobody gets three follow-ups and nobody gets none.",
        link: { label: "Your outreach list", to: "/dashboard/outreach" },
      },
    ],
    sections: [
      {
        heading: "What a good first email looks like",
        paragraphs: [
          "Subject: First-year economics student, question about your research team. Then three short paragraphs. I am a first-year economics student at Leeds and I read your note on UK small-cap valuations last month. The point about sector discounts after the 2022 rate rises is the reason I want to work in equity research. Would you have 15 minutes in the next fortnight for me to ask how you got into the role, or do you ever take a summer intern? My CV is attached. Thank you for reading.",
          "Everything in it is specific and checkable, it asks for something small, and it can be read in twenty seconds. Change the details to your own; a template that reads like a template gets ignored.",
        ],
      },
      {
        heading: "What to avoid",
        paragraphs: [
          "Do not send the same email to many people in one message or in copy; write to one person at a time. Do not open with a long paragraph about yourself, ask for a job outright in the first line, or attach several files. Do not write again after the second follow-up, and never email a personal address you found by guessing; stick to work addresses.",
        ],
      },
      {
        heading: "When they reply",
        paragraphs: [
          "Reply within a day, offer two or three specific times, and keep the call to the time you asked for. Prepare three questions about their work and one about how they would approach getting in. Afterwards, send a two-line thank-you, and if they suggested someone else to speak to, ask whether you may mention their name.",
        ],
      },
    ],
    faq: [
      {
        q: "Is it acceptable to cold email for an internship in the UK?",
        a: "Yes, if it is short, specific and sent to a work address one person at a time. Many people at smaller firms got their own first role the same way and are happy to answer a well-written note.",
      },
      {
        q: "Should I attach my CV to a cold email?",
        a: "Yes, as a single PDF named with your name, so they can forward it without asking. Keep the email itself readable without opening it.",
      },
      {
        q: "What if nobody replies?",
        a: "Expect most people not to reply; it is not personal. Look again at the subject line and the specific reason you gave, and widen the list to more people at more firms rather than writing more to the same ones.",
      },
    ],
    related: [
      { label: "Cold email drafter", to: "/outreach" },
      { label: "Your outreach list", to: "/dashboard/outreach" },
      { label: "CV rater", to: "/cv-rater" },
      {
        label: "Can first years get summer internships?",
        to: "/guides/can-first-years-get-summer-internships",
      },
    ],
    live: { label: "programmes open right now", path: "/internship-tracker" },
    published: "2026-12-05",
    updated: "2026-12-05",
  },
  {
    slug: "ucas-personal-statement-three-questions",
    group: "school",
    title: "How to write the new UCAS personal statement: the three questions",
    metaTitle: "The New UCAS Personal Statement: 3 Questions",
    description:
      "How the three-question UCAS personal statement works, how to split the 4,000 characters, what each answer should do, and a free builder that keeps the character budget and reviews each answer.",
    answer:
      "From 2026 entry the UCAS personal statement is three questions with a combined limit of 4,000 characters and at least 350 characters per answer: why you want to study the subject, how your qualifications and studies have prepared you, and what else you have done outside education. Give the most space to the subject itself, and make every claim specific enough that a tutor could ask you about it at interview.",
    steps: [
      {
        title: "Read what your courses ask for",
        body: "Read the course page and the admissions criteria for each of your choices. Note the topics, skills and admissions tests they mention; those are what your three answers should give evidence of.",
        link: { label: "Applying to Imperial: tests and dates", to: "/universities" },
      },
      {
        title: "Learn the method before you draft",
        body: "Each answer works best as a claim, the evidence for it, and what you took from it. A worked example makes the difference between a list and an argument clear.",
        link: { label: "Read the personal statement guide", to: "/personal-statement-guide" },
      },
      {
        title: "Plan a character budget",
        body: "A common split is roughly half for the first question, and a quarter each for the other two, adjusted to where your strongest material is. Every answer must reach 350 characters.",
      },
      {
        title: "Draft in the builder",
        body: "The builder shows the budget per question as you write, flags repetition across answers, and reviews each answer against a published rubric.",
        link: { label: "Open the personal statement builder", to: "/ps-builder" },
      },
      {
        title: "Cut, then read it aloud",
        body: "Remove any sentence a tutor could not follow up on, and any adjective doing the work evidence should do. Reading aloud catches the sentences that are too long.",
      },
      {
        title: "Know your deadline",
        body: "Oxford, Cambridge, medicine, dentistry and veterinary courses close in mid-October; most other courses have a January equal consideration deadline. Check the exact dates for your year on the UCAS site and with your school, which often sets an earlier internal date.",
      },
    ],
    sections: [
      {
        heading: "The three questions, and what each is for",
        paragraphs: [
          "Why do you want to study this course or subject? This is the heart of the statement. Show where the interest came from and, more importantly, what you have done with it since: what you read, made, tested or argued about, and what you now think as a result.",
          "How have your qualifications and studies helped you to prepare for this course or subject? Here the evidence is academic: a topic in a subject you take that connects to the degree, a project, an Extended Project Qualification, a competition. Say what you learned and why it matters for the course, rather than listing your subjects, which the tutor can already see.",
          "What else have you done outside of education to prepare, and why are these experiences useful? Work experience, volunteering, caring responsibilities, a job, a summer school. The second half of the question is the important half: say why it is useful for this course.",
        ],
      },
      {
        heading: "One statement for five choices",
        paragraphs: [
          "The same statement goes to every university you apply to, so it should be about the subject rather than one university. If your choices mix subjects, write for the common ground, and make sure the first answer would still make sense to a tutor on each course.",
        ],
      },
      {
        heading: "Common mistakes",
        paragraphs: [
          'Opening with a quotation or a childhood story that takes 400 characters to reach the subject. Listing books without saying what you thought of them. Repeating the same example in two answers. Claims such as "I am passionate" or "I have always been fascinated" that the rest of the statement does not show. Each of these uses characters that could carry evidence.',
        ],
      },
    ],
    faq: [
      {
        q: "How long is the new UCAS personal statement?",
        a: "Up to 4,000 characters including spaces across all three answers, with at least 350 characters in each. There is no separate word limit.",
      },
      {
        q: "Do I need headings or an introduction?",
        a: "No. Each answer sits under its question in the application, so start straight away with your point. An introduction or a conclusion spends characters the tutor will not miss.",
      },
      {
        q: "Can I use AI to write my personal statement?",
        a: "UCAS says the statement must be your own work and checks for copied material. Using a tool to plan, check the character budget or get feedback on a draft you wrote is different from having it written for you; the builder here reviews your own writing.",
      },
    ],
    related: [
      { label: "Personal statement builder", to: "/ps-builder" },
      { label: "Personal statement guide", to: "/personal-statement-guide" },
      { label: "TMUA and ESAT guide", to: "/admissions-tests" },
      { label: "Choosing A-levels after GCSEs", to: "/guides/choosing-a-levels-after-gcses" },
    ],
    published: "2026-12-05",
    updated: "2026-12-05",
  },
  {
    slug: "a-level-revision-past-paper-flashcards",
    group: "school",
    title: "A-level revision with past paper flashcards",
    metaTitle: "A-Level Revision with Past Paper Flashcards",
    description:
      "How to turn past paper questions and mark schemes into flashcards, review them on a spaced repetition schedule, and use them alongside full timed papers, with free tools for each step.",
    answer:
      "Do a past paper, mark it with the mark scheme, and turn every question you dropped marks on into a flashcard: the question or its key idea on the front, the mark scheme points on the back. Review the cards on a spaced repetition schedule so each comes back just before you would forget it, and keep doing full timed papers so the cards always come from your real gaps.",
    steps: [
      {
        title: "Get the papers and mark schemes",
        body: "AQA, OCR, Pearson Edexcel and the other boards publish past papers and mark schemes on their websites. The most recent series is sometimes held back for schools to use as mocks, so ask your teacher for those.",
      },
      {
        title: "Sit a paper, or a section, under time",
        body: "Use a timer so the practice matches the exam, and log the time so you can see your revision by subject.",
        link: { label: "Start a focus timer", to: "/focus" },
      },
      {
        title: "Mark it strictly with the mark scheme",
        body: "Award only what the mark scheme awards. The gap between what you wrote and what earned marks is exactly what goes on the cards.",
      },
      {
        title: "Turn every dropped mark into a card",
        body: "Front: the question, or the idea it tests in one line. Back: the marking points in the mark scheme's own words, plus the slip you made. Draft cards from your notes, or import a deck from Anki, Quizlet or Markdown.",
        link: { label: "Make a flashcard deck", to: "/flashcards" },
      },
      {
        title: "Review a little every day",
        body: "Spaced repetition only works if you review the cards that are due each day. Fifteen minutes a day does more than two hours once a week.",
      },
      {
        title: "Check your understanding on new questions",
        body: "Cards hold facts and marking points; new exam-style questions test whether you can use them. Ask for questions on a weak topic and have your answers marked point by point.",
        link: { label: "Try the study coach", to: "/study-coach" },
      },
    ],
    sections: [
      {
        heading: "Why past paper cards work",
        paragraphs: [
          "Two of the best-supported findings in learning research are that recalling something strengthens memory more than rereading it, and that spacing reviews out works better than cramming them together. Flashcards with a spaced repetition schedule do both. Building the cards from past papers adds a third benefit: you learn the exact wording examiners reward, which is often the difference between a point that scores and one that does not.",
        ],
      },
      {
        heading: "Writing a good card",
        paragraphs: [
          "One idea per card. If the mark scheme gives four marking points, either make the back a short list of four or split it into cards you can answer in a few seconds. Write the front as a question you would have to think about, not a heading you can recognise. Add a diagram or a worked step when the marks are for method, not just the answer.",
          "Past paper questions belong to the exam boards. Keep decks of copied questions for your own study, and share decks written in your own words.",
        ],
      },
      {
        heading: "Fitting it into a revision week",
        paragraphs: [
          "A workable rhythm is one timed paper or section per subject each week, marked the same day, with the new cards added straight away, and the daily review of due cards across every subject. In the last few weeks before the exams, move to full papers under exam conditions and let the cards carry the gaps those papers show up.",
        ],
      },
    ],
    faq: [
      {
        q: "How many flashcards should I review a day?",
        a: "Whatever is due. A spaced repetition schedule decides that for you; keep adding new cards at a rate where the daily review stays short enough to do every day.",
      },
      {
        q: "Are flashcards good for essay subjects?",
        a: "For the knowledge, yes: definitions, case studies, quotations, dates and the points mark schemes reward. Essay technique still needs practice essays, marked against the board's levels.",
      },
      {
        q: "Where do I find A-level past papers?",
        a: "On each exam board's website, listed by subject and specification code. Make sure the specification code matches the one you are studying, as older specifications cover different content.",
      },
    ],
    related: [
      { label: "Flashcards", to: "/flashcards" },
      { label: "Study coach", to: "/study-coach" },
      { label: "Focus timer", to: "/focus" },
      { label: "Choosing A-levels after GCSEs", to: "/guides/choosing-a-levels-after-gcses" },
    ],
    published: "2026-12-05",
    updated: "2026-12-05",
  },
  {
    slug: "choosing-a-levels-after-gcses",
    group: "school",
    title: "Choosing A-levels after GCSEs: how to decide",
    metaTitle: "Choosing A-Levels After GCSEs: How to Decide",
    description:
      "How to choose A-levels when you are not sure what to study at university: start from the degrees you might apply to, check which subjects they require, keep options open, and know when Further Maths matters.",
    answer:
      "Start from the degrees you might apply to, check which A-levels those courses require or prefer, and choose subjects you are likely to do well in, because grades matter as much as the subject. If you are undecided, keep doors open with at least one subject many degrees ask for, such as maths or a science, and talk to your sixth form about their entry requirements before you commit.",
    steps: [
      {
        title: "List a few degrees you might apply to",
        body: "Even a rough list of three or four subjects is enough. For each, look at the entry requirements on a few university course pages and note which A-levels are required and which are preferred.",
        link: { label: "See how Imperial's courses select", to: "/universities" },
      },
      {
        title: "Check the subject requirements",
        body: "Some degrees require specific A-levels. Most engineering and physics courses need maths and physics, medicine usually needs chemistry and often biology, and many economics courses at selective universities require maths. The Russell Group's Informed Choices website sets out which subjects open which degrees.",
      },
      {
        title: "Decide on Further Maths early",
        body: "For maths, and for some physics, engineering and computer science courses at the most selective universities, Further Maths is required or strongly preferred. Not every school offers it, so ask now.",
        link: { label: "TMUA and ESAT guide", to: "/admissions-tests" },
      },
      {
        title: "Check your sixth form's entry grades",
        body: "Most sixth forms set a minimum GCSE grade for each A-level, often higher for maths and the sciences. Your teachers' view of how you would do is worth more than a general rule.",
      },
      {
        title: "Plan Year 12 beyond the classroom",
        body: "Summer schools, access programmes and work experience in Year 12 give you material for the personal statement and a feel for the subject before you commit to a degree.",
        link: { label: "Opportunities for sixth formers", to: "/pre-uni-tracker" },
      },
      {
        title: "Start good habits in September",
        body: "The jump from GCSE to A-level is mostly about volume. Short daily review from the first week makes the first set of tests far less of a shock.",
        link: { label: "Set up flashcards", to: "/flashcards" },
      },
    ],
    sections: [
      {
        heading: "Required, preferred and useful",
        paragraphs: [
          "Universities sort subjects into those a course requires, those it prefers, and those it simply accepts. A required subject is a gate: without it, the application is usually not considered. A preferred subject strengthens an application. Everything else counts towards the grades but not the fit. Check each course page, because two universities can set different requirements for courses with the same name.",
          "The old idea of a fixed list of facilitating subjects has been retired by the Russell Group in favour of advice by degree, which is why it is worth looking up the specific courses rather than relying on a general list.",
        ],
      },
      {
        heading: "If you have no idea what you want to study",
        paragraphs: [
          "Choose three subjects you enjoy and are likely to get high grades in, and make sure at least one of them is widely required, such as maths, a science or a language. That combination keeps most degree routes open. Avoid picking a subject only because it sounds useful if you expect to do markedly worse in it.",
        ],
      },
      {
        heading: "Three or four A-levels?",
        paragraphs: [
          "Three is the standard, and offers are almost always made on three. A fourth is mainly worth it when it is Further Maths for a maths-heavy degree. Otherwise, the time is usually better spent on higher grades in three and on an Extended Project Qualification or wider reading.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I change my A-levels after starting?",
        a: "Usually in the first few weeks of Year 12, depending on your sixth form's timetable and space in the class. Ask early if a subject is not working.",
      },
      {
        q: "Do universities look at GCSE results?",
        a: "Yes. GCSEs are often the only completed qualifications on your application, and some courses set minimum GCSE grades, commonly in English and maths. Check each course page.",
      },
      {
        q: "Is it a problem if my school does not offer Further Maths?",
        a: "Universities that prefer Further Maths usually say they take into account whether your school offers it. Some students study it with outside support; ask your school and the universities you are considering.",
      },
    ],
    related: [
      { label: "Opportunities for sixth formers", to: "/pre-uni-tracker" },
      { label: "Applying to Imperial", to: "/universities" },
      {
        label: "The new UCAS personal statement",
        to: "/guides/ucas-personal-statement-three-questions",
      },
      {
        label: "A-level revision with past paper flashcards",
        to: "/guides/a-level-revision-past-paper-flashcards",
      },
    ],
    published: "2026-12-05",
    updated: "2026-12-05",
  },
];
