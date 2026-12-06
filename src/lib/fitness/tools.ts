/**
 * The Health and Fitness tool list and questions, copied from simplytk.com
 * (src/lib/fitness/tools.ts) so the app's hub reads the same as the website's.
 */

export interface FitnessTool {
  to: string;
  name: string;
  /** Nav label, shorter than the page name. */
  navLabel: string;
  summary: string;
  /** What this one does that the calculators it competes with do not. */
  difference: string;
  icon:
    | "flame"
    | "dumbbell"
    | "ruler"
    | "layers"
    | "trending"
    | "heart"
    | "medal"
    | "notebook"
    | "trophy"
    | "clipboard";
  /** Mentee-only tools are labelled so nobody hits a sign-in wall unwarned. */
  gated?: boolean;
}

export const FITNESS_TOOLS: FitnessTool[] = [
  {
    to: "/tdee-calculator",
    name: "TDEE and macro calculator",
    navLabel: "TDEE & Macros",
    summary:
      "Maintenance calories and macros, built from your actual week rather than one vague word about how active you are.",
    difference:
      "Activity comes from your steps and your real training sessions, and the multiplier it works out is shown rather than hidden. The result is a range, because these equations are within 10% for about four people in five and pretending otherwise is dishonest.",
    icon: "flame",
  },
  {
    to: "/one-rep-max",
    name: "One rep max calculator",
    navLabel: "One Rep Max",
    summary:
      "Your max from a set, or from weight, reps and RPE the way lifters actually train, plus the tables to programme from.",
    difference:
      "Six formulas weighted by rep range instead of one picked arbitrarily, an RPE mode almost no free calculator offers, and a hard stop at twelve reps where the maths stops working.",
    icon: "dumbbell",
  },
  {
    to: "/strength-score",
    name: "DOTS, IPF GL and Wilks",
    navLabel: "Strength Score",
    summary:
      "All three bodyweight-adjusted scores from one total, with a straight answer on which federation uses which.",
    difference:
      "Settles who lifted better between two people of different sizes, which is the question these formulas exist for and most calculators skip. Bodyweight is clamped where the curves stop behaving instead of quietly reporting a score that rises with bodyweight.",
    icon: "medal",
  },
  {
    to: "/strength-board",
    name: "Student strength board",
    navLabel: "Strength Board",
    summary:
      "An opt-in board of UK students ranked on DOTS, with a university table built from verified members only.",
    difference:
      "Ranked on DOTS rather than raw total, so bodyweight is not an advantage and a 62 kg lifter can top it. Separate from the training log by design: nothing you log is ever published here, and withdrawing takes one click.",
    icon: "trophy",
  },
  {
    to: "/body-fat-calculator",
    name: "Body fat and FFMI",
    navLabel: "Body Fat & FFMI",
    summary:
      "A tape measure, the US Navy method, and the height-normalised FFMI that tells you how much muscle you carry.",
    difference:
      "FFMI leads and body fat supports it, normalisation to a 1.8 m frame is included rather than quietly skipped, and every figure carries the error band the method actually has.",
    icon: "ruler",
  },
  {
    to: "/plate-calculator",
    name: "Plate calculator",
    navLabel: "Plate Calculator",
    summary:
      "What goes on each side of the bar, for the plates your gym owns, with a warm-up ramp to your working set.",
    difference:
      "Your plate inventory is an input. When a weight cannot be made it says so and gives the closest one that can, instead of printing an arrangement that does not exist.",
    icon: "layers",
  },
  {
    to: "/programme-builder",
    name: "Training programme builder",
    navLabel: "Programme Builder",
    summary:
      "Four questions and you have a full week: the lifts, the sets and reps, the effort targets and the rule for adding weight.",
    difference:
      "Deterministic rather than AI-generated, so it cannot invent an exercise or contradict itself between two sessions. It also shows the weekly set count per movement, so you can check the balance instead of trusting it.",
    icon: "clipboard",
  },
  {
    to: "/cut-or-bulk",
    name: "Cut or bulk timeline",
    navLabel: "Cut or Bulk",
    summary:
      "How long a cut or a lean gain takes, what you eat each week, and how much of the change is fat versus muscle.",
    difference:
      "Calories fall as you do, because maintenance does. The fat and lean split is shown, which is the honest argument for going slower.",
    icon: "trending",
  },
  {
    to: "/lift-log",
    name: "Training log",
    navLabel: "Training Log",
    summary:
      "Log the set that mattered and watch your estimated max move over months instead of guessing from memory.",
    difference:
      "Deliberately small, and it uses the same estimation as the calculator so the two can never disagree. Private to your account, never on a leaderboard, and you can delete the lot from the page itself.",
    icon: "notebook",
    gated: true,
  },
  {
    to: "/health-coach",
    name: "AI health coach",
    navLabel: "Health Coach",
    summary:
      "Connect Oura, Strava or Hevy and get coaching over your own training, sleep and recovery data.",
    difference:
      "Reads your real data rather than a form you filled in once. Available to registered mentees.",
    icon: "heart",
    gated: true,
  },
];

export const FITNESS_FAQS = [
  {
    q: "Are these tools free?",
    a: "Every calculator here is free with no signup and no email. The AI health coach is the exception: it connects to your own Oura, Strava or Hevy account, so it is limited to registered mentees.",
  },
  {
    q: "How accurate are the numbers?",
    a: "Accurate enough to start from, not accurate enough to treat as facts about your body. Calorie equations land within 10% for roughly four people in five, one-rep max estimates are within about 3% off low reps and worse as reps climb, and a tape measure is within 3 to 4 points of a DEXA scan. Every page here shows its error band instead of printing one confident figure, and tells you how to correct the estimate against real data.",
  },
  {
    q: "I am 16. Can I use these?",
    a: "Yes, with one deliberate limit: the calorie tools will show you maintenance, protein and lean gain targets, but they will not produce a weight-loss target for anyone under 18. Cutting calories while you are still growing affects height, bone density and puberty, and it is a decision for a GP or a registered dietitian rather than a web page. Training hard and eating enough is what changes how you look at that age anyway.",
  },
  {
    q: "Should I use DOTS, IPF GL or Wilks?",
    a: "Whichever your federation scores on. DOTS replaced Wilks across most non-IPF federations from 2019, and USA Powerlifting and the USPA use it for Best Lifter. The IPF did not adopt DOTS; it made IPF GL Points official in May 2020, so British Powerlifting and the other IPF affiliates use that. Wilks is the number most gyms still quote and almost nobody competes under. The strength score page gives you all three at once so you never have to guess.",
  },
  {
    q: "Why is there no BMI calculator?",
    a: "Because it is the most searched body composition tool and the worst one for this audience. BMI cannot tell muscle from fat, so it misclassifies exactly the lean, athletic teenagers this site talks to, and it is a common route into fixating on a number that means very little. FFMI answers the question people are actually asking.",
  },
];
