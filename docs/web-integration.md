# simplytk.com ↔ app integration

The app's main screens are native and talk to the website's backend: Supabase directly for
sign-in, openings and stars, and the routes in [app-api.md](app-api.md) for the daily
challenge, leaderboards, league and push tokens. Everything else on the site opens in a
web view. This page covers those web views, push, universal links and App Store review.

## 1. Detecting the app

Every page loaded in the app has:

- `window.SimplytkNative`, which is `{ platform: 'ios' | 'android', appVersion, requestPushToken(), share() }`.
- The classes `simplytk-native-app` and `simplytk-native-ios` or `simplytk-native-android` on `<html>`.
- `simplytk-app/<version>` at the end of the user agent, for server-side analytics. On iOS it is
  followed by `simplytk-ios-app`, the Capacitor app's token, so the site hides every purchase
  (`useNativeIosApp()`) and its checkout functions refuse one (`isNativeIosRequest()`).
- `?source=app` on the first URL each tab loads, matching the PWA's `?source=pwa`.

The app already hides the site's mobile tab bar (`nav[aria-label="Primary"].fixed.bottom-0`)
and the body padding kept for it, because the native tab bar replaces it, and the sticky
site header (`header.sticky.top-0.z-50`), because the native navigation bar replaces it. If that markup
changes, move the rule into the site's CSS so it keeps working:

On iOS it also hides links to things for sale that the site still shows inside the app: links to
`/spring-week-playbook`, `/efds-playbook` and `/pricing`, and links to `stripe.com` (the
playbook cards and paid downloads on `/resources` show a price and skip `useNativeIosApp()`).
The free edition link (`/spring-week-playbook/free`) stays. The site can fix this itself by
checking `useNativeIosApp()` on `/resources`.

```css
html.simplytk-native-app .mobile-tab-bar { display: none; }
html.simplytk-native-app .site-header { display: none; }
html.simplytk-native-app body { padding-bottom: 0; }
```

Downloads made from a blob or data URL (`<a download>` clicked from script, as the
add-to-calendar, cover letter and share card buttons do) are handed to the app, which
offers them through the share sheet. `navigator.clipboard.writeText` falls back to the
system clipboard if the WebView refuses it. Neither needs changes on the website.

The web view's sign-in follows the app's. Before the site's scripts run, the app reads the
stored Supabase session (`localStorage['sb-<ref>-auth-token']`, or its `-user` key) and, if it
belongs to someone other than the student signed in to the app, or the app is signed out,
clears the site's `localStorage` (all but `simplytk-theme`) and `sessionStorage`. Web views
start again from their first page when the app's student changes. Cookies are not cleared
(the app has no cookie API in Expo Go), so the site should keep nothing per student in
cookies.

## 2. Push alerts

