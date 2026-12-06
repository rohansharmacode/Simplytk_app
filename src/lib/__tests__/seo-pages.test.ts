import { DEFAULT_FILTERS } from '../tracker/openings';
import { filtersFromLink, hasTrackerLink, trackerPageHref } from '../tracker/seo-pages';

describe('trackerPageHref', () => {
  it('opens a market page on its region', () => {
    expect(trackerPageHref('/internship-tracker/us')).toBe('/tracker?region=us');
    expect(trackerPageHref('/internship-tracker/hong-kong')).toBe('/tracker?region=hk');
    expect(trackerPageHref('/internship-tracker/gulf')).toBe('/tracker?region=gcc');
  });

  it('opens sector and programme pages on their filter', () => {
    expect(trackerPageHref('/internship-tracker/sector/law')).toBe('/tracker?sector=law');
    expect(trackerPageHref('/internship-tracker/sector/quant-trading')).toBe('/tracker?sector=quant_trading');
    expect(trackerPageHref('/internship-tracker/sector/unknown')).toBe('/tracker');
    expect(trackerPageHref('/internship-tracker/spring-weeks')).toBe('/tracker?type=spring_week');
    expect(trackerPageHref('/internship-tracker/summer-internships')).toBe('/tracker?type=summer_internship');
    expect(trackerPageHref('/internship-tracker/2027')).toBe('/tracker');
  });

  it('opens a firm page natively', () => {
    expect(trackerPageHref('/companies/goldman-sachs')).toBe('/company/goldman-sachs');
    expect(trackerPageHref('/internship-tracker/firm/JPMorgan')).toBe('/company/jpmorgan');
    expect(trackerPageHref('/companies/bad%20slug')).toBeNull();
    expect(trackerPageHref('/companies/goldman-sachs/spring-week/2027')).toBeNull();
    expect(trackerPageHref('/guides')).toBeNull();
  });
});

describe('filtersFromLink', () => {
  it('sets the linked filters and nothing else', () => {
    const current = { ...DEFAULT_FILTERS, region: 'de' as const, deadline: 'week' as const, firm: 'old' };
    expect(filtersFromLink({ sector: 'law' }, current)).toEqual({
      stage: 'uni',
      region: 'de',
      types: [],
      firm: '',
      deadline: 'any',
      sector: 'law',
    });
    expect(filtersFromLink({ region: 'us', type: 'spring_week' }, current)).toMatchObject({
      region: 'us',
      types: ['spring_week'],
    });
    expect(filtersFromLink({ firm: 'Goldman Sachs' }, current).firm).toBe('Goldman Sachs');
  });

  it('ignores values it does not know', () => {
    const next = filtersFromLink({ region: 'mars', type: 'party', sector: 'crypto' }, DEFAULT_FILTERS);
    expect(next).toEqual({ stage: 'uni', region: 'uk', types: [], firm: '', deadline: 'any' });
    expect(hasTrackerLink({})).toBe(false);
    expect(hasTrackerLink({ firm: 'x' })).toBe(true);
  });
});
