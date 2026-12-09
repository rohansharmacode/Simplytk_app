# The app's endpoints on simplytk.com

The native app reads openings and stars straight from the website's Lovable Cloud project
(`jobs`, `companies`, `expected_openings` and `opportunities` are public to read;
`saved_jobs` and `applications` are each student's own under row-level security, and the
app writes `applications` the way the site's `src/lib/user-tracker.ts` does: a star is an
`applications` row at "not started", and `saved_jobs` is only read for stars made before that), and signs in through its auth with the same accounts. Everything else
runs server code that only the website has, behind a small JSON API under
`https://simplytk.com/api/app/`.

The website's side of the contract is `docs/native-app-api.md` in
[txnujk09/simplytk-mentor-hub](https://github.com/txnujk09/simplytk-mentor-hub); that page is
the source of truth. This one records what the app relies on. The calls are in
`src/lib/site-api.ts`.

## Conventions

- **Auth.** `Authorization: Bearer <access token>`. A missing or expired token gets `401`.
- **Replies** are JSON with `Cache-Control: no-store`. Errors are `{ "error": "..." }`
  (400, 401 or 500). The app shows the message.
- **Time zone.** The daily, streak and leaderboard calls send the phone's IANA zone as
  `tz` (`?tz=Europe/London` on a GET, `"tz"` in a POST body), so "today" is the student's
  day. Without it the site counts in UTC.
- If the site ever answers one of these paths with its HTML 404 page, the call throws
  `SiteApiMissing` and the screen offers the website's own page instead.

## Routes the app calls

| Call | Route | Reply |
| --- | --- | --- |
| `getDaily` | `GET /api/app/daily?tz=` | `{ day, number, total, result, sessionId, problems }` |
| `submitDaily` | `POST /api/app/daily` `{ sessionId, answers, tz }` | the `result`: `{ score, total, durationMs, detail }` |
| `getStreak` | `GET /api/app/streak?tz=` | `{ current, best, playedToday, atRisk, week, freezesLeft }` |
| `getLeaderboards` | `GET /api/app/leaderboard?period=today\|month\|all&tz=` | `{ period, board, universities }` |
| `getLeague` | `GET /api/app/league` | `{ weekStart, endsAt, tier, cohort, members, you, lastWeek }` |
| `savePushToken` | `POST /api/app/push-token` `{ token, platform }` | `{ ok, provider }` |
| `deletePushToken` | `DELETE /api/app/push-token` `{ token }` | `{ ok }` |
| `getOaPrep` | `GET /api/app/oa-prep` (no token needed) | `{ since, firms, providers, assessments, plan, faqs }` |
| `getDuels` | `GET /api/app/duels` | `{ games, duels }` |
| `createDuel` | `POST /api/app/duels` `{ game }` | `{ code }` |
| `getDuel` | `GET /api/app/duels/<code>` | the duel, with `link` and each side's `scoreText` |
| `actOnDuel` | `POST /api/app/duels/<code>` `{ action: accept\|cancel }` | the duel |
| `getCourse` | `GET /api/app/course` | `{ tracks, progress }` |
| `getCourseModule` | `GET /api/app/course?module=<id>` | `{ id, title, objectives, explainer, drills, questions }` |
| `askTutor` | `POST /api/app/course/tutor` `{ questionId, answer }` | `{ band, feedback, socraticQuestion, hint }` |
| `revealSolution` | `POST /api/app/course/solution` `{ questionId, gaveUp }` | `{ solution }` |
| `getInterviewPrep` | `GET /api/app/interview-prep` (no token needed) | `{ programmes, sectors, bank }` |
| `prepQuestions`, `scoreAnswer`, `followUp` | `POST /api/app/interview-prep` `{ action: questions\|score\|follow-up, ... }` | questions, a mark out of 10, a follow-up |
| `getMockInterviews`, `saveMockInterview` | `GET` and `POST /api/app/mock-interviews` | `{ pass, sessions }`, `{ saved }` |
| `getCvRater`, `rateCv` | `GET` and `POST /api/app/cv-rater` | `{ quota, history, sectors, username }`, the rating |
| `getCoverLetter`, `draftLetter`, `reviewLetter` | `GET` and `POST /api/app/cover-letter` `{ action: draft\|review, ... }` | `{ quota, sectors, levels, cvs, username }`, a draft or a review |
| `getPsBuilder`, `reviewStatement`, `brainstormStatement`, `saveStatement` | `GET` and `POST /api/app/ps-builder` `{ action: review\|brainstorm\|save, ... }` | `{ questions, quota, draft, ... }`, a review, ideas, `{ ok }` |
| `getStudyCoach`, `askStudyCoach`, `markStudyEssay` | `GET` and `POST /api/app/study-coach` `{ action: chat\|mark, level, subject, board, ... }` | `{ levels, subjects, boards, progress }`, `{ reply }`, a mark |
| `src/lib/written-answers-api.ts` | `GET` and `POST /api/app/written-answers` `{ action: score\|draft\|save\|bank\|delete }` | quota, runs, bank, a score or draft |
| `src/lib/outreach-api.ts` | `GET` and `POST /api/app/outreach` `{ action: draft\|save\|status\|delete }` | quota, intents, rated CVs, the queue; a drafted email |
| `src/lib/likely-questions-api.ts` | `GET`, `POST` and `DELETE /api/app/likely-questions` `{ action: read\|predict }` | saved lists, a read document, a list (allow 240 s) |
| `src/lib/ai-interviewer-api.ts` | `GET` and `POST /api/app/ai-interviewer` `{ action: start\|answer\|finish\|answers }` | the session, marks, the report |
| `src/lib/quant-interview-api.ts` | `GET` and `POST /api/app/quant-interview` `{ action: start\|maths\|quote\|answer\|finish\|answers }` | the session, marks, the report |
| `src/lib/case-api.ts` | `GET` and `POST /api/app/case-interview` and `/api/app/case-structure` | cases, stage marks, the debrief; prompts and a structure mark |
| `getCommunity` | `GET /api/app/community?category=&sort=new\|top&offset=` | `{ available, posts, hasMore, viewer, me }`, twenty posts a page |
| `createPost` | `POST /api/app/community` `{ category, title, body }` | `{ id, held }` |
| `getPost`, `createComment` | `GET` and `POST /api/app/community/<postId>` `{ body, parentId? }` | `{ available, post, comments, viewer }`, `{ id, held }` |
| `vote`, `report`, `removeOwn` | `POST /api/app/community/vote\|report\|remove` `{ target: post\|comment, id, reason? }` | `{ voted }`, `{ ok }`, `{ status }` |
| `getClans`, `createClan` | `GET` and `POST /api/app/clans` `{ name }` | `{ available, weekStart, endsAt, clan, standings, allTime, ... }`, `{ ok }` |
| `previewClan`, `joinClan` | `GET /api/app/clans/join?code=` and `POST` `{ code }` | `{ name, members, full }`, `{ ok, name }` |
| `leaveClan` | `POST /api/app/clans/leave` | `{ ok }` |
| `getFriends`, `addFriend` | `GET` and `POST /api/app/friends` `{ username }` | `{ me, friends, incoming, outgoing }`, `{ status: pending\|accepted }` |
| `searchUsers` | `GET /api/app/friends/search?q=` | `{ results: [{ userId, username }] }` |
| `respondFriend`, `removeFriend`, `pinFriend` | `POST /api/app/friends/respond\|remove\|pin` `{ userId, accept? , pinned? }` | `{ ok }` |
| `getBlocks`, `blockMember` | `GET` and `POST /api/app/blocks` `{ userId }` | `{ blocks: [{ userId, username, createdAt }] }`, `{ ok, blocked: true }`; a 400's `error` is shown as is. Block sits beside Report on posts and comments and on a profile (found by `searchUsers`, as the profile has no id); afterwards the post closes or reloads and the feed reloads on focus |
| `unblockMember` | `POST /api/app/blocks/remove` `{ userId }` | `{ ok, blocked: false }` |
| `getPublicProfile` | `GET /api/app/profiles/<username>` | `{ username, headline, university, joined, games, cv, streak, links }`, 404 when not public |
| `getProfileSettings`, `saveProfileVisibility` | `GET` and `POST /api/app/profile` `{ isPublic, showGames, showCv, showStreak }` | the profile settings |
| `confirmAge` | `POST /api/app/profile/age` `{ year, month, day }` | `{ adultConfirmed }` |
| `saveHeadline` | `POST /api/app/profile/headline` `{ headline }` | `{ headline }` |
| `saveProfileLink`, `deleteProfileLink` | `POST /api/app/profile/links` `{ platform, url }`, `DELETE ...?platform=` | `{ platform, url }`, `{ platform }` |
| `getAccount`, `saveUsername` | `GET` and `POST /api/app/account` `{ username }` | `{ username, university, usernameChangedAt, ... }` |
| `getProgress` | `GET /api/app/progress` | `{ journey, awards, questDays, focus }`: the journey snapshot, quest awards, quest days by London day (the quest total is `questLedger` over them: 600 a day cap, idle-day losses) and focus that /progress and /rewards read |
| `saveWeeklyTarget` | `POST /api/app/progress/target` `{ weeklyTarget }` (1 to 20, or null) | `{ saved }`; the Progress tab's "This week" card (`src/lib/dashboard/weekly-target.ts`) |
| `startDrillSession` | `POST /api/app/drills/session` `{ game, durationSeconds?, operations?, extraTime? }` | `{ sessionId, problems }`: a verified drill's problems, which the app plays as issued |
| `submitDrillAnswers`, `submitDrillScore` | `POST /api/app/drills/score` `{ game, sessionId, answers }` or `{ game, score }` | `{ best, scored, unranked, ranked, improved?, overLimit?, extraTime? }`: two free runs a day per drill, only the first ranks; `overLimit` means both were played and the run was not saved |
| `completeLearnOnSite` | `POST /api/app/learn` `{ lessonId, seconds, log }` or `{ track, seconds, log }` | `{ xp, outcome, progress, xpTotal }` |
| `deleteAccount` | `POST /api/app/account/delete` `{ confirm: "DELETE" }` | `{ ok }`, or a 409 when a plan could not be cancelled |
| `getOaLeaderboard` | `GET /api/app/oa-leaderboard?view=players\|unis\|clans&period=month\|all` (preview) | players: `{ games, maxPointsPerGame, entries, near, totalPlayers, you }` with `you.breakdown` per game; unis: `{ unis, yourUniversity }`; clans: the `/api/app/clans` answer |
| `getHabits`, `addSiteHabit`, `updateSiteHabit`, `archiveSiteHabit`, `checkinSiteHabit` | `GET /api/app/habits?today=&tzOffsetMinutes=`, `POST /api/app/habits`, `/habits/update` `{ id, ... }`, `/habits/archive` `{ id }`, `/habits/checkin` `{ habitId, day, status }` (preview) | `{ habits }` (live habits with `days`, `skipped`, `linkedToday`), `{ habit }`, `{ ok }`, `{ day, status }` |
| `getDiary`, `getDiaryDay`, `saveSiteDiary`, `removeSiteDiary` | `GET /api/app/diary` (`?day=`), `POST /api/app/diary` `{ day, body, mood }`, `POST /api/app/diary/remove` `{ day }` (preview) | `{ entries }` (previews, newest first), `{ entry }` or `{ entry: null }`, `{ entry }`, `{ ok }` |
| `getStudyStats`, `logStudySession`, `getStudyBoard`, `setStudySharing` | `GET /api/app/study?tz=`, `POST /api/app/study/sessions` `{ id, startedAt, minutes, subject?, tz? }`, `GET /api/app/study/leaderboard?period=week\|all&tz=`, `POST /api/app/study/sharing` `{ share }` (preview) | `{ today, todayMinutes, weekMinutes, totalMinutes, days, streak, sharing }`, `{ session }`, `{ period, since, sharing, entries: [{ userId, username, minutes, rank, isMe }] }`, `{ sharing }` |
| `submitContribution` | `POST /api/app/contributions` `{ url, notes?, email? }` (preview) | `{ ok, extracted }`; a 400 says why ("Please enter a valid link.", five an hour) |
| `sendFeedback` | `POST /api/app/feedback` `{ kind: "bug" \| "idea" \| "other", message, screen?, appVersion?, device?, screenshot? }` (preview) | `{ ok, id, screenshotSaved }`; `screenshot` is a base64 JPEG of at most 1.5 MB; a 400 says why, a 429 means ten this hour |

Notes:

- **Answers** are the run's timed events, `{ i, a, t }`: question index, the answer as
  typed (an option's text for multiple choice, `!skip` for a skip, as `SKIP_ANSWER` in the
  site's `oa-sessions.ts`), and milliseconds since the start, at least 200 ms apart.
  `createRecorder` in `src/lib/daily/answers.ts` keeps that spacing.
- **Leaderboard.** `board` is the top 100 players with `yourRank` and `percentile`;
  `universities` is each university's points. `playerBoard` and `universityBoard` in
  `src/lib/leaderboard.ts` turn them into the rows the Leaderboards screen draws, with your own row
  pinned. Below the top 100 the pinned row has your rank and percentile but no score.
- **Overall OA leaderboard.** `/oa-leaderboard` (`src/app/oa-leaderboard.tsx`) shows the
  players, universities and clans views, the player view with your pinned row and your
  points game by game (`src/lib/oa-leaderboard.ts`). A link to `/oa-leaderboard?view=clans`
  opens Clans, which has the student's own clan.
- **Preview routes.** The overall OA board, habits, the diary and contributions are behind
  the site's preview flag: an account outside it gets a 406 (asked for JSON) or the HTML 404
  page, both `SiteApiMissing`, and the screen keeps its fallback (the web page, the phone's
  copy, or the site's form).
- **Habits and the diary.** Signed in with the routes live, the habit tracker and the diary
  read and write the site's copy (`useHabitStore` and `useDiaryStore` in
  `src/hooks/use-daily-log-sync.ts`); signed out, before the routes are live or when the
  site is out of reach, they use the copy on the phone as before. The first time the site
  answers with no habits (or no diary entries) while the phone has some, the phone's are
  uploaded once: each live habit, its ticks and skips from the last fortnight (the site
  refuses older ones; a linked habit's days are left to the site), and the diary's last year
  (`src/lib/self-improvement/site-sync.ts`). A run cut short carries on next time; the
  progress is kept per account under `log:site-upload:<user id>`. The phone's copy is never
  deleted. If the site already has the student's habits, nothing is uploaded. "Delete my
  daily log" only shows for the phone's copy, as the site has no route to wipe the log.
- **Study time.** `/study` (`src/app/study.tsx`, rules in `src/lib/study.ts`) is a
  stopwatch that keeps its start time and paused time on the phone (`log:study:<user id>`),
  never a running count, so it is right after the app was in the background or closed; it
  stops itself at 300 minutes, the most the site takes. A stopped session (a minute or more)
  goes into a queue on the phone with its own uuid and is uploaded to
  `/api/app/study/sessions` when the screen opens, comes back to the front or stops a
  session, ten at a time. The same uuid sent twice is one row on the site. A 400 that is not
  the pace limit drops that session; no signal, a 5xx, a 401 or the pace limit leave it
  queued. The stats card is the site's last answer (kept on the phone for offline use) with
  the queued sessions added in. The site logs into the same table as its /focus timer. The
  friends board lists a friend only when both have turned sharing on (off by default).
- **Submit an opening.** A native form posts to `/api/app/contributions` and shows the
  site's 400 message as it is; while the route is missing it offers the site's form.
- **Bug reports and feedback.** `/feedback` (More, and Account settings) posts to
  `/api/app/feedback` with a kind, the message, the screen it was opened from (`?from=`),
  `expo-constants`' app version and an `expo-device` line. A screenshot is picked with
  `expo-image-picker` and re-encoded with `expo-image-manipulator` as a JPEG, longest edge
  1600 then smaller passes until it fits under 1.5 MB (`src/lib/feedback.ts`). The site's
  400 message is shown as it is; while the route is missing, or signed out, the same report
  opens as an email to the contact address. The team reads reports in the site's admin page
  under App feedback.
- **Quest road.** `/quest` lists the eight universities of `kingdoms.ts` with the points each
  needs and the current one marked, from `getProgress`. A university reached since the road
  was last opened on this phone gets a short unlock card (`src/lib/dashboard/quest-road.ts`).
- **Not live yet.** A route the website doesn't serve yet answers 404 with an HTML page;
  `call` turns that into `SiteApiMissing`, and the screen offers the web page instead
  (`LoadState` in `src/components/load-state.tsx`).
- **AI tools.** The site's own daily free and quick runs apply. The app sells nothing: the
  site drops any sentence naming a plan or price from a limit message, and the app shows
  only what's left today (`quotaLine` in `src/lib/ai-tools.ts`). CVs are picked from Files
  with `expo-document-picker` and sent base64 (`src/lib/pick-cv.ts`). The mock interview is
  typed or dictated with the keyboard's mic; there's no camera recording in the app.
- **1v1.** The app lists, starts, accepts, cancels and shares challenges. The runs
  themselves are played in the drill (`path`), natively when the app has that drill.
- **Community.** Posts and comments only; the app has no private messages and does not
  send photos. A refusal that says to confirm the email (accounts with only a phone number
  have none) or to pick a username is shown as such, with a way to Account settings for
  the username (`communityGate` in `src/lib/community/feed.ts`). Clan points are stored
  raw and shown ten times bigger, as on the site (`displayPoints`).
- **Progress and Rewards.** `progressFrom` in `src/lib/dashboard/progress.ts` turns
  `getProgress` into the readiness score, the badge wall, the reward stage and the quest
  road, with the site's own `readinessFrom`, `trackBadges`, `rewards.ts` and `kingdoms.ts`
  copied into `src/lib/dashboard/`. Until the site serves the route, the Progress tab leaves
  those cards out and Rewards says so with a retry. The dashboard's other tabs need no route:
  deadlines and stats read `applications` with `application_rounds` and `cv_versions`,
  alerts edit `alert_subscriptions`, documents edit `app_documents` (all the student's own
  under row-level security), and the season report and detection numbers call the public
  `season_report`, `season_averages` and `public_corrections_stats` functions and count
  `jobs` and `companies`. Practice questions keep their tally on the phone: the site's
  `practice_attempts` has no client policy and no app route.
- **Drills.** Signed in, a finished run is saved on simplytk.com as the drill page saves it,
  so it counts for the boards, the league, clans, quests and open 1v1s (`src/lib/drills/ranked.ts`,
  `useSiteScore` in `src/hooks/use-site-score.ts`). Verified drills (Mental Maths, Fast
  Fractions at 2 minutes, TMUA Logic) fetch their session before Start (`useDrillSession`)
  and play its problems; a run that starts before the session arrives, or offline, is played
  on the phone's own problems and kept on the phone. Score-only drills (Arrows, Reaction
  Time, Sequence Memory, Visual Memory, Chimp Test, Dice and Card Markets, Make a Market,
  Fermi, Case Maths, Case Exhibits) send the score of the site's own setup only. The local
  best is kept either way. The result shows at once; the site's answer is one line under it.
  A run past the day's free ranked runs is kept as practice (`unranked`): the app never
  spends a paid run. The other native drills are verified on the site but generate their
  own problems in the app, so their runs stay on the phone until they play session problems.
- **Learn.** Lessons and reviews are marked on the phone and kept there; signed in, the same
  log is posted to `/api/app/learn`, which marks it again and saves it to the account. A
  review is drawn from the phone's progress, so the site can refuse an exercise it doesn't
  have due; the finish screen then says so and the phone keeps its copy.
- **Profile picture and name.** No route: the app writes them where the site's account
  page does (`src/components/profile-avatar.tsx` there), straight from the phone under the
  student's own sign-in (`src/lib/profile-store.ts`). The picture is `user_metadata.avatar`,
  `{ color, glyph, image }` with the site's eight colours and eleven emoji, saved with
  `auth.updateUser`; a photo is cropped to the centred square, scaled to 256 px and saved
  again as a JPEG on the phone (`src/lib/profile-photo.ts`), uploaded to the public
  `avatars` bucket at `<user id>/<timestamp>.jpg` (the bucket's storage policies only let a
  student write, list and remove in their own folder; it takes JPEG and WebP up to 512 KB),
  and the student's earlier files there are removed once the account points at the new one.
  Only that bucket's public addresses are drawn (`parseAvatarChoice` in `src/lib/profile.ts`,
  as the site's `isOwnAvatarUrl`). The name is `user_metadata.full_name`, which the site
  greets you by on its dashboard and in its emails; only the student sees it. Both show at
  once and go back if the save fails; saving what is already saved sends nothing. Account
  settings reads the account again when it opens, and Home every five minutes at most, so a
  change made on the site shows here. A Google sign-in may set `full_name` again from the
  Google account, as it does on the site.
- **Username.** Still `POST /api/app/account`, the site's own rename (format, blocked and
  reserved names, the 30-day wait, whether the name is taken, and a limit on attempts so the
  "taken" answer can't be used to look names up). The app checks the format and the
  reserved names first in the site's words (`usernameProblem` in
  `src/lib/community/account.ts`) and never asks whether a name is free. Saving the name
  already saved is not sent.
- **University logos.** The boards draw `https://simplytk.com/uni-logos/<file>`, the files
  the site's `UniBadge` uses, by its own university-to-file map (copied into
  `src/lib/universities/logos.ts`; a university the site adds later shows its monogram
  until the copy is updated). SVG files and failed loads show the monogram.
