import { allText, PRICE_PATTERN } from '@/lib/article';
import { formatGuideDate, GUIDE_GROUPS, guideBySlug, GUIDES, guidesInGroup } from '@/lib/guides';
import { sellsSomething } from '@/lib/routes';

/** The slugs of GUIDES in src/lib/guides.ts on the website, in its order. */
const SITE_SLUGS = [
  'when-do-spring-weeks-open',
  'what-is-a-spring-week',
  'can-first-years-get-summer-internships',
  'when-do-summer-internships-open',
  'spring-week-vs-summer-internship',
  'why-applications-close-early',
  'spring-week-timeline',
  'numerical-reasoning-tests',
  'cold-emailing-for-internships',
  'ucas-personal-statement-three-questions',
  'a-level-revision-past-paper-flashcards',
  'choosing-a-levels-after-gcses',
];

const EM_DASH = String.fromCharCode(0x2014);

function everyText(guide: (typeof GUIDES)[number]): string[] {
  return [
    guide.title,
    guide.description,
    guide.answer,
    ...allText(guide.blocks),
    ...allText(guide.faq),
    ...guide.related.map((link) => link.label),
    ...(guide.live ? [guide.live.label] : []),
  ];
}

describe('guides', () => {
  it('has a unique slug for every guide', () => {
    const slugs = GUIDES.map((guide) => guide.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('has every guide on the website', () => {
    for (const slug of SITE_SLUGS) expect(guideBySlug(slug)?.slug).toBe(slug);
  });

  it('gives every guide blocks, questions and next steps', () => {
    for (const guide of GUIDES) {
      expect(guide.blocks.length).toBeGreaterThan(0);
      expect(guide.faq.length).toBeGreaterThan(0);
      expect(guide.related.length).toBeGreaterThan(0);
      expect(guide.answer.length).toBeGreaterThan(0);
    }
  });

  it('has no em dashes and no prices', () => {
    for (const guide of GUIDES) {
      for (const text of everyText(guide)) {
        expect(text).not.toContain(EM_DASH);
        expect(text).not.toMatch(PRICE_PATTERN);
      }
    }
  });

  it('links only to site paths', () => {
    for (const guide of GUIDES) {
      for (const link of guide.related) expect(link.path).toMatch(/^\//);
      if (guide.live) expect(guide.live.path).toMatch(/^\//);
    }
  });

  it('links to a page that sells only from Where to go next, which iOS filters', () => {
    for (const guide of GUIDES) {
      const inline = JSON.stringify([guide.blocks, guide.faq]).match(/"path":"[^"]+"/g) ?? [];
      for (const match of inline) expect(sellsSomething(match.slice(8, -1))).toBe(false);
    }
  });

  it('puts every guide in exactly one group, in the website order', () => {
    const grouped = GUIDE_GROUPS.flatMap((group) => guidesInGroup(group.id));
    expect(grouped.map((guide) => guide.slug)).toEqual(SITE_SLUGS);
  });

  it('finds nothing for an unknown slug', () => {
    expect(guideBySlug('no-such-guide')).toBeUndefined();
    expect(guideBySlug(undefined)).toBeUndefined();
  });

  it('formats the updated date as the website does', () => {
    expect(formatGuideDate('2026-10-22')).toBe('22 October 2026');
  });
});
