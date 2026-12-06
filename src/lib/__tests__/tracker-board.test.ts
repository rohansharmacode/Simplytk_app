import {
  activeFilterCount,
  applyTrackerFilters,
  chunked,
  marketsOf,
  menuChanged,
  menuSummary,
  searchWords,
  siteFilters,
  typeOptions,
  variantsByParent,
  withMarkets,
  type Narrowable,
} from '../tracker/board';
import { DEFAULT_FILTERS, type Filters } from '../tracker/openings';
import { arrangeByCompany, orderCompanies, pageSlice, placeCompanies } from '../tracker/site/firm-groups';
import { canonicalUrl, collapseDuplicateJobs, programmeOptionsFor } from '../tracker/site/tracker';

/** A query builder that records each condition put on it. */
function recorder() {
  const calls: unknown[][] = [];
  const builder = new Proxy({} as Narrowable, {
    get: (_target, method: string) => (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    },
  });
  return { builder, calls };
}

const NOW = Date.parse('2026-12-06T12:00:00Z');

function conditions(filters: Filters, ids: string[][] = []) {
  const { builder, calls } = recorder();
  applyTrackerFilters(builder, siteFilters(filters), NOW, ids);
  return calls;
}

describe('the board query', () => {
  it('shows every open university row in the market, past deadlines included, as the site does', () => {
    expect(conditions(DEFAULT_FILTERS)).toEqual([
      ['eq', 'region', 'uk'],
      ['is', 'variant_of', null],
      ['not', 'programme_type', 'in', '(work_experience,summer_school,access_programme,apprenticeship)'],
    ]);
  });

  it('applies each of the site filters with its own condition', () => {
    const calls = conditions(
      {
        ...DEFAULT_FILTERS,
        markets: ['us', 'uk'],
        types: ['spring_week', 'thesis'],
        sectors: ['law', 'crypto'],
        roles: ['Risk'],
        degree: ['penultimate', 'year_12'],
        newOnly: true,
        deadlineSoon: true,
        visa: true,
        sponsor: true,
        noCoverLetter: true,
        verifiedDeadline: true,
        q: 'goldman london',
      },
      [['firm-1', 'firm-2'], []],
    );
    expect(calls).toEqual([
      ['in', 'region', ['uk', 'us']],
      ['is', 'variant_of', null],
      // A thesis is not offered in the UK or the US, so it is dropped, as from a stale link.
      ['in', 'programme_type', ['spring_week']],
      ['in', 'division', ['Risk']],
      ['overlaps', 'degree_levels', ['penultimate']],
      ['in', 'companies.sector', ['law']],
      ['gte', 'first_seen_at', '2026-12-05T12:00:00.000Z'],
      ['not', 'deadline', 'is', null],
      ['lte', 'deadline', '2026-12-20T12:00:00.000Z'],
      ['eq', 'visa_sponsorship', true],
      ['not', 'companies.sponsor_rating', 'is', null],
      ['or', 'cover_letter_required.is.null,cover_letter_required.eq.false'],
      ['not', 'deadline', 'is', null],
      ['or', 'deadline_confidence.is.null,deadline_confidence.gte.0.7'],
      [
        'or',
        'title.ilike.%goldman%,normalised_title.ilike.%goldman%,division.ilike.%goldman%,city.ilike.%goldman%,location.ilike.%goldman%,company_id.in.(firm-1,firm-2)',
      ],
      [
        'or',
        'title.ilike.%london%,normalised_title.ilike.%london%,division.ilike.%london%,city.ilike.%london%,location.ilike.%london%',
      ],
    ]);
  });

  it('keeps the pre-uni board to the UK, school years and organisers', () => {
    const calls = conditions({
      ...DEFAULT_FILTERS,
      stage: 'preuni',
      region: 'us',
      degree: ['year_12', 'masters'],
      organisers: ['charities'],
      visa: true,
      sort: 'az',
    });
    expect(calls).toEqual([
      ['eq', 'region', 'uk'],
      ['is', 'variant_of', null],
      ['in', 'programme_type', ['work_experience', 'summer_school', 'access_programme', 'apprenticeship']],
      ['overlaps', 'degree_levels', ['year_12']],
      ['in', 'companies.sector', ['charity']],
    ]);
    expect(siteFilters({ ...DEFAULT_FILTERS, stage: 'preuni', sort: 'az' }).sort).toBeUndefined();
  });

  it('lists only degree apprenticeships on their page', () => {
    const { builder, calls } = recorder();
    applyTrackerFilters(builder, { view: 'preuni', programme: ['apprenticeship'], apprenticeshipLevel: 'degree' }, NOW);
    expect(calls[2]).toEqual(['eq', 'programme_type', 'apprenticeship']);
    expect(calls[3][0]).toBe('or');
    expect(calls[3][1]).toContain('title.ilike.%degree apprentic%');
  });

  it('splits a search into at most five words, as the site does', () => {
    expect(searchWords('  J.P. Morgan (UK), 100% ')).toEqual(['J.P.', 'Morgan', 'UK', '100']);
    expect(searchWords('a b c d e f')).toHaveLength(5);
    expect(searchWords('   ')).toEqual([]);
  });
});

