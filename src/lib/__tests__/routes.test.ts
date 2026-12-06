import { hrefForIncomingUrl, hrefForNotificationData, hrefForSitePath } from '../routes';
import { trackSummary } from '../learn';

const page = (path: string) => `/page?path=${encodeURIComponent(path)}`;
const ID = '0f8a7c1e-2b3d-4e5f-8a9b-0c1d2e3f4a5b';

describe('hrefForSitePath', () => {
  it('opens guides, legal and info pages, firm pages and tracker landing pages natively', () => {
    expect(hrefForSitePath('/guides')).toBe('/guides');
    expect(hrefForSitePath('/guides/when-do-spring-weeks-open')).toBe('/guides/when-do-spring-weeks-open');
    expect(hrefForSitePath('/guides/not-a-guide')).toBe(page('/guides/not-a-guide'));
    expect(hrefForSitePath('/spring-week-playbook/free')).toBe('/playbook-free');
    // The paid playbook stays on the web.
    expect(hrefForSitePath('/spring-week-playbook')).toBe('/playbook-free');
    for (const path of ['/resources', '/privacy', '/terms', '/how-we-list', '/why-simplytk', '/contact', '/societies', '/submit-opening', '/leave-a-review', '/explore', '/research-internships']) {
      expect(hrefForSitePath(path)).toBe(path);
    }
    expect(hrefForSitePath('/why-simplytk/lucidtrack')).toBe(page('/why-simplytk/lucidtrack'));
    expect(hrefForSitePath('/companies/goldman-sachs')).toBe('/company/goldman-sachs');
    expect(hrefForSitePath('/internship-tracker/firm/goldman-sachs')).toBe('/company/goldman-sachs');
    expect(hrefForSitePath('/internship-tracker/us')).toBe('/tracker?region=us');
    expect(hrefForSitePath('/internship-tracker/sector/law')).toBe('/tracker?sector=law');
    expect(hrefForIncomingUrl('https://simplytk.com/internship-tracker/sector/tech')).toBe('/tracker?sector=tech');
    expect(hrefForIncomingUrl('simplytk://privacy')).toBe('/privacy');
    expect(hrefForIncomingUrl('/company/goldman-sachs')).toBe('/company/goldman-sachs');
    expect(hrefForIncomingUrl('/guides/when-do-spring-weeks-open')).toBe('/guides/when-do-spring-weeks-open');
    // Still the web for pages that need the site's server.
    expect(hrefForSitePath('/internship-reviews')).toBe(page('/internship-reviews'));
    expect(hrefForSitePath('/careers')).toBe(page('/careers'));
  });

  it('opens sections the app has natively on their native screen', () => {
    expect(hrefForSitePath('/dashboard')).toBe('/');
    expect(hrefForSitePath('/internship-tracker')).toBe('/tracker');
    expect(hrefForSitePath('/internship-tracker/spring-weeks')).toBe('/tracker?type=spring_week');
    expect(hrefForSitePath('/internship-tracker?sector=law')).toBe('/tracker');
    expect(hrefForSitePath('/daily')).toBe('/daily');
    expect(hrefForSitePath('/league')).toBe('/ranks?board=league');
  });

  it('opens the combined OA leaderboard natively, and its clan view on Clans', () => {
    expect(hrefForSitePath('/oa-leaderboard')).toBe('/oa-leaderboard');
    // The site's page reads no other query, so none is carried.
    expect(hrefForSitePath('/oa-leaderboard?drill=numerical')).toBe('/oa-leaderboard');
    expect(hrefForIncomingUrl('https://simplytk.com/oa-leaderboard')).toBe('/oa-leaderboard');
    expect(hrefForIncomingUrl('simplytk://oa-leaderboard')).toBe('/oa-leaderboard');
    expect(hrefForSitePath('/oa-leaderboard?view=clans')).toBe('/clans');
    expect(hrefForIncomingUrl('https://simplytk.com/oa-leaderboard?view=clans')).toBe('/clans');
    expect(hrefForIncomingUrl('simplytk://quest')).toBe('/quest');
  });

  it('opens an opening natively from its page link', () => {
    expect(hrefForSitePath(`/openings/goldman-sachs-spring-week-${ID}`)).toBe(`/opening/${ID}`);
    // A malformed slug is still the website's page.
    expect(hrefForSitePath('/openings/goldman-sachs')).toBe(page('/openings/goldman-sachs'));
  });

  it('keeps dashboard pages the app has no screen for on the web', () => {
    expect(hrefForSitePath('/dashboard/billing')).toBe(page('/dashboard/billing'));
  });

  it('opens the dashboard tabs and the pages around Progress natively', () => {
    expect(hrefForSitePath('/dashboard/deadlines')).toBe('/deadlines');
    expect(hrefForSitePath('/dashboard/alerts')).toBe('/alerts');
    expect(hrefForSitePath('/dashboard/documents')).toBe('/documents');
    expect(hrefForSitePath('/dashboard/events')).toBe('/applications?kind=event');
    expect(hrefForSitePath('/dashboard/stats')).toBe('/my-stats');
    expect(hrefForSitePath('/stats')).toBe('/detection');
    expect(hrefForSitePath('/season')).toBe('/season');
    expect(hrefForSitePath('/rewards')).toBe('/rewards');
    expect(hrefForSitePath('/oa')).toBe('/oa-prep');
    expect(hrefForSitePath('/progress')).toBe('/progress');
    expect(hrefForSitePath('/1v1')).toBe('/duels');
    expect(hrefForSitePath('/oa-leaderboard?view=clans')).toBe('/clans');
    expect(hrefForSitePath('/practice')).toBe('/practice');
    expect(hrefForSitePath('/practice?topic=valuation')).toBe('/practice?topic=valuation');
    expect(hrefForSitePath(`/track?job=${ID}&applied=true`)).toBe(`/track?job=${ID}&applied=true`);
    expect(hrefForIncomingUrl(`https://simplytk.com/track?job=${ID}`)).toBe(`/track?job=${ID}`);
    expect(hrefForIncomingUrl('simplytk://deadlines')).toBe('/deadlines');
  });

  it('opens the community, clans, friends, profiles and settings natively', () => {
    expect(hrefForSitePath('/community?category=wins')).toBe('/community');
    expect(hrefForSitePath(`/community/${ID.toUpperCase()}`)).toBe(`/post/${ID}`);
    // A /community/<x> that isn't a post id is a page the app has no screen for.
    expect(hrefForSitePath('/community/not-a-post')).toBe(page('/community/not-a-post'));
    expect(hrefForSitePath('/community/guidelines/rules')).toBe(page('/community/guidelines/rules'));
    expect(hrefForSitePath('/clans')).toBe('/clans');
    expect(hrefForSitePath('/clans?join=ABCD2345')).toBe('/clans?join=ABCD2345');
    expect(hrefForSitePath('/dashboard/friends')).toBe('/friends');
    expect(hrefForSitePath('/dashboard/settings')).toBe('/account');
    expect(hrefForSitePath('/delete-account')).toBe('/account');
    expect(hrefForSitePath('/u/rohan_k')).toBe('/profile/rohan_k');
    expect(hrefForSitePath('/u/no')).toBe(page('/u/no'));
  });

  it('opens the boards and trackers the app has its own screens for', () => {
    expect(hrefForSitePath('/dashboard/applications')).toBe('/applications');
    expect(hrefForSitePath('/expected-openings')).toBe('/opening-soon');
    expect(hrefForSitePath('/live')).toBe('/live');
    expect(hrefForSitePath('/opportunities?region=us')).toBe('/opportunities');
    expect(hrefForSitePath('/pre-uni-tracker')).toBe('/pre-uni-tracker');
    expect(hrefForSitePath('/progress')).toBe('/progress');
    expect(hrefForSitePath('/1v1')).toBe('/duels');
    expect(hrefForSitePath('/1v1/AB12cd34')).toBe('/duels/ab12cd34');
    expect(hrefForSitePath('/oa-prep')).toBe('/oa-prep');
    expect(hrefForSitePath('/interview-course')).toBe('/course');
    expect(hrefForSitePath('/cv-rater?utm_source=email')).toBe('/cv-rater');
    expect(hrefForSitePath('/mock-interview')).toBe('/mock-interview');
    expect(hrefForSitePath('/study-coach')).toBe('/study-coach');
  });

  it('opens the interview pages the app has natively under Interviews', () => {
    expect(hrefForSitePath('/case-maths')).toBe('/interviews/case-maths');
    expect(hrefForSitePath('/case-exhibits')).toBe('/interviews/case-exhibits');
    expect(hrefForSitePath('/interview-method')).toBe('/interviews/method');
    expect(hrefForSitePath('/engineering-interview')).toBe('/interviews/engineering');
    expect(hrefForSitePath('/efds-interview')).toBe('/interviews/efds');
    expect(hrefForSitePath('/interview-course?track=consulting')).toBe('/course?track=consulting');
    // Read from data only the site can reach, or not built in the app yet.
    expect(hrefForSitePath('/efds-mock')).toBe(page('/efds-mock'));
    expect(hrefForSitePath('/past-questions')).toBe(page('/past-questions'));
    expect(hrefForIncomingUrl('simplytk://interviews')).toBe('/interviews');
    expect(hrefForIncomingUrl('/interviews/case-maths')).toBe('/interviews/case-maths');
  });

  it('opens the interview and CV tools natively, keeping the query they read', () => {
    expect(hrefForSitePath('/written-answers?company=Arup&role=Intern')).toBe('/written-answers?company=Arup&role=Intern');
    expect(hrefForSitePath('/outreach?view=queue')).toBe('/outreach?view=queue');
    expect(hrefForSitePath('/mock-interview?extended=1')).toBe('/mock-interview?extended=1');
    expect(hrefForSitePath('/interview-course?track=ib')).toBe('/course?track=ib');
    expect(hrefForSitePath('/dashboard/outreach')).toBe('/outreach?view=queue');
    expect(hrefForSitePath('/case-prep')).toBe('/case-prep');
    expect(hrefForSitePath('/case-structure')).toBe('/case-structure');
    expect(hrefForSitePath('/case-interview')).toBe('/case-interview');
    expect(hrefForSitePath('/likely-questions')).toBe('/likely-questions');
    expect(hrefForSitePath('/ai-interviewer')).toBe('/ai-interviewer');
    expect(hrefForSitePath('/quant-interview')).toBe('/quant-interview');
    expect(hrefForSitePath('/cv-template')).toBe('/cv-template');
    expect(hrefForSitePath('/cv-review')).toBe('/page?path=%2Fcv-review');
    expect(hrefForIncomingUrl('https://simplytk.com/case-structure')).toBe('/case-structure');
    expect(hrefForIncomingUrl('simplytk://case-prep')).toBe('/case-prep');
  });

  it('opens everything else as a page', () => {
    expect(hrefForSitePath('/efds-playbook')).toBe(page('/efds-playbook'));
    expect(hrefForSitePath('spring-week-playbook')).toBe('/playbook-free');
    expect(hrefForSitePath('/companies/optiver/spring-week/2027')).toBe(page('/companies/optiver/spring-week/2027'));
    expect(hrefForSitePath('/dailyish')).toBe(page('/dailyish'));
  });

  it('opens drills the app has natively in the app', () => {
    expect(hrefForSitePath('/mental-maths')).toBe('/play/mental-maths');
    expect(hrefForSitePath('/fast-fractions?ref=email')).toBe('/play/fast-fractions');
    expect(hrefForSitePath('/sequences')).toBe('/play/sequences');
  });

  it('opens the academic tools natively, and a shared deck on the web', () => {
    const lesson = trackSummary('ib').units[0].lessons[0].id;
    expect(hrefForSitePath('/learn')).toBe('/learn');
    expect(hrefForSitePath('/learn?track=quant')).toBe('/learn?track=quant');
    expect(hrefForSitePath('/learn?track=bogus')).toBe('/learn');
    expect(hrefForSitePath(`/learn/lesson/${lesson}`)).toBe(`/learn/lesson/${lesson}`);
    expect(hrefForSitePath('/learn/lesson/nope')).toBe('/learn');
    expect(hrefForSitePath('/learn/review/am')).toBe('/learn/review/am');
    expect(hrefForSitePath('/flashcards')).toBe('/flashcards');
    expect(hrefForSitePath('/flashcards/shared/abcdefghijklmnop')).toBe('/page?path=%2Fflashcards%2Fshared%2Fabcdefghijklmnop');
    expect(hrefForSitePath('/a-level-computer-science-flashcards')).toBe('/a-level-computer-science-flashcards');
    expect(hrefForSitePath('/periodic-table')).toBe('/periodic-table');
    expect(hrefForSitePath('/physics-equations')).toBe('/physics-equations');
    expect(hrefForIncomingUrl(`simplytk://learn/lesson/${lesson}`)).toBe(`/learn/lesson/${lesson}`);
    expect(hrefForIncomingUrl('/academics')).toBe('/academics');
    expect(hrefForIncomingUrl('/flashcards/deck-1')).toBe('/flashcards/deck-1');
  });

  it('sends the bare domain to Home', () => {
    expect(hrefForSitePath('/')).toBe('/');
  });
});

