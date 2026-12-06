# Interview and CV tools batch: status (stopped 2026-12-06 ~02:35 UTC, usage limit)

Work in progress. All screens and site routes are written; NOT yet wired or fully tested.

Done by subagents (each passed its own scoped tsc, eslint and jest):
written-answers, outreach (+ queue), likely-questions, ai-interviewer, quant-interview,
case-prep, case-interview, case-structure, learn, cv-template, cv-rating, and parity rewrites
of cv-rater, cover-letter, interview-prep, mock-interview, course. expo-speech added (src/hooks/use-speech.ts).

Site routes: txnujk09/simplytk-mentor-hub branch claude/project-thread-snaxf3 (no PR, never open one).

Still to do:
1. Site: regenerate src/routeTree.gen.ts; add the doc sections to docs/native-app-api.md.
2. App: add to src/lib/routes.ts NATIVE_SECTIONS + APP_ROUTES for /written-answers, /outreach
   (+ '/dashboard/outreach' -> '/outreach?view=queue', in NATIVE_UNDER_WEB), /likely-questions,
   /ai-interviewer, /quant-interview, /case-prep, /case-interview, /case-structure, /learn
   (regex /^\/learn\/(lesson\/[a-z0-9-]+|review\/(ib|am|ficc|quant))$/i in isAppRoute and nativeHrefFor),
   /cv-template, /cv-rating. Keep query for /interview-course, /mock-interview, /written-answers, /outreach.
3. App: Stack.Screen entries in src/app/_layout.tsx (signed-in group) for each new route
   (learn lesson/review: headerShown false, gestureEnabled false).
4. More menu entries and relabels (Firm Prep, HireVue Prep, Interview Course).
5. Fix src/__tests__/app.test.tsx: 3 failing tests (course tutor, firm prep, mock interview) after the rewrites.
6. Full tsc, lint, jest; final review pass; update docs/app-api.md.
