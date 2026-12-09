import { WIDGETS, type HomeLayout } from '../home-widgets/layout';
import {
  AIM_OPTIONS,
  AIMS,
  answersFromSite,
  cleanAnswers,
  EMPTY_ANSWERS,
  makeRecord,
  onboardingKeyFor,
  ONBOARDING_VERSION,
  parseRecord,
  SECTOR_OPTIONS,
  serialiseRecord,
  startingAnswers,
  stepsFor,
  toggled,
  YEAR_GROUPS,
  type Answers,
} from '../onboarding/answers';
import { aimsForYear, arrange, MAX_SUGGESTED, offeredCards, presetLayout, toggleCard } from '../onboarding/preset';

const ids = (layout: HomeLayout) => layout.items.map((item) => item.id);
const answers = (patch: Partial<Answers>): Answers => ({ ...EMPTY_ANSWERS, ...patch });

describe('the questions', () => {
  it('offers each aim once, in the website’s words', () => {
    expect(AIM_OPTIONS.map((o) => o.value)).toEqual([...AIMS]);
    expect(AIM_OPTIONS.map((o) => o.label)).toContain('Spring weeks');
    expect(SECTOR_OPTIONS.map((o) => o.label)).toEqual([
      'Investment banking',
      'Quant & trading',
      'Asset management',
      'Consulting',
      'Professional services',
      'Law',
      'Engineering',
      'Tech',
    ]);
    const years = YEAR_GROUPS.flatMap((group) => group.options.map((o) => o.label));
    expect(years).toEqual(expect.arrayContaining(['Year 12', 'Year 13', 'First year', 'Penultimate year', 'Final year', 'Graduated']));
  });

  it('asks about sectors only when an aim leads to the tracker', () => {
    expect(stepsFor({ aims: ['university'] })).toEqual(['aims', 'year', 'home']);
    expect(stepsFor({ aims: [] })).toEqual(['aims', 'sectors', 'year', 'home']);
    expect(stepsFor({ aims: ['university', 'graduate'] })).toEqual(['aims', 'sectors', 'year', 'home']);
  });

  it('toggles a pick on and off', () => {
    expect(toggled(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggled(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('cleans answers: unknown values and repeats go', () => {
    expect(cleanAnswers({ aims: ['graduate', 'graduate', 'astronaut'], sectors: ['law', 'startup', 7], year: 'year_99' })).toEqual({
      aims: ['graduate'],
      sectors: ['law'],
      year: null,
    });
    expect(cleanAnswers(null)).toEqual(EMPTY_ANSWERS);
    expect(cleanAnswers('nonsense')).toEqual(EMPTY_ANSWERS);
  });
});

describe('the saved copy', () => {
  const now = new Date('2026-12-06T10:00:00Z');

  it('is kept per account', () => {
    expect(onboardingKeyFor('u1')).toBe('onboarding:u1');
    expect(onboardingKeyFor(null)).toBe('onboarding:guest');
  });

  it('reads back what was saved', () => {
    const record = makeRecord('done', answers({ aims: ['university'], year: 'year_12' }), now);
    expect(parseRecord(serialiseRecord(record))).toEqual({
      version: ONBOARDING_VERSION,
      status: 'done',
      answers: { aims: ['university'], sectors: [], year: 'year_12' },
      at: '2026-12-06T10:00:00.000Z',
    });
  });

  it('is null only when nothing was saved', () => {
    expect(parseRecord(null)).toBeNull();
    expect(parseRecord(undefined)).toBeNull();
  });

  it('counts a damaged copy or another version as seen, with no answers', () => {
    for (const raw of ['{oops', '42', JSON.stringify({ version: 99, status: 'done', answers: { aims: ['graduate'] } })]) {
      const record = parseRecord(raw)!;
      expect(record).not.toBeNull();
      expect(record.answers).toEqual(EMPTY_ANSWERS);
    }
    expect(parseRecord(JSON.stringify({ version: 99, status: 'done' }))!.status).toBe('done');
    expect(parseRecord('{oops')!.status).toBe('skipped');
  });

  it('cleans the answers it reads', () => {
    const raw = JSON.stringify({ version: 1, status: 'weird', answers: { aims: ['graduate', 'x'], sectors: 'law' } });
    expect(parseRecord(raw)).toEqual({
      version: 1,
      status: 'skipped',
      answers: { aims: ['graduate'], sectors: [], year: null },
      at: '',
    });
  });
});

describe('the website’s answers', () => {
  it('maps programmes, sectors and year from the account', () => {
    const metadata = {
      full_name: 'A Student',
      onboarding: {
        stage: 'university',
        year: 'penultimate',
        programmes: ['summer_internship', 'off_cycle', 'graduate'],
        sectors: ['consulting', 'startup', 'law'],
      },
    };
    expect(answersFromSite(metadata)).toEqual({
      aims: ['summer_internship', 'graduate'],
      sectors: ['consulting', 'law'],
      year: 'penultimate',
    });
  });

  it('reads a school student heading to university, and graduates and postgraduates', () => {
    expect(answersFromSite({ onboarding: { stage: 'school', year: 'year_12', next: 'university', programmes: ['work_experience'] } })).toEqual({
      aims: ['pre_uni', 'university'],
      sectors: [],
      year: 'year_12',
    });
    expect(answersFromSite({ onboarding: { stage: 'graduated' } }).year).toBe('graduated');
    expect(answersFromSite({ onboarding: { stage: 'university', degree: 'phd' } }).year).toBe('postgraduate');
  });

  it('gives nothing without answers', () => {
    expect(answersFromSite(undefined)).toEqual(EMPTY_ANSWERS);
    expect(answersFromSite({ onboarding: 'yes' })).toEqual(EMPTY_ANSWERS);
  });

  it('opens on this phone’s answers first, then the website’s', () => {
    const site = { onboarding: { year: 'final_year', stage: 'university' } };
    const saved = makeRecord('done', answers({ aims: ['university'] }), new Date());
    expect(startingAnswers(saved, site)).toEqual(saved.answers);
    expect(startingAnswers(null, site).year).toBe('final_year');
    expect(startingAnswers(makeRecord('skipped', EMPTY_ANSWERS, new Date()), site).year).toBe('final_year');
  });
});

describe('the suggested Home', () => {
  it('is the default Home with nothing answered', () => {
    expect(ids(presetLayout(EMPTY_ANSWERS))).toEqual(['daily', 'attention', 'deck', 'week', 'league', 'starred']);
  });

  it('leads with today’s challenge and puts an internship hunt’s cards next', () => {
    const layout = presetLayout(answers({ aims: ['summer_internship'] }));
    expect(layout.items).toEqual([
      { id: 'daily', size: 'large' },
      { id: 'next-deadline', size: 'small' },
      { id: 'applications', size: 'small' },
      { id: 'starred', size: 'large' },
      { id: 'deck', size: 'large' },
    ]);
  });

  it('builds a university applicant’s Home from the university tools', () => {
    expect(ids(presetLayout(answers({ aims: ['university'] })))).toEqual(['daily', 'universities', 'academics', 'tmua-logic', 'ps-builder']);
  });

  it('adds one prep tool for a sector, only when applying for roles', () => {
    expect(ids(presetLayout(answers({ aims: ['graduate'], sectors: ['consulting'] })))).toContain('case-prep');
    expect(ids(presetLayout(answers({ aims: ['university'], sectors: ['consulting'] })))).not.toContain('case-prep');
  });

  it('pairs small cards so no row is half empty, and holds at most nine cards', () => {
    const everything = presetLayout(answers({ aims: [...AIMS], sectors: ['investment_banking', 'quant_trading', 'consulting', 'law'] }));
    expect(everything.items.length).toBeLessThanOrEqual(MAX_SUGGESTED);
    const smalls = everything.items.filter((item) => item.size === 'small');
    expect(smalls.length % 2).toBe(0);
    expect(everything.items[0].id).toBe('daily');
    // Smalls come before the lists.
    const firstLarge = everything.items.findIndex((item, index) => index > 0 && item.size === 'large');
    expect(everything.items.slice(firstLarge).every((item) => item.size === 'large')).toBe(true);
    for (const item of everything.items) expect(WIDGETS.has(item.id)).toBe(true);
  });

  it('fills an odd small card with this week', () => {
    expect(ids(arrange(['daily', 'drills']))).toEqual(['daily', 'drills', 'week']);
  });

  it('guesses aims from the year when none were picked', () => {
    expect(aimsForYear(answers({ year: 'first_year' }))).toEqual(['spring_week']);
    expect(aimsForYear(answers({ year: 'year_12' }))).toEqual(['pre_uni', 'university']);
    expect(aimsForYear(answers({ year: 'graduated' }))).toEqual(['graduate']);
    expect(aimsForYear(answers({ aims: ['university'], year: 'graduated' }))).toEqual(['university']);
    expect(ids(presetLayout(answers({ year: 'penultimate' })))[1]).toBe('next-deadline');
  });
});

describe('the cards on offer', () => {
  it('lists the suggestion first, then the rest, each once', () => {
    const offered = offeredCards(answers({ aims: ['university'] }));
    expect(offered.slice(0, 5)).toEqual(['daily', 'universities', 'academics', 'tmua-logic', 'ps-builder']);
    expect(new Set(offered).size).toBe(offered.length);
    expect(offered).toContain('starred');
  });

  it('takes a card off and puts a small one back with the small ones', () => {
    const layout = presetLayout(answers({ aims: ['summer_internship'] }));
    const without = toggleCard(layout, 'applications');
    expect(ids(without)).toEqual(['daily', 'next-deadline', 'starred', 'deck']);
    expect(ids(toggleCard(without, 'drills'))).toEqual(['daily', 'next-deadline', 'drills', 'starred', 'deck']);
    expect(ids(toggleCard(without, 'attention'))).toEqual(['daily', 'next-deadline', 'starred', 'deck', 'attention']);
    expect(toggleCard(without, 'nope')).toBe(without);
  });

  it('puts a small card after today’s challenge when there are no small ones', () => {
    const lead: HomeLayout = { version: 1, items: [{ id: 'daily', size: 'large' }, { id: 'starred', size: 'large' }] };
    expect(ids(toggleCard(lead, 'drills'))).toEqual(['daily', 'drills', 'starred']);
  });
});
