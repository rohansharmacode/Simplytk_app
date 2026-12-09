/**
 * simplytk.com/why-simplytk (src/routes/why-simplytk.tsx on the website): the comparison with
 * Trackr, row for row. `true` and `false` are a tick and a cross.
 */
export type CompareCell = string | true | false;

export type CompareRow = {
  feature: string;
  simplytk: CompareCell;
  trackr: CompareCell;
  note?: string;
  /** About something we sell: left out of the iOS app. */
  sells?: boolean;
};

export const COMPARE_CHECKED = 'Checked against Trackr\'s public pages on 4 October 2026.';

export const COMPARE_ROWS: CompareRow[] = [
  {
    feature: "Price for instant alerts",
    simplytk: "Free",
    trackr: "£30 per opportunity type per tracker (US $50, EU €30), per cycle",
  },
  {
    feature: "Alert channels",
    simplytk: "Email, browser and phone push, weekly digest, calendar feed",
    trackr: "WhatsApp channel (Europe, manual approval), email (US)",
  },
  {
    feature: "Alerts filtered to the firms you pick",
    simplytk: true,
    trackr: false,
    note: "Trackr alerts are per tracker and opportunity type.",
  },
  {
    feature: "Reopenings flagged",
    simplytk: true,
    trackr: "Premium feature",
  },
  {
    feature: "When each listing was last confirmed live, and from what source",
    simplytk: true,
    trackr: false,
  },
  {
    feature: "Stage now",
    simplytk:
      "Counted student reports by desk, with the latest time; the feed's stage shown beside it",
    trackr: "One staff-set stage per programme, no division, count or time",
  },
  {
    feature: "Process steps and materials per programme",
    simplytk: true,
    trackr: true,
    note: "Trackr compiles these; we import them and attach the matching free drill to each stage.",
  },
  {
    feature: "Prep attached to each opening",
    simplytk: "OA drills, HireVue-style mock, firm interview rehearsal, case maths, all free",
    trackr: "Affiliate test prep and a paid academy (£80 to £1,450)",
  },
  {
    feature: "Expected opening dates per firm",
    simplytk: "Per firm and programme, from last cycle's date, with a heads-up alert a week before",
    trackr: "Monthly timeline blog post, marked as estimates",
  },
  {
    feature: "Visa sponsorship",
    simplytk:
      "Per opening where stated, firm-level answer, and the Home Office sponsor register matched nightly",
    trackr: "One firm-level yes or no",
  },
  {
    feature: "Public corrections log and listing policy",
    simplytk: true,
    trackr: false,
  },
  {
    feature: "Season statistics",
    simplytk: "Live season report from tracked applications, counts shown, plus per-firm funnels",
    trackr: "Annual survey PDF from a few hundred self-selected answers",
  },
  {
    feature: "Markets",
    simplytk:
      "UK, US, India, Switzerland, the Gulf, Australia, Germany, the Netherlands, Singapore",
    trackr: "UK, US, France, Germany, Italy, Hong Kong",
  },
  {
    feature: "Industries",
    simplytk: "Finance, tech, consulting, law, engineering, startups",
    trackr: "Finance, tech, law, engineering",
  },
  {
    feature: "Community",
    simplytk: "One in-app community: posts, comments, levels and announcements",
    trackr: "Several WhatsApp group chats per tracker, free",
  },
  {
    feature: "Human CV review",
    sells: true,
    simplytk: "AI rating and tailoring free, human review as a paid credit",
    trackr: "£34.99 to £49.99",
  },
];

/** How a cell reads aloud and in plain text. */
export function cellText(cell: CompareCell): string {
  if (cell === true) return 'Yes';
  if (cell === false) return 'No';
  return cell;
}
