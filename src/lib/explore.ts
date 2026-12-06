/**
 * simplytk.com/explore: every free tool and page on the site, in the site's own order
 * (src/lib/tools/registry.ts on the website, snapshotted with a script). Paid entries are left
 * out, as the site leaves them out until the paid side is shown.
 */
export type ExploreEntry = {
  label: string;
  /** The site path, opened natively where the app has the screen. */
  to: string;
  group: string;
  section: string;
  /** For drills, the OA category. */
  category?: string;
  drill?: true;
  summary?: string;
  /** Extra words a search matches: provider names, old names. */
  terms?: string[];
};

export const EXPLORE_ENTRIES: ExploreEntry[] = [
  {
    "label": "Internship Tracker",
    "to": "/internship-tracker",
    "group": "Careers",
    "section": "Tracker",
    "summary": "Every UK spring week and internship deadline, live, with save and apply.",
    "terms": [
      "spring week",
      "internship",
      "deadlines",
      "board",
      "live"
    ]
  },
  {
    "label": "Ask the assistant",
    "to": "/ask",
    "group": "Careers",
    "section": "Tracker",
    "summary": "Ask what is open, what closes soon and how a firm's process runs.",
    "terms": [
      "assistant",
      "chatbot",
      "ai",
      "question",
      "chat",
      "help"
    ]
  },
  {
    "label": "Save from any page",
    "to": "/extension",
    "group": "Careers",
    "section": "Tracker"
  },
  {
    "label": "Pre-uni Tracker",
    "to": "/pre-uni-tracker",
    "group": "Careers",
    "section": "Tracker",
    "summary": "Year 12 work experience, summer schools, access programmes and degree apprenticeships for school students.",
    "terms": [
      "apprenticeship",
      "degree apprenticeship",
      "school leaver",
      "work experience",
      "insight day",
      "summer school",
      "access programme",
      "sixth form",
      "year 12",
      "year 13",
      "school",
      "uniq",
      "sutton trust"
    ]
  },
  {
    "label": "Opening Soon",
    "to": "/expected-openings",
    "group": "Careers",
    "section": "Tracker",
    "summary": "When each firm's portal is likely to open, from last year's dates."
  },
  {
    "label": "Opportunities",
    "to": "/opportunities",
    "group": "Careers",
    "section": "Tracker",
    "summary": "Hackathons, competitions and events worth a line on the CV."
  },
  {
    "label": "Application Limits",
    "to": "/application-limits",
    "group": "Careers",
    "section": "Tracker"
  },
  {
    "label": "CV Rater",
    "to": "/cv-rater",
    "group": "Careers",
    "section": "CV",
    "summary": "A score out of 100 for your CV against a target, with the fixes.",
    "terms": [
      "resume",
      "score",
      "ats",
      "rate"
    ]
  },
  {
    "label": "CV Template",
    "to": "/cv-template",
    "group": "Careers",
    "section": "CV"
  },
  {
    "label": "Cover Letter AI",
    "to": "/cover-letter",
    "group": "Careers",
    "section": "CV",
    "summary": "A full draft or a review of your letter for one opening.",
    "terms": [
      "letter",
      "application"
    ]
  },
  {
    "label": "Written Answers",
    "to": "/written-answers",
    "group": "Careers",
    "section": "CV",
    "summary": "A score out of 100 for your answers to application form questions, or a draft from your CV.",
    "terms": [
      "application questions",
      "application form",
      "why this firm",
      "motivational questions",
      "competency questions",
      "star",
      "word limit",
      "answer bank"
    ]
  },
  {
    "label": "Cold Email AI",
    "to": "/outreach",
    "group": "Careers",
    "section": "CV",
    "summary": "A cold email and two follow-ups to somebody at a firm you want.",
    "terms": [
      "cold email",
      "networking",
      "coffee chat"
    ]
  },
  {
    "label": "Daily Challenge",
    "to": "/daily",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "20 mixed questions a day, the same for everyone, with a streak.",
    "terms": [
      "Consistency more than ability. It exists so that prep is a habit instead of a panic the night before a deadline."
    ]
  },
  {
    "label": "Mental Maths",
    "to": "/mental-maths",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "Timed arithmetic in the exam formats, plus a ranked speed drill.",
    "terms": [
      "Optiver",
      "Flow Traders",
      "IMC",
      "Cappfinity",
      "Raw arithmetic throughput, and on the exam formats, whether you know when to skip. Your ranked score is how many you clear, not a percentage, so hesitation is the thing that costs you."
    ]
  },
  {
    "label": "Sequences",
    "to": "/sequences",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "Find the next number in the pattern, against the clock.",
    "terms": [
      "Optiver",
      "Flow Traders",
      "Suited",
      "Pattern recognition under time pressure, plus the discipline to abandon a wrong idea quickly rather than forcing it."
    ]
  },
  {
    "label": "Sequences (Hard)",
    "to": "/sequences-hard",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "The hard tier of the sequences bank only, on its own leaderboard.",
    "terms": [
      "Optiver",
      "Flow Traders",
      "Whether the fixed-order method still works when the first differences and ratios tell you nothing, and how quickly you give up on a question that is not going to land."
    ]
  },
  {
    "label": "Sequences (Full Test)",
    "to": "/sequences-test",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "The whole sequences paper: 26 multiple choice questions on one 25 minute clock.",
    "terms": [
      "Optiver",
      "Flow Traders",
      "The paper rather than the pattern: choosing among five values that include the answers common mistakes land on, deciding what to leave blank under negative marking, and pacing 25 minutes."
    ]
  },
  {
    "label": "Fast Fractions",
    "to": "/fast-fractions",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "Convert fractions to decimals until it is automatic.",
    "terms": [
      "Optiver",
      "IMC",
      "Recall rather than calculation. Trading tests assume you already know these and are timing something else."
    ]
  },
  {
    "label": "Numerical Reasoning",
    "to": "/numerical-reasoning",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "Read a table of business figures and answer one question about it, five options, against the clock.",
    "terms": [
      "SHL",
      "Cappfinity",
      "Talent Q",
      "Suited",
      "Saville",
      "Data interpretation under time: reading the right row and the unit in the column header, choosing the right base for a percentage, and estimating well enough to rule most options out before doing the arithmetic. Every wrong option is the number a specific mistake produces."
    ]
  },
  {
    "label": "Data Statements",
    "to": "/data-statements",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Speed & numeracy",
    "drill": true,
    "summary": "Six tabs of company data, 37 statements, true, false or cannot say, twelve minutes.",
    "terms": [
      "Aon",
      "Nomura",
      "UBS",
      "Morgan Stanley",
      "Finding the right tab fast and computing one figure from it: a comparison, a percentage change, a share of a total, a ranking, or a figure that needs two tabs. And the discipline to answer cannot say when the fact is not there, however plausible the statement sounds."
    ]
  },
  {
    "label": "Make a Market",
    "to": "/make-market",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Quote a two sided market and let informed flow trade against you.",
    "terms": [
      "Optiver",
      "IMC",
      "SIG",
      "Jane Street",
      "Quoting under adverse selection. Tight quotes get picked off by the informed side, wide quotes get no fills at all, and the width that survives both grows with how much is still hidden."
    ]
  },
  {
    "label": "Pot Odds",
    "to": "/pot-odds",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Break-even equity and bluff frequencies, answered to the nearest percent.",
    "terms": [
      "Trading interviews",
      "The indifference arithmetic behind any risk and reward decision, done in your head and to the nearest percent rather than exactly."
    ]
  },
  {
    "label": "Dice Markets",
    "to": "/dice-markets",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Buy, sell or pass on a dealer's quote for the sum of five dice.",
    "terms": [
      "Prop firms",
      "Expected value under uncertainty, and the discipline to pass. Trading firms care as much about whether you trade a fair market as whether you spot a bad one."
    ]
  },
  {
    "label": "Card Markets",
    "to": "/card-markets",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "The same game with cards, where the deck itself carries information.",
    "terms": [
      "Prop firms",
      "Expected value with conditional information, and updating a price when new information arrives mid round."
    ]
  },
  {
    "label": "Fermi Estimation",
    "to": "/fermi",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Order-of-magnitude questions answered with a confidence interval.",
    "terms": [
      "Consulting",
      "Optiver",
      "Structured estimation and calibration: whether you actually know how much you know."
    ]
  },
  {
    "label": "Case Maths",
    "to": "/case-maths",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "The arithmetic of a consulting case, generated endlessly and timed.",
    "terms": [
      "consulting",
      "case maths",
      "mental math",
      "market sizing",
      "McKinsey",
      "BCG",
      "Bain",
      "Whether the standard moves are automatic under a clock, and whether you can say the method before the number."
    ]
  },
  {
    "label": "Case Exhibits",
    "to": "/case-exhibits",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "A case exhibit lands on the desk: compute the number, name the so-what, or decide.",
    "terms": [
      "consulting",
      "chart",
      "exhibit",
      "so what",
      "McKinsey",
      "BCG",
      "Bain",
      "Reading a table for the comparison that matters (a ratio, a gap, a trend) and saying what it means for the client's question, rather than reading the numbers aloud."
    ]
  },
  {
    "label": "Probability",
    "to": "/probability",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Timed multiple choice probability, where wrong answers deduct.",
    "terms": [
      "Optiver",
      "SIG",
      "Whether the standard families are automatic rather than worked out from scratch, and whether you can tell a question you can do from one you cannot before the clock decides for you."
    ]
  },
  {
    "label": "Probability (Hard)",
    "to": "/probability-hard",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Beat the Odds as candidates describe it: 30 questions, 90 seconds each, pick the closest.",
    "terms": [
      "Optiver",
      "Whether you can estimate to the nearest option under a per-question clock rather than compute exactly, and whether you skip when the shortlist is longer than two."
    ]
  },
  {
    "label": "Maven-Style Assessment",
    "to": "/maven-style-assessment",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "One sitting in the reported shape of the Maven Securities online assessment: typed mental maths, number and letter sequences, five-option probability and an estimation interval.",
    "terms": [
      "Maven Securities",
      "Whether the arithmetic holds up when every answer has to be typed and the clock is six seconds a question, whether a letter pattern reads as quickly as a number one, whether you leave the probability questions you cannot narrow down, and whether you can put honest bounds on a number you do not know."
    ]
  },
  {
    "label": "SIG-Style Assessments",
    "to": "/sig-style-assessment",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Markets & estimation",
    "drill": true,
    "summary": "Timed papers in the shape of SIG's Quant, Equity/Macro and Equity Research tests, each a step harder than the real one.",
    "terms": [
      "sig",
      "susquehanna",
      "hackerrank",
      "problem solving assessment",
      "equity research",
      "equity macro",
      "quant"
    ]
  },
  {
    "label": "Switch",
    "to": "/switch",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Name the four digit operator that rearranged one row into another.",
    "terms": [
      "Aon",
      "Schroders",
      "Rolls-Royce",
      "Deductive reasoning against a clock, and specifically reading a transformation backwards, which is a different skill from applying one forwards."
    ]
  },
  {
    "label": "Grid Gap",
    "to": "/grid-gap",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "A grid of shapes, one rule, one question mark. Find the shape that fits.",
    "terms": [
      "Aon",
      "Rolls-Royce",
      "Deductive reasoning: applying a rule you have been given, in one step and then in several, under a clock. Aon calls it deductive-logical thinking."
    ]
  },
  {
    "label": "Operators",
    "to": "/operators",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Read the panel, run the shapes through the operators, fill the gap.",
    "terms": [
      "Saville",
      "IMC",
      "Holding several freshly given rules in working memory while applying them, and inverting a process rather than just following it."
    ]
  },
  {
    "label": "Inductive Reasoning",
    "to": "/inductive-reasoning",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Nine tiles, eight follow a hidden rule and one breaks it. Find it.",
    "terms": [
      "Aon",
      "UBS",
      "Inductive reasoning: generating candidate rules from examples and discarding them quickly, which is a different skill from applying a rule you have been given."
    ]
  },
  {
    "label": "Motion",
    "to": "/motion",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Slide the blocks, get the ball to the exit, in the fewest moves you can.",
    "terms": [
      "Aon",
      "Nomura",
      "Planning: holding a route in your head and ordering the moves that clear it before you touch anything. Aon labels it complex planning capability, and with no reset a wrong first move is paid for."
    ]
  },
  {
    "label": "Figure Series",
    "to": "/figure-series",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Four figures in a row. Work out the rules and pick the fifth.",
    "terms": [
      "SHL",
      "Talent Q",
      "Plum",
      "Inductive reasoning in its commonest form: reading several independent rules off a short series and applying each one step further, under a clock that allows about a minute an item."
    ]
  },
  {
    "label": "Logical Statements",
    "to": "/logical-statements",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "A few statements, then one more: always, sometimes or never true?",
    "terms": [
      "Suited",
      "PJT",
      "Houlihan Lokey",
      "Deduction under a clock: following a chain of alls and nos, reading some as at least one and nothing more, and recognising when the statements simply do not settle the question, which is the verdict most often missed."
    ]
  },
  {
    "label": "Verbal Statements",
    "to": "/verbal-statements",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Six tabs of text about one company, 49 statements, true, false or cannot say, twelve minutes.",
    "terms": [
      "Aon",
      "Nomura",
      "UBS",
      "Morgan Stanley",
      "Finding the right tab fast and reading one sentence exactly: whether it says the thing, says the opposite, or says nothing about it. And the discipline to answer cannot say when a likely-sounding statement is not actually there."
    ]
  },
  {
    "label": "Situational Strengths",
    "to": "/situational-strengths",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Rank four responses to a spring week scenario from most to least effective.",
    "terms": [
      "Cappfinity",
      "HSBC",
      "Lloyds",
      "SHL",
      "Judgement and ownership rather than knowledge: whether you keep the right person informed, own a mistake straight away, escalate without going over heads, and do the right thing when nobody is watching. The skill is the ranking between the two plausible answers."
    ]
  },
  {
    "label": "Capp-Style Assessment",
    "to": "/capp-style-assessment",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "One sitting in the reported shape of the Rothschild & Co online assessment: situational judgement, behavioural sliders and twelve numerical questions.",
    "terms": [
      "Cappfinity",
      "Rothschild & Co",
      "HSBC",
      "Lloyds",
      "AtkinsRéalis",
      "Judgement against the strengths Rothschild says it looks for, consistency across the behavioural pairs, and unhurried numeracy: reading a chart or table correctly and calculating without a trick."
    ]
  },
  {
    "label": "EY-Style Assessment",
    "to": "/ey-style-assessment",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "One sitting in the reported shape of the Discover EY online assessment: scenarios at a professional services firm, behavioural sliders and twelve chart questions.",
    "terms": [
      "Cappfinity",
      "SHL",
      "EY",
      "Judgement against the eight skills EY says it hires on (proactive, doing the right thing, curious, building relationships, agility, thinking critically, embracing technology, motivated), consistency across the behavioural pairs, and unhurried numeracy with the time recorded."
    ]
  },
  {
    "label": "Balloons",
    "to": "/balloons",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "The pymetrics balloon game Blackstone sends: pump for five cents, collect before it bursts.",
    "terms": [
      "pymetrics",
      "Blackstone",
      "JP Morgan",
      "Risk tolerance and learning: how far you pump the balloons you collect, whether a burst makes you pump that colour less, and how steady your stopping point is. The real game feeds a trait profile rather than a score, so the practice is in having a stop rule per colour before the first balloon."
    ]
  },
  {
    "label": "Pymetrics-Style Games",
    "to": "/pymetrics-style-games",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Nine short games in the pymetrics format, each explained before it starts.",
    "terms": [
      "pymetrics",
      "JP Morgan",
      "Blackstone",
      "Planning, learning from outcomes, effort, impulse control, number sense and trust: the traits the pymetrics battery reports rather than a mark. The real thing cannot be passed or failed, so what practice buys is knowing every game's rules before its clock starts."
    ]
  },
  {
    "label": "Arctic Shores-Style Tasks",
    "to": "/arctic-shores-style-tasks",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Twelve short behaviour tasks in the shape of the Arctic Shores pool, run back to back and set harder than the reports.",
    "terms": [
      "Arctic Shores",
      "Maven Securities",
      "The traits the behaviour tests read: risk appetite, attention under distraction, working memory, task switching, learning from feedback, planning, cooperation and calibration. Arctic Shores publishes no marking, so the points here are ours, and the readout says what each task reads as."
    ]
  },
  {
    "label": "Wonderlic-Style Test",
    "to": "/wonderlic-style-test",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Fifty mixed questions in twelve minutes. Almost nobody finishes.",
    "terms": [
      "Wonderlic",
      "Criteria CCAT",
      "Lazard",
      "General cognitive ability under heavy time pressure, and the judgement that comes with it: whether you can tell in a couple of seconds that a question is going to cost you a minute, and move on. That call is worth more marks here than being clever on any single item."
    ]
  },
  {
    "label": "Battery",
    "to": "/battery",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Five short games back to back, with the rules changing every time.",
    "terms": [
      "Arctic Shores",
      "HireVue",
      "Optiver",
      "Switching between unrelated tasks under time, and the specific cost of arriving cold: the first thirty seconds of every game is spent working out the rules, and that is paid five times rather than once."
    ]
  },
  {
    "label": "Neuro",
    "to": "/neuro",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Four longer cognitive tasks, scored on hits less false alarms.",
    "terms": [
      "BrainsFirst",
      "IMC",
      "Arctic Shores",
      "Updating working memory, anticipation, switching between rules, and whether accuracy holds once responding has gone automatic. The four abilities the neuroscience style assessments are built around."
    ]
  },
  {
    "label": "Towers",
    "to": "/towers",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Rebuild the target towers one top floor at a time, in as few moves as you can.",
    "terms": [
      "Optiver",
      "Planning: holding a sequence of moves in your head and seeing which floor has to get out of the way first. Psychologists call the task the Tower of London, a relative of the Tower of Hanoi without the size rule."
    ]
  },
  {
    "label": "Digit Match",
    "to": "/digit-match",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Pick the exact copy of a string of digits before a shrinking clock runs out.",
    "terms": [
      "Optiver",
      "Perceptual speed and accuracy: how fast you can compare two strings without your eye filling in what it expects to see."
    ]
  },
  {
    "label": "Arrow Game",
    "to": "/arrows",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Answer the centre arrow, ignore the flankers, reverse on red.",
    "terms": [
      "Arctic Shores",
      "pymetrics",
      "Response conflict and inhibition: whether you can follow a rule that fights your first instinct, and how fast you recover after a mistake."
    ]
  },
  {
    "label": "Reaction Time",
    "to": "/reaction-time",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Wait for green, click, averaged over five rounds.",
    "terms": [
      "Gamified batteries",
      "Simple reaction speed, the baseline every timed game is layered on top of."
    ]
  },
  {
    "label": "Memory Digits",
    "to": "/memory-digits",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Memorise a flashing digit sequence and type it back.",
    "terms": [
      "HireVue",
      "BAE Systems",
      "Trading screens",
      "Working memory, specifically digit span: how much you can hold while something else demands attention."
    ]
  },
  {
    "label": "Sequence Memory",
    "to": "/sequence-memory",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Repeat a growing pattern of squares in order.",
    "terms": [
      "Arctic Shores",
      "pymetrics",
      "Sequential and spatial working memory, and attention across a longer stimulus."
    ]
  },
  {
    "label": "Visual Memory",
    "to": "/visual-memory",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Memorise flashed tiles on a grid that keeps growing.",
    "terms": [
      "Gamified batteries",
      "Spatial recall of information presented all at once, which is a different skill from remembering a sequence."
    ]
  },
  {
    "label": "Chimp Test",
    "to": "/chimp-test",
    "group": "Careers",
    "section": "OA Prep",
    "category": "Cognitive & reaction",
    "drill": true,
    "summary": "Numbers appear, then hide. Click them in ascending order.",
    "terms": [
      "Gamified batteries",
      "Fast encoding of position and value together, under a very short exposure."
    ]
  },
  {
    "label": "Which OA for my firm",
    "to": "/oa-prep#find-your-firm",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Which test your firm sends, and the drill that trains it.",
    "terms": [
      "online assessment",
      "aptitude",
      "which test",
      "provider",
      "firm"
    ]
  },
  {
    "label": "Your weak spots",
    "to": "/oa-prep#weak-spots",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Which test your firm sends, and the drill that trains it.",
    "terms": [
      "online assessment",
      "aptitude",
      "which test",
      "provider",
      "firm"
    ]
  },
  {
    "label": "Practice Questions",
    "to": "/practice",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Finance and brainteaser questions with instant feedback by topic.",
    "terms": [
      "interview questions",
      "finance",
      "question bank",
      "Technical knowledge and recall, not speed."
    ]
  },
  {
    "label": "Overall Leaderboard",
    "to": "/oa-leaderboard",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "The combined board across every ranked drill."
  },
  {
    "label": "Weekly League",
    "to": "/league",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Your weekly league: thirty people at your level, promotion on Monday.",
    "terms": [
      "league",
      "weekly",
      "promotion",
      "bronze",
      "silver",
      "gold"
    ]
  },
  {
    "label": "1v1 Challenge",
    "to": "/1v1",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Challenge a friend to the same drill, same questions, same clock.",
    "terms": [
      "duel",
      "challenge",
      "friend"
    ]
  },
  {
    "label": "Clans",
    "to": "/clans",
    "group": "Careers",
    "section": "OA Prep",
    "summary": "Team up across universities; the top three clans each week win quest points.",
    "terms": [
      "clan",
      "team",
      "tournament",
      "squad",
      "guild"
    ]
  },
  {
    "label": "Learn Technicals",
    "to": "/learn",
    "group": "Careers",
    "section": "Interviews",
    "summary": "Technicals as a path of short lessons: IB, asset management, FICC and quant, with reviews.",
    "terms": [
      "duolingo",
      "technicals",
      "lessons",
      "accounting",
      "valuation",
      "bonds",
      "probability",
      "xp"
    ]
  },
  {
    "label": "Interview Course",
    "to": "/interview-course",
    "group": "Careers",
    "section": "Interviews",
    "summary": "The interview course, module by module, with a tutor."
  },
  {
    "label": "Firm Prep",
    "to": "/interview-prep",
    "group": "Careers",
    "section": "Interviews",
    "summary": "Fit, behavioural and HireVue questions for a named firm, marked.",
    "terms": [
      "firm prep",
      "questions",
      "hirevue"
    ]
  },
  {
    "label": "HireVue Prep",
    "to": "/mock-interview",
    "group": "Careers",
    "section": "Interviews",
    "summary": "HireVue prep: the recorded video round, rehearsed on camera and marked.",
    "terms": [
      "hirevue",
      "hire vue",
      "video interview",
      "recorded interview",
      "mock interview",
      "kpmg",
      "pwc"
    ]
  },
  {
    "label": "Quant Interviewer",
    "to": "/quant-interview",
    "group": "Careers",
    "section": "Interviews",
    "summary": "A spoken quant interview: arithmetic, probability, a market, an estimate, the behavioural round, marked against what gets offers.",
    "terms": [
      "quant",
      "trading",
      "jane street",
      "optiver",
      "sig",
      "imc",
      "citadel",
      "market making",
      "probability",
      "mock interview",
      "voice"
    ]
  },
  {
    "label": "AI Interviewer",
    "to": "/ai-interviewer",
    "group": "Careers",
    "section": "Interviews",
    "summary": "A spoken mock interview on whatever you choose: the role, the firm, the topics, your CV. Planned, asked, followed up and marked.",
    "terms": [
      "ai interviewer",
      "mock interview",
      "custom interview",
      "practice interview",
      "job description",
      "technical interview",
      "behavioural",
      "first round",
      "final round",
      "interview simulator"
    ]
  },
  {
    "label": "Likely Questions",
    "to": "/likely-questions",
    "group": "Careers",
    "section": "Interviews",
    "summary": "The questions your interview is likely to ask, from your CV, statement or pitch deck and a web search of what that interview asks.",
    "terms": [
      "likely questions",
      "interview questions",
      "predict interview questions",
      "questions they will ask",
      "glassdoor",
      "superday",
      "oxbridge interview",
      "personal statement",
      "pitch deck",
      "investor pitch"
    ]
  },
  {
    "label": "Case Prep",
    "to": "/case-prep",
    "group": "Careers",
    "section": "Interviews",
    "summary": "McKinsey, BCG and Bain case prep: the AI case, the drills, the course, the dates.",
    "terms": [
      "consulting",
      "case interview",
      "mckinsey",
      "bcg",
      "bain",
      "mbb",
      "casing"
    ]
  },
  {
    "label": "Case Interview",
    "to": "/case-interview",
    "group": "Careers",
    "section": "Interviews",
    "summary": "A full case with an AI interviewer, marked stage by stage.",
    "terms": [
      "consulting",
      "case",
      "mbb",
      "mock case",
      "interviewer-led",
      "candidate-led"
    ]
  },
  {
    "label": "Case Structure",
    "to": "/case-structure",
    "group": "Careers",
    "section": "Interviews",
    "summary": "A case prompt, two minutes, your structure marked for MECE and tailoring.",
    "terms": [
      "consulting",
      "framework",
      "mece",
      "issue tree",
      "structuring"
    ]
  },
  {
    "label": "Playbook free edition",
    "to": "/spring-week-playbook/free",
    "group": "Careers",
    "section": "Resources",
    "summary": "The free edition of the playbook."
  },
  {
    "label": "Guides",
    "to": "/guides",
    "group": "Careers",
    "section": "Resources",
    "summary": "When spring weeks and internships open, who can apply, why firms close early."
  },
  {
    "label": "All resources",
    "to": "/resources",
    "group": "Careers",
    "section": "Resources",
    "summary": "Every guide and download in one place."
  },
  {
    "label": "Startup resources",
    "to": "/startups",
    "group": "Careers",
    "section": "Resources",
    "summary": "Fundraising, investor lists, accelerators and pitch decks for founders.",
    "terms": [
      "startup",
      "founder",
      "fundraising",
      "investors",
      "pitch deck",
      "accelerator",
      "safe",
      "vc"
    ]
  },
  {
    "label": "Community",
    "to": "/community",
    "group": "Careers",
    "section": "Community",
    "summary": "Post questions and wins, swap test and interview notes, and level up as you help others.",
    "terms": [
      "community",
      "chat",
      "forum",
      "ask",
      "peers",
      "discussion"
    ]
  },
  {
    "label": "Weekly Workshops",
    "to": "/workshops",
    "group": "Careers",
    "section": "Community",
    "summary": "A live workshop each week on applications, tests and interviews. Free with simplytk+.",
    "terms": [
      "workshop",
      "webinar",
      "live session",
      "event",
      "class"
    ]
  },
  {
    "label": "WhatsApp Community",
    "to": "/whatsapp",
    "group": "Careers",
    "section": "Community",
    "summary": "The WhatsApp community.",
    "terms": [
      "whatsapp",
      "group",
      "community",
      "chat"
    ]
  },
  {
    "label": "Applying to Imperial",
    "to": "/universities",
    "group": "Universities",
    "section": "Universities",
    "summary": "Applying to Imperial: which test each course needs, which interview, and every date this cycle.",
    "terms": [
      "imperial",
      "university",
      "ucas",
      "admissions",
      "sixth form",
      "year 13",
      "deadlines",
      "interview"
    ]
  },
  {
    "label": "TMUA and ESAT Guide",
    "to": "/admissions-tests",
    "group": "Universities",
    "section": "Universities",
    "summary": "The TMUA and ESAT for Imperial: format, dates, the free official papers, and the drills that help.",
    "terms": [
      "tmua",
      "esat",
      "admissions test",
      "imperial",
      "past papers",
      "maths test",
      "uat-uk"
    ]
  },
  {
    "label": "ESAT and TMUA Question Bank",
    "to": "/admissions-questions",
    "group": "Universities",
    "section": "Universities",
    "summary": "Original ESAT and TMUA questions by module, topic and difficulty, each with a worked solution.",
    "terms": [
      "esat",
      "tmua",
      "question bank",
      "practice questions",
      "worked solutions",
      "physics",
      "chemistry",
      "biology",
      "maths"
    ]
  },
  {
    "label": "ESAT and TMUA Timed Sets",
    "to": "/admissions-timed",
    "group": "Universities",
    "section": "Universities",
    "summary": "Timed ESAT and TMUA sets in a test-style layout: flag, navigator, then marks by topic.",
    "terms": [
      "esat",
      "tmua",
      "timed",
      "diagnostic",
      "starter check",
      "hardest"
    ]
  },
  {
    "label": "ESAT and TMUA Study Plan",
    "to": "/admissions-plan",
    "group": "Universities",
    "section": "Universities",
    "summary": "Every ESAT and TMUA topic marked weak, building or secure, and what to work on next.",
    "terms": [
      "esat",
      "tmua",
      "study plan",
      "revision",
      "topics",
      "progress"
    ]
  },
  {
    "label": "TMUA Logic and Proof",
    "to": "/tmua-logic",
    "group": "Universities",
    "section": "Universities",
    "summary": "Timed practice for TMUA Paper 2 logic: conditions, converse, negation, proof errors, misses explained.",
    "terms": [
      "tmua",
      "paper 2",
      "logic",
      "proof",
      "necessary and sufficient",
      "contrapositive",
      "converse",
      "counterexample",
      "negation",
      "imperial"
    ]
  },
  {
    "label": "EFDS Interview Practice",
    "to": "/efds-interview",
    "group": "Universities",
    "section": "Universities",
    "summary": "Original practice for the Imperial EFDS interview, marked on how you reason.",
    "terms": [
      "efds",
      "imperial",
      "economics finance and data science",
      "interview",
      "university interview",
      "mock interview",
      "admissions"
    ]
  },
  {
    "label": "EFDS Mock Interview",
    "to": "/efds-mock",
    "group": "Universities",
    "section": "Universities",
    "summary": "A spoken 20-minute EFDS mock: motivation, one problem with follow-ups, then a report. Speech stays on your device.",
    "terms": [
      "efds",
      "imperial",
      "mock interview",
      "spoken",
      "voice",
      "university interview",
      "admissions"
    ]
  },
  {
    "label": "Engineering Interview Practice",
    "to": "/engineering-interview",
    "group": "Universities",
    "section": "Universities",
    "summary": "Original maths and physics practice for Imperial EEE, Aeronautics and Mechanical interviews. No Further Maths.",
    "terms": [
      "engineering",
      "imperial",
      "electrical engineering",
      "electronic engineering",
      "aeronautical engineering",
      "aeronautics",
      "mechanical engineering",
      "physics interview",
      "university interview",
      "admissions",
      "esat"
    ]
  },
  {
    "label": "Interview Method Guide",
    "to": "/interview-method",
    "group": "Universities",
    "section": "Universities",
    "summary": "Seven steps for an unseen interview problem, one worked aloud, and notes by subject.",
    "terms": [
      "interview",
      "admissions interview",
      "problem solving",
      "imperial"
    ]
  },
  {
    "label": "Personal Statement Guide",
    "to": "/personal-statement-guide",
    "group": "Universities",
    "section": "Universities",
    "summary": "The three-question UCAS statement: a method, an example, and what to read for each subject.",
    "terms": [
      "ucas",
      "personal statement",
      "reading list",
      "supercurricular",
      "super-curricular"
    ]
  },
  {
    "label": "PS Builder",
    "to": "/ps-builder",
    "group": "Universities",
    "section": "Universities",
    "summary": "Build and review your UCAS personal statement.",
    "terms": [
      "ucas",
      "personal statement"
    ]
  },
  {
    "label": "Study Coach",
    "to": "/study-coach",
    "group": "Academics",
    "section": "Academics",
    "summary": "A tutor, exam-style questions marked point by point, and an essay marker for your exam board.",
    "terms": [
      "revision",
      "a-level",
      "gcse",
      "exam questions",
      "mark scheme",
      "tutor",
      "essay"
    ]
  },
  {
    "label": "Flashcards",
    "to": "/flashcards",
    "group": "Academics",
    "section": "Academics",
    "summary": "Your own decks on a spaced repetition schedule, with Anki and Quizlet import and cards drafted from your notes.",
    "terms": [
      "anki",
      "quizlet",
      "spaced repetition",
      "revision",
      "cards",
      "decks",
      "memorise"
    ]
  },
  {
    "label": "Focus Timer",
    "to": "/focus",
    "group": "Academics",
    "section": "Academics",
    "summary": "A timer for a revision or prep session, with your study time by day and by subject.",
    "terms": [
      "pomodoro",
      "study timer",
      "revision timer",
      "study time",
      "stopwatch"
    ]
  },
  {
    "label": "Periodic Table",
    "to": "/periodic-table",
    "group": "Academics",
    "section": "Academics",
    "summary": "All 118 elements, searchable, with a quiz on symbols and names.",
    "terms": [
      "chemistry",
      "elements",
      "atomic number",
      "relative atomic mass"
    ]
  },
  {
    "label": "Physics Equations",
    "to": "/physics-equations",
    "group": "Academics",
    "section": "Academics",
    "summary": "GCSE and A-Level physics equations by topic, every symbol and unit explained, printable.",
    "terms": [
      "formula sheet",
      "formulae",
      "equation sheet",
      "physics",
      "revision"
    ]
  },
  {
    "label": "Grades Tracker",
    "to": "/grades",
    "group": "Academics",
    "section": "Academics"
  },
  {
    "label": "Mentee portal",
    "to": "/mentoring",
    "group": "Academics",
    "section": "Academics",
    "summary": "Your mentoring portal: the plan, the week, the next call.",
    "terms": [
      "mentee",
      "portal"
    ]
  },
  {
    "label": "The section",
    "to": "/self-improvement",
    "group": "Self-improvement",
    "section": "Self-improvement",
    "summary": "Habits, diary and stacks, scored on consistency."
  },
  {
    "label": "My Portal",
    "to": "/portal",
    "group": "Self-improvement",
    "section": "Self-improvement",
    "summary": "Your own pages: to-do lists, a calendar, boards and notes, laid out your way.",
    "terms": [
      "notion",
      "workspace",
      "to-do",
      "todo",
      "planner",
      "calendar",
      "video ideas",
      "my space"
    ]
  },
  {
    "label": "Habit Tracker",
    "to": "/habit-tracker",
    "group": "Self-improvement",
    "section": "Self-improvement",
    "summary": "Up to eight habits, scored on how often you kept them.",
    "terms": [
      "habits",
      "consistency"
    ]
  },
  {
    "label": "Daily Diary",
    "to": "/diary",
    "group": "Self-improvement",
    "section": "Self-improvement",
    "summary": "One private entry a day."
  },
  {
    "label": "Stack Tracker",
    "to": "/stacks",
    "group": "Self-improvement",
    "section": "Self-improvement",
    "summary": "What you are trying, what you expected, and the verdict."
  }
];