describe('markets and programmes', () => {
  it('puts the lead market first and offers every programme any market offers', () => {
    const filters: Filters = { ...DEFAULT_FILTERS, region: 'de', markets: ['de', 'us', 'mars' as never, 'us'] };
    expect(marketsOf(filters)).toEqual(['de', 'us']);
    const options = typeOptions(filters);
    expect(options.map((o) => o.value)).toEqual([...new Set([...programmeOptionsFor('de'), ...programmeOptionsFor('us')])]);
    // The lead market's words.
    expect(options.find((o) => o.value === 'off_cycle')?.label).toBe('Praktikum (3 to 6 months)');
  });

  it('drops programmes the new markets do not offer', () => {
    const next = withMarkets({ ...DEFAULT_FILTERS, types: ['vacation_scheme', 'graduate'] }, 'us', ['us']);
    expect(next).toMatchObject({ region: 'us', markets: undefined, types: ['graduate'] });
  });

  it('offers the school-age programmes on the pre-uni board', () => {
    expect(typeOptions({ ...DEFAULT_FILTERS, stage: 'preuni' }).map((o) => o.label)).toEqual([
      'Work experience',
      'Summer school / residential',
      'Access programme',
      'Apprenticeship',
    ]);
  });
});

describe('the filter menu', () => {
  it('names the markets, the order and how many filters it holds', () => {
    expect(menuSummary(DEFAULT_FILTERS)).toBe('UK');
    expect(menuChanged(DEFAULT_FILTERS)).toBe(false);
    const busy: Filters = { ...DEFAULT_FILTERS, markets: ['us', 'ch'], sort: 'deadline', visa: true, roles: ['Risk'] };
    expect(menuSummary(busy)).toBe('UK +2 · Closing soonest · 2 filters');
    expect(menuChanged(busy)).toBe(true);
    expect(menuSummary({ ...DEFAULT_FILTERS, stage: 'preuni', newOnly: true })).toBe('Pre-uni · 1 filter');
  });

  it('counts the filters a student changed', () => {
    expect(activeFilterCount(DEFAULT_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...DEFAULT_FILTERS, sort: 'az' })).toBe(0);
    expect(
      activeFilterCount({ region: 'us', markets: ['uk'], types: ['spring_week', 'graduate'], q: ' gs ', deadlineSoon: true }),
    ).toBe(6);
  });
});

describe('duplicates and offices', () => {
  it('folds rows sharing an ATS id or a link, keeping the older in its place', () => {
    const rows = [
      { id: 'new', company_id: 'c', external_id: 'X1', apply_url: 'https://a.com/j?utm_source=x', first_seen_at: '2026-12-05' },
      { id: 'other', company_id: 'c', external_id: 'X2', apply_url: 'https://a.com/k', first_seen_at: '2026-12-04' },
      { id: 'old', company_id: 'c', external_id: 'X1', apply_url: 'https://b.com/j', first_seen_at: '2026-11-01' },
    ];
    expect(collapseDuplicateJobs(rows).map((row) => row.id)).toEqual(['old', 'other']);
    expect(canonicalUrl('https://www.A.com/Path/?b=2&a=1&utm_campaign=z')).toBe('a.com/Path?a=1&b=2');
  });

  it('groups the other offices under their row', () => {
    const byParent = variantsByParent([
      { id: 'v1', title: 'T', location: 'Paris', city: 'Paris', apply_url: 'u1', variant_of: 'p' },
      { id: 'v2', title: 'T', location: null, city: 'Milan', apply_url: 'u2', variant_of: 'p' },
    ]);
    expect(byParent.get('p')?.map((v) => v.id)).toEqual(['v1', 'v2']);
    expect(chunked([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});

describe('the board order', () => {
  const rows = [
    { id: 'a1', company_id: 'a', first_seen_at: '2026-12-01T00:00:00Z', deadline: '2027-01-10', companies: { name: 'Acme' } },
    { id: 'b1', company_id: 'b', first_seen_at: '2026-12-05T00:00:00Z', deadline: null, companies: { name: 'Bolt' } },
    { id: 'a2', company_id: 'a', first_seen_at: '2026-11-01T00:00:00Z', deadline: '2026-12-08', companies: { name: 'Acme' } },
    { id: 'c1', company_id: 'c', first_seen_at: '2026-12-03T00:00:00Z', deadline: '2026-12-01', companies: { name: 'Crux' } },
  ];

  it('orders firms newest first, by closing date, or by name, each firm’s roles together', () => {
    const order = (sort: 'newest' | 'deadline' | 'az') =>
      orderCompanies(placeCompanies(rows, NOW), sort).map((place) => place.companyId);
    expect(order('newest')).toEqual(['b', 'c', 'a']);
    // Crux's deadline has passed, so it ranks with the undated firms.
    expect(order('deadline')).toEqual(['a', 'b', 'c']);
    expect(order('az')).toEqual(['a', 'b', 'c']);
    expect(arrangeByCompany(rows, order('newest'), 'newest', NOW).map((row) => row.id)).toEqual(['b1', 'c1', 'a1', 'a2']);
    expect(arrangeByCompany(rows, order('deadline'), 'deadline', NOW).map((row) => row.id)).toEqual(['a2', 'a1', 'b1', 'c1']);
  });

  it('pages by firm', () => {
    expect(pageSlice([1, 2, 3, 4, 5], 2, 2)).toEqual([3, 4]);
    expect(pageSlice([1, 2, 3], 9, 2)).toEqual([3]);
  });
});