- **Account deletion.** Account settings deletes the account after the student types
  DELETE, then signs out. A 409 (a plan bought on the site could not be cancelled) keeps
  the account and its message is shown. Nothing about plans is shown otherwise.
- **Pass (simplytk+).** The app sells nothing and has no code entry, on iOS or Android
  (App Store 3.1.1). The pass is bought, or a launch trial code redeemed, on simplytk.com; the
  site's routes then give that account its pass features (for example the AI tools' allowance).
  The app does not call `/api/app/launch-pass`.
- **Push token.** The app registers its Expo push token after every sign-in and on the
  first star, and deletes it on sign-out. Registering it retires the old Capacitor shell's
  APNs rows for that student.

## Notifications

Every push about an opening carries `data.jobId` (open that opening) and `data.url` (where
the web would go, used when there is no `jobId`), plus `data.tag`. The site sends new-opening
alerts, deadline reminders a week, two days and on the day for starred openings, "remind me
to apply" reminders, streak nudges and mentoring check-ins. `hrefForNotificationData` in
`src/lib/routes.ts` maps them to screens.

## Web views signed in

`POST /api/app/web-session` answers `{ tokenHash }`, a one-time sign-in made for the
bearer's own account (nothing is emailed; 409 for an account without an email). When a
simplytk.com web view reports it is signed out while the app is signed in, the app
(`src/lib/web-session.ts`) trades that token from the phone at Supabase's
`POST /auth/v1/verify` (`{ type: "magiclink", token_hash }`, publishable key) and stores the
new session under `sb-<ref>-auth-token` in the page's localStorage, then reloads. It is a
separate session: the app never hands its own refresh token to the web view, as two clients
refreshing one token trip Supabase's reuse detection. One token serves every web view open
within a minute, and each web view tries once per student.
