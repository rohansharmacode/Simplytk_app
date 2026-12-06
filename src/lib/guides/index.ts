import { GUIDES, type Guide, type GuideGroup } from './data';

export { GUIDES, guideBySlug, guideGroup, type Guide, type GuideGroup } from './data';

/** The two lists on simplytk.com/guides, in the site's order. */
export const GUIDE_GROUPS: { id: GuideGroup; heading: string }[] = [
  { id: 'internships', heading: 'Spring weeks and internships' },
  { id: 'school', heading: 'Sixth form and UCAS' },
];

export function guidesIn(group: GuideGroup): Guide[] {
  return GUIDES.filter((guide) => (guide.group ?? 'internships') === group);
}

/** "22 October 2026", as the site writes a guide's date. */
export function formatGuideDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London',
  });
}

/** The guides to suggest after this one: every other guide, in order. */
export function otherGuides(slug: string): Guide[] {
  return GUIDES.filter((guide) => guide.slug !== slug);
}
