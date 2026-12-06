import { splitCompanyJobs, cycleYear, type CompanyJob } from '../companies';
import { EXPLORE_ENTRIES, exploreEntriesFor, exploreSections, searchExplore } from '../explore';
import { GUIDES, guideBySlug, guidesIn, otherGuides } from '../guides';
import { linkTarget, plainText, visibleSections } from '../pages/doc';
import { contactMailto, CONTACT_TOPICS } from '../pages/contact';
import { HOW_WE_LIST } from '../pages/how-we-list';
import { PRIVACY } from '../pages/privacy';
import { DEFAULT_EMBED, embedSnippet, embedUrl, feedUrl } from '../pages/societies';
import { TERMS } from '../pages/terms';
import { cellText, COMPARE_ROWS } from '../pages/why-simplytk';
import { groupByMonth, matchesFilters, windowFor } from '../research/board';
import { actByLine, deadlineLine } from '../research/copy';
import { RESEARCH_REGISTRY } from '../research/registry';
import { hrefForSitePath } from '../routes';

// Firm pages read Supabase; nothing here calls it.
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const EM_DASH = String.fromCharCode(0x2014);

describe('page links', () => {
  it('sorts a link into the app, the mail app or the web', () => {
    expect(linkTarget('/terms')).toEqual({ kind: 'site', path: '/terms' });
    expect(linkTarget('https://simplytk.com/privacy')).toEqual({ kind: 'site', path: '/privacy' });
    expect(linkTarget('https://www.simplytk.com')).toEqual({ kind: 'site', path: '/' });
    expect(linkTarget('mailto:a@b.com')).toEqual({ kind: 'mail', url: 'mailto:a@b.com' });
    expect(linkTarget('https://ico.org.uk')).toEqual({ kind: 'web', url: 'https://ico.org.uk' });
    expect(linkTarget('https://simplytk.com.evil.io/x')).toEqual({ kind: 'web', url: 'https://simplytk.com.evil.io/x' });
  });

  it('reads a paragraph as plain words', () => {
    expect(plainText(['Read the ', { text: 'terms', to: '/terms' }, ', ', { bold: 'now' }, '.'])).toBe('Read the terms, now.');
  });
});

describe('legal pages', () => {
  it('carry every section of the website’s pages', () => {
    expect(PRIVACY.sections.map((s) => s.title)).toEqual([
      'Who we are',
      'What we collect',
      'Why we collect it',
      'Who we share it with',
      'Cookies and local storage',
      'Keeping it safe',
      'How long we keep it',
      'Your rights',
      'Age',
      'Changes',
    ]);
    expect(TERMS.sections).toHaveLength(12);
    for (const doc of [PRIVACY, TERMS, HOW_WE_LIST]) {
      for (const section of doc.sections) expect(section.blocks.length).toBeGreaterThan(0);
    }
  });

  it('leave the sections about paying out on iOS only', () => {
    const ios = visibleSections(TERMS, true).map((s) => s.title);
    expect(ios).not.toContain('Paying us');
    expect(ios).not.toContain('Cancelling and refunds');
    expect(visibleSections(TERMS, false)).toHaveLength(12);
    expect(visibleSections(PRIVACY, true)).toHaveLength(10);
    expect(visibleSections(HOW_WE_LIST, true).map((s) => s.title)).not.toContain('How the site makes money');
  });

  it('have no em dashes and no prices left in what iOS shows', () => {
    const text = JSON.stringify([PRIVACY, TERMS, HOW_WE_LIST, COMPARE_ROWS, GUIDES, EXPLORE_ENTRIES]);
    expect(text).not.toContain(EM_DASH);
    const iosTerms = JSON.stringify(visibleSections(TERMS, true));
    // Prices end in pence (£49.99); the £100 liability cap is not a price.
    expect(iosTerms).not.toMatch(/£\d+\.\d\d/);
  });

  it('send every internal link somewhere', () => {
    const paths: string[] = [];
    const collect = (value: unknown) => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (value && typeof value === 'object') {
        const { to } = value as { to?: unknown };
        if (typeof to === 'string' && to.startsWith('/')) paths.push(to);
        Object.values(value).forEach(collect);
      }
    };
    collect([PRIVACY, TERMS, HOW_WE_LIST]);
    expect(paths).toEqual(expect.arrayContaining(['/terms', '/privacy', '/delete-account']));
    expect(hrefForSitePath('/delete-account')).toBe('/account');
  });
});

describe('contact', () => {
  it('writes the site’s subject line', () => {
    expect(contactMailto('Mentoring')).toBe('mailto:simplytk.business@gmail.com?subject=simplytk%3A%20Mentoring');
    expect(CONTACT_TOPICS.filter((t) => t.sells).map((t) => t.subject)).toEqual(['Billing or refund']);
  });
});

describe('comparison', () => {
  it('reads ticks and crosses aloud', () => {
    expect(cellText(true)).toBe('Yes');
    expect(cellText(false)).toBe('No');
    expect(cellText('Free')).toBe('Free');
    expect(COMPARE_ROWS.length).toBe(16);
  });
});