describe('hrefForIncomingUrl', () => {
  it('maps universal links', () => {
    expect(hrefForIncomingUrl('https://simplytk.com/mental-maths')).toBe('/play/mental-maths');
    expect(hrefForIncomingUrl('https://simplytk.com/internship-tracker/spring-weeks')).toBe('/tracker?type=spring_week');
    expect(hrefForIncomingUrl(`https://simplytk.com/openings/jane-street-trader-${ID}`)).toBe(`/opening/${ID}`);
    expect(hrefForIncomingUrl('https://simplytk.com/efds-playbook?utm_source=email#top')).toBe(
      page('/efds-playbook?utm_source=email#top'),
    );
    expect(hrefForIncomingUrl('https://simplytk.com/')).toBe('/');
    expect(hrefForIncomingUrl('https://simplytk.com')).toBe('/');
  });

  it('maps custom-scheme links', () => {
    expect(hrefForIncomingUrl('simplytk://resources')).toBe('/resources');
    expect(hrefForIncomingUrl('simplytk://fast-fractions')).toBe('/play/fast-fractions');
    expect(hrefForIncomingUrl('simplytk://more')).toBe('/more');
    expect(hrefForIncomingUrl('simplytk://daily')).toBe('/daily');
    expect(hrefForIncomingUrl('simplytk://clans?join=ABCD2345')).toBe('/clans?join=ABCD2345');
    expect(hrefForIncomingUrl(`simplytk://post/${ID}`)).toBe(`/post/${ID}`);
    expect(hrefForIncomingUrl('simplytk://profile/rohan')).toBe('/profile/rohan');
    expect(hrefForIncomingUrl('https://simplytk.com/u/rohan')).toBe('/profile/rohan');
    expect(hrefForIncomingUrl('simplytk://')).toBe('/');
  });

  it('passes app routes through untouched', () => {
    expect(hrefForIncomingUrl('/more')).toBe('/more');
    expect(hrefForIncomingUrl('/drills')).toBe('/drills');
    expect(hrefForIncomingUrl('/ranks')).toBe('/ranks');
    expect(hrefForIncomingUrl('/play/mental-maths')).toBe('/play/mental-maths');
    expect(hrefForIncomingUrl(`/opening/${ID}`)).toBe(`/opening/${ID}`);
    expect(hrefForIncomingUrl(page('/pricing'))).toBe(page('/pricing'));
  });

  it('maps bare site paths', () => {
    expect(hrefForIncomingUrl('/companies/optiver')).toBe('/company/optiver');
    expect(hrefForIncomingUrl('/resources')).toBe('/resources');
    expect(hrefForIncomingUrl('/live')).toBe('/live');
    expect(hrefForIncomingUrl('/duels/ab12cd34')).toBe('/duels/ab12cd34');
    expect(hrefForIncomingUrl('/course/accounting-linkage')).toBe('/course/accounting-linkage');
    expect(hrefForIncomingUrl('https://simplytk.com/1v1/ab12cd34')).toBe('/duels/ab12cd34');
  });

  it('falls back to Home for anything else', () => {
    expect(hrefForIncomingUrl('https://calendly.com/tanuj-kakumani')).toBe('/');
    expect(hrefForIncomingUrl('')).toBe('/');
    expect(hrefForIncomingUrl('nonsense')).toBe('/');
  });
});

