import { HOW_TO_GUIDES } from "./how-to";
/** The website's `programme_type` values a guide can show live rows for. */
export type ProgrammeType = string;

/**
 * The explainer guides at /guides/<slug>: short, direct answers to the
 * questions students put to a search engine or a chatbot before they go
 * looking for a board ("when do spring weeks open", "can a first year get a
 * summer internship"). Each opens with the answer in two or three
 * sentences, so an answer engine can quote it, and then explains. The live
 * part is the count and newest rows from the tracker for the programme the
 * guide is about, read by the route, so a guide is never a stale page about
 * a cycle that has moved on.
 *
 * Dates here are deliberately ranges and recent-cycle patterns, never a
 * firm's exact date: those live on the timing pages, which read the tracker.
 */
export interface GuideSection {
  heading: string;
  paragraphs: string[];
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface GuideLink {
  label: string;
  to: string;
}

/** One numbered step in a how-to guide, with the free tool that does it. */
export interface GuideStep {
  title: string;
  body: string;
  link?: GuideLink;
}

/** Which list a guide sits in on /guides. */
export type GuideGroup = "internships" | "school";

export interface Guide {
  slug: string;
  /** Internships (the default) or sixth form and UCAS. */
  group?: GuideGroup;
  /** The h1, written as the question or the claim a student would search. */
  title: string;
  /** The title tag; under 60 characters so it survives in a result. */
  metaTitle: string;
  description: string;
  /** The direct answer, first on the page. Two or three sentences. */
  answer: string;
  /** A how-to guide's plan, shown under the answer. */
  steps?: GuideStep[];
  sections: GuideSection[];
  faq: GuideFaq[];
  related: GuideLink[];
  /** Which live rows to show under the guide; none for a guide not about openings. */
  live?: { programmes?: ProgrammeType[]; label: string; path: string };
  /** ISO dates; `updated` is the sitemap lastmod and the Article's dateModified. */
  published: string;
  updated: string;
}

const EXPLAINER_GUIDES: Guide[] = [
  {
    slug: "when-do-spring-weeks-open",
    title: "When do spring weeks open? UK dates and deadlines",
    metaTitle: "When Do Spring Weeks Open? UK Dates & Deadlines",
    description:
      "When UK spring week applications open and close, which firms open first, why the published deadline is not the date that matters, and how to see which spring weeks are open right now.",
    answer:
      "Most UK spring week applications open between late August and early October in the autumn before the programme, and the deadlines fall between October and January. The weeks themselves run in late March and April. Many banks and consultancies close applications before the published deadline once they have enough strong candidates, so the opening date matters more than the deadline.",
    sections: [
      {
        heading: "The spring week timeline",
        paragraphs: [
          "The cycle for a spring week runs a full academic year ahead of the week itself. Applications open in the autumn, mostly from late August through October. The earliest firms, usually the large US banks and a few consultancies, tend to open in the last week of August or the first half of September. UK banks, the Big Four and most asset managers follow through September and October. Law firms' first-year schemes and insight days typically open later, from October into November.",
          "Deadlines cluster between October and January, with many banks closing in October or November and law firms running to January or February. Online tests go out within days of applying at most firms, and interviews or assessment centres run from November through February. Offers follow soon after, and the programmes run during the Easter vacation, in late March and April.",
          "The week ends, at most banks and many consultancies, with an assessment or a conversation about the summer internship. Strong attendees are fast-tracked to the summer internship interview or offered a place outright, which is why the spring week cycle is effectively the first round of the following year's internship cycle.",
        ],
      },
      {
        heading: "Why the published deadline is not the date that matters",
        paragraphs: [
          "Most banks, consultancies and tech firms review applications as they arrive. They send online tests and schedule interviews on a rolling basis, and once the programme has enough strong candidates the application form closes, whatever the deadline on the careers page said. In recent cycles some of the most oversubscribed programmes have closed within two or three weeks of opening.",
          "That means the useful date is the day a programme opens, and the useful habit is applying in the first few days. A deadline in January is a ceiling, not a target. Law firms are the main exception: vacation schemes and first-year schemes mostly run to a fixed deadline and review everything together afterwards.",
        ],
      },
      {
        heading: "How to see which spring weeks are open right now",
        paragraphs: [
          "The live spring week tracker lists every UK spring week the tracker can find open at the moment, with the date each was first seen, its deadline where the firm states one, and a link straight to the firm's own application form. New openings are detected within minutes of appearing on the firm's careers system, which is the only reliable way to catch a programme in its first days.",
          "The expected openings page shows, for each firm and programme, when it opened in recent cycles and whether it has opened yet this year. The free alert emails you the moment a programme matching your filters goes live, so you do not need to check the board every day.",
        ],
      },
      {
        heading: "What to have ready before they open",
        paragraphs: [
          "Because the first days matter, the application should be ready before the window opens. That means a one-page CV already checked against what the firms look for, a short answer to why this firm and why this division that can be adapted in an hour, and some practice on the online tests the firms send, since those usually arrive within days of applying. The CV rater and the assessment drills on this site are free and built for exactly this.",
        ],
      },
    ],
    faq: [
      {
        q: "Do spring weeks open at the same time every year?",
        a: "Roughly. Most firms open within a week or two of the date they opened the year before, which is why last cycle's date is a good guide. The expected openings page shows each firm's recent opening dates and whether it has opened yet this cycle.",
      },
      {
        q: "Can I apply to several spring weeks?",
        a: "Yes, and most students apply to many. Each firm's application is separate, and there is no limit across firms. Within one firm you can usually apply to one programme or division per cycle, and some firms state an application limit on their careers page.",
      },
      {
        q: "What if I have missed the spring week deadlines?",
        a: "Look at insight days and shorter programmes, which open through the year, at first-year summer programmes where they exist, and at smaller firms and startups, which hire on their own timetable. A spring week is the most common route to a summer internship but not the only one.",
      },
      {
        q: "Are spring weeks only for first years?",
        a: "They are aimed at first-year undergraduates on three-year courses and penultimate-year students on four-year courses. Some firms also accept second years on four-year courses or students on integrated master's degrees. Each listing states its own rule.",
      },
    ],
    related: [
      { label: "Live spring week tracker", to: "/internship-tracker/spring-weeks" },
      { label: "What is a spring week?", to: "/guides/what-is-a-spring-week" },
      { label: "Why applications close early", to: "/guides/why-applications-close-early" },
      { label: "Expected opening dates by firm", to: "/expected-openings" },
    ],
    live: {
      programmes: ["spring_week"],
      label: "spring weeks open right now",
      path: "/internship-tracker/spring-weeks",
    },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
  {
    slug: "what-is-a-spring-week",
    title: "What is a spring week? The UK first-year programme explained",
    metaTitle: "What Is a Spring Week? UK First-Year Programmes",
    description:
      "What a spring week is, what happens during the week, who is eligible, whether they are paid, and why a spring week is the main route into a summer internship at UK banks and consultancies.",
    answer:
      "A spring week is a short insight programme, usually one week and sometimes two, run by banks, consultancies, law firms and some tech firms during the Easter vacation for first-year undergraduates. It mixes talks, shadowing and group work with an assessment at the end, and strong attendees are fast-tracked to, or directly offered, the firm's summer internship the following year.",
    sections: [
      {
        heading: "What happens during the week",
        paragraphs: [
          "The programme is a structured introduction to the firm. A typical week has presentations from each division, sessions shadowing people on the desk or in the team, a group project or case presented at the end, networking with recent graduates, and skills sessions on the firm's recruitment process. Most firms run it in their main office, and the large banks run several divisional spring weeks in parallel.",
          "At most banks and many consultancies the week ends with an interview or an assessment. That is the point of the programme from the firm's side: it is a week-long first-round interview for the summer internship. Students who do well are offered a summer internship for the following year or fast-tracked past the first stages of that process.",
        ],
      },
      {
        heading: "Who is eligible",
        paragraphs: [
          "Spring weeks are aimed at students in the first year of a three-year degree, or the second year of a four-year degree, because the summer internship they lead to is for penultimate-year students. Some firms also take students on integrated master's courses in their second year. Each programme states its rule, and the degree-stage filter on the tracker shows which open programmes accept which years.",
          "There is no subject requirement at most firms. Banks and consultancies take students from any degree, and a large share of each intake is from non-finance subjects. Law firms' first-year schemes are open to law and non-law students alike.",
        ],
      },
      {
        heading: "Are spring weeks paid?",
        paragraphs: [
          "Most are. The large banks pay a stipend for the week or a pro-rated salary, and most firms cover travel and, for students outside the city, accommodation. Some smaller firms and some law firm insight schemes cover expenses only. The programme listing or the firm's careers page states what is covered.",
        ],
      },
      {
        heading: "Why spring weeks matter",
        paragraphs: [
          "At the most competitive firms, the majority of summer interns come through the spring week. Because the internship is the main route to a graduate offer, a spring week in first year can settle a graduate job before the final year starts. That is also why spring weeks are so oversubscribed: the programmes are small, the applicant pool is large, and many firms close applications early.",
          "Not getting one is not a dead end. Plenty of summer interns apply directly in their penultimate year, and off-cycle internships, insight days and smaller firms all offer other routes in. A spring week is the most efficient route, not the only one.",
        ],
      },
      {
        heading: "Which sectors run them",
        paragraphs: [
          "Investment banks run the most and the best known, across investment banking, markets, asset management, technology and operations divisions. Consulting firms run spring programmes under various names. Law firms run first-year schemes and open days. Asset managers, insurers, the Big Four and a number of tech firms run their own. The live tracker lists what is open across all of them.",
        ],
      },
    ],
    faq: [
      {
        q: "How long is a spring week?",
        a: "Most are one week, in the Easter vacation. A few firms run two-week programmes or a series of shorter days spread across the spring.",
      },
      {
        q: "Can a second-year student apply?",
        a: "On a four-year course, usually yes, because second year is the penultimate-but-one year. On a three-year course, most spring weeks are first-year only, and a second year should look at summer internships instead.",
      },
      {
        q: "Do I need finance experience to get a spring week?",
        a: "No. The firms expect no experience from a first year. They look for interest in the sector, evidence of achievement in anything, and a clear reason for applying to that firm and division.",
      },
      {
        q: "Is it worth applying from a non-target university?",
        a: "Yes. Most firms recruit from a long list of universities and the application is judged on its own. Applying early and preparing for the online tests matters more than the university name at the first stage.",
      },
    ],
    related: [
      { label: "When do spring weeks open?", to: "/guides/when-do-spring-weeks-open" },
      {
        label: "Spring week vs summer internship",
        to: "/guides/spring-week-vs-summer-internship",
      },
      { label: "Live spring week tracker", to: "/internship-tracker/spring-weeks" },
      { label: "The Spring Week Playbook", to: "/spring-week-playbook" },
    ],
    live: {
      programmes: ["spring_week"],
      label: "spring weeks open right now",
      path: "/internship-tracker/spring-weeks",
    },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
  {
    slug: "can-first-years-get-summer-internships",
    title: "Can first-year students get summer internships in the UK?",
    metaTitle: "Can First Years Get Summer Internships? UK Guide",
    description:
      "Whether a first-year undergraduate can get a summer internship in the UK, why most big-firm internships are for penultimate years, and the routes that are open to first years.",
    answer:
      "Yes, but mostly not through the main summer internship programmes, which at large firms are reserved for penultimate-year students. First years get a summer through spring weeks that convert into the next year's internship, through the first-year summer programmes some firms run, and through off-cycle roles, smaller firms and startups that set their own eligibility.",
    sections: [
      {
        heading: "Why most summer internships are for penultimate years",
        paragraphs: [
          "At banks, consultancies, law firms and the Big Four, the summer internship is the pipeline into the graduate programme: the firm wants interns who can accept a graduate offer for the year after the internship. A first year is two years from graduating, so the main programmes do not take them. That rule is about the graduate pipeline, not about ability, and it does not apply everywhere.",
        ],
      },
      {
        heading: "The routes that are open to first years",
        paragraphs: [
          "Spring weeks are the main one. They are designed for first years, run in the Easter vacation, and convert into the following summer's internship at most banks and many consultancies. Applying to spring weeks in the autumn of first year is the most direct way a first year can line up a summer internship.",
          "Some firms run summer programmes specifically for first years, often shorter than the main internship and under names like early insight programmes or first-year summer programmes. They open at various points through the year and the tracker's degree-stage filter shows which are open to first years.",
          "Off-cycle internships, smaller firms, boutiques and startups set their own rules and often say nothing about year of study. Many want someone capable for a few months rather than a graduate-pipeline candidate, and they are listed on the tracker alongside the large programmes.",
          "Outside the corporate programmes, a first-year summer spent on a research placement, a society project, a part-time job with real responsibility or a self-started project is a legitimate line on the CV and often a better story in a spring week or internship interview than a weak internship.",
        ],
      },
      {
        heading: "How to find what is open to you",
        paragraphs: [
          "Every opening on the tracker states the degree stages it accepts where the firm does. Filter by first year and the board shows only programmes a first year can apply to, across every sector. The free alert can be set the same way, so a first-year programme going live anywhere reaches you the same hour.",
        ],
      },
    ],
    faq: [
      {
        q: "Which firms run first-year summer internships?",
        a: "It changes each cycle. Several banks and tech firms have run first-year or early insight summer programmes in recent years, and the set is different every year, so the reliable answer is the degree-stage filter on the live tracker rather than a list that will be out of date by the time you read it.",
      },
      {
        q: "Can I apply to a penultimate-year internship as a first year?",
        a: "If the listing says penultimate year, the application system usually screens on graduation year and the application is rejected. A listing that says any year, or says nothing, is worth applying to.",
      },
      {
        q: "Does a first-year internship need to be in the sector I want?",
        a: "No. For a spring week or a penultimate-year internship application, any evidence of responsibility and achievement counts. A summer in a different sector, a job, or a project all work as long as you can explain what you did and learned.",
      },
    ],
    related: [
      { label: "Live summer internship tracker", to: "/internship-tracker/summer-internships" },
      { label: "What is a spring week?", to: "/guides/what-is-a-spring-week" },
      { label: "When do summer internships open?", to: "/guides/when-do-summer-internships-open" },
    ],
    live: {
      programmes: ["summer_internship"],
      label: "summer internships open right now",
      path: "/internship-tracker/summer-internships",
    },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
  {
    slug: "when-do-summer-internships-open",
    title: "When do summer internship applications open in the UK?",
    metaTitle: "When Do Summer Internships Open? UK Dates by Sector",
    description:
      "When UK summer internship applications open and close by sector, what rolling recruitment means for the dates, what to prepare before the window, and what to do if you have missed it.",
    answer:
      "For the following summer, most UK summer internship applications open between July and October. Banks open earliest, typically August to September, with deadlines in October and November. Consulting, the Big Four and tech open through September and October, and law firms' vacation schemes mostly close in January. Many firms review applications as they arrive, so the first weeks after opening are when most places go.",
    sections: [
      {
        heading: "The dates by sector",
        paragraphs: [
          "Investment banks are first. In recent cycles the large US banks have opened their UK summer internship applications in July and August, the European and UK banks in August and September, and most have closed in October or November. Online tests arrive within days of applying and interviews run through the autumn, so the whole process for a bank can be over by December.",
          "Consulting firms open from September into October and run to deadlines in October and November, with assessment through the winter. The Big Four and other professional services firms open in September and October and recruit on a rolling basis until each programme fills. Tech firms open from late summer and close as teams fill, which for the most sought-after teams can be weeks.",
          "Law firms are the clearest exception. Summer vacation schemes mostly open in October and close in January, review everything after the deadline, and interview in February and March. Engineering, FMCG, energy and retail schemes open between September and December with deadlines through the winter and into spring.",
        ],
      },
      {
        heading: "What rolling recruitment means for the dates",
        paragraphs: [
          "Outside law, a published deadline is the latest a firm will accept applications, not the date it stops making offers. Many firms send tests and schedule interviews as applications arrive, fill places as they go, and close the form early once they have enough. Applying in the first week or two after a programme opens is the strongest single thing a candidate controls.",
        ],
      },
      {
        heading: "What to have ready before the window",
        paragraphs: [
          "Because opening day matters, prepare in the summer. A finished one-page CV, a reusable answer on why the firm and the division, and practice on the online tests the sector uses, since the test typically arrives within days of applying. The CV rater, the cover letter tool and the assessment drills on this site are free and are built around these programmes.",
        ],
      },
      {
        heading: "If you have missed the main window",
        paragraphs: [
          "Off-cycle internships open through the year, often for starts in January or in the autumn, and are a common route into the same firms. Smaller firms, boutiques and startups recruit when they need someone. Spring weeks, for first years, open in the autumn for the following Easter. The live tracker shows all of these as they open and the alert emails you when one matches your filters.",
        ],
      },
    ],
    faq: [
      {
        q: "Do summer internships open before September?",
        a: "Yes. Several large banks open in July and August for the following summer. Treat the summer before penultimate year as the start of the cycle, not the autumn term.",
      },
      {
        q: "Is it too late to apply in January?",
        a: "For most banks and consultancies the summer internship forms have closed by then. Law vacation schemes, many engineering and corporate schemes, off-cycle roles and smaller firms are still open. The tracker's deadline filter shows what closes soon.",
      },
      {
        q: "Should I apply on the first day a programme opens?",
        a: "Apply in the first few days with a finished application rather than on the first day with a rushed one. Early matters because of rolling review, but a weak application submitted early is still weak.",
      },
      {
        q: "When do offers come out?",
        a: "Banks that recruit on a rolling basis can make offers from October onwards. Firms with a fixed deadline make offers after their assessment centres, typically between January and March.",
      },
    ],
    related: [
      { label: "Live summer internship tracker", to: "/internship-tracker/summer-internships" },
      { label: "Why applications close early", to: "/guides/why-applications-close-early" },
      { label: "Expected opening dates by firm", to: "/expected-openings" },
      { label: "Online assessment prep by firm", to: "/oa-prep" },
    ],
    live: {
      programmes: ["summer_internship"],
      label: "summer internships open right now",
      path: "/internship-tracker/summer-internships",
    },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
  {
    slug: "spring-week-vs-summer-internship",
    title: "Spring week vs summer internship: what is the difference?",
    metaTitle: "Spring Week vs Summer Internship: The Difference",
    description:
      "How a spring week differs from a summer internship: who each is for, when they run, how long they last, whether they are paid, and how one leads to the other.",
    answer:
      "A spring week is a one-week insight programme for first-year students, run at Easter, that leads to a summer internship. A summer internship is an eight-to-twelve-week paid placement for penultimate-year students that leads to a graduate offer. First years apply for spring weeks; penultimate years apply for summer internships; the spring week is the usual way to secure the internship a year early.",
    sections: [
      {
        heading: "Side by side",
        paragraphs: [
          "Who: a spring week is for first years on a three-year course or second years on a four-year course. A summer internship is for penultimate-year students, with some firms also taking final years and recent graduates for off-cycle starts.",
          "When: spring weeks run in the Easter vacation, late March and April, with applications the previous autumn. Summer internships run from June to September, with applications opening from July to October the year before.",
          "Length and pay: a spring week is one week, occasionally two, with a stipend or expenses. A summer internship is eight to twelve weeks, paid, often at a pro-rated graduate salary.",
          "What you do: a spring week is talks, shadowing, a group project and an assessment. A summer internship is a job: you sit with a team, do real work, and are reviewed at the end.",
          "What it leads to: a spring week leads to a fast-track or a direct offer for the summer internship. A summer internship leads to a graduate offer, which at most large firms is where the majority of the graduate class comes from.",
        ],
      },
      {
        heading: "Which one to apply for",
        paragraphs: [
          "In first year, apply for spring weeks in the autumn. In penultimate year, apply for summer internships, from the summer before that year begins. A spring week attendee who converts does not need to apply for the summer internship at all, which is why the spring week is worth the effort a year early.",
          "A student who did not get a spring week applies directly to summer internships in penultimate year, and many interns come in that way. A student in final year or recently graduated looks at off-cycle internships and graduate schemes instead.",
        ],
      },
      {
        heading: "How conversion works",
        paragraphs: [
          "At most banks the spring week ends with an interview or assessment, and successful attendees are offered the following summer's internship or skipped past the first stages of its process. Consulting and law firms vary: some convert directly, some guarantee an interview, and some treat the week as purely an insight. The firm's programme page says which, and the tracker's listing links to it.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I do both a spring week and a summer internship?",
        a: "Yes, and that is the designed path: spring week in first year, summer internship in penultimate year, often at the same firm.",
      },
      {
        q: "Do I need a spring week to get a summer internship?",
        a: "No. Spring week converts fill a large share of places at some firms, but every firm also recruits summer interns directly, and many interns had no spring week.",
      },
      {
        q: "Can a second-year student do a spring week?",
        a: "On a four-year course, usually yes. On a three-year course, second year is the penultimate year, so apply for summer internships instead.",
      },
    ],
    related: [
      { label: "What is a spring week?", to: "/guides/what-is-a-spring-week" },
      { label: "When do spring weeks open?", to: "/guides/when-do-spring-weeks-open" },
      { label: "When do summer internships open?", to: "/guides/when-do-summer-internships-open" },
      { label: "Live internship tracker", to: "/internship-tracker" },
    ],
    live: {
      programmes: ["spring_week", "summer_internship"],
      label: "spring weeks and summer internships open right now",
      path: "/internship-tracker",
    },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
  {
    slug: "why-applications-close-early",
    title: "Why do internship applications close early? Rolling recruitment explained",
    metaTitle: "Why Internship Applications Close Early: Rolling Hiring",
    description:
      "Why UK banks, consultancies and tech firms close internship and spring week applications before the published deadline, which sectors do it, how early is early enough, and how to catch an opening on its first day.",
    answer:
      "Many UK firms review internship and spring week applications as they arrive, sending online tests and interviews on a rolling basis and filling places as they go. Once a programme has enough strong candidates the form closes, whatever deadline the careers page showed. Applying in the first days after a programme opens is the biggest advantage a candidate controls.",
    sections: [
      {
        heading: "How rolling recruitment works",
        paragraphs: [
          "A firm that recruits on a rolling basis does not wait for the deadline to read applications. Each one is screened when it arrives, a test is sent within days, and candidates who pass are interviewed while the form is still open. Offers go out through the window. When the programme has filled, or the pipeline of candidates in process is large enough to fill it, the firm closes the form, sometimes weeks before the stated deadline.",
          "From the candidate's side, this means the same application has different odds depending on when it is submitted. Early in the window every place is still open and reviewers are reading closely. Late in the window most places are taken and the firm is looking for reasons to decline.",
        ],
      },
      {
        heading: "Which sectors do it",
        paragraphs: [
          "Investment banks and trading firms are the clearest case, and their spring weeks and summer internships are where early closes are most common. Consulting firms mostly recruit in defined windows but several screen on a rolling basis within them. Tech firms hire team by team and close roles as each fills. The Big Four and many professional services firms close programmes as they fill rather than at a date.",
          "Law firms are the main exception: vacation schemes and training contracts almost always run to a fixed deadline and are reviewed together afterwards. Public sector and some engineering schemes also hold to their deadlines.",
        ],
      },
      {
        heading: "How early is early enough",
        paragraphs: [
          "The first one to two weeks after opening is the useful window at most rolling firms. The first day is not necessary and a rushed application is worse than one submitted three days later. The point is to be in the first wave of applications read, with the online test done while every place is still open.",
          "That only works if the application is ready before the window opens: a finished CV, a short reusable motivation answer and some practice on the tests the firm uses. The preparation is the work; the submission should take an evening.",
        ],
      },
      {
        heading: "How to catch an opening on its first day",
        paragraphs: [
          "The tracker reads the firms' own careers systems every few minutes and lists a new programme within minutes of it appearing, with the time it was first seen. The live feed shows openings in the order they were found, the expected openings page shows which firms are due to open based on recent cycles, and the free alert emails you the moment a programme matching your sector and year goes live. The detection stats page publishes how quickly openings are found.",
        ],
      },
      {
        heading: "What the published deadline actually means",
        paragraphs: [
          "At a rolling firm the deadline is the last date the form could be open, not a promise that it will be. Treat it as a ceiling. If a programme you wanted has closed early, the firm will usually open it again next cycle at about the same time, and the timing page for that firm and programme shows when.",
        ],
      },
    ],
    faq: [
      {
        q: "Does applying early hurt if my application is not ready?",
        a: "Yes. Early only helps when the application is good. Prepare before the window opens so that early and good are the same application.",
      },
      {
        q: "Do all firms close early?",
        a: "No. Law firms, the public sector and many engineering and corporate schemes hold to their deadlines. Banks, trading firms, tech firms and the Big Four are the ones most likely to close early.",
      },
      {
        q: "Will a programme that closed early reopen?",
        a: "Usually not in the same cycle. It opens again the following year at about the same time, which the firm's timing page on this site shows.",
      },
      {
        q: "How do I know when a programme opened?",
        a: "Every row on the tracker shows when it was first seen on the firm's own careers system, and the live feed lists openings in that order.",
      },
    ],
    related: [
      { label: "Live feed of new openings", to: "/live" },
      { label: "Expected opening dates by firm", to: "/expected-openings" },
      { label: "How quickly openings are detected", to: "/stats" },
      { label: "When do summer internships open?", to: "/guides/when-do-summer-internships-open" },
    ],
    live: { label: "programmes open right now", path: "/internship-tracker" },
    published: "2026-10-22",
    updated: "2026-10-22",
  },
];

export const GUIDES: Guide[] = [...EXPLAINER_GUIDES, ...HOW_TO_GUIDES];

export function guideGroup(guide: Guide): GuideGroup {
  return guide.group ?? "internships";
}

export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