/** Pages that are part of simplytk+, which the iOS app does not show (it sells nothing). */
export const PAID_ONLY_PATHS = ['/workshops'];

export type ExploreSection = { section: string; group: string; entries: ExploreEntry[] };

/** Entries grouped into their sections, keeping the catalogue order. */
export function exploreSections(entries: ExploreEntry[]): ExploreSection[] {
  const sections: ExploreSection[] = [];
  for (const entry of entries) {
    const last = sections[sections.length - 1];
    if (last && last.section === entry.section && last.group === entry.group) last.entries.push(entry);
    else sections.push({ section: entry.section, group: entry.group, entries: [entry] });
  }
  return sections;
}

/** The site's search: every word must appear in the label, summary, section, category, group or terms. */
export function searchExplore(query: string, entries: ExploreEntry[] = EXPLORE_ENTRIES): ExploreEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return entries;
  return entries.filter((entry) => {
    const haystack = [entry.label, entry.summary ?? '', entry.section, entry.category ?? '', entry.group, ...(entry.terms ?? [])]
      .join(' ')
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

/** The entries a platform shows: iOS leaves out the paid-only pages. */
export function exploreEntriesFor(ios: boolean): ExploreEntry[] {
  return ios ? EXPLORE_ENTRIES.filter((entry) => !PAID_ONLY_PATHS.includes(entry.to)) : EXPLORE_ENTRIES;
}