describe('hrefForNotificationData', () => {
  it('opens the opening an alert is about', () => {
    expect(hrefForNotificationData({ jobId: ID, url: 'https://boards.greenhouse.io/x' })).toBe(`/opening/${ID}`);
    expect(hrefForNotificationData({ jobId: ID.toUpperCase() })).toBe(`/opening/${ID}`);
  });

  it('reads url, then path', () => {
    expect(hrefForNotificationData({ url: 'https://simplytk.com/internship-tracker' })).toBe('/tracker');
    expect(hrefForNotificationData({ path: '/daily' })).toBe('/daily');
  });

  it('opens the tracker for an alert that only links to a firm’s own site', () => {
    expect(hrefForNotificationData({ url: 'https://careers.example.com/job/1' })).toBe('/tracker');
  });

  it('ignores payloads without a link', () => {
    expect(hrefForNotificationData({})).toBeNull();
    expect(hrefForNotificationData({ url: 42 })).toBeNull();
    expect(hrefForNotificationData({ jobId: 'not-an-id' })).toBeNull();
    expect(hrefForNotificationData(null)).toBeNull();
    expect(hrefForNotificationData('https://simplytk.com')).toBeNull();
  });
});

describe('the Universities pages', () => {
  it('opens each site page on its native screen under the Universities hub', () => {
    expect(hrefForSitePath('/universities')).toBe('/universities/imperial');
    expect(hrefForSitePath('/admissions-tests')).toBe('/universities/tests');
    expect(hrefForSitePath('/admissions-plan')).toBe('/universities/plan');
    expect(hrefForSitePath('/grades')).toBe('/universities/grades');
    expect(hrefForSitePath('/personal-statement-guide')).toBe('/universities/ps-guide');
    expect(hrefForSitePath('/personal-statement-review')).toBe('/universities/ps-review');
    expect(hrefForSitePath('/programme-builder')).toBe('/universities/programme');
    expect(hrefForSitePath('/parents')).toBe('/universities/parents');
    expect(hrefForSitePath('/pre-uni-tracker/degree-apprenticeships')).toBe('/universities/apprenticeships');
    // The rest of the pre-uni tracker is still the tracker tab.
    expect(hrefForSitePath('/pre-uni-tracker')).toBe('/pre-uni-tracker');
  });

  it('keeps the module, topic and set the question bank and timed sets were linked with', () => {
    expect(hrefForSitePath('/admissions-questions?module=tmua_paper2&topic=Logic%20of%20arguments')).toBe(
      '/universities/questions?module=tmua_paper2&topic=Logic%20of%20arguments',
    );
    expect(hrefForSitePath('/admissions-timed?module=esat_physics&set=paper#top')).toBe('/universities/timed?module=esat_physics&set=paper');
    expect(hrefForSitePath('/admissions-questions')).toBe('/universities/questions');
  });

  it('passes the app’s own Universities routes through', () => {
    expect(hrefForIncomingUrl('simplytk://universities')).toBe('/universities');
    expect(hrefForIncomingUrl('/universities/timed')).toBe('/universities/timed');
    expect(hrefForIncomingUrl('https://simplytk.com/grades')).toBe('/universities/grades');
  });
});

describe('Health & Fitness and Self-improvement', () => {
  const NATIVE = [
    '/health-fitness',
    '/body-fat-calculator',
    '/tdee-calculator',
    '/one-rep-max',
    '/plate-calculator',
    '/cut-or-bulk',
    '/lift-log',
    '/strength-score',
    '/self-improvement',
    '/habit-tracker',
    '/diary',
    '/stacks',
    '/focus',
  ];

  it('opens each tool on its own native screen', () => {
    for (const path of NATIVE) expect(hrefForSitePath(path)).toBe(path);
    expect(hrefForSitePath('/one-rep-max?unit=lb')).toBe('/one-rep-max');
    expect(hrefForIncomingUrl('https://simplytk.com/stacks')).toBe('/stacks');
    for (const path of NATIVE) expect(hrefForIncomingUrl(path)).toBe(path);
  });

  it('keeps the strength board and the AI health coach on the web', () => {
    expect(hrefForSitePath('/strength-board')).toBe(page('/strength-board'));
    expect(hrefForSitePath('/health-coach')).toBe(page('/health-coach'));
    expect(hrefForSitePath('/focused')).toBe(page('/focused'));
  });
});