describe('society embed', () => {
  it('builds the embed, the snippet and the feed as the site does', () => {
    expect(embedUrl(DEFAULT_EMBED)).toBe('https://simplytk.com/embed/tracker?limit=10');
    const options = { region: 'us' as const, sector: 'quant_trading', programme: 'summer_internship', limit: 25 };
    expect(feedUrl(options)).toBe(
      'https://simplytk.com/api/public/feed?region=us&sector=quant_trading&programme=summer_internship&limit=25',
    );
    expect(embedSnippet(DEFAULT_EMBED)).toContain('src="https://simplytk.com/embed/tracker?limit=10"');
  });
});

describe('guides', () => {
  it('has a unique slug per guide and both lists filled', () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length);
    expect(guidesIn('internships').length).toBeGreaterThan(0);
    expect(guidesIn('school').length).toBeGreaterThan(0);
    expect(guideBySlug('when-do-spring-weeks-open')?.live?.programmes).toEqual(['spring_week']);
    expect(otherGuides('when-do-spring-weeks-open')).toHaveLength(GUIDES.length - 1);
  });

  it('links each guide to a page the app can open', () => {
    for (const guide of GUIDES) {
      for (const link of guide.related) expect(hrefForSitePath(link.to)).toBeTruthy();
      expect(hrefForSitePath(`/guides/${guide.slug}`)).toBe(`/guides/${guide.slug}`);
    }
  });
});

describe('explore', () => {
  it('matches every word, like the site’s search', () => {
    expect(searchExplore('').length).toBe(EXPLORE_ENTRIES.length);
    expect(searchExplore('cv rater').map((e) => e.to)).toContain('/cv-rater');
    expect(searchExplore('zzzz nothing')).toEqual([]);
    const shl = searchExplore('numerical');
    expect(shl.length).toBeGreaterThan(0);
  });

  it('keeps the site’s order in sections and leaves simplytk+ out on iOS', () => {
    const sections = exploreSections(EXPLORE_ENTRIES);
    expect(sections[0]).toMatchObject({ group: 'Careers', section: 'Tracker' });
    expect(exploreEntriesFor(true).map((e) => e.to)).not.toContain('/workshops');
    expect(exploreEntriesFor(false).map((e) => e.to)).toContain('/workshops');
  });
});

describe('firm pages', () => {
  const job = (patch: Partial<CompanyJob>) =>
    ({ id: 'j', status: 'open', variant_of: null, closed_at: null, ...patch }) as CompanyJob;

  it('shows one row per open programme and what closed in the last 30 days', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    const { open, recentlyClosed } = splitCompanyJobs(
      [
        job({ id: 'a' }),
        job({ id: 'b', variant_of: 'a' }),
        job({ id: 'c', status: 'closed', closed_at: '2026-12-01T00:00:00Z' }),
        job({ id: 'd', status: 'closed', closed_at: '2026-10-01T00:00:00Z' }),
        job({ id: 'e', status: 'closed', closed_at: null }),
      ],
      now,
    );
    expect(open.map((j) => j.id)).toEqual(['a']);
    expect(recentlyClosed.map((j) => j.id)).toEqual(['c']);
  });

  it('targets next year’s intake from July', () => {
    expect(cycleYear(new Date('2026-06-30T12:00:00Z'))).toBe(2026);
    expect(cycleYear(new Date('2026-07-01T12:00:00Z'))).toBe(2027);
  });
});

describe('research board', () => {
  const entry = RESEARCH_REGISTRY[0];

  it('dates a scheme from its live row, then carries last cycle forward', () => {
    const live = { jobId: 'j', status: 'open' as const, deadline: '2027-02-14' };
    const row = { entry, live, window: windowFor(entry, live, '2026-12-06') };
    expect(row.window).toMatchObject({ open: true, deadline: '2027-02-14', month: '2027-02' });
    expect(deadlineLine(row)).toMatch(/^Closes 14 February 2027/);
    const undated = { ...entry, lastKnownDeadline: '2026-03-01', typicalCloses: 'March' };
    const later = { entry: undated, live: null, window: windowFor(undated, null, '2026-12-06') };
    expect(later.window.month).toBe('2027-03');
    expect(deadlineLine(later)).toBe('Usually closes in March (last time 1 March 2026)');
  });

  it('gives supervisor schemes an act-by date six weeks early', () => {
    const supervised = { ...entry, applyRoute: 'supervisor_applies' as const };
    const window = { open: false, deadline: '2027-03-31', lastDeadline: null, month: '2027-03' };
    expect(actByLine({ entry: supervised, live: null, window }, '2026-12-06')).toBe('17 February 2027');
    expect(actByLine({ entry: { ...entry, applyRoute: 'direct' as const }, live: null, window }, '2026-12-06')).toBeNull();
  });

  it('files every scheme in one month group and filters like the site', () => {
    const rows = RESEARCH_REGISTRY.map((e) => ({ entry: e, live: null, window: windowFor(e, null, '2026-12-06') }));
    const groups = groupByMonth(rows);
    expect(groups.reduce((n, g) => n + g.rows.length, 0)).toBe(RESEARCH_REGISTRY.length);
    const none = { areas: [], routes: [], level: null, international: false, q: '' };
    expect(RESEARCH_REGISTRY.filter((e) => matchesFilters(e, none))).toHaveLength(RESEARCH_REGISTRY.length);
    expect(RESEARCH_REGISTRY.filter((e) => matchesFilters(e, { ...none, q: 'zzzz' }))).toHaveLength(0);
  });
});
