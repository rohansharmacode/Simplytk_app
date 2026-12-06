import { defaultLayout, LAYOUT_VERSION, WIDGETS, type HomeLayout, type LayoutItem, type WidgetDef } from '@/lib/home-widgets/layout';

import { isSchoolYear, wantsCareers, type Aim, type Answers } from './answers';

/**
 * The Home a student's answers suggest: today's challenge first, then the cards their aims
 * call for. The last setup screen shows it and lets them add or take cards away; Finish saves
 * it as their Home layout. Pure.
 */

/** Cards each aim brings, in the order they should show. */
const AIM_CARDS: Record<Aim, string[]> = {
  spring_week: ['next-deadline', 'opening-soon', 'starred', 'deck'],
  summer_internship: ['next-deadline', 'applications', 'starred', 'deck'],
  graduate: ['next-deadline', 'applications', 'starred', 'cv-rater'],
  pre_uni: ['pre-uni-tracker', 'opening-soon'],
  university: ['universities', 'academics', 'tmua-logic', 'ps-builder'],
};

/** One prep tool for a sector picked, when the student is applying for roles. */
const SECTOR_CARDS: Record<string, string> = {
  investment_banking: 'learn',
  asset_management: 'learn',
  quant_trading: 'quant-interview',
  consulting: 'case-prep',
  law: 'written-answers',
};

/** How many cards a suggested Home holds at most, so it still reads at a glance. */
export const MAX_SUGGESTED = 9;

/** Small cards sit two to a row: an odd one out gets a partner from these, so no row is half empty. */
const FILLERS = ['week', 'league'];

/** With no aim picked, the year says what most students in it go for. */
export function aimsForYear(answers: Answers): Aim[] {
  if (answers.aims.length) return answers.aims;
  switch (answers.year) {
    case null:
      return [];
    case 'first_year':
      return ['spring_week'];
    case 'penultimate':
      return ['summer_internship'];
    case 'final_year':
    case 'postgraduate':
    case 'graduated':
      return ['graduate'];
    default:
      return isSchoolYear(answers.year) ? ['pre_uni', 'university'] : [];
  }
}

/**
 * The suggested layout. Today's challenge leads, small cards come next in pairs, then the
 * full-width lists. With nothing answered it is the default Home.
 */
export function presetLayout(answers: Answers, known: ReadonlyMap<string, WidgetDef> = WIDGETS): HomeLayout {
  const aims = aimsForYear(answers);
  if (aims.length === 0) return defaultLayout();
  const ids: string[] = [];
  for (const aim of aims) ids.push(...AIM_CARDS[aim]);
  if (wantsCareers({ aims })) {
    for (const sector of answers.sectors) {
      const card = SECTOR_CARDS[sector];
      if (card) ids.push(card);
    }
  }
  const picked = [...new Set(ids)].filter((id) => known.has(id) && id !== 'daily');
  return arrange(['daily', ...picked], known);
}

/** Today's challenge first, small cards in pairs, then the large ones; at most MAX_SUGGESTED. */
export function arrange(ids: readonly string[], known: ReadonlyMap<string, WidgetDef> = WIDGETS): HomeLayout {
  const unique = [...new Set(ids)].filter((id) => known.has(id));
  const lead = unique.includes('daily') ? ['daily'] : [];
  const rest = unique.filter((id) => id !== 'daily');
  // A card's first size is the one it is added at: shortcuts and glances small, lists large.
  const small = rest.filter((id) => known.get(id)!.sizes[0] === 'small');
  const large = rest.filter((id) => !small.includes(id));
  // Keep room for the large cards: smalls fill what is left, in pairs.
  let room = MAX_SUGGESTED - lead.length - Math.min(large.length, 3);
  let smalls = small.slice(0, Math.max(0, room));
  if (smalls.length % 2 === 1) {
    const filler = FILLERS.find((id) => known.has(id) && !unique.includes(id));
    if (filler && smalls.length < room) smalls = [...smalls, filler];
    else smalls = smalls.slice(0, -1);
  }
  room = MAX_SUGGESTED - lead.length - smalls.length;
  const items: LayoutItem[] = [
    ...lead.map((id) => ({ id, size: 'large' as const })),
    ...smalls.map((id) => ({ id, size: 'small' as const })),
    ...large.slice(0, Math.max(0, room)).map((id) => ({ id, size: 'large' as const })),
  ];
  return { version: LAYOUT_VERSION, items };
}

/**
 * The cards the last screen offers as toggles: the suggestion's own, then Home's other cards,
 * then the tools every aim might want. Each once, in that order.
 */
export function offeredCards(answers: Answers, known: ReadonlyMap<string, WidgetDef> = WIDGETS): string[] {
  const suggested = presetLayout(answers, known).items.map((item) => item.id);
  const more = [
    'daily',
    'attention',
    'next-deadline',
    'starred',
    'deck',
    'week',
    'league',
    'applications',
    'opening-soon',
    'drills',
    'universities',
    'academics',
    'tmua-logic',
    'cv-rater',
  ];
  return [...new Set([...suggested, ...more])].filter((id) => known.has(id));
}

/**
 * The layout with a card added or taken off. Added cards go back through `arrange`, so a small
 * card joins the small ones rather than landing after the lists.
 */
export function toggleCard(layout: HomeLayout, id: string, known: ReadonlyMap<string, WidgetDef> = WIDGETS): HomeLayout {
  const widget = known.get(id);
  if (!widget) return layout;
  if (layout.items.some((item) => item.id === id)) {
    return { ...layout, items: layout.items.filter((item) => item.id !== id) };
  }
  const size = widget.sizes[0];
  const items = [...layout.items];
  // A large card goes at the end; a small one after the last small card, or after the lead.
  if (size === 'large') items.push({ id, size });
  else {
    let at = -1;
    items.forEach((item, index) => {
      if (item.size === 'small') at = index;
    });
    if (at === -1) at = items[0]?.id === 'daily' ? 0 : -1;
    items.splice(at + 1, 0, { id, size });
  }
  return { ...layout, items };
}
