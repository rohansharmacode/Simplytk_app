# Shared brief: port the website's interview and CV tools to the native app

Goal: each simplytk.com interview or CV tool gets a fully native screen in the Expo app (no web view),
matching the website's features 1-to-1, at production quality. You own ONE tool (or group); other
agents work on other tools in the same checkouts at the same time.

## Repos (both already checked out, deps installed)
- App: /home/user/Simplytk_app (Expo SDK 58, expo-router, branch claude/batch-interview-cv). Read first:
  AGENTS.md, PRODUCT.md, .interface-design/system.md, README.md, docs/app-api.md, and the skills in
  .claude/skills/react-native-skills and .claude/skills/interface-design (skim SKILL.md files).
  Model your screen on the existing native AI tools: src/app/cv-rater.tsx, src/app/mock-interview.tsx,
  src/app/interview-prep.tsx, src/components/ai-tool.tsx, src/components/ui.tsx,
  src/components/tools/answer-card.tsx, src/components/load-state.tsx, src/hooks/use-load.ts,
  src/hooks/use-run.ts, src/lib/ai-tools.ts, src/lib/site-api.ts (see how calls, SiteApiMissing and
  types are written). Expo has changed: check https://docs.expo.dev/versions/v58.0.0/ before using any
  Expo API. Do NOT add native dependencies that Expo Go 58 lacks; prefer what package.json has
  (expo-speech is fine only if it is in Expo Go; check, and install with `npx expo install`).
- Website (read for features; you also add the /api/app route): /home/user/simplytk-mentor-hub on
  branch claude/project-thread-snaxf3 (= main). The tool's page is src/routes/<tool>.tsx and its
  server functions are in src/lib/*.functions.ts. Existing app routes: src/routes/api/app/*.ts with
  helpers in src/lib/app-api.server.ts; contract doc docs/native-app-api.md. Follow its CLAUDE.md
  (no em dashes, Lovable Cloud naming).

## What to build
1. Website: if the app needs data or AI calls the site has no /api/app route for, add
   src/routes/api/app/<tool>.ts as a thin wrapper over the existing server functions (bearer token,
   handleAppRequest, appJson, stringField, withoutPurchases for limit messages), in the same style as
   src/routes/api/app/cv-rater.ts. Add a small vitest test only if the route has real logic of its own.
   Do NOT edit src/routeTree.gen.ts (the lead regenerates it), do not edit docs/native-app-api.md
   (put your doc section in your final report instead), do not touch any other tool's files.
   Never commit, push, or open a PR in either repo. The lead commits.
2. App: a native screen src/app/<tool>.tsx (plus sub-routes if the site has steps), API client code
   and types in a NEW file src/lib/<tool>-api.ts (do not edit src/lib/site-api.ts unless your brief says
   you own existing tools there; import `call`-style helpers only if exported, otherwise export what you
   need with a minimal edit and say so), pure logic in src/lib/<tool>.ts with unit tests in
   src/lib/__tests__/<tool>.test.ts. Reuse existing components; add new shared components only under
   src/components/tools/<tool>-*.tsx.
   Until the site route deploys, the screen shows the existing LoadState missing state (it offers the
   web page): that is expected, keep it.
3. Do NOT edit these shared files (the lead does): src/lib/routes.ts, src/app/(tabs)/more/index.tsx,
   docs/app-api.md, README.md, package.json (except via `npx expo install` if truly needed: say so).
   In your report, give the exact lines to add to routes.ts (NATIVE_SECTIONS, APP_ROUTES) and the More
   menu entry (label, href, SF Symbol + Material icon).

## Rules
- Nothing is sold on iOS (or in the app at all): no prices, plans, checkout, upgrade links, "pass"
  upsells. Show usage limits only as what is left and when it resets.
- No em dash characters anywhere (code, comments, copy). The app copy style: short, plain, UK English,
  matches the site's wording.
- Feature parity with the website page: list every feature of the site page in your report and say
  which are native, which are left out and why (e.g. camera/video, paid human review).
- Spoken tools: the app may not record audio; typed answers with keyboard dictation are fine, and
  reading questions aloud with expo-speech is fine if it is in Expo Go 58.
- Quality bar: production grade, accessible (labels, Dynamic Type friendly), light and dark mode via
  usePalette, works on iOS and Android, no hard-coded colours outside theme.
- Checks (others edit the repo at the same time, so scope checks to your files):
  - App: `npx tsc --noEmit 2>&1 | grep -E '<your file names>'` must print nothing;
    `npx eslint <your files>` clean; `npx jest src/lib/__tests__/<tool>` passes.
  - Site: `bunx tsc --noEmit 2>&1 | grep <your route file>` may only show the createFileRoute path
    error that disappears once routeTree.gen.ts is regenerated; `bunx eslint <your files>` clean;
    `bunx vitest run <your test>` if you wrote one.
- When done, re-read your own diff adversarially (bugs, edge cases, auth, injection, leaked secrets)
  and fix what you find.

## Final report (your last message, under 400 words)
Files added or changed in each repo; routes.ts and More menu lines; the doc section for
docs/native-app-api.md (route, method, request, response) as a fenced block; parity table summary;
check results; anything left undone.
