import { hrefForIncomingUrl, hrefForNotificationData, hrefForSitePath } from '../routes';

const page = (path: string) => `/page?path=${encodeURIComponent(path)}`;
const ID = '0f8a7c1e-2b3d-4e5f-8a9b-0c1d2e3f4a5b';

describe('hrefForSitePath', () => {
  it('opens guides, legal and info pages, firm pages and tracker landing pages natively', () => {
    expect(hrefForSitePath('/guides')).toBe('/guides');
    expect(hrefForSitePath('/guides/when-do-spring-weeks-open')).toBe('/guides/when-do-spring-weeks-open');
    expect(hrefForSitePath('/guides/not-a-guide')).toBe(page('/guides/not-a-guide'));
    expect(hrefForSitePath('/spring-week-playbook/free')).toBe('/playbook-free');
    // The paid playbook stays on the web.
    expect(hrefForSitePath('/spring-week-playbook')).toBe(page('/spring-week-playbook'));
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
    expect(hrefForSitePath('/oa-leaderboard')).toBe('/ranks');
    expect(hrefForSitePath('/league')).toBe('/ranks?board=league');
  });

  it('opens an opening natively from its page link', () => {
    expect(hrefForSitePath(`/openings/goldman-sachs-spring-week-${ID}`)).toBe(`/opening/${ID}`);
    // A malformed slug is still the website's page.
    expect(hrefForSitePath('/openings/goldman-sachs')).toBe(page('/openings/goldman-sachs'));
  });

  it('keeps dashboard pages the app has no screen for on the web', () => {
    expect(hrefForSitePath('/dashboard/alerts')).toBe(page('/dashboard/alerts'));
    expect(hrefForSitePath('/dashboard/documents')).toBe(page('/dashboard/documents'));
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
    expect(hrefForSitePath('/pre-uni-tracker')).toBe('/tracker?stage=preuni');
    expect(hrefForSitePath('/progress')).toBe('/progress');
    expect(hrefForSitePath('/1v1')).toBe('/duels');
    expect(hrefForSitePath('/1v1/AB12cd34')).toBe('/duels/ab12cd34');
    expect(hrefForSitePath('/oa-prep')).toBe('/oa-prep');
    expect(hrefForSitePath('/interview-course')).toBe('/course');
    expect(hrefForSitePath('/cv-rater?utm_source=email')).toBe('/cv-rater');
    expect(hrefForSitePath('/mock-interview')).toBe('/mock-interview');
    expect(hrefForSitePath('/study-coach')).toBe('/study-coach');
  });

  it('opens everything else as a page', () => {
    expect(hrefForSitePath('/efds-playbook')).toBe(page('/efds-playbook'));
    expect(hrefForSitePath('spring-week-playbook')).toBe(page('/spring-week-playbook'));
    expect(hrefForSitePath('/companies/optiver/spring-week/2027')).toBe(page('/companies/optiver/spring-week/2027'));
    expect(hrefForSitePath('/dailyish')).toBe(page('/dailyish'));
  });

  it('opens drills the app has natively in the app', () => {
    expect(hrefForSitePath('/mental-maths')).toBe('/play/mental-maths');
    expect(hrefForSitePath('/fast-fractions?ref=email')).toBe('/play/fast-fractions');
    // Not ported yet: the site's page.
    expect(hrefForSitePath('/sequences')).toBe(page('/sequences'));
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
