# simplytk for iOS and Android

The mobile app for [simplytk.com](https://simplytk.com): the live UK internship and spring
week tracker, AI CV rater, aptitude drills and mentoring, with native tabs, push alerts,
deep links and a share sheet.

It is an [Expo](https://expo.dev) (React Native) app. Version one is native where students
spend their time: Home, the tracker with stars and alerts, the daily challenge and the
leaderboards, the community, the AI tools and account settings. Everything else on the site
(guides, resources, the rest of the dashboard) opens in an in-app web view from the More tab.

It talks to the same backend as the website, so an account, a star, a streak or a score is
the same in both places:

- **Sign-in** is Supabase Auth on the website's project: email and password, a texted code,
  Google, or Sign in with Apple. As on the website, a code to a new number or a first Google
  or Apple sign-in makes the account; email accounts can no longer be made. Google goes
  through the website's Lovable Cloud sign-in broker and comes back to
  `simplytk://auth-callback`, which the iOS auth session catches (`src/lib/google.ts`). That
  address must be on Lovable Cloud's auth Redirect URLs list. Google is iOS only for now.
- **Openings, stars and the application tracker** are read straight from the website's
  database (`jobs`, `companies`, `saved_jobs`, `applications`, `expected_openings`,
  `opportunities`) under its row-level security. See `src/lib/tracker/queries.ts`,
  `src/lib/applications/queries.ts` and `src/lib/openings/queries.ts`.
- **The daily challenge, streak, leaderboards, league, community, clans, friends, profiles,
  account settings and push tokens** go through routes on simplytk.com under `/api/app/`, described in [docs/app-api.md](docs/app-api.md).
  Until the site serves them, those screens offer the website's page instead.
- **Drill runs** of Mental Maths, Fast Fractions, TMUA Logic, Arrows, Reaction Time, the memory
  tests, the market games, Fermi and the case drills are saved on simplytk.com when signed in,
  through `/api/app/drills/*`, so they count for the boards, the league, clans, quests and 1v1s
  (`src/lib/drills/ranked.ts`). The best is kept on the phone too, for signed-out and offline runs.

## What's in the app

| Tab | What it is |
| --- | --- |
| Home | Starred openings closing soonest, today's challenge with a Start button, the streak and the league place, and the way into New openings: this fortnight's openings one card at a time (right saves, left skips, up opens the apply link), the same deck as simplytk.com/deck. Edit Home reorders (drag, or screen reader actions), resizes and removes cards, and adds any More feature as a card: live numbers for applications and Opening soon, a shortcut for the rest. The layout is saved on the phone. |
| Tracker | Every opening, for university or pre-uni, with the same rows, order and filters as simplytk.com/internship-tracker and /pre-uni-tracker: firms newest first (or closing soonest, or A to Z), 25 firms a page, search by company, role or city, programme, sector, role type, degree level, markets and the site's quick filters (`src/lib/tracker/board.ts`, with the site's lists copied into `src/lib/tracker/site/`). Star one for its deadline alerts. Tapping an opening shows it with its apply link and a Track application button. |
| Community | The website's community feed, native: posts by category, newest or top, pull to refresh, a post with its threaded comments, writing a post or comment, likes, replies and reports (posts and comments only, no private messages). Also Clans (your clan, its members and invite code, the weekly standings, start, join by code or link, leave), Friends (requests, search by username, pin, remove), public profiles (`/u/<username>` on the site), the weekly workshops (not on iOS, they are part of simplytk+), the Discord server (https://discord.gg/Jpey9YXSEE, also in More) and the WhatsApp group. |
| Progress | The streak, the league place, applications so far, and the way into the Daily Challenge (the website's questions, a clock, a big number pad, a review afterwards) and the Leaderboards (player and university boards and the weekly league, with your own row pinned). |
| More | Native screens for My applications (move each one through its stages, star it, add and edit its rounds, notes, applied or OA date, division and reminder to apply, or add one by hand), Opening soon (when programmes usually open), the Live feed, Startup opportunities, the pre-uni tracker, OA prep, 1v1 challenges, Interviews (case prep with the Case Maths, Case Exhibits and Case Structure drills, the interview course, the interview method and the Imperial engineering and EFDS practice; the AI-marked full case, likely questions, AI interviewer, quant interview, written answers, EFDS mock and past questions open on the website), the AI tools (CV rater, cover letter, firm prep, mock interview, personal statement, study coach) and Account settings (username, headline, public profile and its links, and deleting the account). Also drills, mentoring, guides and sign out; the pages without a native screen yet open in web views over the tabs. |
| More | Native screens for My applications (move each one through its stages, star it, add and edit its rounds, notes, applied or OA date, division and reminder to apply, or add one by hand), Opening soon (when programmes usually open), the Live feed, Startup opportunities, the pre-uni tracker, OA prep, 1v1 challenges, the interview course, the AI tools (CV rater, cover letter, firm prep, mock interview, personal statement, study coach), University applications (the Imperial guide, the TMUA and ESAT guide with its question bank, timed sets and study plan kept on the phone, the personal statement guide, the grades tracker, degree apprenticeships, the programme builder and the parents page) and Account settings (username, headline, public profile and its links, and deleting the account). Also drills, mentoring, guides and sign out; the pages without a native screen yet open in web views over the tabs. |
| More | Native screens for My applications (move each one through its stages, star it, add and edit its rounds, notes, applied or OA date, division and reminder to apply, or add one by hand), Opening soon (when programmes usually open), the Live feed, Startup opportunities, the pre-uni tracker, OA prep, 1v1 challenges, the interview course, the AI tools (CV rater, cover letter, firm prep, mock interview, personal statement, study coach), Academics (the Learn technicals path, flashcard decks, A Level Computer Science sample cards, the periodic table and physics equations; lesson progress and decks are kept on the device, and a signed-in lesson or review is also saved to the account) and Account settings (username, headline, public profile and its links, and deleting the account). Also drills, mentoring, guides and sign out; the pages without a native screen yet open in web views over the tabs. |
| More | Native screens for My applications (move each one through its stages, star it, add and edit its rounds, notes, applied or OA date, division and reminder to apply, or add one by hand), Opening soon (when programmes usually open), the Live feed, Startup opportunities, the pre-uni tracker, OA prep, 1v1 challenges, the interview course, the AI tools (CV rater, cover letter, firm prep, mock interview, personal statement, study coach) and Account settings (username, headline, public profile and its links, and deleting the account). Also drills, the guides, Resources, the free edition of the Spring Week Playbook, Explore (every tool on the site, searchable), Contact, Privacy and Terms, all native; Submit an opening is a native form (the site's form while its route is off for the account) and Leave a review explains natively and opens the site's form. Firm pages and the tracker's market and sector pages open natively. Mentoring and sign out too; the pages without a native screen yet open in web views over the tabs. |
| Progress | The readiness score, badges, quest road (the eight universities, from the Quest card) and CV score, the streak, the league place, applications so far, and the way into the Daily Challenge (the website's questions, a clock, a big number pad, a review afterwards) and the Leaderboards (player and university boards and the weekly league, with your own row pinned). |
| More | Native screens for My applications (move each one through its stages, star it, add and edit its rounds, notes, applied or OA date, division and reminder to apply, or add one by hand), the dashboard's Deadlines, Startups & events, Stats, Documents and Alerts, the season report, detection stats, Rewards, Practice questions, Opening soon (when programmes usually open), the Live feed, Startup opportunities, the pre-uni tracker, OA prep, 1v1 challenges, the interview course, the AI tools (CV rater, cover letter, firm prep, mock interview, personal statement, study coach) and Account settings (username, headline, public profile and its links, and deleting the account). Also drills, mentoring, guides and sign out; the pages without a native screen yet open in web views over the tabs. |

The look follows Rohan's Orbit design system (mono kickers over two-tone titles, quiet
hairline cards, one blue accent, tabular numbers) in simplytk's blue, light and dark.

The first star asks for notification permission, since alerts for starred openings are
why the app exists. Tapping an alert opens the opening it is about.

Behaviour inside the web views:

- **Links.** simplytk.com, Supabase auth and Stripe stay in the app. Other sites (Calendly,
  firm career pages) open in an in-app browser sheet. Mail, phone, calendar subscriptions,
  WhatsApp, Discord, Instagram, LinkedIn, TikTok, YouTube, X and store links go to their apps. See
  `classifyUrl` in `src/lib/site.ts`.
- **Signing in.** Web pages keep their own website sign-in for now (docs/app-api.md has the
  endpoint that would hand them the app's session).
- **Camera and microphone** permissions are set up for mock interviews, and file inputs
  work for CV uploads.
- **Keyboard.** On Android the page is padded by however much the keyboard covers it.
- **Back.** Swipe back on iOS. The hardware back button on Android goes back in page
  history before leaving the screen.
- **Offline.** A "Can't reach simplytk" screen with a retry button, which also retries by
  itself when the app comes back to the foreground.
- **Sharing and downloads.** The site's Share buttons open the native share sheet, and files
  a page generates (`.ics`, cover letters, share cards) are handed to the share sheet.
- **Copy buttons** fall back to the system clipboard when the WebView refuses.

## How the website talks to the app

The app injects `window.SimplytkNative` into every page (`src/lib/bridge.ts`). Through it,
the site can ask for a push token, and it learns that it is running in the app. Push alerts
need the website to store tokens and send notifications. See
[docs/web-integration.md](docs/web-integration.md), which also covers universal links and
App Store review.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with [Expo Go](https://expo.dev/go) on a phone. Everything works there
except push notifications, which need a build (below).

Checks (CI runs the same on every push):

```bash
npm run typecheck
npm run lint
npm test
```

The tests cover the pure logic (link rules, deep-link mapping, deadlines and filters, daily
answer marking and the keypad, leaderboard rows), the script injected into pages (run
against a real DOM in jsdom), and the app itself: `src/__tests__/app.test.tsx` renders the
real screens and router with Supabase, the site's endpoints and the WebView stubbed. It
covers sign-in, Home, the tracker and stars, playing the daily challenge, the leaderboards,
the community feed, posts and comments, clans, friends, profiles, account settings and deletion,
link handling, deep links, notification taps, the More menu, downloads, copy, push tokens,
the retry screen and the Android back button.

## Build and release

Builds run in the cloud with [EAS](https://docs.expo.dev/eas/), so no Mac or Android
Studio is needed.

1. `npx eas-cli login`, then `npx eas-cli init`. This links an EAS project and writes its
   ID into `app.json`, which push tokens need.
2. Test builds to install directly on phones:
   `npx eas-cli build --profile preview --platform android` (an APK) or `--platform ios`
   (registered devices).
3. Store builds: `npx eas-cli build --profile production --platform all`, then
   `npx eas-cli submit --platform ios` / `--platform android`.

Accounts and credentials needed:

- Apple Developer Program membership. EAS creates the certificates and the push key
  when asked. Turn on Sign in with Apple for `com.simplytk.app` (EAS does this from
  `ios.usesAppleSignIn`) and add the Apple provider in Supabase Auth.
- Google Play Console account.
- For Android push, a Firebase project with
  [FCM V1 credentials uploaded to EAS](https://docs.expo.dev/push-notifications/fcm-credentials/).

To build an installable Android APK locally instead (needs the Android SDK and JDK 17+):

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

The APK lands in `android/app/build/outputs/apk/release/` and is signed with a debug
key: fine for installing on test phones, not for the Play Store.

The bundle ID and package name are `com.simplytk.app`. Change them in `app.json` before
the first store upload if the stores should list something else.

Before the first store submission, work through
[docs/web-integration.md § App Store review](docs/web-integration.md#4-app-store-review).

## Project layout

```
src/app/                 Screens (Expo Router: every file is a route)
  _layout.tsx            Root stack, sign-in gate, theme, notification taps, splash
  sign-in.tsx            Email and password, phone code, Google, Sign in with Apple
  (tabs)/_layout.tsx     Native tab bar
  (tabs)/(home)/         Home: the student's cards, and Edit Home
  home-widgets.tsx       The Add widget sheet
  (tabs)/tracker/        Openings, filters, starred
  (tabs)/community/      Community feed, clans, friends, workshops, Discord, WhatsApp
  (tabs)/progress/       Streak, league, applications
  (tabs)/more/           Everything else
  daily.tsx              Today's challenge and the streak
  ranks.tsx              Player and university boards, the weekly league
  opening/[id].tsx       One opening with its apply link
  post/[id].tsx          One community post with its comments
  new-post.tsx           Writing a community post
  clans.tsx              Your clan and the weekly standings
  friends.tsx            Friends and requests
  profile/[username].tsx A public profile
  account.tsx            Account settings and deleting the account
  challenge.tsx          Playing the daily challenge, full screen
  drills.tsx             The drill list; play/[slug].tsx plays a native drill
  page.tsx               Any simplytk.com page in a web view
  +native-intent.tsx     Maps incoming links to the right screen
src/components/
  ui.tsx                 The building blocks: title, card, button, chip, stat
  opening-card.tsx       An opening in a list, with its star
  number-pad.tsx         The daily challenge's keypad
  streak-strip.tsx       The last seven days
  drills/                Native drills: drill-shell.tsx (against the clock) and
                         level-shell.tsx (memory and reaction games, until you miss)
  site-webview.tsx       The WebView: link rules, bridge, errors, back button
  community.tsx          A post, a comment, a text field and a settings switch
  home-widgets/          Home's cards (widgets.tsx), the live feature cards (live.tsx) and
                         their card (card.tsx), the edit grid with drag to reorder
                         (edit-grid.tsx) and opening a feature (open-feature.ts)
src/lib/
  supabase.ts, session.ts  The website's Supabase project and the signed-in student
  site-api.ts            The website's /api/app endpoints (docs/app-api.md)
  tracker/               Filters and deadlines (pure, tested) and the queries
  stars.ts               Starred openings, shared by every screen
  daily/                 Answer marking, keypad input and run recording (pure, tested);
                         store.ts shares today's state, the streak and the league
  leaderboard.ts         Pinned rows, league wording (pure, tested)
  community/             Community, clans, friends and account rules and wording (pure, tested)
  routes.ts              Deep-link and notification mapping
  bridge.ts              Script injected into pages, and message parsing
  push.ts                Notification permission and the Expo push token
  home-widgets/          The feature catalogue shared by More and Home (catalogue.ts),
                         Home's layout ops (layout.ts, pure, tested), the saved copy
                         (store.ts, expo-sqlite kv-store, versioned), what each live card
                         says (summaries.ts, pure, tested) and the sources the cards share
                         (cache.ts)
  widgets/               The iPhone home screen widgets' lines and timelines
                         (snapshot.ts, pure, tested) and sync.ts, which writes them
src/widgets/             The iPhone home screen widgets (expo-widgets, SwiftUI through
                         @expo/ui): next deadline, streak, league
src/__tests__/, src/lib/__tests__/   Tests (src/test/ holds the WebView stand-in)
```

Common changes:

- **Which site links open a native screen:** `NATIVE_SECTIONS` in `src/lib/routes.ts`.
- **Which links open in the app:** `src/lib/site.ts`.
- **The More menu and the Home widget picker:** `FEATURE_SECTIONS` in
  `src/lib/home-widgets/catalogue.ts`. Give a new feature a stable `id` and a `line`; it shows
  in More and can be pinned to Home. A card with the student's own state goes in
  `LIVE_FEATURES` (`layout.ts`), its wording in `summaries.ts` and its card in `LiveWidget`
  (`src/components/home-widgets/live.tsx`), reading what the app already loads through
  `useWidgetData`.
- **Porting a drill:** put its rules in `src/lib/drills/<slug>.ts` with tests, write the
  game in `src/components/drills/` on top of `DrillShell` (a score against the clock) or
  `LevelShell` (a level game that runs until you miss), add it to `registry.ts`, and set
  `native: true` on it in `src/lib/drills/catalogue.ts`. Links to its simplytk.com page
  then open it in the app. The arrows, reaction time and memory games follow the site's
  code; Mental Maths' and Fast Fractions' ranges and clocks are guesses until aligned.
- **iPhone home screen widgets:** each is a `widgets[]` entry of the `expo-widgets` plugin
  in app.json and a file in `src/widgets/` with the same name. A widget's function runs in
  its own runtime: it can only use `@expo/ui/swift-ui` and what is declared inside it, so
  its lines are worked out in `src/lib/widgets/snapshot.ts`. Widgets need a native build;
  Expo Go, Android and older builds skip them (`src/lib/widgets/sync.ts`).
- **Colours:** `src/constants/theme.ts`. Light is the site's own palette; dark follows
  Orbit's midnight ground.
