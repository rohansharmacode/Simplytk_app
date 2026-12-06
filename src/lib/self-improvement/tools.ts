/**
 * The Self-improvement tool list and questions, copied from simplytk.com
 * (src/lib/self-improvement/tools.ts) so the app's hub reads the same as the website's.
 * Three answers are reworded for the app, which keeps these logs on the phone.
 */

export interface SelfImprovementTool {
  to: string;
  name: string;
  /** Nav label, shorter than the page name. */
  navLabel: string;
  summary: string;
  /** What this one does that the trackers it competes with do not. */
  difference: string;
  icon: "check" | "notebook" | "layers";
  /** Needs an account, so nobody hits a sign-in wall unwarned. */
  gated?: boolean;
}

export const SELF_IMPROVEMENT_TOOLS: SelfImprovementTool[] = [
  {
    to: "/habit-tracker",
    name: "Habit tracker",
    navLabel: "Habit Tracker",
    summary:
      "Up to eight habits, grouped by what they are for, each with its own weekly count or rota, scored on consistency rather than on a perfect run, with one weighted score for the week.",
    difference:
      "The headline number is how many of the days you meant to that you kept, not your streak. Missing one day does not measurably change whether a habit forms, so a tracker that resets you to zero for it is lying to you about your own progress. A day you were ill or away can be marked skipped and left out. Habits for OA prep, applications and the diary tick themselves from what you already did on the site.",
    icon: "check",
    gated: true,
  },
  {
    to: "/diary",
    name: "Daily diary",
    navLabel: "Daily Diary",
    summary:
      "One entry a day, with a prompt when the blank page is the problem, and an optional note of how the day went.",
    difference:
      "Private in the way the database enforces rather than the way the marketing claims: no browser has any privilege on the table, so every read goes through a check on your session. Nothing you write is read by a model, scored, or shown to anyone.",
    icon: "notebook",
    gated: true,
  },
  {
    to: "/stacks",
    name: "Stack tracker",
    navLabel: "Stacks",
    summary:
      "Your supplement stack, your skincare routine, any protocol you are running: what each thing is, what you expected from it, how long you have given it, and the verdict.",
    difference:
      "It asks what you expect to notice before you start, because that is the only defence a one person trial has against deciding afterwards that whatever happened was the point. It will not ask for a verdict before the honest number of weeks has passed (eight for most supplements and skincare), and it points out when you have started two things at once, since then you cannot know which one worked.",
    icon: "layers",
    gated: true,
  },
];

export const SELF_IMPROVEMENT_FAQS = [
  {
    q: "Who can see what I write?",
    a: "Only you. In the app, habits, the diary and stacks are kept on this phone for your account, and a second account signed in on the same phone starts with its own. Nothing here is sent anywhere, aggregated, published, put on a leaderboard, or read by an AI model. They do not sync with your simplytk.com copy yet.",
  },
  {
    q: "Why does it cap me at eight habits?",
    a: "Because a list of fifteen habits becomes a daily list of fifteen small failures, and that is the most common way people stop using a tracker at all. Eight is already more than most people keep. Archiving one you have finished with frees a slot and keeps the history you built.",
  },
  {
    q: "What if I was ill, or it was a rest day?",
    a: "Tap the day a second time to mark it skipped. A skipped day is left out of every figure: it does not count as kept and it does not count as missed, and it does not break a streak. That is different from a day you simply did not do it, which does count against you. Habits can also run on a rota (Monday, Wednesday, Friday, say), and then the other days are off days rather than misses.",
  },
  {
    q: "How is the weekly score worked out?",
    a: "Each habit gets the share of its target you kept this week, capped at one. Those are averaged with the weight you gave each habit (nice to have, matters, non-negotiable, counting one, two and three), and the result is graded: 90 and above is excellent, 70 is good, 50 is getting there, below that is a rough week. So gym three of four at full weight, reading five of five and meditation two of seven at the lowest weight comes out at 76%, which is good, rather than three separate numbers to feel bad about.",
  },
  {
    q: "What does it mean when a habit ticks itself?",
    a: "You can link a habit to applications sent or the diary. The tracker then ticks it from the record you already keep, so marking two applications as applied in My applications, or writing in the diary, completes the habit without you logging it twice. Linked habits cannot be tapped by hand; unlink one from its edit button if you want to tick it yourself. Linking to OA prep sessions is on simplytk.com only for now.",
  },
  {
    q: "I missed a day. Have I lost my progress?",
    a: "No, and the tracker is built to tell you so. The study that produced the 66 day figure people quote also found that missing a single opportunity had no measurable effect on how automatic the habit became. That is why consistency over 30 days is the number shown largest here and the streak is a smaller figure beside it.",
  },
  {
    q: "Can I fill in a day I forgot?",
    a: "Yes, up to a fortnight back. People remember on Tuesday that they went for a run on Sunday, and a tracker that refuses to record it teaches you the record is wrong, at which point you stop looking at it. Two weeks is long enough to catch up and short enough that nobody is reconstructing a fictional history.",
  },
  {
    q: "Does the diary do anything with what I write?",
    a: "It stores it and shows it back to you. There is no analysis, no sentiment score and no AI summary. The prompt shown each day is picked from a fixed list by the date, so it is the same prompt whenever you open it and it never depends on what you wrote before.",
  },
  {
    q: "Why will the stack tracker not let me judge something after two weeks?",
    a: "It will, if you want to: the keep, pause and drop buttons are always there, and stopping for a reaction or a side effect is always right. What it does is tell you it is too early and how long is left on the trial length you set. The timelines come from how long each thing takes to show: creatine saturates in about four weeks, vitamin D levels plateau at eight, omega-3 takes months to change tissue levels, and dermatologists give an acne product six to eight weeks before judging it, with retinoids often making things worse for the first few. Most people give up on a supplement at three to four weeks, which is before most of them can have done anything.",
  },
  {
    q: "Is the stack tracker medical advice?",
    a: "No. It is a log of what you decided to try and what you noticed, kept so that you decide the next thing from a record rather than a memory. A pharmacist will check a supplement against anything you are prescribed for free, and anything that treats a diagnosis belongs with your GP. The page says so next to the list, every time.",
  },
  {
    q: "How do I delete it?",
    a: "From the screen itself. Any single diary day has a delete button, a habit you have finished with can be archived so it leaves your list without throwing away the history, and the button on the habit tracker deletes the whole log at once: every habit, every tick and every diary entry, straight away. Stacks have the same: delete one item, one stack, or every stack, from the stack tracker.",
  },
];