Alerts for starred openings are the main reason to install the app. The app asks for
permission on the first star, registers its Expo push token with `POST /api/app/push-token`
after every sign-in, and removes it on sign-out. The website stores tokens and sends the
pushes through the [Expo push API](https://docs.expo.dev/push-notifications/sending-notifications/).
[app-api.md](app-api.md#notifications) has the details.

The notification payload's `data`:

- `jobId`: the opening an alert is about. Tapping opens it in the app with its apply link.
- `url`: a simplytk.com URL or path, used when there is no `jobId`. `/internship-tracker`
  opens the Tracker, `/openings/<slug>` the opening, `/daily` the Daily Challenge,
  `/league` the Leaderboards, `/oa-leaderboard` the overall OA leaderboard (`?view=clans`
  opens Clans), `/dashboard` Home,
  `/dashboard/applications` My applications, `/pre-uni-tracker` the Pre-uni tracker screen
  (no longer a view of the Tracker tab),
  `/expected-openings` Opening soon, `/1v1` and `/1v1/<code>` the 1v1 screens,
  `/interview-course` the course (`?track=<id>` opens it on that track), `/deck` the new openings
  deck, and `/live`, `/opportunities`, `/progress`, `/oa-prep`, `/cv-rater`, `/cv-template`,
  `/cover-letter`, `/written-answers`, `/outreach` (and `/dashboard/outreach`, its queue),
  `/interview-prep`, `/mock-interview`, `/ai-interviewer`, `/quant-interview`, `/likely-questions`,
  `/case-prep`, `/case-interview`, `/case-structure`, `/ps-builder` and `/study-coach` their own
  screens; `/written-answers`, `/outreach` and `/mock-interview` keep their query. The interview
  pages `/case-maths`, `/case-exhibits`, `/interview-method`, `/engineering-interview` and
  `/efds-interview` open under the app's Interviews hub (`/interviews/...`). The university pages
  (`/universities`, `/admissions-tests`, `/admissions-questions`, `/admissions-timed`,
  `/admissions-plan`, `/grades`, `/personal-statement-guide`, `/personal-statement-review`,
  `/programme-builder`, `/parents` and `/pre-uni-tracker/degree-apprenticeships`) open their
  screens under the Universities hub, and the question bank and timed sets keep the `module`,
  `topic` and `set` in the link. `/learn` (with `?track=`), `/learn/lesson/<id>`,
  `/learn/review/<track>`, `/flashcards`, `/a-level-computer-science-flashcards`,
  `/periodic-table` and `/physics-equations` open the Academics screens, and `/tmua-logic` opens
  the TMUA Logic and Proof drill with its query (`focus` and `exam`) kept;
  `/flashcards/shared/<id>` stays a web page. Native drills open their drill, and any other page
  opens in a web view. A link to another site opens the Tracker.

Pages in web views can still ask for a token with
`window.SimplytkNative.requestPushToken()`, which resolves to
`{ status: 'granted', token: 'ExponentPushToken[…]' }`, `{ status: 'denied' }` or
`{ status: 'unavailable', reason }`.

## 3. Universal links

These files make `https://simplytk.com/...` links in emails and messages open the app on
phones that have it installed. Serve both as `application/json` with no redirects.

`/.well-known/apple-app-site-association`, with `TEAMID` set to the Apple Developer Team ID:

```json
{
  "applinks": {
    "details": [
      {
        "appIDs": ["TEAMID.com.simplytk.app"],
        "components": [{ "/": "/admin/*", "exclude": true }, { "/": "*" }]
      }
    ]
  }
}
```

`/.well-known/assetlinks.json`, with the SHA-256 fingerprint shown by `npx eas-cli credentials -p android`
(or, when Google signs the app, Play Console → App integrity):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.simplytk.app",
      "sha256_cert_fingerprints": ["AA:BB:…"]
    }
  }
]
```

A link the app has a native screen for opens that screen (`NATIVE_SECTIONS` and
`nativeHrefFor` in `src/lib/routes.ts`); any other path opens the page in a web view.
Among them: `/community` (the Community tab), `/community/<postId>` (the post; any other `/community/...` path stays a web page),
`/clans` and `/clans?join=<code>` (Clans, with the invite looked up), `/dashboard/friends`
(Friends), `/u/<username>` (the public profile), and `/dashboard/settings` and
`/delete-account` (Account settings).
Guides and info pages open natively too (`NATIVE_PAGES` and `trackerPageHref`):
`/guides` and `/guides/<slug>`, `/resources`, `/spring-week-playbook/free` (and
`/spring-week-playbook`, the paid edition, which opens the free one: the app sells nothing), `/privacy`,
`/terms`, `/how-we-list`, `/why-simplytk`, `/contact`, `/societies`, `/submit-opening`,
`/leave-a-review`, `/explore`, `/research-internships`, `/companies/<slug>` (and `/internship-tracker/firm/<slug>`),
and the tracker landing pages, which open the Tracker tab with their filter
(`/internship-tracker/us` sets the region, `/internship-tracker/sector/law` the sector,
`/internship-tracker/spring-weeks` the type). The app's copies of the guides, the legal pages
and the free playbook are word for word from the site's source; when those change, copy the
change into `src/lib/guides/` and `src/lib/pages/`. Submitting an opening is a native form on
`/api/app/contributions` (the site's form opens while that route is missing for the account);
leaving a review and the resource downloads still open the site's form, because they run on
server functions the app has no `/api/app/` route for.
The dashboard's tabs are native too: `/dashboard/deadlines` (Deadlines), `/dashboard/alerts`
(Alerts), `/dashboard/documents` (Documents), `/dashboard/events` (Startups & events, the
tracker's event rows), `/dashboard/stats` (Stats); and so are `/stats` (Detection),
`/season` (the season report), `/rewards`, `/practice` and `/practice?topic=<topic>`,
`/track?job=<id>` or `?company=<id>&key=<key>` (adds the opening, then My applications),
`/oa` (OA prep), `/oa-leaderboard` (the overall OA leaderboard) and
`/oa-leaderboard?view=clans` (Clans). `/dashboard/outreach` opens the
Outreach screen on its queue (`/outreach?view=queue`).
Health & Fitness and Self-improvement open their native screens of the same name:
`/health-fitness`, `/body-fat-calculator`, `/tdee-calculator`, `/one-rep-max`,
`/plate-calculator`, `/cut-or-bulk`, `/lift-log`, `/strength-score`, `/self-improvement`,
`/habit-tracker`, `/diary`, `/stacks` and `/focus`.

## 4. App Store review

- **Digital purchases on iOS.** Apple requires In-App Purchase for digital content and
  subscriptions bought inside an iOS app, such as the playbooks or a paid pass. Before
  submitting, either hide those checkouts in the iOS app
  (`html.simplytk-native-ios .checkout-button { display: none; }`) or add In-App
  Purchase. Live 1:1 mentoring calls fall under Apple's person-to-person services rule,
  which allows other payment methods.
- **Account deletion.** Apple requires that accounts created in the app can be deleted
  in the app. More, Account settings is a native screen that deletes the account through
  `POST /api/app/account/delete` after the student types DELETE. Keep it there.
- **More than a website.** Apps that only wrap a website get rejected. Native tabs,
  share sheet, deep links and offline handling help. Push alerts (section 2) are the
  strongest argument, so ship them before the first submission.
